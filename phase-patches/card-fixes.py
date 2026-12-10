import sys

PATH = "client/public/card-data.json"
FIXES = [
    (
        '"balthor the defiled":{',
        '"target":{"type":"Typed","type_filters":[],"controller":null,"properties":[{"type":"HasColor","color":"Black"},{"type":"InZone","zone":"Graveyard"}]}',
        '"target":{"type":"Or","filters":[{"type":"Typed","type_filters":["Creature"],"controller":null,"properties":[{"type":"HasColor","color":"Black"},{"type":"InZone","zone":"Graveyard"}]},{"type":"Typed","type_filters":["Creature"],"controller":null,"properties":[{"type":"HasColor","color":"Red"},{"type":"InZone","zone":"Graveyard"}]}]}',
    ),
]

try:
    path = sys.argv[1] if len(sys.argv) > 1 else PATH
    with open(path, encoding="utf-8") as f:
        data = f.read()
    done = 0
    for key, old, new in FIXES:
        start = data.find(key)
        if start < 0:
            print("card-fixes: card not found", key)
            continue
        at = data.find(old, start, start + 6000)
        if at < 0:
            print("card-fixes: already fixed or changed upstream", key)
            continue
        data = data[:at] + new + data[at + len(old):]
        done += 1
    if done:
        with open(path, "w", encoding="utf-8") as f:
            f.write(data)
    print("card-fixes: applied", done, "of", len(FIXES))
except Exception as e:
    print("card-fixes: skipped,", e)
