import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-usage: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


pathlib.Path("crates/phase-server/src/nt_usage.rs").write_text('''use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::sync::Mutex;
use std::time::{Duration, Instant};

pub(crate) struct Lane {
    jobs: AtomicU64,
    wait_us: AtomicU64,
    wait_max: AtomicU64,
    run_us: AtomicU64,
    run_max: AtomicU64,
    bytes: AtomicU64,
}

impl Lane {
    const fn new() -> Self {
        Self {
            jobs: AtomicU64::new(0),
            wait_us: AtomicU64::new(0),
            wait_max: AtomicU64::new(0),
            run_us: AtomicU64::new(0),
            run_max: AtomicU64::new(0),
            bytes: AtomicU64::new(0),
        }
    }

    pub(crate) fn wait(&self, took: Duration) {
        let us = took.as_micros() as u64;
        self.wait_us.fetch_add(us, Relaxed);
        self.wait_max.fetch_max(us, Relaxed);
    }

    pub(crate) fn ran(&self, took: Duration) {
        let us = took.as_micros() as u64;
        self.jobs.fetch_add(1, Relaxed);
        self.run_us.fetch_add(us, Relaxed);
        self.run_max.fetch_max(us, Relaxed);
    }

    pub(crate) fn bytes(&self, n: usize) {
        self.bytes.fetch_add(n as u64, Relaxed);
    }

    fn take(&self) -> (serde_json::Value, u64) {
        let jobs = self.jobs.swap(0, Relaxed);
        let wait = self.wait_us.swap(0, Relaxed);
        let wait_max = self.wait_max.swap(0, Relaxed);
        let run = self.run_us.swap(0, Relaxed);
        let run_max = self.run_max.swap(0, Relaxed);
        let bytes = self.bytes.swap(0, Relaxed);
        let avg = |total: u64| if jobs == 0 { 0.0 } else { (total as f64 / jobs as f64 / 100.0).round() / 10.0 };
        (
            serde_json::json!({
                "jobs": jobs,
                "wait_ms": avg(wait),
                "wait_max_ms": wait_max / 1000,
                "run_ms": avg(run),
                "run_max_ms": run_max / 1000,
                "busy_s": (run as f64 / 100_000.0).round() / 10.0,
                "kb": bytes / 1024,
            }),
            run,
        )
    }
}

pub(crate) static PLAYERS: Lane = Lane::new();
pub(crate) static AI: Lane = Lane::new();
pub(crate) static SAVE: Lane = Lane::new();
pub(crate) static SAVE_WRITE: Lane = Lane::new();
pub(crate) static COPY_OUT: Lane = Lane::new();
pub(crate) static CPU_SLOTS: AtomicU64 = AtomicU64::new(0);
pub(crate) static AI_SLOTS: AtomicU64 = AtomicU64::new(0);
static SINCE: Mutex<Option<Instant>> = Mutex::new(None);

pub(crate) fn take(free_cpu: usize, free_ai: usize) -> serde_json::Value {
    let now = Instant::now();
    let window = {
        let mut since = SINCE.lock().unwrap();
        let window = since.map(|at| now.duration_since(at).as_secs_f64()).unwrap_or(0.0);
        *since = Some(now);
        window
    };
    let (players, p) = PLAYERS.take();
    let (ai, a) = AI.take();
    let (save, s) = SAVE.take();
    let (save_write, _) = SAVE_WRITE.take();
    let (copy_out, c) = COPY_OUT.take();
    let slots = CPU_SLOTS.load(Relaxed).max(1);
    let busy = if window > 0.0 {
        ((p + a + s) as f64 / 1_000_000.0 / (window * slots as f64) * 1000.0).round() / 10.0
    } else {
        0.0
    };
    let extra = if window > 0.0 { (c as f64 / 1_000_000.0 / window * 1000.0).round() / 10.0 } else { 0.0 };
    serde_json::json!({
        "window_s": window.round(),
        "cpu_slots": slots,
        "ai_slots": AI_SLOTS.load(Relaxed),
        "cpu_free_now": free_cpu,
        "ai_free_now": free_ai,
        "slots_busy_pct": busy,
        "copy_out_core_pct": extra,
        "players": players,
        "ai": ai,
        "save": save,
        "save_write": save_write,
        "copy_out": copy_out,
    })
}
''')

main = "crates/phase-server/src/main.rs"
edit(main, "mod metrics;\nmod persistence;\n", "mod metrics;\nmod nt_usage;\nmod persistence;\n", "mod list")

ex = "crates/phase-server/src/game_executor.rs"
edit(
    ex,
    """    pub(crate) fn new(parallelism: NonZeroUsize) -> Self {
        Self {""",
    """    pub(crate) fn nt_free(&self) -> (usize, usize) {
        (self.permits.available_permits(), self.ai_permits.available_permits())
    }

    pub(crate) async fn try_run_save<T, F>(&self, work: F) -> Result<T, tokio::task::JoinError>
    where
        T: Send + 'static,
        F: FnOnce() -> T + Send + 'static,
    {
        let asked = std::time::Instant::now();
        let permit = self.admit().await;
        crate::nt_usage::SAVE.wait(asked.elapsed());
        Self::run_admitted(permit, move || {
            let started = std::time::Instant::now();
            let result = work();
            crate::nt_usage::SAVE.ran(started.elapsed());
            result
        })
        .await
    }

    pub(crate) fn new(parallelism: NonZeroUsize) -> Self {
        let ai_slots = std::env::var("PHASE_AI_CPU_PERMITS")
            .ok()
            .and_then(|value| value.parse::<usize>().ok())
            .filter(|value| *value > 0)
            .unwrap_or_else(|| parallelism.get().saturating_sub(1).max(1));
        crate::nt_usage::CPU_SLOTS.store(parallelism.get() as u64, std::sync::atomic::Ordering::Relaxed);
        crate::nt_usage::AI_SLOTS.store(ai_slots as u64, std::sync::atomic::Ordering::Relaxed);
        Self {""",
    "new",
)
edit(
    ex,
    """    {
        Self::run_admitted(self.admit().await, work).await
    }
""",
    """    {
        let asked = std::time::Instant::now();
        let permit = self.admit().await;
        crate::nt_usage::PLAYERS.wait(asked.elapsed());
        Self::run_admitted(permit, move || {
            let started = std::time::Instant::now();
            let result = work();
            crate::nt_usage::PLAYERS.ran(started.elapsed());
            result
        })
        .await
    }
""",
    "try_run",
)
edit(
    ex,
    """    pub(crate) async fn run_ai_job<T, F>(&self, work: F) -> Result<T, tokio::task::JoinError>
    where
        T: Send + 'static,
        F: FnOnce() -> T + Send + 'static,
    {
        let ai = self""",
    """    pub(crate) async fn run_ai_job<T, F>(&self, work: F) -> Result<T, tokio::task::JoinError>
    where
        T: Send + 'static,
        F: FnOnce() -> T + Send + 'static,
    {
        let asked = std::time::Instant::now();
        let ai = self""",
    "run_ai_job asked",
)
edit(
    ex,
    """        let cpu = self.admit().await;
        Self::run_admitted(cpu, move || {
            let _ai = ai;
            work()
        })
        .await
    }""",
    """        let cpu = self.admit().await;
        crate::nt_usage::AI.wait(asked.elapsed());
        Self::run_admitted(cpu, move || {
            let _ai = ai;
            let started = std::time::Instant::now();
            let result = work();
            crate::nt_usage::AI.ran(started.elapsed());
            result
        })
        .await
    }""",
    "run_ai_job body",
)
edit(
    ex,
    """        F: FnOnce(&mut SessionJob<'_>) -> T + Send + 'static,
    {
        let ai = self
            .ai_permits""",
    """        F: FnOnce(&mut SessionJob<'_>) -> T + Send + 'static,
    {
        let asked = std::time::Instant::now();
        let ai = self
            .ai_permits""",
    "with_session_ai asked",
)
edit(
    ex,
    """        let cpu = self.admit().await;
        Self::run_admitted(cpu, move || {
            let _ai = ai;
            let result = work(&mut SessionJob {
                session: &mut session,
            });
            (session, result)
        })""",
    """        let cpu = self.admit().await;
        crate::nt_usage::AI.wait(asked.elapsed());
        Self::run_admitted(cpu, move || {
            let _ai = ai;
            let started = std::time::Instant::now();
            let result = work(&mut SessionJob {
                session: &mut session,
            });
            crate::nt_usage::AI.ran(started.elapsed());
            (session, result)
        })""",
    "with_session_ai body",
)

fp = "crates/phase-server/src/full_persistence.rs"
edit(
    fp,
    """    let prepared = executor
        .try_run(move || {""",
    """    let prepared = executor
        .try_run_save(move || {""",
    "save serialization",
)
edit(
    fp,
    """    if let Err(error) = tokio::task::spawn_blocking(move || {
        let _io = io;
        match db.save_prepared_full_session(&prepared) {""",
    """    if let Err(error) = tokio::task::spawn_blocking(move || {
        let _io = io;
        let started = std::time::Instant::now();
        let _timer = NtWriteTimer(started);
        match db.save_prepared_full_session(&prepared) {""",
    "save write",
)
edit(
    fp,
    "#[cfg(test)]\nmod tests {\n    use super::*;\n    use crate::persistence::SessionRetention;",
    """struct NtWriteTimer(std::time::Instant);

impl Drop for NtWriteTimer {
    fn drop(&mut self) {
        crate::nt_usage::SAVE_WRITE.ran(self.0.elapsed());
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::persistence::SessionRetention;""",
    "write timer",
)

edit(
    main,
    """    match tokio::task::spawn_blocking(move || db.nt_export(since, &after, limit)).await {
        Ok(Ok(value)) => axum::Json(value).into_response(),""",
    """    let started = std::time::Instant::now();
    match tokio::task::spawn_blocking(move || db.nt_export(since, &after, limit)).await {
        Ok(Ok(value)) => {
            crate::nt_usage::COPY_OUT.ran(started.elapsed());
            let packed: usize = value["rows"]
                .as_array()
                .map(|rows| rows.iter().filter_map(|row| row["gz"].as_str()).map(str::len).sum())
                .unwrap_or(0);
            crate::nt_usage::COPY_OUT.bytes(packed);
            axum::Json(value).into_response()
        }""",
    "copy out",
)
edit(
    main,
    """        .route("/__nt_flush", post(nt_flush))\n""",
    """        .route("/__nt_flush", post(nt_flush))\n        .route("/__nt_usage", get(nt_usage_report))\n""",
    "usage route",
)
edit(
    main,
    "async fn nt_flush(\n",
    """async fn nt_usage_report(
    axum::extract::State(app): axum::extract::State<AppState>,
    headers: axum::http::HeaderMap,
) -> axum::response::Response {
    use axum::response::IntoResponse as _;
    if !nt_key_ok(&headers) {
        return (axum::http::StatusCode::FORBIDDEN, "no").into_response();
    }
    let (free_cpu, free_ai) = app.context.game_executor.nt_free();
    let mut report = crate::nt_usage::take(free_cpu, free_ai);
    let snapshot = metrics::collect(&app).await;
    report["games"] = serde_json::json!(snapshot.games_active);
    report["games_with_players"] = serde_json::json!(snapshot.games_with_connected_humans);
    report["connections"] = serde_json::json!(snapshot.connections);
    axum::Json(report).into_response()
}

async fn nt_flush(
""",
    "usage handler",
)
print("server-usage: applied")
