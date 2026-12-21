import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"ai-discard-cost: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


ps = "crates/phase-ai/src/policies/payment_selection.rs"
edit(
    ps,
    """    let legal_actions = legal_actions_full(ctx.state).0;
    if !legal_actions
        .iter()
        .any(|action| matches!(action, GameAction::SelectCards { cards } if cards == selected))""",
    """    let cached = nt_sibling_land_plays(ctx);
    let legal_actions = &cached.0;
    if !legal_actions
        .iter()
        .any(|action| matches!(action, GameAction::SelectCards { cards } if cards == selected))""",
    "legal actions lookup",
)
edit(
    ps,
    """    // Simulate each sibling once, then reuse the projected land plays for all
    // land cards in this selected payment. This keeps a multi-card discard
    // from multiplying full-state forecasts by its number of lands.
    let sibling_land_plays: Vec<(Vec<ObjectId>, Vec<ObjectId>)> = legal_actions
        .iter()
        .filter_map(|action| {
            let GameAction::SelectCards { cards: sibling } = action else {
                return None;
            };
            if sibling == selected {
                return None;
            }

            let mut post_discard = ctx.state.clone();
            if apply_as_current_for_simulation(&mut post_discard, action.clone()).is_err() {
                return Some((sibling.clone(), Vec::new()));
            }
            Some((
                sibling.clone(),
                playable_lands_after_stack_clears(&post_discard, ctx.ai_player),
            ))
        })
        .collect();
""",
    """    let sibling_land_plays: Vec<&(Vec<ObjectId>, Vec<ObjectId>)> = cached
        .1
        .iter()
        .filter(|(sibling, _)| sibling.as_slice() != selected)
        .collect();
""",
    "sibling loop",
)
edit(
    ps,
    """/// Enumerate land plays in the next empty-stack priority window after a cost is paid.""",
    """thread_local! {
    static NT_SIBLINGS: std::cell::RefCell<Option<(u64, NtSiblings)>> =
        const { std::cell::RefCell::new(None) };
}

type NtSiblings = std::rc::Rc<(Vec<GameAction>, Vec<(Vec<ObjectId>, Vec<ObjectId>)>)>;

fn nt_sibling_land_plays(ctx: &PolicyContext<'_>) -> NtSiblings {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    format!(
        "{:?}|{:?}|{:?}|{:?}",
        ctx.ai_player, ctx.state.turn_number, ctx.state.next_object_id, ctx.state.waiting_for
    )
    .hash(&mut hasher);
    let key = hasher.finish();
    if let Some(hit) = NT_SIBLINGS.with(|cell| {
        cell.borrow()
            .as_ref()
            .filter(|(at, _)| *at == key)
            .map(|(_, plays)| plays.clone())
    }) {
        return hit;
    }
    let legal_actions = legal_actions_full(ctx.state).0;
    let plays: Vec<(Vec<ObjectId>, Vec<ObjectId>)> = legal_actions
        .iter()
        .filter_map(|action| {
            let GameAction::SelectCards { cards: sibling } = action else {
                return None;
            };
            let mut post_discard = ctx.state.clone();
            if apply_as_current_for_simulation(&mut post_discard, action.clone()).is_err() {
                return Some((sibling.clone(), Vec::new()));
            }
            Some((
                sibling.clone(),
                playable_lands_after_stack_clears(&post_discard, ctx.ai_player),
            ))
        })
        .collect();
    let plays = std::rc::Rc::new((legal_actions, plays));
    NT_SIBLINGS.with(|cell| *cell.borrow_mut() = Some((key, plays.clone())));
    plays
}

/// Enumerate land plays in the next empty-stack priority window after a cost is paid.""",
    "cache helper",
)
print("ai-discard-cost: applied")
