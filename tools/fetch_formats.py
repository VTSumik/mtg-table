import json, os, sys, time, urllib.request, urllib.error

API = "https://topdeck.gg/api/v2/tournaments"
KEY = os.environ.get("TOPDECK_KEY", "")
DAYS = int(os.environ.get("FMT_DAYS", "90"))
MIN_PLAYERS = int(os.environ.get("FMT_MIN", "12"))
WINDOW = 30
FORMATS = ["Standard", "Pioneer", "Modern", "Legacy", "Vintage", "Pauper"]


def post(body):
    for attempt in range(5):
        req = urllib.request.Request(API, json.dumps(body).encode(), {
            "Authorization": KEY, "Content-Type": "application/json", "Accept": "application/json",
            "User-Agent": "mtg-table-meta/1 (github.com/VTSumik/mtg-table)"})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("Retry-After") or 15)
                print(f"rate limited, waiting {wait}s"); time.sleep(wait); continue
            print("TopDeck error", e.code, e.read()[:300]); raise
    raise SystemExit("TopDeck kept rate limiting; try again later")


def sec_of(name):
    n = name.strip().lower()
    if "side" in n or "companion" in n:
        return "side"
    if "command" in n or "maybe" in n or "token" in n:
        return None
    return "main"


def deck_cards(row):
    main, side = [], []
    obj = row.get("deckObj") or {}
    if isinstance(obj, dict) and obj:
        for section, cards in obj.items():
            where = sec_of(section)
            if where is None or not isinstance(cards, dict):
                continue
            for name, info in cards.items():
                n = int((info or {}).get("count", 1) or 1) if isinstance(info, dict) else 1
                (main if where == "main" else side).extend([name] * n)
        if main:
            return main, side
    text = row.get("decklist") or ""
    if not isinstance(text, str) or text.startswith("http"):
        return [], []
    main, side, where = [], [], "main"
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("//"):
            continue
        if line.startswith("~~"):
            where = sec_of(line.strip("~ "))
            continue
        if line.lower() in ("sideboard", "sideboard:"):
            where = "side"
            continue
        if where is None:
            continue
        qty, _, name = line.partition(" ")
        qty = qty.rstrip("xX")
        if qty.isdigit() and name:
            (main if where == "main" else side).extend([name.split(" (")[0].strip()] * int(qty))
    return main, side


def main():
    if not KEY:
        sys.exit("Set the TOPDECK_KEY secret first.")
    now = int(time.time())
    cards, card_ix = [], {}
    def ids(names):
        out = []
        for n in names:
            if n not in card_ix:
                card_ix[n] = len(cards); cards.append(n)
            out.append(card_ix[n])
        return out
    formats = {}
    for fmt in FORMATS:
        events, entries = [], []
        for back in range(0, DAYS, WINDOW):
            end, start = now - back * 86400, now - min(DAYS, back + WINDOW) * 86400
            try:
                res = post({"game": "Magic: The Gathering", "format": fmt, "start": start, "end": end,
                            "participantMin": MIN_PLAYERS, "columns": ["decklist", "wins", "draws", "losses"]})
            except Exception as e:
                print(f"{fmt}: skipped a window ({e})"); res = []
            print(f"{fmt} {time.strftime('%Y-%m-%d', time.gmtime(start))} to {time.strftime('%Y-%m-%d', time.gmtime(end))}: {len(res)} events")
            for t in res or []:
                st = t.get("standings") or []
                ev = len(events)
                events.append([t.get("TID"), t.get("tournamentName"), t.get("startDate"), len(st), t.get("topCut", 0)])
                for place, row in enumerate(st, 1):
                    m, s = deck_cards(row)
                    if len(m) < 60:
                        continue
                    arch = row.get("archetype") or ""
                    entries.append([ev, place, row.get("wins", 0), row.get("draws", 0), row.get("losses", 0),
                                    str(arch)[:60] if isinstance(arch, str) else "", ids(m), ids(s)])
            time.sleep(13)
        formats[fmt] = {"events": events, "entries": entries}
        print(f"{fmt}: {len(events)} events, {len(entries)} decklists")
    path = os.environ.get("FMT_RAW", "data/formats-raw.json")
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w") as f:
        json.dump({"v": 1, "source": "TopDeck.gg", "built": now, "days": DAYS, "cards": cards, "formats": formats}, f, separators=(",", ":"))
    print(f"saved {len(cards)} distinct cards")


if __name__ == "__main__":
    main()
