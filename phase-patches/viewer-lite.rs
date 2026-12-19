#[wasm_bindgen]
pub fn get_viewer_lite_snapshot_js(player_id: u32) -> JsValue {
    match with_state_mut(|state| {
        engine::game::layers::flush_layers(state);
        let viewer = PlayerId(player_id as u8);
        let mut filtered = filter_state_for_viewer(state, viewer);
        let viewer_interaction =
            engine::game::interaction::derive_viewer_interaction(state, &filtered, viewer);
        let unseen: Vec<ObjectId> = filtered
            .objects
            .iter()
            .filter(|(_, o)| {
                o.zone == engine::types::zones::Zone::Library && !o.display_visible_to_viewer
            })
            .map(|(id, _)| *id)
            .collect();
        for id in unseen {
            filtered.objects.remove(&id);
        }
        let auto_pass_recommended = viewer_interaction.auto_pass_recommended;
        to_js(&ViewerSnapshot {
            state: engine::game::derived_views::ClientGameStateRef::wrap_filtered(
                state,
                &filtered,
                Some(viewer),
            ),
            actions: Vec::new(),
            auto_pass_recommended,
            end_continuous_effect_offers: Vec::new(),
            mana_payment_shortcut_actions: Vec::new(),
            spell_costs: BTreeMap::new(),
            legal_actions_by_object: BTreeMap::new(),
            activation_block_reasons: BTreeMap::new(),
            stuck_diagnostic: None,
            viewer_interaction,
        })
    }) {
        Ok(val) => val,
        Err(_) => JsValue::NULL,
    }
}
