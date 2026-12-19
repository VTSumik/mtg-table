import pathlib
import sys

path = pathlib.Path("crates/engine/src/game/interaction.rs")
src = path.read_text()
head = "fn actor_candidates(\n    state: &GameState,\n    semantic_owner: PlayerId,\n) -> Result<Vec<CandidateAction>, InteractionReasonCode> {\n"
if src.count(head) != 1:
    sys.exit("server-legal-once: actor_candidates not found exactly once (phase changed?)")
wrapper = (
    "thread_local! {\n"
    "    static NT_CAND_SCOPE: std::cell::RefCell<Option<(usize, HashMap<u8, Result<Vec<CandidateAction>, InteractionReasonCode>>)>> = const { std::cell::RefCell::new(None) };\n"
    "    static NT_CAND_DEPTH: std::cell::Cell<u32> = const { std::cell::Cell::new(0) };\n"
    "    static NT_CAND_STATS: std::cell::Cell<(u32, u32)> = const { std::cell::Cell::new((0, 0)) };\n"
    "}\n"
    "\n"
    "pub struct CandidateScope<'a>(std::marker::PhantomData<&'a GameState>);\n"
    "\n"
    "impl<'a> CandidateScope<'a> {\n"
    "    pub fn enter(state: &'a GameState) -> Self {\n"
    "        let addr = state as *const GameState as usize;\n"
    "        NT_CAND_SCOPE.with(|scope| *scope.borrow_mut() = Some((addr, HashMap::new())));\n"
    "        NT_CAND_STATS.with(|stats| stats.set((0, 0)));\n"
    "        CandidateScope(std::marker::PhantomData)\n"
    "    }\n"
    "}\n"
    "\n"
    "impl Drop for CandidateScope<'_> {\n"
    "    fn drop(&mut self) {\n"
    "        NT_CAND_SCOPE.with(|scope| *scope.borrow_mut() = None);\n"
    "    }\n"
    "}\n"
    "\n"
    "pub fn candidate_scope_stats() -> (u32, u32) {\n"
    "    NT_CAND_STATS.with(|stats| stats.get())\n"
    "}\n"
    "\n"
    "fn actor_candidates(\n"
    "    state: &GameState,\n"
    "    semantic_owner: PlayerId,\n"
    ") -> Result<Vec<CandidateAction>, InteractionReasonCode> {\n"
    "    let depth = NT_CAND_DEPTH.with(|d| d.get());\n"
    "    let addr = state as *const GameState as usize;\n"
    "    if depth == 0 {\n"
    "        let hit = NT_CAND_SCOPE.with(|scope| {\n"
    "            scope.borrow().as_ref().and_then(|(owner_addr, seen)| {\n"
    "                if *owner_addr == addr {\n"
    "                    seen.get(&semantic_owner.0).cloned()\n"
    "                } else {\n"
    "                    None\n"
    "                }\n"
    "            })\n"
    "        });\n"
    "        if let Some(hit) = hit {\n"
    "            NT_CAND_STATS.with(|stats| stats.set((stats.get().0 + 1, stats.get().1)));\n"
    "            return hit;\n"
    "        }\n"
    "    }\n"
    "    if depth == 0 {\n"
    "        NT_CAND_STATS.with(|stats| stats.set((stats.get().0, stats.get().1 + 1)));\n"
    "    }\n"
    "    NT_CAND_DEPTH.with(|d| d.set(depth + 1));\n"
    "    let result = actor_candidates_uncached(state, semantic_owner);\n"
    "    NT_CAND_DEPTH.with(|d| d.set(depth));\n"
    "    if depth == 0 {\n"
    "        NT_CAND_SCOPE.with(|scope| {\n"
    "            if let Some((owner_addr, seen)) = scope.borrow_mut().as_mut() {\n"
    "                if *owner_addr == addr {\n"
    "                    seen.insert(semantic_owner.0, result.clone());\n"
    "                }\n"
    "            }\n"
    "        });\n"
    "    }\n"
    "    result\n"
    "}\n"
    "\n"
)
src = src.replace(head, wrapper + head.replace("fn actor_candidates(", "fn actor_candidates_uncached("))
path.write_text(src)

path = pathlib.Path("crates/phase-server/src/game_executor.rs")
src = path.read_text()
anchor = "    pub(crate) fn publish(&mut self, source: &StateUpdateSource<'_>) {\n"
if src.count(anchor) != 1:
    sys.exit("server-legal-once: publish not found exactly once (phase changed?)")
src = src.replace(
    anchor,
    anchor
    + "        struct NtPublishTimer(std::time::Instant);\n"
    + "        impl Drop for NtPublishTimer {\n"
    + "            fn drop(&mut self) {\n"
    + "                let ms = self.0.elapsed().as_millis() as u64;\n"
    + "                if ms >= 40 {\n"
    + "                    let (hits, misses) = engine::game::interaction::candidate_scope_stats();\n"
    + "                    tracing::info!(publish_ms = ms, reuse_hits = hits, reuse_misses = misses, \"publish timing\");\n"
    + "                }\n"
    + "            }\n"
    + "        }\n"
    + "        let _nt_timer = NtPublishTimer(std::time::Instant::now());\n"
    + "        let _nt_candidates = engine::game::interaction::CandidateScope::enter(source.state);\n",
)
path.write_text(src)
print("server-legal-once: applied")
