import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-watch: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


usage = "crates/phase-server/src/nt_usage.rs"
p = pathlib.Path(usage)
if not p.exists():
    sys.exit("server-watch: nt_usage.rs is missing (server-usage.py must run first)")
p.write_text(p.read_text() + '''
pub(crate) struct Before {
    code: String,
    turn: u32,
    phase: String,
    stack: usize,
    permanents: usize,
    players: usize,
    waiting: engine::types::game_state::WaitingFor,
}

impl Before {
    pub(crate) fn of(session: &server_core::session::GameSession) -> Self {
        Self {
            code: session.game_code.clone(),
            turn: session.state.turn_number,
            phase: format!("{:?}", session.state.phase),
            stack: session.state.stack.len(),
            permanents: session.state.battlefield.len(),
            players: session.state.players.len(),
            waiting: session.state.waiting_for.clone(),
        }
    }
}

pub(crate) fn slow_ms() -> u128 {
    static AT: std::sync::OnceLock<u128> = std::sync::OnceLock::new();
    *AT.get_or_init(|| std::env::var("PHASE_NT_SLOW_MS").ok().and_then(|v| v.parse().ok()).unwrap_or(2000))
}

static SLOW: Mutex<Vec<serde_json::Value>> = Mutex::new(Vec::new());
static SLOWEST: Mutex<Option<(u64, serde_json::Value)>> = Mutex::new(None);

fn cut(text: String, n: usize) -> String {
    if text.chars().count() <= n {
        text
    } else {
        text.chars().take(n).collect::<String>() + "…"
    }
}

pub(crate) fn slow(took: Duration, before: Before, session: &server_core::session::GameSession) {
    let ms = took.as_millis() as u64;
    let entry = serde_json::json!({
        "ms": ms,
        "game": before.code,
        "turn": before.turn,
        "phase": before.phase,
        "players": before.players,
        "stack": before.stack,
        "permanents": before.permanents,
        "waiting": cut(format!("{:?}", before.waiting), 900),
        "after": cut(format!("{:?}", session.state.waiting_for), 300),
    });
    tracing::warn!(ms, game = %session.game_code, "slow AI decision");
    {
        let mut slow = SLOW.lock().unwrap();
        slow.push(entry.clone());
        slow.sort_by_key(|e| std::cmp::Reverse(e["ms"].as_u64().unwrap_or(0)));
        slow.truncate(8);
    }
    let worse = SLOWEST.lock().unwrap().as_ref().map(|(at, _)| ms > *at).unwrap_or(true);
    if worse {
        use std::io::Write;
        let text = serde_json::to_string(&session.state).unwrap_or_default();
        let mut encoder = flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::fast());
        let _ = encoder.write_all(text.as_bytes());
        let packed = encoder.finish().unwrap_or_default();
        let mut keep = entry;
        keep["state_after_gz"] = serde_json::json!(crate::persistence::nt_b64(&packed));
        *SLOWEST.lock().unwrap() = Some((ms, keep));
    }
}

pub(crate) fn take_slow() -> serde_json::Value {
    serde_json::json!(std::mem::take(&mut *SLOW.lock().unwrap()))
}

pub(crate) fn slowest() -> serde_json::Value {
    SLOWEST.lock().unwrap().as_ref().map(|(_, v)| v.clone()).unwrap_or(serde_json::Value::Null)
}
''')

edit("crates/phase-server/src/persistence.rs", "fn nt_b64(bytes: &[u8]) -> String {", "pub(crate) fn nt_b64(bytes: &[u8]) -> String {", "b64 visibility")

ex = "crates/phase-server/src/game_executor.rs"
edit(
    ex,
    """        Self::run_admitted(cpu, move || {
            let _ai = ai;
            let started = std::time::Instant::now();
            let result = work(&mut SessionJob {
                session: &mut session,
            });
            crate::nt_usage::AI.ran(started.elapsed());
            (session, result)
        })""",
    """        Self::run_admitted(cpu, move || {
            let _ai = ai;
            let before = crate::nt_usage::Before::of(&session);
            let started = std::time::Instant::now();
            let result = work(&mut SessionJob {
                session: &mut session,
            });
            let took = started.elapsed();
            crate::nt_usage::AI.ran(took);
            if took.as_millis() >= crate::nt_usage::slow_ms() {
                crate::nt_usage::slow(took, before, &session);
            }
            (session, result)
        })""",
    "slow capture",
)

main = "crates/phase-server/src/main.rs"
edit(
    main,
    """    report["connections"] = serde_json::json!(snapshot.connections);""",
    """    report["connections"] = serde_json::json!(snapshot.connections);
    report["slow_ai"] = crate::nt_usage::take_slow();""",
    "usage slow list",
)
edit(
    main,
    """        .route("/__nt_usage", get(nt_usage_report))\n""",
    """        .route("/__nt_usage", get(nt_usage_report))\n        .route("/__nt_slow", get(nt_slow_report))\n""",
    "slow route",
)
edit(
    main,
    "async fn nt_usage_report(\n",
    """async fn nt_slow_report(headers: axum::http::HeaderMap) -> axum::response::Response {
    use axum::response::IntoResponse as _;
    if !nt_key_ok(&headers) {
        return (axum::http::StatusCode::FORBIDDEN, "no").into_response();
    }
    axum::Json(crate::nt_usage::slowest()).into_response()
}

async fn nt_usage_report(
""",
    "slow handler",
)
print("server-watch: applied")
