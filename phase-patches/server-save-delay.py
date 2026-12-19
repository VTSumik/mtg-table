import pathlib
import sys

path = pathlib.Path("crates/phase-server/src/full_persistence.rs")
src = path.read_text()

start = src.find("async fn run(")
if start < 0:
    sys.exit("server-save-delay: save worker not found (phase changed?)")
anchor = "        let Some(db) = db.upgrade() else { return };\n"
at = src.find(anchor, start)
if at < 0 or src.find("async fn ", start + 10) < at:
    sys.exit("server-save-delay: insertion point not found in the save worker (phase changed?)")

delay = (
    "        let nt_delay = std::env::var(\"PHASE_FULL_SAVE_DELAY_SECS\")\n"
    "            .ok()\n"
    "            .and_then(|value| value.parse::<u64>().ok())\n"
    "            .unwrap_or(120);\n"
    "        if nt_delay > 0 {\n"
    "            tokio::select! {\n"
    "                biased;\n"
    "                _ = cancelled(receiver.clone()) => return,\n"
    "                _ = tokio::time::sleep(std::time::Duration::from_secs(nt_delay)) => {}\n"
    "            }\n"
    "        }\n"
)
path.write_text(src[:at] + delay + src[at:])
print("server-save-delay: applied")
