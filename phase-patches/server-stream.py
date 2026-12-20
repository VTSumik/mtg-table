import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-stream: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


edit(
    "crates/server-core/src/session/ai_run.rs",
    "pub struct AiRunCursor {\n    transitions: Vec<AiTransition>,\n}\n",
    """pub struct AiRunCursor {
    transitions: Vec<AiTransition>,
}

impl AiRunCursor {
    pub fn transitions_from(&self, start: usize) -> &[AiTransition] {
        self.transitions.get(start..).unwrap_or(&[])
    }
}
""",
    "AiRunCursor",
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
        let mut sent = 0usize;
        loop {
            let (lease, (step, back, count)) = self
                .with_session(session, move |session| {
                    let step = session.advance_ai_run(cursor);
                    let mut publisher = publisher;
                    let mut count = sent;
                    if let std::ops::ControlFlow::Continue(next) = &step {
                        for transition in next.transitions_from(count) {
                            let source = StateUpdateSource::from_transition(transition);
                            if let Ok(source) = source.guarded(&publisher.full_key.game_code) {
                                publisher.publish(&source);
                            }
                            count += 1;
                        }
                    }
                    (step, publisher, count)
                })
                .await;
            session = lease;
            publisher = back;
            sent = count;
            match step {
                std::ops::ControlFlow::Break(outcome) => return (session, outcome, publisher, sent),
                std::ops::ControlFlow::Continue(next) => cursor = next,
            }
        }
    }

    pub(crate) async fn drain_contest(
""",
    "drain_contest anchor",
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
    """    let (session, mut ai, human_result, nt_early, nt_sent) = match ai {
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
    let nt_streamed: Vec<_> = ai.transitions.drain(..nt_sent.min(ai.transitions.len())).collect();
    let nt_last = if nt_early && ai.transitions.is_empty() {
        nt_streamed.into_iter().last()
    } else {
        None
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
        let fallback = nt_last
            .is_none()
            .then(|| (session.state.clone(), session.state_revision));
        publisher = executor
            .run(move || {
                let (state, revision, decision) = match nt_last {
                    Some(last) => {
                        let decision = last
                            .decision
                            .unwrap_or_else(|| DecisionSnapshot::from_state(&last.state));
                        (last.state, last.state_revision, decision)
                    }
                    None => {
                        let (state, revision) = fallback.expect("no streamed transition");
                        let decision = DecisionSnapshot::from_state(&state);
                        (state, revision, decision)
                    }
                };
                let source = game_executor::StateUpdateSource {
                    revision,
                    state: &state,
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
