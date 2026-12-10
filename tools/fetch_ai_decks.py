"""AI opponent decks: real top-finishing decklists from recent TopDeck.gg events, per format.

Weekly (GitHub Actions, .github/workflows/ai-decks.yml). Writes data/ai-decks.json, which
Play vs AI reads: picking "Tournament deck" gives the AI a random list from your deck's format.
The engine checks each list is legal before the AI uses it, so a card banned since doesn't matter.

Data provided by TopDeck.gg (credited on the page that uses it). Player names are not saved.
"""
import json, os, re, sys, time, urllib.request, urllib.error

API = "https://topdeck.gg/api/v2/tournaments"
KEY = os.environ.get("TOPDECK_KEY", "")
DAYS = int(os.environ.get("AI_DAYS", "90"))        # how far back to look
TOP = int(os.environ.get("AI_TOP", "8"))           # finishing places kept per event
KEEP = int(os.environ.get("AI_KEEP", "60"))        # newest decks kept per format
WINDOW = 30                                         # days per request
# Commander events that aren't cEDH (budget, casual, bracket 1-4 nights): the AI's lower difficulties use these
CASUAL = re.compile(r"budget|casual|precon|bracket\s*[1-4]|\bb[1-4]\b|low.?power|upgraded", re.I)

# our format key -> TopDeck's format name, minimum event size, deck size
FORMATS = {
    "standard":  ("Standard", 8, 60),
    "pioneer":   ("Pioneer", 8, 60),
    "modern":    ("Modern", 8, 60),
    "legacy":    ("Legacy", 8, 60),
    "vintage":   ("Vintage", 8, 60),
    "pauper":    ("Pauper", 8, 60),
    "commander": ("EDH", 16, 99),   # cEDH events: the AI's Commander decks
}

def post(body):
    for attempt in range(6):
        req = urllib.request.Request(API, json.dumps(body).encode(), {
            "Authorization": KEY, "Content-Type": "application/json", "Accept": "application/json",
            "User-Agent": "mtg-table-ai-decks/1 (github.com/VTSumik/mtg-table)"})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("Retry-After") or 15)
                print(f"rate limited, waiting {wait}s"); time.sleep(wait); continue
            print("TopDeck error", e.code, e.read()[:300]); raise
    raise SystemExit("TopDeck kept rate limiting; try again later")

def sections(row):
    """(commander, main, side) card-name lists from deckObj when present, else from the decklist text."""
    obj = row.get("deckObj") or {}
    def grab(*names):
        out = []
        for section in names:
            for name, info in (obj.get(section) or {}).items():
                out += [name] * int((info or {}).get("count", 1) or 1)
        return out
    cmd, main, side = grab("Commanders", "Commander"), grab("Mainboard", "Main", "Maindeck"), grab("Sideboard", "Side")
    if cmd or main:
        return cmd, main, side
    text = row.get("decklist") or ""
    if text.startswith("http"):
        return [], [], []   # only a link to another site: skip
    cur = main
    for line in text.splitlines():
        line = line.strip()
        low = line.lower().strip("~/: ")
        if not line:
            continue
        if low.startswith("sideboard"):
            cur = side; continue
        if low.startswith("commander"):
            cur = cmd; continue
        if low.startswith(("main", "deck")) or line.startswith(("~~", "//")):
            cur = main; continue
        qty, _, name = line.partition(" ")
        if qty.rstrip("x").isdigit() and name:
            cur += [name.split(" (")[0].strip()] * int(qty.rstrip("x"))
    return cmd, main, side

def main():
    if not KEY:
        sys.exit("Set the TOPDECK_KEY secret first.")
    now = int(time.time())
    cards, card_ix = [], {}
    def ix(names):
        out = []
        for n in names:
            if n not in card_ix:
                card_ix[n] = len(cards); cards.append(n)
            out.append(card_ix[n])
        return out
    out = {}
    for key, (td, min_players, size) in FORMATS.items():
        found, seen = [], set()
        for back in range(0, DAYS, WINDOW):
            end, start = now - back * 86400, now - min(DAYS, back + WINDOW) * 86400
            try:
                res = post({"game": "Magic: The Gathering", "format": td, "start": start, "end": end,
                            "participantMin": min_players, "columns": ["decklist", "wins", "draws", "losses"]})
            except urllib.error.HTTPError:
                res = []
            for t in res or []:
                st = t.get("standings") or []
                for place, row in enumerate(st[:TOP], 1):   # standings come in finishing order
                    cmd, main_, side = sections(row)
                    if len(main_) + len(cmd) < size:
                        continue
                    sig = tuple(sorted(cmd + main_))
                    if sig in seen:
                        continue   # the same 75 twice: keep one
                    seen.add(sig)
                    name = (t.get("tournamentName") or "")[:80]
                    found.append({"e": name, "t": "x" if key == "commander" and CASUAL.search(name) else "c", "d": t.get("startDate") or 0,
                                  "p": place, "of": len(st), "c": cmd, "m": main_, "s": side[:15]})
            print(f"{key}: {time.strftime('%Y-%m-%d', time.gmtime(start))} to {time.strftime('%Y-%m-%d', time.gmtime(end))}: {len(res or [])} events")
            time.sleep(13)   # this endpoint allows 5 calls a minute
        found.sort(key=lambda x: -(x["d"] or 0))
        # newest first, up to KEEP of each kind (Commander: cEDH "c" and casual "x" kept separately)
        kept = [x for x in found if x["t"] == "c"][:KEEP] + [x for x in found if x["t"] == "x"][:KEEP]
        out[key] = [{**x, "c": ix(x["c"]), "m": ix(x["m"]), "s": ix(x["s"])} for x in kept]
        print(f"{key}: kept {len(out[key])} decks")
    path = os.environ.get("AI_OUT", "data/ai-decks.json")
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w") as f:
        json.dump({"v": 1, "source": "TopDeck.gg", "built": now, "days": DAYS, "cards": cards, "formats": out}, f, separators=(",", ":"))
    print(f"saved {sum(len(v) for v in out.values())} decks, {len(cards)} distinct cards")

if __name__ == "__main__":
    main()
