
// ---- mtg-table patch (appended to crates/engine-wasm/src/lib.rs at build time) ----
// The same viewer snapshot as `get_viewer_snapshot_js`, minus the legacy
// legal-action fields (actions, spell costs, per-object actions, block reasons).
// Building those repeats the expensive "what can this player do" work that the
// viewer interaction does on its own, and the table only reads the interaction.
// Measured: roughly 40-45% of a full snapshot when the viewer holds priority
// with a full hand. Purely additive: no existing function changes.
#[wasm_bindgen]
pub fn get_viewer_lite_snapshot_js(player_id: u32) -> JsValue {
    match with_state_mut(|state| {
        engine::game::layers::flush_layers(state);
        let viewer = PlayerId(player_id as u8);
        let filtered = filter_state_for_viewer(state, viewer);
        let viewer_interaction =
            engine::game::interaction::derive_viewer_interaction(state, &filtered, viewer);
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
