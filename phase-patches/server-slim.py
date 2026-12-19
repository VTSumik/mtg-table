import pathlib
import sys

path = pathlib.Path("crates/server-core/src/filter.rs")
src = path.read_text()

anchor = (
    "pub fn filter_state_for_player(state: &GameState, viewer: PlayerId) -> GameState {\n"
    "    filter_state_for_viewer(state, viewer)\n"
    "}\n"
)
if src.count(anchor) != 1:
    sys.exit("server-slim: insertion point not found exactly once (phase changed?)")

slim = (
    "pub fn filter_state_for_player(state: &GameState, viewer: PlayerId) -> GameState {\n"
    "    let mut filtered = filter_state_for_viewer(state, viewer);\n"
    "    filtered.objects.update_where(\n"
    "        |_, o| {\n"
    "            !o.base_abilities.is_empty()\n"
    "                || !o.base_trigger_definitions.is_empty()\n"
    "                || !o.base_replacement_definitions.is_empty()\n"
    "                || !o.base_static_definitions.is_empty()\n"
    "        },\n"
    "        |_, o| {\n"
    "            o.base_abilities = Default::default();\n"
    "            o.base_trigger_definitions = Default::default();\n"
    "            o.base_replacement_definitions = Default::default();\n"
    "            o.base_static_definitions = Default::default();\n"
    "        },\n"
    "    );\n"
    "    filtered\n"
    "}\n"
)
path.write_text(src.replace(anchor, slim, 1))
print("server-slim: applied")
