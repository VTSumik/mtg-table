
#[wasm_bindgen]
pub fn hand_costs_js(player_id: u32, wide: bool) -> JsValue {
    match with_state_mut(|state| {
        engine::game::layers::flush_layers(state);
        let viewer = PlayerId(player_id as u8);
        let shared: &GameState = state;
        let mut out = serde_json::Map::new();
        for obj in shared.objects.values() {
            let near = obj.owner == viewer
                && matches!(
                    obj.zone,
                    engine::types::zones::Zone::Hand | engine::types::zones::Zone::Command
                );
            let far = wide
                && matches!(
                    obj.zone,
                    engine::types::zones::Zone::Graveyard | engine::types::zones::Zone::Exile
                );
            if !near && !far {
                continue;
            }
            if let Some(cost) = engine::game::casting::display_spell_cost(shared, viewer, obj.id) {
                if let Ok(value) = serde_json::to_value(&cost) {
                    out.insert(obj.id.0.to_string(), value);
                }
            }
        }
        serde_json::Value::Object(out)
    }) {
        Ok(value) => to_js(&value),
        Err(_) => JsValue::NULL,
    }
}
