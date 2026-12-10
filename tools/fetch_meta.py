import json, os, sys, time, urllib.request, urllib.error

API = "https://topdeck.gg/api/v2/tournaments"
KEY = os.environ.get("TOPDECK_KEY", "")
DAYS = int(os.environ.get("META_DAYS", "180"))
MIN_PLAYERS = int(os.environ.get("META_MIN", "16"))
WINDOW = 30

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

def deck_cards(row):
    """Card names from deckObj when present, else from the decklist text."""
    names, obj = [], row.get("deckObj") or {}
    for section in ("Commanders", "Mainboard"):
        for name, info in (obj.get(section) or {}).items():
            names += [name] * int((info or {}).get("count", 1) or 1)
    if names:
        return names
    text = row.get("decklist") or ""
    if text.startswith("http"):
        return []
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("~~") or line.startswith("//"):
            continue
        qty, _, name = line.partition(" ")
        if qty.isdigit() and name:
            names += [name.split(" (")[0].strip()] * int(qty)
    return names

def main():
    if not KEY:
        sys.exit("Set the TOPDECK_KEY secret first.")
    now = int(time.time())
    cards, card_ix, events, entries = [], {}, [], []
    for back in range(0, DAYS, WINDOW):
        end, start = now - back * 86400, now - min(DAYS, back + WINDOW) * 86400
        res = post({"game": "Magic: The Gathering", "format": "EDH", "start": start, "end": end,
                    "participantMin": MIN_PLAYERS,
                    "columns": ["decklist", "wins", "draws", "losses"]})
        print(f"{time.strftime('%Y-%m-%d', time.gmtime(start))} to {time.strftime('%Y-%m-%d', time.gmtime(end))}: {len(res)} events")
        for t in res:
            st = t.get("standings") or []
            ev = len(events)
            events.append([t.get("TID"), t.get("tournamentName"), t.get("startDate"), len(st), t.get("topCut", 0)])
            for place, row in enumerate(st, 1):
                names = deck_cards(row)
                if len(names) < 90:
                    continue 
                ids = []
                for n in names:
                    if n not in card_ix:
                        card_ix[n] = len(cards); cards.append(n)
                    ids.append(card_ix[n])
                entries.append([ev, place, row.get("wins", 0), row.get("draws", 0), row.get("losses", 0),
                                row.get("leader") or "", ids])
        time.sleep(13)
    path = os.environ.get("META_RAW", "data/meta.json")
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    out = {"v": 1, "source": "TopDeck.gg", "built": now, "days": DAYS, "minPlayers": MIN_PLAYERS,
           "cards": cards, "events": events, "entries": entries}
    with open(path, "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print(f"saved {len(events)} events, {len(entries)} decklists, {len(cards)} distinct cards")

if __name__ == "__main__":
    main()
