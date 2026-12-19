
fn loop_peek_value(state: &GameState) -> serde_json::Value {
    let full = serde_json::to_value(&state.waiting_for).unwrap_or(serde_json::Value::Null);
    let kind = full.get("type").cloned().unwrap_or(serde_json::Value::Null);
    let player = full
        .get("data")
        .and_then(|d| d.get("player"))
        .cloned()
        .unwrap_or(serde_json::Value::Null);
    serde_json::json!({
        "t": kind,
        "p": player,
        "stack": state.stack.len(),
        "lib": state.players.iter().map(|p| p.library.len()).collect::<Vec<_>>(),
    })
}

fn loop_peek_now() -> serde_json::Value {
    with_installed_state(loop_peek_value).unwrap_or(serde_json::Value::Null)
}

#[wasm_bindgen]
pub fn loop_peek_js() -> JsValue {
    to_js(&loop_peek_now())
}

#[wasm_bindgen]
pub fn loop_pass_js(actor: u8) -> JsValue {
    match submit_action_inner(PlayerId(actor), GameAction::PassPriority) {
        Ok(SubmittedAction::Applied { .. }) => to_js(&serde_json::json!({
            "status": "applied",
            "peek": loop_peek_now(),
        })),
        Ok(_) => to_js(&serde_json::json!({ "status": "rejected" })),
        Err(error) => JsValue::from_str(&error),
    }
}

#[wasm_bindgen]
pub fn submit_interaction_lite_js(actor: u8, submission: JsValue) -> JsValue {
    let submission: InteractionSubmission = match serde_wasm_bindgen::from_value(submission) {
        Ok(submission) => submission,
        Err(_) => return to_js(&serde_json::json!({ "status": "rejected" })),
    };
    match submit_interaction_inner(PlayerId(actor), submission) {
        Ok(Ok(_)) => to_js(&serde_json::json!({
            "status": "applied",
            "peek": loop_peek_now(),
        })),
        Ok(Err(_)) => to_js(&serde_json::json!({ "status": "rejected" })),
        Err(error) => JsValue::from_str(&error),
    }
}

#[wasm_bindgen]
pub fn loop_resolve_action_js(actor: u8, submission: JsValue) -> JsValue {
    let submission: InteractionSubmission = match serde_wasm_bindgen::from_value(submission) {
        Ok(submission) => submission,
        Err(_) => return JsValue::NULL,
    };
    match with_installed_state(|state| {
        engine::game::interaction::resolve_interaction_response(state, PlayerId(actor), &submission)
            .ok()
    }) {
        Ok(Some(action)) => to_js(&action),
        _ => JsValue::NULL,
    }
}

#[wasm_bindgen]
pub fn loop_act_js(actor: u8, action: JsValue) -> JsValue {
    let action: GameAction = match serde_wasm_bindgen::from_value(action) {
        Ok(action) => action,
        Err(_) => return to_js(&serde_json::json!({ "status": "rejected" })),
    };
    if matches!(&action, GameAction::Debug(_)) {
        return to_js(&serde_json::json!({ "status": "rejected" }));
    }
    match submit_action_inner(PlayerId(actor), action) {
        Ok(SubmittedAction::Applied { .. }) => to_js(&serde_json::json!({
            "status": "applied",
            "peek": loop_peek_now(),
        })),
        Ok(_) => to_js(&serde_json::json!({ "status": "rejected" })),
        Err(error) => JsValue::from_str(&error),
    }
}

#[wasm_bindgen]
pub fn ai_step_lite_js(difficulty: &str, player_id: u8) -> JsValue {
    let ai_difficulty = AiDifficulty::from_label(difficulty);
    let picked = with_state_mut(|state| {
        engine::game::layers::flush_layers(state);
        let semantic_owner = ai_semantic_owner(state, PlayerId(player_id))?;
        let contract = AiDecisionContract::issue(state, semantic_owner);
        let config =
            create_config_for_players(ai_difficulty, Platform::Wasm, state.players.len() as u8);
        let mut rng = rand::rng();
        let session = ai_session_for(state);
        let action =
            choose_action_with_issued_contract(state, &config, &mut rng, &session, &contract)?;
        if !contract.contains_action(state, &action) {
            return None;
        }
        Some((contract.authorized_actor, action))
    });
    let Ok(Some((actor, action))) = picked else {
        return to_js(&serde_json::json!({ "status": "none" }));
    };
    let action_json = serde_json::to_value(&action).unwrap_or(serde_json::Value::Null);
    let kind = action_json.get("type").cloned().unwrap_or(serde_json::Value::Null);
    let data = action_json.get("data").cloned().unwrap_or(serde_json::Value::Null);
    match submit_action_inner(actor, action) {
        Ok(SubmittedAction::Applied { .. }) => to_js(&serde_json::json!({
            "status": "applied",
            "type": kind,
            "data": data,
            "peek": loop_peek_now(),
        })),
        Ok(_) => to_js(&serde_json::json!({ "status": "rejected", "type": kind })),
        Err(error) => JsValue::from_str(&error),
    }
}

#[wasm_bindgen]
pub fn get_viewer_interaction_fast_js(player_id: u32) -> JsValue {
    match with_state_mut(|state| {
        engine::game::layers::flush_layers(state);
        let viewer = PlayerId(player_id as u8);
        let shared: &GameState = state;
        let viewer_interaction =
            engine::game::interaction::derive_viewer_interaction(shared, shared, viewer);
        let peek = loop_peek_value(shared);
        let own_prompt = peek.get("p").and_then(|p| p.as_u64()) == Some(player_id as u64);
        let waiting_for = if own_prompt {
            serde_json::to_value(&shared.waiting_for).unwrap_or(serde_json::Value::Null)
        } else {
            serde_json::json!({ "type": peek.get("t"), "data": { "player": peek.get("p") } })
        };
        let me = shared.players.iter().find(|p| p.id == viewer);
        serde_json::json!({
            "waiting_for": waiting_for,
            "stack_len": shared.stack.len(),
            "library_len": shared.players.iter().map(|p| p.library.len()).collect::<Vec<_>>(),
            "pending_cost": shared.pending_cast.as_ref().map(|pc| &pc.cost),
            "mana_pool": me.map(|p| &p.mana_pool),
            "energy": me.map(|p| p.energy),
            "viewerInteraction": viewer_interaction,
        })
    }) {
        Ok(value) => to_js(&value),
        Err(_) => JsValue::NULL,
    }
}
