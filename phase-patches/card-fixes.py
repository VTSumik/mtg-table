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


def intuition(card, cards):
    eff = card["abilities"][0]
    sub = eff.get("sub_ability") or {}
    if (sub.get("effect") or {}).get("type") != "ChangeZone" or (sub.get("effect") or {}).get("destination") != "Hand":
        return False
    model = cards("gifts ungiven")
    if not model:
        return False
    ab = copy.deepcopy(model["abilities"][0])
    search = ab["effect"]
    if search.get("type") != "SearchLibrary":
        return False
    search["count"] = {"type": "Fixed", "value": 3}
    search.pop("selection_constraint", None)
    choose = ab["sub_ability"]
    if choose["effect"].get("type") != "ChooseFromZone" or choose["effect"].get("chooser") != "Opponent":
        return False
    choose["effect"]["count"] = 1
    first = choose["sub_ability"]
    second = first["sub_ability"]
    if first["effect"].get("destination") != "Graveyard" or second["effect"].get("destination") != "Hand":
        return False
    first["effect"]["destination"] = "Hand"
    second["effect"]["destination"] = "Graveyard"
    ab["description"] = eff.get("description")
    card["abilities"] = [ab]
    return True


def nadu(card, cards):
    statics = card.get("static_abilities") or []
    try:
        trig = statics[0]["modifications"][0]["trigger"]
        branch = trig["execute"]["sub_ability"]
    except (IndexError, KeyError, TypeError):
        return False
    if trig.get("constraint") is not None:
        return False
    for b in (branch, branch.get("else_ability") or {}):
        sub = b.get("sub_ability")
        if sub and (sub.get("effect") or {}).get("type") == "Unimplemented":
            b["sub_ability"] = None
    trig["constraint"] = {"type": "MaxTimesPerTurn", "max": 2}
    return True


def erayo(card, cards):
    triggers = card.get("triggers") or []
    if not triggers or not isinstance(triggers[0].get("mode"), dict) or "Unknown" not in triggers[0]["mode"]:
        return False
    triggers[0]["mode"] = "SpellCast"
    triggers[0]["condition"] = {"type": "QuantityComparison",
                                "lhs": {"type": "Ref", "qty": {"type": "SpellsCast", "scope": "All"}},
                                "comparator": "EQ", "rhs": {"type": "Fixed", "value": 4}}
    return True


def defense_grid(card, cards):
    statics = card.get("static_abilities") or []
    if len(statics) != 1 or "ModifyCost" not in (statics[0].get("mode") or {}):
        return False
    if statics[0]["mode"]["ModifyCost"].get("spell_filter") is not None or statics[0].get("condition") is not None:
        return False
    def rule(cond, flt):
        s = copy.deepcopy(statics[0])
        s["mode"]["ModifyCost"]["spell_filter"] = flt
        s["condition"] = cond
        return s
    def who(c):
        return {"type": "Typed", "type_filters": ["Card"], "controller": c, "properties": []}
    off = {"type": "Not", "condition": {"type": "DuringYourTurn"}}
    card["static_abilities"] = [
        rule({"type": "DuringYourTurn"}, who("Opponent")),
        rule(off, who("You")),
        rule(off, {"type": "And", "filters": [who("Opponent"), {"type": "Not", "filter": who("ActivePlayer")}]}),
    ]
    return True


def leonardo(card, cards):
    abilities = card.get("abilities") or []
    if len(abilities) < 2:
        return False
    disc = abilities[1].get("sub_ability") or {}
    ex = disc.get("sub_ability") or {}
    tok = ex.get("sub_ability") or {}
    if (disc.get("effect") or {}).get("type") != "Discard" or (ex.get("effect") or {}).get("type") != "ChangeZone" \
            or (tok.get("effect") or {}).get("type") != "CopyTokenOf":
        return False
    if (ex.get("effect") or {}).get("target", {}).get("type") == "TrackedSetFiltered":
        return False
    def art(zone):
        return {"type": "TrackedSetFiltered", "id": 0,
                "filter": {"type": "Typed", "type_filters": ["Artifact"], "controller": None,
                           "properties": [{"type": "InZone", "zone": zone}]}}
    ex["effect"]["target"] = art("Graveyard")
    ex["condition"] = {"type": "DiscardedCardMatchesFilter",
                       "filter": {"type": "Typed", "type_filters": ["Artifact"], "controller": None, "properties": []}}
    ex.pop("target_choice_timing", None)
    tok["effect"]["target"] = art("Exile")
    tok["condition"] = None
    return True


FIXES = [
    ("balthor the defiled", balthor),
    ("hex magic", hex_magic),
    ("repeated reverberation", repeated_reverberation),
    ("intuition", intuition),
    ("nadu, winged wisdom", nadu),
    ("erayo, soratami ascendant", erayo),
    ("defense grid", defense_grid),
    ("leonardo da vinci", leonardo),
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
