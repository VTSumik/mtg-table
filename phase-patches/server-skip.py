import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-skip: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


proto = "crates/server-core/src/protocol.rs"
edit(
    proto,
    "    Rules {\n        walker_tax: bool,\n    },\n}\n",
    """    Rules {
        walker_tax: bool,
    },
    Skip {
        settings: NtSkip,
    },
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct NtSkip {
    #[serde(default)]
    pub smart: bool,
    #[serde(default)]
    pub full_control: bool,
    #[serde(default)]
    pub competitive: bool,
    #[serde(default)]
    pub stops_me: Vec<u8>,
    #[serde(default)]
    pub stops_op: Vec<u8>,
    #[serde(default)]
    pub hold: Option<(u32, u8)>,
    #[serde(default)]
    pub pass: Option<NtPass>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NtPass {
    pub mode: String,
    pub turn: u32,
    #[serde(default)]
    pub until: Option<u8>,
}
""",
    "NoctemRequest Rules",
)

session = "crates/server-core/src/session.rs"
edit(
    session,
    "    pub ai_session: Option<Arc<AiSession>>,\n",
    "    pub ai_session: Option<Arc<AiSession>>,\n    pub nt_skip: std::collections::HashMap<PlayerId, crate::protocol::NtSkip>,\n",
    "ai_session field",
)
edit(
    session,
    "            ai_session,\n",
    "            ai_session,\n            nt_skip: std::collections::HashMap::new(),\n",
    "ai_session shorthand",
)
edit(
    session,
    "            ai_session: None,\n",
    "            ai_session: None,\n            nt_skip: std::collections::HashMap::new(),\n",
    "ai_session none",
    count=2,
)

run = "crates/server-core/src/session/ai_run.rs"
edit(
    run,
    "        if self.ai_seats.is_empty() || self.takeback.is_pending() || !self.ai_seat_can_act() {\n",
    "        if self.takeback.is_pending()\n            || ((self.ai_seats.is_empty() || !self.ai_seat_can_act()) && self.nt_skip_window().is_none())\n        {\n",
    "begin_ai_run gate",
)
edit(
    run,
    """        let mut rng = rand::rng();
        let ai_session = self
            .ai_session
            .get_or_insert_with(|| phase_ai::session::AiSession::arc_from_game(&self.state));
        match run_ai_action(
            &mut self.state,
            &self.ai_seats,
            &self.ai_configs,
            &mut rng,
            ai_session,
        ) {
""",
    """        let nt_step = match self.nt_skip_pass() {
            Some(step) => step,
            None => {
                let mut rng = rand::rng();
                let ai_session = self
                    .ai_session
                    .get_or_insert_with(|| phase_ai::session::AiSession::arc_from_game(&self.state));
                run_ai_action(
                    &mut self.state,
                    &self.ai_seats,
                    &self.ai_configs,
                    &mut rng,
                    ai_session,
                )
            }
        };
        match nt_step {
""",
    "AI step",
)
edit(
    run,
    "                let stop = if !self.ai_seat_can_act() {\n",
    "                let stop = if !self.ai_seat_can_act() && self.nt_skip_window().is_none() {\n",
    "AI stop",
)
edit(
    run,
    "    /// Choose and apply at most one AI action, then yield CPU admission.\n",
    """    pub fn nt_skip_window(&self) -> Option<(engine::types::player::PlayerId, engine::types::player::PlayerId)> {
        if self.nt_skip.is_empty() || self.takeback.is_pending() {
            return None;
        }
        let engine::types::game_state::WaitingFor::Priority { player } = &self.state.waiting_for else {
            return None;
        };
        let seats: std::collections::HashSet<engine::types::player::PlayerId> = self
            .nt_skip
            .keys()
            .copied()
            .filter(|seat| !self.ai_seats.contains(seat))
            .collect();
        let (owner, actor) = phase_ai::auto_play::eligible_ai_decision(&self.state, &seats)?;
        if owner != *player {
            return None;
        }
        let settings = self.nt_skip.get(&actor)?;
        nt_should_pass(&self.state, actor, settings).then_some((owner, actor))
    }

    fn nt_skip_pass(
        &mut self,
    ) -> Option<ControlFlow<AiActionsStop, phase_ai::auto_play::AiActionResult>> {
        let (owner, actor) = self.nt_skip_window()?;
        let action = engine::types::actions::GameAction::PassPriority;
        match engine::game::engine::apply_interaction(&mut self.state, actor, owner, action.clone()) {
            Ok(result) => Some(ControlFlow::Continue(phase_ai::auto_play::AiActionResult {
                action,
                state: self.state.clone(),
                events: result.events,
                log_entries: result.log_entries,
            })),
            Err(error) => {
                tracing::warn!(player = ?actor, %error, "skip pass refused; handing the window back");
                self.nt_skip.remove(&actor);
                None
            }
        }
    }

    /// Choose and apply at most one AI action, then yield CPU admission.
""",
    "advance_ai_run doc",
)
p = pathlib.Path(run)
p.write_text(p.read_text() + """
fn nt_phase_ix(state: &engine::types::game_state::GameState) -> u8 {
    let phase = serde_json::to_value(&state.phase)
        .ok()
        .and_then(|value| value.as_str().map(str::to_string))
        .unwrap_or_default();
    if phase.contains("Untap") {
        0
    } else if phase.contains("Upkeep") {
        1
    } else if phase.contains("Draw") {
        2
    } else if phase.contains("PostCombat") || phase.contains("Main2") || phase.contains("SecondMain") {
        5
    } else if phase.contains("PreCombat") || phase.starts_with("Main1") || phase.contains("FirstMain") {
        3
    } else if phase.contains("Combat")
        || phase.contains("Attack")
        || phase.contains("Block")
        || phase.contains("Damage")
    {
        4
    } else {
        6
    }
}

fn nt_choices(state: &engine::types::game_state::GameState, actor: engine::types::player::PlayerId) -> (bool, bool) {
    let filtered = crate::filter_state_for_player(state, actor);
    let view = engine::game::interaction::derive_viewer_interaction(state, &filtered, actor);
    let Ok(value) = serde_json::to_value(&view) else {
        return (false, true);
    };
    let opportunity = &value["opportunities"][0];
    if opportunity["response"]["type"] != "exactChoices" {
        return (false, true);
    }
    let mut pass = false;
    let mut plays = false;
    for choice in opportunity["response"]["data"]["choices"].as_array().into_iter().flatten() {
        let code = choice["surfaces"]
            .as_array()
            .into_iter()
            .flatten()
            .find(|surface| surface["type"] == "action")
            .and_then(|surface| surface["data"]["code"].as_str());
        match code {
            Some("passPriority") => pass = true,
            Some("castSpell" | "activateAbility" | "playLand") => plays = true,
            _ => {}
        }
    }
    (pass, plays)
}

fn nt_competitive_stop(state: &engine::types::game_state::GameState, mine: bool) -> bool {
    let phase = serde_json::to_value(&state.phase)
        .ok()
        .and_then(|value| value.as_str().map(str::to_string))
        .unwrap_or_default();
    let attacking = state
        .combat
        .as_ref()
        .is_some_and(|combat| !combat.attackers.is_empty());
    match phase.as_str() {
        "Upkeep" => mine,
        "DeclareAttackers" | "DeclareBlockers" => attacking,
        "End" => !mine,
        _ => false,
    }
}

fn nt_should_pass(
    state: &engine::types::game_state::GameState,
    actor: engine::types::player::PlayerId,
    settings: &crate::protocol::NtSkip,
) -> bool {
    if settings.full_control {
        return false;
    }
    let (pass, plays) = nt_choices(state, actor);
    if !pass {
        return false;
    }
    let phase = nt_phase_ix(state);
    let mine = state.active_player == actor;
    let top = state.stack.last();
    if let Some(request) = &settings.pass {
        if request.turn == state.turn_number && !request.until.is_some_and(|until| phase >= until) {
            let opponent_on_top = top.is_some_and(|entry| entry.controller != actor);
            return !(request.mode == "soft" && opponent_on_top && plays);
        }
    }
    if !settings.smart {
        return false;
    }
    if let Some(entry) = top {
        return entry.controller != actor && !plays && !settings.competitive;
    }
    if settings
        .hold
        .is_some_and(|(turn, held)| turn == state.turn_number && held == phase)
    {
        return false;
    }
    if state
        .players
        .iter()
        .find(|player| player.id == actor)
        .is_some_and(|player| !player.mana_pool.is_empty())
    {
        return false;
    }
    if settings.competitive && nt_competitive_stop(state, mine) {
        return false;
    }
    let stops = if mine { &settings.stops_me } else { &settings.stops_op };
    if stops.contains(&phase) {
        return false;
    }
    if mine && phase == 3 {
        return false;
    }
    if !plays {
        return true;
    }
    if mine {
        return !(phase == 3 || phase == 5);
    }
    !(phase == 4 && state.combat.as_ref().is_some_and(|combat| !combat.attackers.is_empty()))
}
""")

main = "crates/phase-server/src/main.rs"
edit(
    main,
    "                    server_core::protocol::NoctemRequest::Rules { walker_tax } => {\n",
    """                    server_core::protocol::NoctemRequest::Skip { settings } => {
                        session.nt_skip.insert(player_id, settings);
                        Ok(None)
                    }
                    server_core::protocol::NoctemRequest::Rules { walker_tax } => {
""",
    "Noctem handler",
)
print("server-skip: applied")
