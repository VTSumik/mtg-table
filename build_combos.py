#!/usr/bin/env python3
"""Shrink Commander Spellbook's bulk export into the table's combos.json.

Input:  variants.json.gz from https://json.commanderspellbook.com (streamed).
Output: combos.json, keeping every combo that wins the game or produces
        something infinite and is playable in Noctem Anything Goes (all but
        Chaos Orb, Falling Star and Shahrazad). Card names are stored once and referenced
        by index so the file stays small.

Data: Commander Spellbook (commanderspellbook.com). Credited in the table's menu.
"""
import gzip, json, os, re, sys
import ijson

src, out = sys.argv[1], sys.argv[2]
KEEP = re.compile(r"infinite|win the game|wins the game|lose the game|loses the game|each opponent loses|near-infinite", re.I)

AG_BANNED = {'Chaos Orb', 'Falling Star', 'Shahrazad'}

cards, card_ix = [], {}
feats, feat_ix = [], {}
tpls, tpl_ix = [], {}
def ix(table, index, name):
    if name not in index:
        index[name] = len(table); table.append(name)
    return index[name]

combos, seen, kept = [], 0, 0
with gzip.open(src, "rb") as f:
    for v in ijson.items(f, "variants.item"):
        seen += 1
        if v.get("status") not in (None, "OK"):
            continue
        legal = (v.get("legalities") or {}).get("commander") is not False
        produces = [p["feature"]["name"] for p in v.get("produces") or [] if p.get("feature")]
        if not any(KEEP.search(n) for n in produces):
            continue
        uses = v.get("uses") or []
        names = [u["card"]["name"] for u in uses if u.get("card")]
        if not names or len(names) > 6:
            continue
        if not legal and any(n in AG_BANNED for n in names):
            continue
        cmd_mask = 0
        for i, u in enumerate(uses):
            if u.get("mustBeCommander"):
                cmd_mask |= 1 << i
        req = [r["template"]["name"] for r in v.get("requires") or [] if r.get("template")]
        win_or_inf = [n for n in produces if KEEP.search(n)]
        combos.append([
            v.get("id"),
            [ix(cards, card_ix, n) for n in names],
            cmd_mask,
            [ix(feats, feat_ix, n) for n in win_or_inf[:4]],
            [ix(tpls, tpl_ix, n) for n in req[:3]],
            int(v.get("popularity") or 0),
            v.get("bracketTag") or "",
            int(v.get("manaValueNeeded") or 0),
        ])
        kept += 1

combos.sort(key=lambda c: -c[5])
doc = {"v": 1, "src": "Commander Spellbook (commanderspellbook.com)", "seen": seen, "n": kept,
       "cards": cards, "feats": feats, "tpls": tpls, "combos": combos}
with open(out, "w") as f:
    json.dump(doc, f, separators=(",", ":"))
print(f"variants read {seen}, combos kept {kept}, cards {len(cards)}, features {len(feats)}")
