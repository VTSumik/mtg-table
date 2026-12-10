import copy
import json
import sys

PATH = "client/public/card-data.json"


def entry(data, key):
    mark = json.dumps(key) + ":"
    start = data.find(mark)
    if start < 0:
        return None
    at = start + len(mark)
    obj, end = json.JSONDecoder().raw_decode(data, at)
    return obj, at, end


def balthor(card, cards):
    target = card["abilities"][0]["effect"]["target"]
    if target.get("type") != "Typed" or target.get("type_filters"):
        return False
    def side(color):
        return {"type": "Typed", "type_filters": ["Creature"], "controller": None,
                "properties": [{"type": "HasColor", "color": color}, {"type": "InZone", "zone": "Graveyard"}]}
    card["abilities"][0]["effect"]["target"] = {"type": "Or", "filters": [side("Black"), side("Red")]}
    return True


def hex_magic(card, cards):
    effect = card["abilities"][0]["effect"]
    if effect.get("type") != "ChangeZoneAll" or effect.get("target", {}).get("type") != "ParentTarget":
        return False
    effect["target"] = {"type": "Typed", "type_filters": ["Card"], "controller": "You",
                        "properties": [{"type": "InZone", "zone": "Hand"}]}
    return True


def repeated_reverberation(card, cards):
    triggers = card.get("triggers") or []
    if not triggers or not isinstance(triggers[0].get("mode"), dict) or "Unknown" not in triggers[0]["mode"]:
        return False
    model = cards("teach by example")
    if not model:
        return False
    ability = copy.deepcopy(model["abilities"][0])
    if ability["effect"].get("type") != "CreateDelayedTrigger":
        return False
    ability["effect"]["effect"]["repeat_for"] = {"type": "Fixed", "value": 2}
    card["abilities"] = [ability]
    card["triggers"] = []
    return True


FIXES = [
    ("balthor the defiled", balthor),
    ("hex magic", hex_magic),
    ("repeated reverberation", repeated_reverberation),
]

try:
    path = sys.argv[1] if len(sys.argv) > 1 else PATH
    with open(path, encoding="utf-8") as f:
        data = f.read()

    def cards(key):
        found = entry(data, key)
        return found[0] if found else None

    done = 0
    for key, fix in FIXES:
        try:
            found = entry(data, key)
            if not found:
                print("card-fixes: card not found", key)
                continue
            card, at, end = found
            if not fix(card, cards):
                print("card-fixes: already fixed or changed upstream", key)
                continue
            data = data[:at] + json.dumps(card, ensure_ascii=False, separators=(",", ":")) + data[end:]
            done += 1
        except Exception as e:
            print("card-fixes: skipped", key, e)
    if done:
        with open(path, "w", encoding="utf-8") as f:
            f.write(data)
    print("card-fixes: applied", done, "of", len(FIXES))
except Exception as e:
    print("card-fixes: skipped,", e)
