import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-reconnect: {name} found {src.count(old)} times in {path}, expected {count} (server-clock.py must run first, or phase changed)")
    p.write_text(src.replace(old, new))


main = "crates/phase-server/src/main.rs"
edit(
    main,
    """fn nt_continues_without(session: &GameSession, gone: &[PlayerId]) -> bool {
    if !session.game_started || session.player_count <= 2 || gone.is_empty() {
        return false;
    }""",
    """fn nt_continues_without(session: &GameSession, gone: &[PlayerId]) -> bool {
    if !session.game_started || gone.is_empty() {
        return false;
    }""",
    "two-player drops concede",
)
edit(
    main,
    """    let (alive, humans) = nt_live_humans(session, gone);
    alive >= 2 && humans >= 1
}""",
    """    let (alive, humans) = nt_live_humans(session, gone);
    alive >= 1 && humans >= 1
}""",
    "a lone remaining player still wins",
)
edit(
    main,
    """            let actor = phase_ai::auto_play::eligible_ai_decision(&session.state, &humans).map(|(_, a)| a);
            let revision = session.state_revision;""",
    """            let actor = phase_ai::auto_play::eligible_ai_decision(&session.state, &humans).map(|(_, a)| a);
            let actor_away = actor.is_some_and(|a| {
                !session.connected.get(a.0 as usize).copied().unwrap_or(true)
            });
            let revision = session.state_revision;""",
    "actor away",
)
edit(
    main,
    """            if clock.busy {
                continue;
            }
            let elapsed = now.saturating_duration_since(clock.since).as_millis() as u64;""",
    """            if clock.busy {
                continue;
            }
            if actor_away {
                clock.since = now;
                clock.sent = None;
                continue;
            }
            let elapsed = now.saturating_duration_since(clock.since).as_millis() as u64;""",
    "pause while away",
)
edit(
    "crates/server-core/src/reconnect.rs",
    """        Self::new(Duration::from_secs(120))""",
    """        Self::new(Duration::from_secs(
            std::env::var("NT_RECONNECT_GRACE_S")
                .ok()
                .and_then(|value| value.parse::<u64>().ok())
                .filter(|seconds| (5..=900).contains(seconds))
                .unwrap_or(120),
        ))""",
    "grace from env",
)
print("server-reconnect: applied")
