import glob, gzip, json, os, sys, time, urllib.error, urllib.parse, urllib.request

UA = "mtg-table-names/1 (github.com/VTSumik/mtg-table)"
SRC = "engine/card-data.json.gz"
REPO = os.environ.get("GITHUB_REPOSITORY") or "VTSumik/mtg-table"
known = set()


def load_known():
    if os.path.exists(SRC):
        raw = open(SRC, "rb").read()
    else:
        req = urllib.request.Request(f"https://raw.githubusercontent.com/{REPO}/engine-build/card-data.json.gz", headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=180) as r:
            raw = r.read()
    known.update(k.lower() for k in json.loads(gzip.decompress(raw)))
    print(f"{len(known)} card names the engine knows")


def ok(n):
    n = n.lower()
    return n in known or n.split(" // ")[0] in known


def alt_names(c):
    out = {c.get("printed_name"), c.get("flavor_name")}
    for f in c.get("card_faces") or []:
        out |= {f.get("printed_name"), f.get("flavor_name")}
    return {x.lower() for x in out if x}


def lookup(name):
    url = "https://api.scryfall.com/cards/named?fuzzy=" + urllib.parse.quote(name)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                c = json.load(r)
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            time.sleep(2 + attempt * 3)
        except Exception:
            time.sleep(2 + attempt * 3)
    else:
        return None
    real = c.get("name") or ""
    if name.lower() in alt_names(c) and ok(real):
        return real
    return None


FILES = {
    "data/ai-decks.json": lambda d: [("cards", d["cards"])],
    "data/anchors.json": lambda d: [("cards", d["cards"])],
    "data/cedh/cards.json": lambda d: [("", d)],
}
for _p in sorted(glob.glob("data/fmt/*/cards.json")):
    FILES[_p] = lambda d: [("", d)]


def main():
    load_known()
    loaded = {p: json.load(open(p)) for p in FILES if os.path.exists(p)}
    idx_path = "data/cedh/index.json"
    index = json.load(open(idx_path)) if os.path.exists(idx_path) else None
    names = set()
    for p, d in loaded.items():
        for _, lst in FILES[p](d):
            names |= {n for n in lst if isinstance(n, str)}
    if index:
        for row in index["decks"]:
            names |= set(row[0])
    unknown = sorted(n for n in names if n and not ok(n))
    print(f"{len(names)} names, {len(unknown)} the engine doesn't know")
    fix = {}
    for n in unknown[:int(os.environ.get("NAME_FIX_MAX", "700"))]:
        real = lookup(n)
        if real:
            fix[n] = real
            print(f"  {n}  ->  {real}")
        time.sleep(0.15)
    left = [n for n in unknown if n not in fix]
    if left:
        print("still unknown: " + "; ".join(left[:40]))
    if not fix:
        return
    for p, d in loaded.items():
        changed = False
        for _, lst in FILES[p](d):
            for i, n in enumerate(lst):
                if n in fix:
                    lst[i] = fix[n]
                    changed = True
        if changed:
            with open(p, "w") as f:
                json.dump(d, f, separators=(",", ":"), ensure_ascii=not p.startswith(("data/cedh", "data/fmt")))
    if index:
        for row in index["decks"]:
            row[0] = [fix.get(n, n) for n in row[0]]
        with open(idx_path, "w") as f:
            json.dump(index, f, separators=(",", ":"), ensure_ascii=False)
    print(f"fixed {len(fix)} names")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("name fix skipped:", e, file=sys.stderr)
