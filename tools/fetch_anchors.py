import io, json, os, re, sys, tarfile, time, unicodedata, urllib.request, urllib.error

OUT = os.environ.get("ANCHORS_OUT", "data/anchors.json")
TOP = int(os.environ.get("ANCHOR_TOP", "150"))
MIN_DECKS = int(os.environ.get("ANCHOR_MIN", "25"))
UA = {"User-Agent": "noctem-tabletop-anchors/1 (github.com/VTSumik/mtg-table)", "Accept": "application/json"}
BRACKETS = [("exhibition", 1), ("core", 2), ("upgraded", 3), ("optimized", 4), ("cedh", 5)]

def get(url, tries=4):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code in (429, 503): time.sleep(20 * (a + 1)); continue
            print("HTTP", e.code, url); return None
        except Exception as e:
            print("error", url, e); time.sleep(5)
    return None

cards, cidx = [], {}
def cid(name):
    name = name.split(" // ")[0].strip()
    if name not in cidx: cidx[name] = len(cards); cards.append(name)
    return cidx[name]
decks = []
def add(src, b, name, n, cmdr, main):
    if not cmdr or len(main) < 60: return False
    decks.append({"src": src, "b": b, "name": name, "n": n, "cmdr": [cid(c) for c in cmdr],
                  "main": [cid(c) for c, q in main for _ in range(q)]})
    return True

def precons():
    raw = get("https://mtgjson.com/api/v5/AllDeckFiles.tar.gz")
    if not raw: print("MTGJSON download failed; no precons"); return []
    cmdrs, n = [], 0
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as tf:
        for m in tf.getmembers():
            if not m.name.endswith(".json"): continue
            d = json.load(tf.extractfile(m)).get("data") or {}
            if d.get("type") != "Commander Deck": continue
            cm = [c["name"] for c in d.get("commander") or []]
            main = [(c["name"], int(c.get("count", 1))) for c in d.get("mainBoard") or []]
            if add("precon", None, f'{d.get("name")} ({d.get("code")}, {d.get("releaseDate", "")[:4]})', 1, cm, main):
                n += 1; cmdrs += cm
    print(f"precons: {n}")
    return cmdrs

def slug(name):
    s = unicodedata.normalize("NFKD", name.split(" // ")[0]).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"['’,.!:\"]", "", s)
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

def pairs(x):
    """every [name, count] pair inside the average deck's card lists, whatever the nesting"""
    if isinstance(x, list):
        if len(x) == 2 and isinstance(x[0], str) and isinstance(x[1], (int, float)): yield (x[0], int(x[1])); return
        for y in x: yield from pairs(y)
    elif isinstance(x, dict):
        for y in x.values(): yield from pairs(y)

shown = False
def average(sl, label, b, num):
    global shown
    raw = get(f"https://json.edhrec.com/pages/average-decks/{sl}/{label}.json"); time.sleep(1.2)
    if not raw: return False
    try: j = json.loads(raw)
    except Exception: return False
    n = (j.get("bracket_counts") or {}).get(label) or (j.get("bracket_counts") or {}).get(str(b))
    deck = j.get("deck") or {}
    if not shown: print("average-deck keys:", list(j.keys()), "deck keys:", list(deck.keys()), "bracket_counts:", j.get("bracket_counts")); shown = True
    if isinstance(n, (int, float)) and n < MIN_DECKS: return False
    cm = deck.get("commander") or []
    cm = [cm] if isinstance(cm, str) else [c if isinstance(c, str) else (c[0] if isinstance(c, list) else c.get("name")) for c in cm]
    main = [(nm, q) for nm, q in pairs(deck.get("cards")) if nm not in cm]
    return add("edhrec", b, f"{sl} / {label}", n if isinstance(n, (int, float)) else None, cm, main)

def main():
    pc = precons()
    names = []
    raw = get("https://json.edhrec.com/pages/commanders/year.json")
    if raw:
        cv = json.loads(raw)["container"]["json_dict"]["cardlists"][0]["cardviews"]
        names += [(c.get("sanitized") or slug(c["name"])) for c in cv[:TOP]]
    try:   # the cEDH field's most-played single commanders, for the top brackets
        ms = json.load(open("data/meta-summary.json"))["cmdrs"].values()
        names += [slug(c["name"]) for c in sorted(ms, key=lambda c: -c["n"]) if " / " not in c["name"]][:40]
    except Exception as e: print("no meta-summary:", e)
    names += [slug(c) for c in pc]   # precon commanders: plenty of casual builds
    seen, order = set(), []
    for s in names:
        if s and s not in seen: seen.add(s); order.append(s)
    print(f"{len(order)} commanders to look up")
    got = {b: 0 for _, b in BRACKETS}
    for i, sl in enumerate(order):
        for label, b in BRACKETS:
            if average(sl, label, b, i): got[b] += 1
        if i % 25 == 24: print(f"{i+1}/{len(order)} commanders · average decks so far {got}"); sys.stdout.flush()
    print("average decks by bracket:", got)
    if min(got[2], got[3], got[4], got[5]) < 50:
        print(f"::warning::EDHREC returned too few average decks ({got}); its bracket pages may have been renamed. Keeping the existing {OUT}.")
        return
    os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)
    json.dump({"v": 1, "built": int(time.time()), "source": "MTGJSON precons; EDHREC average decks",
               "cards": cards, "decks": decks}, open(OUT, "w"), separators=(",", ":"))
    print(f"wrote {OUT}: {len(decks)} decks, {len(cards)} cards, {os.path.getsize(OUT)//1024} KB")

main()
 
