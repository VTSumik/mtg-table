#[wasm_bindgen]
pub fn get_viewer_interaction_js(player_id: u32) -> JsValue {
    match with_state_mut(|state| {
        engine::game::layers::flush_layers(state);
        let viewer = PlayerId(player_id as u8);
        let filtered = filter_state_for_viewer(state, viewer);
        let viewer_interaction =
            engine::game::interaction::derive_viewer_interaction(state, &filtered, viewer);
        let me = filtered.players.iter().find(|p| p.id == viewer);
        serde_json::json!({
            "waiting_for": &filtered.waiting_for,
            "stack_len": filtered.stack.len(),
            "library_len": filtered.players.iter().map(|p| p.library.len()).collect::<Vec<_>>(),
            "pending_cost": filtered.pending_cast.as_ref().map(|pc| &pc.cost),
            "mana_pool": me.map(|p| &p.mana_pool),
            "energy": me.map(|p| p.energy),
            "viewerInteraction": viewer_interaction,
        })
    }) {
        Ok(value) => to_js(&value),
        Err(_) => JsValue::NULL,
    }
}

#[wasm_bindgen]
pub fn get_objects_js(player_id: u32, ids: Vec<u32>) -> JsValue {
    match with_state_mut(|state| {
        let filtered = filter_state_for_viewer(state, PlayerId(player_id as u8));
        let mut out = serde_json::Map::new();
        for id in ids {
            if let Some(obj) = filtered.objects.get(&ObjectId(id as u64)) {
                if let Ok(value) = serde_json::to_value(obj) {
                    out.insert(id.to_string(), value);
                }
            }
        }
        serde_json::Value::Object(out)
    }) {
        Ok(value) => to_js(&value),
        Err(_) => JsValue::NULL,
    }
}
