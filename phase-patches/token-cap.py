"""mtg-table patch: cap tokens at 250 per player on the battlefield."""
import pathlib
import sys

path = pathlib.Path("crates/engine/src/game/effects/token.rs")
src = path.read_text()

anchor = (
    "    if let Some(mut copy) = copy {\n"
    "        copy.blocking_attacker = spec.blocking_attacker_ref().or(copy.blocking_attacker);\n"
)
if src.count(anchor) != 1:
    sys.exit("token-cap: insertion point not found exactly once (phase changed?)")

cap = (
    "    // mtg-table patch (phase-patches/token-cap.py): at most 250 tokens per\n"
    "    // player on the battlefield; a batch creates what fits and drops the rest.\n"
    "    let final_count = {\n"
    "        let have = state\n"
    "            .battlefield\n"
    "            .iter()\n"
    "            .filter(|id| {\n"
    "                state\n"
    "                    .objects\n"
    "                    .get(*id)\n"
    "                    .map_or(false, |o| o.is_token && o.controller == owner)\n"
    "            })\n"
    "            .count();\n"
    "        let room = 250usize.saturating_sub(have);\n"
    "        if (final_count as usize) > room { room as u32 } else { final_count }\n"
    "    };\n"
    "\n"
)
path.write_text(src.replace(anchor, cap + anchor, 1))
print("token-cap: applied")
