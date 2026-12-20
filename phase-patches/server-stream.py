import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-stream: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


run = "crates/server-core/src/session/ai_run.rs"
edit(
    run,
    "pub struct AiRunCursor {\n    transitions: Vec<AiTransition>,\n}\n",
    """pub struct AiRunCursor {
    transitions: Vec<AiTransition>,
    published: usize,
}

impl AiRunCursor {
    pub fn unpublished(&self) -> &[AiTransition] {
        &self.transitions
    }

    pub fn forget_published(&mut self) {
        self.published += self.transitions.len();
        self.transitions.clear();
    }
}
""",
    "AiRunCursor",
)
edit(
    run,
    "        ControlFlow::Continue(AiRunCursor {\n            transitions: Vec::new(),\n        })\n",
    "        ControlFlow::Continue(AiRunCursor {\n            transitions: Vec::new(),\n            published: 0,\n        })\n",
    "cursor construction",
)
edit(
    run,
    "                } else if cursor.transitions.len() >= MAX_AI_ACTIONS_PER_SEQUENCE {\n",
    "                } else if cursor.transitions.len() + cursor.published >= MAX_AI_ACTIONS_PER_SEQUENCE {\n",
    "cap check",
)
edit(
    run,
    "            AiActionsStop::ActionSafetyCapReached { limit } if self.ai_seat_can_act() => {\n",
    "            AiActionsStop::ActionSafetyCapReached { limit } if self.ai_seat_can_act() && !self.nt_ai_only() => {\n",
    "cap failure",
)
edit(
    run,
    "    fn finish_ai_run(&mut self, mut cursor: AiRunCursor, stop: AiActionsStop) -> AiRunOutcome {\n",
    """    pub fn nt_end_ai_run(&mut self, cursor: AiRunCursor) -> AiRunOutcome {
        self.finish_ai_run(cursor, AiActionsStop::NoEligibleAiActor)
    }

    pub fn nt_ai_only(&self) -> bool {
        self.state
            .players
            .iter()
            .filter(|player| !player.is_eliminated)
            .all(|player| self.ai_seats.contains(&player.id))
    }

    fn finish_ai_run(&mut self, mut cursor: AiRunCursor, stop: AiActionsStop) -> AiRunOutcome {
""",
    "finish_ai_run",
)

ex = "crates/phase-server/src/game_executor.rs"
edit(
    ex,
    "    pub(crate) async fn drain_contest(\n",
    """    pub(crate) async fn continue_ai_streaming(
        &self,
        mut session: OwnedMutexGuard<GameSession>,
        mut cursor: server_core::session::AiRunCursor,
        mut publisher: StateUpdatePublisher,
    ) -> (
        OwnedMutexGuard<GameSession>,
        AiRunOutcome,
        StateUpdatePublisher,
        usize,
    ) {
        const NT_AI_ONLY_LIMIT: usize = 3000;
        let mut sent = 0usize;
        loop {
            let (lease, (step, back, count)) = self
                .with_session(session, move |session| {
                    let mut step = session.advance_ai_run(cursor);
                    let mut publisher = publisher;
                    let mut count = sent;
                    if let std::ops::ControlFlow::Continue(next) = &mut step {
                        for transition in next.unpublished() {
                            let source = StateUpdateSource::from_transition(transition);
                            if let Ok(source) = source.guarded(&publisher.full_key.game_code) {
                                publisher.publish(&source);
                            }
                            count += 1;
                        }
                        next.forget_published();
                    }
                    if let std::ops::ControlFlow::Continue(_) = &step {
                        if !publisher.has_open_seats() && session.nt_ai_only() {
                            let std::ops::ControlFlow::Continue(next) = step else {
                                unreachable!("checked above")
                            };
                            step = std::ops::ControlFlow::Break(session.nt_end_ai_run(next));
                        }
                    }
                    (step, publisher, count)
                })
                .await;
            session = lease;
            publisher = back;
            sent = count;
            let outcome = match step {
                std::ops::ControlFlow::Continue(next) => {
                    cursor = next;
                    continue;
                }
                std::ops::ControlFlow::Break(outcome) => outcome,
            };
            if outcome.failure.is_some()
                || outcome.fault.is_some()
                || sent >= NT_AI_ONLY_LIMIT
                || !publisher.has_open_seats()
            {
                return (session, outcome, publisher, sent);
            }
            let (lease, (resumed, back, kept, count)) = self
                .with_session(session, move |session| {
                    let mut publisher = publisher;
                    let mut count = sent;
                    if !session.nt_ai_only() {
                        return (None, publisher, Some(outcome), count);
                    }
                    let std::ops::ControlFlow::Continue(next) = session.begin_ai_run() else {
                        return (None, publisher, Some(outcome), count);
                    };
                    for transition in &outcome.transitions {
                        let source = StateUpdateSource::from_transition(transition);
                        if let Ok(source) = source.guarded(&publisher.full_key.game_code) {
                            publisher.publish(&source);
                        }
                        count += 1;
                    }
                    (Some(next), publisher, None, count)
                })
                .await;
            session = lease;
            publisher = back;
            sent = count;
            match (resumed, kept) {
                (Some(next), _) => cursor = next,
                (None, Some(outcome)) => return (session, outcome, publisher, sent),
                (None, None) => unreachable!("an unresumed run keeps its outcome"),
            }
        }
    }

    pub(crate) async fn drain_contest(
""",
    "drain_contest anchor",
)
edit(
    ex,
    "    pub(crate) fn notify_players(&self, message: ServerMessage) {\n",
    """    pub(crate) fn has_open_seats(&self) -> bool {
        self.players.values().any(|sender| !sender.is_closed())
    }

    pub(crate) fn notify_players(&self, message: ServerMessage) {
""",
    "notify_players",
)

main = "crates/phase-server/src/main.rs"
edit(
    main,
    """    let (session, ai) = match ai {
        std::ops::ControlFlow::Break(outcome) => (session, outcome),
        std::ops::ControlFlow::Continue(cursor) => executor.continue_ai(session, cursor).await,
    };
    let ai_actions = ai.transitions.len();
    let has_followup = !ai.transitions.is_empty();
""",
    """    let (session, ai, human_result, nt_early, nt_sent) = match ai {
        std::ops::ControlFlow::Break(outcome) => (session, outcome, human_result, false, 0usize),
        std::ops::ControlFlow::Continue(cursor) => {
            let code = game_code.clone();
            let (session, (early_publisher, human_result)) = executor
                .with_session(session, move |session| {
                    publisher.set_batch_metadata(
                        session.state.eliminated_players.clone(),
                        session.rewind_options(),
                    );
                    let source = game_executor::StateUpdateSource::from_result(&human_result, revision)
                        .without_decision();
                    if let Ok(source) = source.guarded(&code) {
                        publisher.publish(&source);
                    }
                    (publisher, human_result)
                })
                .await;
            let (session, outcome, streamed_publisher, sent) = executor
                .continue_ai_streaming(session, cursor, early_publisher)
                .await;
            publisher = streamed_publisher;
            (session, outcome, human_result, true, sent)
        }
    };
    let ai_actions = ai.transitions.len() + nt_sent;
    let has_followup = !ai.transitions.is_empty() || nt_early;
""",
    "continuation head",
)
edit(
    main,
    """            match source.guarded(&code) {
                Ok(source) => publisher.publish(&source),
                Err(reason) => {
                    warn!(
                        game = %code,
                        revision,
                        %reason,
                        "action snapshot exceeds broadcast bounds; not published"
                    );
                }
            }
            for notice in after_human {
                publisher.notify_players(notice);
            }
            publisher
        })
        .await;
    publisher = publisher.publish_ai(executor, ai.transitions).await;
""",
    """            if !nt_early {
                match source.guarded(&code) {
                    Ok(source) => publisher.publish(&source),
                    Err(reason) => {
                        warn!(
                            game = %code,
                            revision,
                            %reason,
                            "action snapshot exceeds broadcast bounds; not published"
                        );
                    }
                }
            }
            for notice in after_human {
                publisher.notify_players(notice);
            }
            publisher
        })
        .await;
    let nt_need = nt_early && ai.transitions.is_empty();
    publisher = publisher.publish_ai(executor, ai.transitions).await;
    if nt_need {
        let code = game_code.clone();
        let final_state = session.state.clone();
        let final_revision = session.state_revision;
        publisher = executor
            .run(move || {
                let decision = DecisionSnapshot::from_state(&final_state);
                let source = game_executor::StateUpdateSource {
                    revision: final_revision,
                    state: &final_state,
                    events: std::borrow::Cow::Borrowed(&[]),
                    log_entries: &[],
                    decision: Some((&decision).into()),
                };
                if let Ok(source) = source.guarded(&code) {
                    publisher.publish(&source);
                }
                publisher
            })
            .await;
    }
""",
    "continuation publish",
)
print("server-stream: applied")
