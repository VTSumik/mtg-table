import pathlib
import sys

gs = pathlib.Path("crates/engine/src/types/game_state.rs")
src = gs.read_text()
decl = "    #[serde(default)]\n    pub(crate) next_extra_turn_id: u64,\n"
init = "            next_extra_turn_id: 1,\n"
skip = "next_extra_turn_id: _,\n"
if src.count(decl) != 1 or src.count(init) != 1 or src.count(skip) != 2:
    sys.exit("noctem-tax: game state anchors not found (phase changed?)")
src = src.replace(decl, decl + "    #[serde(default)]\n    pub noctem_walker_tax: bool,\n", 1)
src = src.replace(init, init + "            noctem_walker_tax: false,\n", 1)
out, rest = "", src
for _ in range(2):
    i = rest.index(skip)
    line_start = rest.rindex("\n", 0, i) + 1
    indent = rest[line_start:i]
    out += rest[:i + len(skip)] + indent + "noctem_walker_tax: _,\n"
    rest = rest[i + len(skip):]
gs.write_text(out + rest)

cm = pathlib.Path("crates/engine/src/game/commander.rs")
src = cm.read_text()
old = (
    "        .commander_cast_count\n"
    "        .get(&commander_id)\n"
    "        .copied()\n"
    "        .unwrap_or(0)\n"
    "        * 2\n"
    "}\n"
)
if src.count(old) != 1:
    sys.exit("noctem-tax: commander_tax not found (phase changed?)")
new = (
    "        .commander_cast_count\n"
    "        .get(&commander_id)\n"
    "        .copied()\n"
    "        .unwrap_or(0)\n"
    "        * noctem_tax_step(state, commander_id)\n"
    "}\n"
    "\n"
    "fn noctem_tax_step(state: &GameState, commander_id: ObjectId) -> u32 {\n"
    "    use crate::types::card_type::CoreType;\n"
    "    let walker = state.noctem_walker_tax\n"
    "        && state.objects.get(&commander_id).is_some_and(|o| {\n"
    "            o.card_types.core_types.contains(&CoreType::Planeswalker)\n"
    "                && !o.card_types.core_types.contains(&CoreType::Creature)\n"
    "        });\n"
    "    if walker { 1 } else { 2 }\n"
    "}\n"
)
cm.write_text(src.replace(old, new, 1))

fl = pathlib.Path("crates/engine/src/game/filter.rs")
src = fl.read_text()
anchor = (
    "                    ControllerRef::Opponent if caster == source_controller => return false,\n"
    "                    ControllerRef::ScopedPlayer => return false,\n"
)
if src.count(anchor) != 1:
    sys.exit("noctem-tax: spell controller anchor not found (phase changed?)")
add = (
    "                    ControllerRef::Opponent if caster == source_controller => return false,\n"
    "                    ControllerRef::ActivePlayer\n"
    "                        if context.map_or(true, |c| c.state.active_player != caster) =>\n"
    "                    {\n"
    "                        return false\n"
    "                    }\n"
    "                    ControllerRef::ScopedPlayer => return false,\n"
)
fl.write_text(src.replace(anchor, add, 1))
print("noctem-tax: applied")
