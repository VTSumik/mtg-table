#!/usr/bin/env python3
"""mtg-table patch: cap tokens at 250 per player on the battlefield.

MTG Arena and Magic Online both cap tokens (Arena at 250 per player) so that
runaway token loops can't grind a game to a halt. Unlike Arena -- which creates
NONE of a batch that would go over -- this creates as many as fit and drops only
the excess.

The cap sits in phase's single point where tokens come into existence
(apply_create_token_batch in effects/token.rs), so it covers every source:
ordinary tokens, token copies, replacement effects like Doubling Season, and
loop shortcuts. Run from the phase checkout by the build Action; exits non-zero
if phase's code no longer matches, so the Action falls back to plain phase.
"""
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
