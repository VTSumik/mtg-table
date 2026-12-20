import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"noctem-server: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


proto = "crates/server-core/src/protocol.rs"
edit(
    proto,
    "    CancelTakeback,\n",
    "    CancelTakeback,\n    Noctem(NoctemRequest),\n",
    "client CancelTakeback",
)
edit(
    proto,
    "#[allow(clippy::large_enum_variant)]\n#[derive(Debug, Clone, Serialize, Deserialize)]\n#[serde(tag = \"type\", content = \"data\")]\npub enum ClientMessage {\n",
    """#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind")]
pub enum NoctemRequest {
    Suggest {
        #[serde(default)]
        level: Option<String>,
    },
    Rules {
        walker_tax: bool,
    },
}

#[allow(clippy::large_enum_variant)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "data")]
pub enum ClientMessage {
""",
    "ClientMessage header",
)
edit(
    proto,
    "    ActionRejected {\n        rejection: ActionRejection,\n    },\n",
    "    NoctemSuggestion {\n        action: Option<GameAction>,\n    },\n    ActionRejected {\n        rejection: ActionRejection,\n    },\n",
    "ActionRejected",
)

guard = "crates/server-core/src/client_message_wire_guard.rs"
edit(
    guard,
    "        | ClientMessage::CancelTakeback => Ok(()),\n",
    "        | ClientMessage::CancelTakeback\n        | ClientMessage::Noctem(_) => Ok(()),\n",
    "guard CancelTakeback Ok",
    count=2,
)
edit(
    guard,
    "        | ClientMessage::CancelTakeback\n",
    "        | ClientMessage::CancelTakeback\n        | ClientMessage::Noctem(_)\n",
    "guard CancelTakeback list",
    count=3,
)
src = pathlib.Path(guard).read_text()
src = src.replace(
    "        | ClientMessage::Noctem(_)\n        | ClientMessage::Noctem(_) => Ok(()),\n",
    "        | ClientMessage::Noctem(_) => Ok(()),\n",
)
pathlib.Path(guard).write_text(src)

main = "crates/phase-server/src/main.rs"
edit(
    main,
    "        | ClientMessage::CancelTakeback => match mode {\n",
    "        | ClientMessage::CancelTakeback\n        | ClientMessage::Noctem(_) => match mode {\n",
    "reject_if_disabled",
)
edit(
    main,
    "        | ClientMessage::CancelTakeback\n",
    "        | ClientMessage::CancelTakeback\n        | ClientMessage::Noctem(_)\n",
    "main CancelTakeback lists",
    count=3,
)
src = pathlib.Path(main).read_text()
src = src.replace(
    "        | ClientMessage::Noctem(_)\n        | ClientMessage::Noctem(_) => match mode {\n",
    "        | ClientMessage::Noctem(_) => match mode {\n",
)
pathlib.Path(main).write_text(src)
edit(
    main,
    "        ClientMessage::RequestTakeback(target) => {\n",
    """        ClientMessage::Noctem(request) => {
            let (game_code, player_id) = match (&identity.game_code, identity.player_id) {
                (Some(c), Some(p)) => (c.clone(), p),
                _ => {
                    let _ = socket.enqueue_reply(ServerMessage::RequestRejected {
                        reason: "Not in a game".to_string(),
                    });
                    return;
                }
            };
            let session = lock_session(state, &game_code).await.ok();
            let current = match session.as_deref() {
                Some(session) => {
                    full_socket_is_current_while_state_locked(session, connections, identity, tx)
                        .await
                }
                None => false,
            };
            if !current {
                drop(session);
                let msg = ServerMessage::error(FULL_SOCKET_AUTHORITY_REJECTION.to_string());
                let _ = socket.enqueue_reply(msg);
                return;
            }
            let guard = session.expect("the gate above proved the session is present");
            let (guard, outcome) = context
                .game_executor
                .with_session(guard, move |session| match request {
                    server_core::protocol::NoctemRequest::Rules { walker_tax } => {
                        if session.ranked {
                            return Err("House rules are off in ranked games".to_string());
                        }
                        if player_id != PlayerId(0) {
                            return Err("Only the host sets house rules".to_string());
                        }
                        if session.state.turn_number > 1 {
                            return Err("House rules are set before the game starts".to_string());
                        }
                        session.state.noctem_walker_tax = walker_tax;
                        Ok(None)
                    }
                    server_core::protocol::NoctemRequest::Suggest { level } => {
                        if session.ranked {
                            return Err("Engine suggestions are off in ranked games".to_string());
                        }
                        let me: HashSet<PlayerId> = [player_id].into_iter().collect();
                        if phase_ai::auto_play::eligible_ai_decision(&session.state, &me).is_none() {
                            return Err("It isn't your decision right now".to_string());
                        }
                        Ok(Some((session.state.clone(), session.player_count, level)))
                    }
                })
                .await;
            drop(guard);
            match outcome {
                Err(reason) => {
                    let _ = socket.enqueue_reply(ServerMessage::RequestRejected { reason });
                }
                Ok(None) => {}
                Ok(Some((game, players, level))) => {
                    static NT_SUGGESTING: std::sync::atomic::AtomicUsize =
                        std::sync::atomic::AtomicUsize::new(0);
                    if NT_SUGGESTING.fetch_add(1, std::sync::atomic::Ordering::SeqCst) >= 4 {
                        NT_SUGGESTING.fetch_sub(1, std::sync::atomic::Ordering::SeqCst);
                        let _ = socket.enqueue_reply(ServerMessage::RequestRejected {
                            reason: "The engine is busy. Try again in a moment".to_string(),
                        });
                        return;
                    }
                    let difficulty = match level.as_deref() {
                        Some("VeryEasy") => phase_ai::config::AiDifficulty::VeryEasy,
                        Some("Easy") => phase_ai::config::AiDifficulty::Easy,
                        Some("Hard") | Some("VeryHard") | Some("CEDH") => {
                            phase_ai::config::AiDifficulty::Hard
                        }
                        _ => phase_ai::config::AiDifficulty::Medium,
                    };
                    let action = tokio::task::spawn_blocking(move || {
                        let config = phase_ai::config::create_config_for_players(
                            difficulty,
                            phase_ai::config::Platform::Native,
                            players,
                        );
                        let mut rng = rand::rng();
                        phase_ai::search::choose_action(&game, player_id, &config, &mut rng)
                    })
                    .await
                    .ok()
                    .flatten();
                    NT_SUGGESTING.fetch_sub(1, std::sync::atomic::Ordering::SeqCst);
                    let _ = socket.enqueue_reply(ServerMessage::NoctemSuggestion { action });
                }
            }
        }
        ClientMessage::RequestTakeback(target) => {
""",
    "RequestTakeback handler",
)

for path, old in (
    ("crates/phase-server/src/socket_io.rs", "        | ServerMessage::TakebackResolved { .. }\n"),
    ("crates/phase-server/src/socket_mailbox.rs", "            | ServerMessage::TakebackResolved { .. }\n"),
):
    indent = old[: old.index("|")]
    edit(path, old, old + indent + "| ServerMessage::NoctemSuggestion { .. }\n", "reply list " + path)

edit(
    "crates/server-core/src/session.rs",
    "        let match_config = self.state.match_config;\n        self.state = GameState::new(format_config, player_count, rand::rng().random());\n",
    "        let match_config = self.state.match_config;\n        let noctem_walker_tax = self.state.noctem_walker_tax;\n        self.state = GameState::new(format_config, player_count, rand::rng().random());\n        self.state.noctem_walker_tax = noctem_walker_tax;\n",
    "pregame rebuild",
)

cfg = pathlib.Path("crates/phase-ai/src/config.rs")
src = cfg.read_text()
out = []
fair = {"AiDifficulty::Medium", "AiDifficulty::Hard", "AiDifficulty::VeryHard", "AiDifficulty::CEDH"}
current = None
changed = 0
for line in src.split("\n"):
    s = line.strip()
    for d in ("AiDifficulty::VeryEasy", "AiDifficulty::Easy", "AiDifficulty::Medium", "AiDifficulty::Hard", "AiDifficulty::VeryHard", "AiDifficulty::CEDH"):
        if s.startswith(d + " => ("):
            current = d
    if current in fair and s == "determinization_samples: 0,":
        line = line.replace("determinization_samples: 0,", "determinization_samples: 3,")
        changed += 1
        current = None
    out.append(line)
if changed != 4:
    sys.exit(f"noctem-server: fair mode changed {changed} presets, expected 4 (phase changed?)")
src = "\n".join(out)
for test in (
    "        assert_eq!(config.search.determinization_samples, 0);\n",
    "        assert_eq!(wasm.search.determinization_samples, 0);\n",
):
    src = src.replace(test, "")
cfg.write_text(src)
print("noctem-server: applied")
