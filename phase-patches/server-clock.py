import pathlib
import sys


def edit(path, old, new, name):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != 1:
        sys.exit(f"server-clock: {name} not found exactly once in {path} (phase changed?)")
    p.write_text(src.replace(old, new))


edit(
    "crates/server-core/src/reconnect.rs",
    "    pub fn remove_game(&mut self, game_code: &str) {",
    """    pub fn expired_seats(&self, game_code: &str, as_of: Instant) -> Vec<PlayerId> {
        self.disconnected
            .values()
            .filter(|info| {
                info.game_code == game_code
                    && as_of.saturating_duration_since(info.disconnect_time) > info.grace_period
            })
            .map(|info| info.player_id)
            .collect()
    }

    pub fn forget_seat(&mut self, game_code: &str, player: PlayerId) {
        self.disconnected
            .remove(&format!("{}:{}", game_code, player.0));
    }

    pub fn remove_game(&mut self, game_code: &str) {""",
    "reconnect remove_game",
)

edit(
    "crates/server-core/src/protocol.rs",
    """    TimerUpdate {
        player: PlayerId,
        remaining_seconds: u32,
    },""",
    """    TimerUpdate {
        player: PlayerId,
        remaining_seconds: u32,
        #[serde(default)]
        bank: bool,
        #[serde(default)]
        timeouts: u8,
    },""",
    "TimerUpdate variant",
)

edit(
    "crates/server-core/src/protocol.rs",
    """        let msg = ServerMessage::TimerUpdate {
            player: PlayerId(0),
            remaining_seconds: 30,
        };""",
    """        let msg = ServerMessage::TimerUpdate {
            player: PlayerId(0),
            remaining_seconds: 30,
            bank: false,
            timeouts: 0,
        };""",
    "TimerUpdate test construction",
)

edit(
    "crates/server-core/src/protocol.rs",
    """            ServerMessage::TimerUpdate {
                player,
                remaining_seconds,
            } => {""",
    """            ServerMessage::TimerUpdate {
                player,
                remaining_seconds,
                ..
            } => {""",
    "TimerUpdate test match",
)

main = pathlib.Path("crates/phase-server/src/main.rs")
src = main.read_text()

start = src.find("async fn handle_full_game_submission(\n")
end = src.find("/// Runs the AI continuation of a human transition")
if start < 0 or end < 0 or end < start:
    sys.exit("server-clock: handle_full_game_submission not found (phase changed?)")
orig = src[start:end]

body_at = orig.find("    let publisher = if is_zero_count_debug_create {\n")
if body_at < 0:
    sys.exit("server-clock: publisher capture not found (phase changed?)")
body = orig[body_at:]


def cut(text, old, new, name):
    if text.count(old) != 1:
        sys.exit(f"server-clock: {name} not found exactly once in the submission body (phase changed?)")
    return text.replace(old, new)


body = cut(
    body,
    """            .await
            .with_completion(
                identity
                    .player_id
                    .expect("the authority gate proved this seat"),
                command_id,
            ),
        )""",
    """            .await,
        )""",
    "with_completion",
)
body = cut(
    body,
    """    let seat = identity
        .player_id
        .expect("the authority gate proved this seat");
""",
    "",
    "seat from identity",
)

seat_fn = """#[allow(clippy::too_many_arguments)]
async fn handle_server_seat_submission(
    seat: PlayerId,
    submission: GameSubmission,
    game_code: String,
    executor: &game_executor::GameExecutor,
    state: &SharedState,
    db: &SharedDb,
    draft_state: &SharedDraftState,
    lobby: &SharedLobby,
    tournament_hosting: &SharedTournamentHosting,
    connections: &SharedConnections,
    game_db: &SharedGameDb,
    game_spectators: &SharedGameSpectators,
) {
    let (clock_tx, _clock_rx) = crate::socket_mailbox::channel();
    let reply = clock_tx.for_completion(None);
    let kind = submission.kind();
    let is_zero_count_debug_create = false;
    let lock_start = Instant::now();
    let Ok(session) = lock_session(state, &game_code).await else {
        return;
    };
    if !session.game_started
        || session.full_runtime.is_none()
        || session.state.eliminated_players.contains(&seat)
        || matches!(
            &session.state.waiting_for,
            engine::types::game_state::WaitingFor::GameOver { .. }
        )
    {
        return;
    }
    let Some(player_token) = session
        .player_tokens
        .get(seat.0 as usize)
        .cloned()
        .filter(|token| !token.is_empty())
    else {
        return;
    };
""" + body

clock_fn = """
const NT_CLOCK_TICK: Duration = Duration::from_millis(250);
const NT_CLOCK_TIMEOUTS: u8 = 4;

fn nt_clock_bank_ms(per: u32) -> u64 {
    if let Some(ms) = std::env::var("NT_CLOCK_BANK_MS").ok().and_then(|v| v.parse::<u64>().ok()) {
        return ms;
    }
    let secs: u64 = if per <= 60 {
        180
    } else if per <= 120 {
        360
    } else {
        1200
    };
    secs * 1000
}

struct NtSeatClock {
    bank_ms: u64,
    timeouts: u8,
}

struct NtGameClock {
    per_ms: u64,
    seats: HashMap<u8, NtSeatClock>,
    key: Option<(u64, u8)>,
    since: Instant,
    sent: Option<(u8, u32, bool)>,
    busy: bool,
}

fn nt_live_humans(session: &GameSession, skip: &[PlayerId]) -> (usize, usize) {
    let mut alive = 0;
    let mut humans = 0;
    for i in 0..session.player_count {
        let p = PlayerId(i);
        if session.state.eliminated_players.contains(&p) || skip.contains(&p) {
            continue;
        }
        alive += 1;
        if !session.ai_seats.contains(&p) && session.connected.get(i as usize).copied().unwrap_or(false) {
            humans += 1;
        }
    }
    (alive, humans)
}

fn nt_continues_without(session: &GameSession, gone: &[PlayerId]) -> bool {
    if !session.game_started || session.player_count <= 2 || gone.is_empty() {
        return false;
    }
    if matches!(
        &session.state.waiting_for,
        engine::types::game_state::WaitingFor::GameOver { .. }
    ) {
        return false;
    }
    let (alive, humans) = nt_live_humans(session, gone);
    alive >= 2 && humans >= 1
}

fn nt_reaper_keeps(mgr: &SessionManager, expired: &ExpiredDisconnect) -> bool {
    let Some(handle) = expired.session.as_ref() else {
        return true;
    };
    let Ok(session) = handle.try_lock() else {
        return true;
    };
    let gone = mgr.reconnect.expired_seats(&expired.game_code, Instant::now());
    !nt_continues_without(&session, &gone)
}

fn nt_default_action(session: &GameSession, seat: PlayerId) -> Option<GameAction> {
    if matches!(
        &session.state.waiting_for,
        engine::types::game_state::WaitingFor::Priority { .. }
    ) {
        return Some(GameAction::PassPriority);
    }
    if matches!(
        &session.state.waiting_for,
        engine::types::game_state::WaitingFor::MulliganDecision { .. }
    ) {
        return Some(GameAction::MulliganDecision {
            choice: engine::types::actions::MulliganChoice::Keep,
        });
    }
    let config = phase_ai::config::create_config_for_players(
        phase_ai::config::AiDifficulty::Easy,
        phase_ai::config::Platform::Native,
        session.player_count,
    );
    let mut rng = rand::rng();
    phase_ai::search::choose_action(&session.state, seat, &config, &mut rng)
}

async fn nt_send_timer(connections: &SharedConnections, game_code: &str, message: ServerMessage) {
    let conns = connections.lock().await;
    if let Some(players) = conns.get(game_code) {
        for sender in players.values() {
            let _ = sender.send(message.clone());
        }
    }
}

#[allow(clippy::too_many_arguments)]
async fn run_game_clocks(
    state: SharedState,
    draft_state: SharedDraftState,
    connections: SharedConnections,
    lobby: SharedLobby,
    tournament_hosting: SharedTournamentHosting,
    game_db: SharedGameDb,
    game_spectators: SharedGameSpectators,
    db: SharedDb,
    executor: game_executor::GameExecutor,
) {
    let mut clocks: HashMap<String, NtGameClock> = HashMap::new();
    let mut ticker = tokio::time::interval(NT_CLOCK_TICK);
    ticker.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
    loop {
        ticker.tick().await;
        let now = Instant::now();
        let (handles, mut work) = {
            let mut mgr = state.lock().await;
            let codes: Vec<String> = mgr.game_codes().cloned().collect();
            let handles: Vec<_> = codes
                .iter()
                .filter_map(|code| mgr.session(code).map(|handle| (code.clone(), handle)))
                .collect();
            let mut work: Vec<(String, PlayerId, bool)> = Vec::new();
            for code in mgr.reconnect.check_expired() {
                let gone = mgr.reconnect.expired_seats(&code, now);
                let keep = match mgr.session(&code) {
                    Some(handle) => match handle.try_lock() {
                        Ok(session) => nt_continues_without(&session, &gone),
                        Err(_) => false,
                    },
                    None => false,
                };
                if !keep {
                    continue;
                }
                for seat in gone {
                    mgr.reconnect.forget_seat(&code, seat);
                    info!(game = %code, seat = seat.0, "seat conceded after its reconnect window; the game continues");
                    work.push((code.clone(), seat, true));
                }
            }
            (handles, work)
        };
        let mut live: HashSet<String> = HashSet::new();
        let mut sends: Vec<(String, ServerMessage)> = Vec::new();
        for (code, handle) in handles {
            let Ok(session) = handle.try_lock() else {
                if clocks.contains_key(&code) {
                    live.insert(code);
                }
                continue;
            };
            let Some(per) = session.timer_seconds.filter(|t| *t > 0) else {
                continue;
            };
            if !session.game_started
                || session.full_runtime.is_none()
                || matches!(
                    &session.state.waiting_for,
                    engine::types::game_state::WaitingFor::GameOver { .. }
                )
            {
                continue;
            }
            live.insert(code.clone());
            let humans: HashSet<PlayerId> = (0..session.player_count)
                .map(PlayerId)
                .filter(|p| !session.ai_seats.contains(p) && !session.state.eliminated_players.contains(p))
                .collect();
            let actor = phase_ai::auto_play::eligible_ai_decision(&session.state, &humans).map(|(_, a)| a);
            let revision = session.state_revision;
            let player_count = session.player_count;
            drop(session);
            let clock = clocks.entry(code.clone()).or_insert_with(|| NtGameClock {
                per_ms: u64::from(per) * 1000,
                seats: (0..player_count)
                    .map(|i| (i, NtSeatClock { bank_ms: nt_clock_bank_ms(per), timeouts: 0 }))
                    .collect(),
                key: None,
                since: now,
                sent: None,
                busy: false,
            });
            let key = actor.map(|a| (revision, a.0));
            if key != clock.key {
                if let Some((_, prev)) = clock.key {
                    if !clock.busy {
                        let used = now.saturating_duration_since(clock.since).as_millis() as u64;
                        if used > clock.per_ms {
                            if let Some(seat) = clock.seats.get_mut(&prev) {
                                seat.bank_ms = seat.bank_ms.saturating_sub(used - clock.per_ms);
                            }
                        }
                    }
                }
                clock.key = key;
                clock.since = now;
                clock.busy = false;
            }
            let Some((_, seat)) = clock.key else {
                continue;
            };
            if clock.busy {
                continue;
            }
            let elapsed = now.saturating_duration_since(clock.since).as_millis() as u64;
            let (bank_ms, timeouts) = clock
                .seats
                .get(&seat)
                .map(|s| (s.bank_ms, s.timeouts))
                .unwrap_or((0, 0));
            let (left, bank) = if elapsed < clock.per_ms {
                (clock.per_ms - elapsed, false)
            } else {
                (bank_ms.saturating_sub(elapsed - clock.per_ms), true)
            };
            let secs = left.div_ceil(1000).min(u64::from(u32::MAX)) as u32;
            if clock.sent != Some((seat, secs, bank)) {
                clock.sent = Some((seat, secs, bank));
                sends.push((
                    code.clone(),
                    ServerMessage::TimerUpdate {
                        player: PlayerId(seat),
                        remaining_seconds: secs,
                        bank,
                        timeouts,
                    },
                ));
            }
            if bank && left == 0 {
                let count = clock.seats.get_mut(&seat).map(|s| {
                    s.bank_ms = 0;
                    s.timeouts = s.timeouts.saturating_add(1);
                    s.timeouts
                });
                clock.busy = true;
                let concede = count.unwrap_or(0) >= NT_CLOCK_TIMEOUTS;
                info!(game = %code, seat, timeouts = count.unwrap_or(0), concede, "turn timer ran out");
                work.push((code.clone(), PlayerId(seat), concede));
            }
        }
        clocks.retain(|code, _| live.contains(code));
        for (code, message) in sends {
            nt_send_timer(&connections, &code, message).await;
        }
        for (code, seat, concede) in work {
            let submission = if concede {
                GameSubmission::Action(GameAction::Concede { player_id: seat })
            } else {
                let handle = {
                    let mgr = state.lock().await;
                    mgr.session(&code)
                };
                let Some(handle) = handle else {
                    continue;
                };
                let action = {
                    let session = handle.lock().await;
                    nt_default_action(&session, seat)
                };
                match action {
                    Some(action) => GameSubmission::Action(action),
                    None => continue,
                }
            };
            handle_server_seat_submission(
                seat,
                submission,
                code,
                &executor,
                &state,
                &db,
                &draft_state,
                &lobby,
                &tournament_hosting,
                &connections,
                &game_db,
                &game_spectators,
            )
            .await;
        }
    }
}

"""

src = src[:end] + seat_fn + clock_fn + src[end:]

reap_old = """        let expired = {
            let mgr = bg_state.lock().await;
            observe_expired_disconnects(&mgr)
        };"""
reap_new = """        let expired = {
            let mgr = bg_state.lock().await;
            observe_expired_disconnects(&mgr)
                .into_iter()
                .filter(|expired| nt_reaper_keeps(&mgr, expired))
                .collect::<Vec<_>>()
        };"""
if src.count(reap_old) != 1:
    sys.exit("server-clock: reaper expiry read not found exactly once (phase changed?)")
src = src.replace(reap_old, reap_new)

spawn_old = """    // Spawn the existing background maintenance worker. It owns persisted
    // session cleanup on its normal 10s cadence, before it takes any locks.
    tokio::spawn(run_background_reaper("""
spawn_new = """    if mode == ServerMode::Full {
        tokio::spawn(run_game_clocks(
            state.clone(),
            draft_sessions.clone(),
            connections.clone(),
            lobby.clone(),
            tournament_hosting.clone(),
            game_db.clone(),
            game_spectators.clone(),
            db.clone(),
            server_context.game_executor.clone(),
        ));
    }

    // Spawn the existing background maintenance worker. It owns persisted
    // session cleanup on its normal 10s cadence, before it takes any locks.
    tokio::spawn(run_background_reaper("""
if src.count(spawn_old) != 1:
    sys.exit("server-clock: background worker spawn not found exactly once (phase changed?)")
src = src.replace(spawn_old, spawn_new)

main.write_text(src)
print("server-clock: applied")
