thread_local! {
    static TABLE_CHECKPOINT: RefCell<Option<GameState>> = const { RefCell::new(None) };
}

#[wasm_bindgen]
pub fn checkpoint_save_js() -> bool {
    match with_installed_state(|state| state.clone()) {
        Ok(copy) => {
            TABLE_CHECKPOINT.with(|cell| *cell.borrow_mut() = Some(copy));
            true
        }
        Err(_) => false,
    }
}

#[wasm_bindgen]
pub fn checkpoint_restore_js() -> bool {
    let Some(mut state) = TABLE_CHECKPOINT.with(|cell| cell.borrow().clone()) else {
        return false;
    };
    bind_interaction_session(&mut state);
    if let Ok(replaced_revision) = with_installed_state(|replaced| replaced.state_revision) {
        state.state_revision = replaced_revision;
        engine::game::public_state::bump_state_revision(&mut state);
    }
    install_game_state(Some(state));
    REPLAY_LOG.with(|cell| cell.set(None));
    invalidate_ai_proposals();
    clear_llm_memories();
    true
}

#[wasm_bindgen]
pub fn checkpoint_clear_js() {
    TABLE_CHECKPOINT.with(|cell| *cell.borrow_mut() = None);
}
