import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-undo: {name} found {src.count(old)} times in {path}, expected {count}")
    p.write_text(src.replace(old, new))


ledger = "crates/engine/src/game/takeback.rs"
edit(
    ledger,
    """    /// A voter approves or declines the open vote. A single decline ends it.
    pub fn respond(""",
    """    pub fn nt_quiet_last_action(&self, state: &GameState, player: PlayerId) -> bool {
        let Some(point) = self.history.back() else {
            return false;
        };
        let before = &point.state;
        point.actor == player
            && before.turn_number == state.turn_number
            && before.phase == state.phase
            && before.rng.get_word_pos() == state.rng.get_word_pos()
            && before.stack.iter().map(|entry| entry.id).eq(state.stack.iter().map(|entry| entry.id))
            && before.players.len() == state.players.len()
            && before
                .players
                .iter()
                .zip(state.players.iter())
                .all(|(a, b)| a.id == b.id && a.hand == b.hand && a.library == b.library)
    }

    pub fn nt_approve_pending(
        &mut self,
        state: &mut GameState,
        ai_seats: &[PlayerId],
    ) -> TakebackOutcome {
        let Some(pending) = self.pending.as_ref() else {
            return TakebackOutcome::Pending;
        };
        let voters = self.voters(pending, state, ai_seats);
        if let Some(pending) = self.pending.as_mut() {
            pending.approvals.extend(voters);
        }
        self.try_resolve(state, ai_seats)
            .unwrap_or(TakebackOutcome::Pending)
    }

    /// A voter approves or declines the open vote. A single decline ends it.
    pub fn respond(""",
    "quiet undo ledger methods",
)

session = "crates/server-core/src/takeback.rs"
edit(
    session,
    """        let ai_seats = self.ai_seat_list();
        let outcome = self
            .takeback
            .request(&mut self.state, player, target, &ai_seats)?;
        if outcome == TakebackOutcome::Resolved(TakebackResolution::Approved) {""",
    """        let ai_seats = self.ai_seat_list();
        let quiet = target == RewindTarget::LastAction
            && self.takeback.nt_quiet_last_action(&self.state, player);
        let mut outcome = self
            .takeback
            .request(&mut self.state, player, target, &ai_seats)?;
        if quiet && outcome == TakebackOutcome::Pending {
            outcome = self.takeback.nt_approve_pending(&mut self.state, &ai_seats);
        }
        if outcome == TakebackOutcome::Resolved(TakebackResolution::Approved) {""",
    "quiet undo skips the vote",
)
print("server-undo: applied")
