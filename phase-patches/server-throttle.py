import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-throttle: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


ex = "crates/phase-server/src/game_executor.rs"
edit(ex, "    permits: Arc<Semaphore>,\n    persistence_io", "    permits: Arc<Semaphore>,\n    ai_permits: Arc<Semaphore>,\n    persistence_io", "field")
edit(
    ex,
    "            permits: Arc::new(Semaphore::new(parallelism.get())),\n",
    """            permits: Arc::new(Semaphore::new(parallelism.get())),
            ai_permits: Arc::new(Semaphore::new(
                std::env::var("PHASE_AI_CPU_PERMITS")
                    .ok()
                    .and_then(|value| value.parse::<usize>().ok())
                    .filter(|value| *value > 0)
                    .unwrap_or_else(|| parallelism.get().saturating_sub(1).max(1)),
            )),
""",
    "constructor",
)
edit(
    ex,
    "    pub(crate) async fn with_session<T, F>(\n",
    """    pub(crate) async fn with_session_ai<T, F>(
        &self,
        mut session: OwnedMutexGuard<GameSession>,
        work: F,
    ) -> (OwnedMutexGuard<GameSession>, T)
    where
        T: Send + 'static,
        F: FnOnce(&mut SessionJob<'_>) -> T + Send + 'static,
    {
        let ai = self
            .ai_permits
            .clone()
            .acquire_owned()
            .await
            .expect("AI CPU admission is never closed");
        let cpu = self.admit().await;
        Self::run_admitted(cpu, move || {
            let _ai = ai;
            let result = work(&mut SessionJob {
                session: &mut session,
            });
            (session, result)
        })
        .await
        .expect("game CPU worker panicked")
    }

    pub(crate) async fn with_session<T, F>(
""",
    "with_session_ai",
)
edit(
    ex,
    """            let (lease, step) = self
                .with_session(session, move |session| {
                    #[cfg(test)]""",
    """            let (lease, step) = self
                .with_session_ai(session, move |session| {
                    #[cfg(test)]""",
    "continue_ai",
)
edit(
    ex,
    """            let (lease, (step, back, count)) = self
                .with_session(session, move |session| {
                    let mut step = session.advance_ai_run(cursor);""",
    """            let (lease, (step, back, count)) = self
                .with_session_ai(session, move |session| {
                    let mut step = session.advance_ai_run(cursor);""",
    "continue_ai_streaming",
)
edit(
    ex,
    "    pub(crate) async fn with_session_ai<T, F>(\n",
    """    pub(crate) async fn run_ai_job<T, F>(&self, work: F) -> Result<T, tokio::task::JoinError>
    where
        T: Send + 'static,
        F: FnOnce() -> T + Send + 'static,
    {
        let ai = self
            .ai_permits
            .clone()
            .acquire_owned()
            .await
            .expect("AI CPU admission is never closed");
        let cpu = self.admit().await;
        Self::run_admitted(cpu, move || {
            let _ai = ai;
            work()
        })
        .await
    }

    pub(crate) async fn with_session_ai<T, F>(
""",
    "run_ai_job",
)

main = "crates/phase-server/src/main.rs"
edit(
    main,
    "                    let action = tokio::task::spawn_blocking(move || {\n                        let config = phase_ai::config::create_config_for_players(",
    "                    let action = context.game_executor.run_ai_job(move || {\n                        let config = phase_ai::config::create_config_for_players(",
    "suggestion job",
)
print("server-throttle: applied")
