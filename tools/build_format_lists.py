import gzip, json, os, shutil, sys, urllib.request

IN = os.environ.get("FMT_RAW", "data/formats-raw.json")
OUT = os.environ.get("FMT_OUT", "data/fmt")
PER = int(os.environ.get("FMT_MAX", "500"))
TOP = int(os.environ.get("FMT_TOP", "8"))
SHARD = 60
SRC = "engine/card-data.json.gz"
REPO = os.environ.get("GITHUB_REPOSITORY") or "VTSumik/mtg-table"
UA = "mtg-table-formats/1 (github.com/VTSumik/mtg-table)"
COL = {"White": "W", "Blue": "U", "Black": "B", "Red": "R", "Green": "G"}
BASICS = {"plains", "island", "swamp", "mountain", "forest", "wastes", "snow-covered plains", "snow-covered island",
          "snow-covered swamp", "snow-covered mountain", "snow-covered forest"}


def load_db():
    try:
        if os.environ.get("CARD_DATA"):
            raw = open(os.environ["CARD_DATA"], "rb").read()
        elif os.path.exists(SRC):
            raw = open(SRC, "rb").read()
        else:
            req = urllib.request.Request(f"https://raw.githubusercontent.com/{REPO}/engine-build/card-data.json.gz", headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=180) as r:
                raw = r.read()
        return json.loads(gzip.decompress(raw))
    except Exception as e:
        print("card data not loaded, colors and key cards will be rough:", e)
        return {}


def info(db, name):
    k = name.lower()
    c = db.get(k) or db.get(k.split(" // ")[0])
    if not c:
        return None
    ct = (c.get("card_type") or {}).get("core_types") or []
    mc = c.get("mana_cost") or {}
    cmc = (mc.get("generic") or 0) + len(mc.get("shards") or []) if isinstance(mc, dict) else 0
    return {"land": "Land" in ct, "ci": [COL[x] for x in (c.get("color_identity") or []) if x in COL], "cmc": cmc}


def slug(fmt):
    return fmt.lower().replace(" ", "-")


def main():
    raw = json.load(open(IN))
    names = raw["cards"]
    db = load_db()
    meta = {}
    shutil.rmtree(OUT, ignore_errors=True)
    for fmt, block in raw["formats"].items():
        events, entries = block["events"], block["entries"]
        picked = [e for e in entries if e[1] <= max(TOP, int((events[e[0]][4] or 0)))]
        picked.sort(key=lambda e: (-(events[e[0]][2] or 0), e[1]))
        picked = picked[:PER]
        if not picked:
            print(f"{fmt}: nothing to save")
            continue
        used, dict_ = {}, []
        def idof(i):
            if i not in used:
                used[i] = len(dict_); dict_.append(names[i])
            return used[i]
        index, shards = [], []
        for n, e in enumerate(picked):
            ev, place, w, d, l, arch, main_ids, side_ids = e
            tid, tname, start, size, cut = events[ev]
            mc, sc = {}, {}
            for i in main_ids:
                k = idof(i); mc[k] = mc.get(k, 0) + 1
            for i in side_ids:
                k = idof(i); sc[k] = sc.get(k, 0) + 1
            cols, best = set(), None
            for k, q in mc.items():
                nm = dict_[k]
                if nm.lower() in BASICS:
                    continue
                c = info(db, nm)
                if c and c["land"]:
                    continue
                if c:
                    cols.update(c["ci"])
                score = (q, c["cmc"] if c else 0)
                if best is None or score > best[0]:
                    best = (score, nm)
            key = best[1] if best else ""
            s = n // SHARD
            while len(shards) <= s:
                shards.append([])
            shards[s].append([[k, q] for k, q in mc.items()] + [[k, q, 2] for k, q in sc.items()])
            index.append([arch or "", tname or "Tournament", tid or "", start or 0, place, size or 0, cut or 0,
                          w or 0, d or 0, l or 0, s, n % SHARD, "".join(c for c in "WUBRG" if c in cols), key])
        out = os.path.join(OUT, slug(fmt))
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, "index.json"), "w") as f:
            json.dump({"v": 1, "source": "TopDeck.gg", "format": fmt, "built": raw.get("built", 0), "decks": index}, f, separators=(",", ":"), ensure_ascii=False)
        with open(os.path.join(out, "cards.json"), "w") as f:
            json.dump(dict_, f, separators=(",", ":"), ensure_ascii=False)
        for i, sh in enumerate(shards):
            with open(os.path.join(out, f"s{i}.json"), "w") as f:
                json.dump(sh, f, separators=(",", ":"))
        meta[slug(fmt)] = {"format": fmt, "decks": len(index)}
        print(f"{fmt}: {len(index)} decks, {len(dict_)} cards, {len(shards)} shards")
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "formats.json"), "w") as f:
        json.dump({"v": 1, "built": raw.get("built", 0), "formats": meta}, f, separators=(",", ":"))


if __name__ == "__main__":
    main()
