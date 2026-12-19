
#[wasm_bindgen]
pub fn set_noctem_walker_tax(on: bool) -> bool {
    with_state_mut(|state| {
        state.noctem_walker_tax = on;
    })
    .is_ok()
}
