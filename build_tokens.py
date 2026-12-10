#!/usr/bin/env python3
"""Collect token art for the table.

Reads the engine's card database, finds every token any card can create
(name, power/toughness, colours), looks each name up among Scryfall's token
printings, and writes a small JSON file the table loads at startup:

  {"v":1,"n":<names found>,"t":{"Saproling":[[pow,tou,"G","normal url","large url"],...],...}}

Run by the GitHub Action, which can reach Scryfall. Usage:
  build_tokens.py card-data.json tokens.json [--offline]
"""
import json, sys, time, urllib.parse, urllib.request

COL = {"White": "W", "Blue": "U", "Black": "B", "Red": "R", "Green": "G"}


def walk(x, out):
    if isinstance(x, dict):
        if x.get("type") == "Token" and isinstance(x.get("name"), str) and x["name"]:
            out.add(x["name"])
        for v in x.values():
            walk(v, out)
    elif isinstance(x, list):
        for v in x:
            walk(v, out)


def search(q):
    url = "https://api.scryfall.com/cards/search?" + urllib.parse.urlencode(
        {"q": q, "unique": "art", "order": "released", "dir": "desc"})
    req = urllib.request.Request(url, headers={
        "User-Agent": "mtg-table/1.0 (github.com/VTSumik/mtg-table)",
        "Accept": "application/json"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r).get("data", [])
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return []
            if e.code == 429:
                time.sleep(2 + attempt * 3)
                continue
            raise
        except Exception:
            time.sleep(1 + attempt)
    return []


def main():
    src, dst = sys.argv[1], sys.argv[2]
    offline = "--offline" in sys.argv
    names = set()
    walk(json.load(open(src, encoding="utf-8")), names)
    names = sorted(n for n in names if len(n) < 60)
    print(f"{len(names)} distinct token names in the card database")
    if offline:
        print("\n".join(names[:40]))
        return
    out, miss = {}, []
    for i, name in enumerate(names):
        clean = name.replace('"', "")
        cards = search(f'include:extras t:token !"{clean}"') or search(f'include:extras t:token name:"{clean}"')
        rows = []
        for c in cards:
            iu = c.get("image_uris") or ((c.get("card_faces") or [{}])[0].get("image_uris"))
            if not iu:
                continue
            face = c if c.get("image_uris") else c["card_faces"][0]
            cols = "".join(COL.get(x, x) for x in (face.get("colors") or c.get("colors") or []))
            rows.append([face.get("power"), face.get("toughness"), cols, iu.get("normal"), iu.get("large")])
            if len(rows) >= 12:
                break
        if rows:
            out[name] = rows
        else:
            miss.append(name)
        time.sleep(0.11)  # Scryfall asks for 50-100 ms between requests
        if i % 100 == 0:
            print(f"  {i}/{len(names)} looked up, {len(out)} with art")
    json.dump({"v": 1, "n": len(out), "t": out}, open(dst, "w"), separators=(",", ":"))
    print(f"wrote {dst}: {len(out)} tokens with art, {len(miss)} without")
    if miss:
        print("no art for: " + ", ".join(miss[:60]))


if __name__ == "__main__":
    main()
