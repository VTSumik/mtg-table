import pathlib
import sys

cargo = pathlib.Path("Cargo.toml")
src = cargo.read_text()
anchor = '[profile.server-release]\ninherits = "release"\n'
if src.count(anchor) != 1:
    sys.exit("server-timing: server-release profile not found exactly once (phase changed?)")
cargo.write_text(src.replace(anchor, anchor + "strip = false\n"))

path = pathlib.Path("crates/server-core/src/session.rs")
src = path.read_text()
mark = '"interaction applied"'
if src.count(mark) != 1:
    sys.exit("server-timing: interaction log line not found exactly once (phase changed?)")
cut = src.index(mark)
head, tail = src[:cut], src[cut:]

capture = "        let capture = TakebackLedger::capture(&self.state, None);\n"
if head.count(capture) != 1:
    sys.exit("server-timing: capture line not found exactly once (phase changed?)")
head = head.replace(
    capture,
    "        let nt_t0 = std::time::Instant::now();\n"
    + capture
    + "        let nt_capture_ms = nt_t0.elapsed().as_millis();\n",
)

submit = "        let applied = submit_interaction_with_rejection(&mut self.state, player, submission)\n"
if head.count(submit) != 1:
    sys.exit("server-timing: submit line not found exactly once (phase changed?)")
head = head.replace(submit, "        let nt_t1 = std::time::Instant::now();\n" + submit)

legal = (
    "        let (new_legal_actions, spell_costs, by_object) = engine_legal_actions_full(&self.state);\n"
    "        let auto_pass = auto_pass_recommended(&self.state, &new_legal_actions);\n"
    "        let post_state = self.state.clone();\n"
)
if legal not in tail:
    sys.exit("server-timing: legal-actions block not found (phase changed?)")
timed = (
    "        let nt_submit_ms = nt_t1.elapsed().as_millis();\n"
    "        let nt_t2 = std::time::Instant::now();\n"
    "        let (new_legal_actions, spell_costs, by_object) = engine_legal_actions_full(&self.state);\n"
    "        let nt_legal_ms = nt_t2.elapsed().as_millis();\n"
    "        let nt_t3 = std::time::Instant::now();\n"
    "        let auto_pass = auto_pass_recommended(&self.state, &new_legal_actions);\n"
    "        let nt_autopass_ms = nt_t3.elapsed().as_millis();\n"
    "        let nt_t4 = std::time::Instant::now();\n"
    "        let post_state = self.state.clone();\n"
    "        info!(\n"
    "            game = %self.game_code,\n"
    "            capture_ms = nt_capture_ms,\n"
    "            submit_ms = nt_submit_ms,\n"
    "            legal_ms = nt_legal_ms,\n"
    "            autopass_ms = nt_autopass_ms,\n"
    "            clone_ms = nt_t4.elapsed().as_millis(),\n"
    "            objects = self.state.objects.len(),\n"
    "            \"interaction timing\"\n"
    "        );\n"
)
tail = tail.replace(legal, timed, 1)
path.write_text(head + tail)
print("server-timing: applied")
