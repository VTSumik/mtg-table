const code = c => { const s = (c.surfaces || []).find(x => x.type === 'action'); return s && s.data ? s.data.code : null; };
const cancels = c => code(c) === 'cancelCast' || /cancel/i.test(JSON.stringify(c.surfaces || ''));

export function decide(d, mem) {
  const vi = d && d.viewer_interaction, st = d && d.state;
  if (!vi || !st || !st.waiting_for) return null;
  const op = (vi.opportunities || [])[0];
  if (!op) return null;
  const t = st.waiting_for.type, R = op.response || {}, sub = response => ({ interactionId: op.interactionId, response });
  if (mem.turn !== st.turn_number) { mem.turn = st.turn_number; mem.tried = new Set(); mem.casts = 0; mem.acts = 0; }
  if (mem.last === t) mem.same = (mem.same || 0) + 1; else { mem.last = t; mem.same = 0; }
  const witness = vi.availability && vi.availability.type === 'progressAvailable' && vi.availability.data ? vi.availability.data.witness : null;
  const cs = R.type === 'exactChoices' && R.data ? R.data.choices || [] : [];
  if (t === 'Priority' && cs.length) {
    const land = cs.find(c => code(c) === 'playLand');
    if (land) return sub({ type: 'choose', data: { choiceId: land.id } });
    const spell = mem.casts < (mem.maxCasts || 3) ? cs.find(c => code(c) === 'castSpell' && !mem.tried.has(c.id)) : null;
    const abil = (mem.acts || 0) < (mem.maxActs || 0) ? cs.find(c => code(c) === 'activateAbility' && !mem.tried.has(c.id)) : null;
    if (abil && (!spell || Math.random() < .4)) { mem.tried.add(abil.id); mem.acts++; return sub({ type: 'choose', data: { choiceId: abil.id } }); }
    if (spell) { mem.tried.add(spell.id); mem.casts++; return sub({ type: 'choose', data: { choiceId: spell.id } }); }
    const pass = cs.find(c => code(c) === 'passPriority');
    if (pass) return sub({ type: 'choose', data: { choiceId: pass.id } });
  }
  if (mem.same > 12) {
    const out = cs.find(cancels);
    if (out) { mem.same = 0; return sub({ type: 'choose', data: { choiceId: out.id } }); }
    if (witness && mem.same % 2) return witness;
  }
  if (R.type === 'exactChoices' && cs.length) {
    if (t === 'MulliganDecision') { const k = cs.find(c => (c.surfaces || []).some(s => s.type === 'value' && /keep/i.test(String(s.data && s.data.value)))) || cs[0]; return sub({ type: 'choose', data: { choiceId: k.id } }); }
    const c = cs.find(x => !cancels(x)) || cs[0];
    return sub({ type: 'choose', data: { choiceId: c.id } });
  }
  if (R.type === 'schema' && R.data && R.data.spec) {
    const sp = R.data.spec, cd = R.data.candidates || [], k = sp.data || {};
    if (sp.type === 'select') { const lim = k.constraint && k.constraint.data || {}, mn = lim.min != null ? lim.min : 0, mx = lim.max != null ? lim.max : cd.length, tries = [mn === 0 && t !== 'PayCost' ? 0 : Math.max(mn, 1), Math.max(mn, 1), mx, mn], n = Math.min(cd.length, tries[(mem.rej || 0) % tries.length]); return sub({ type: 'select', data: { choiceIds: cd.slice(0, n).map(c => c.id) } }); }
    if (sp.type === 'sequence') return sub({ type: 'sequence', data: { choiceIds: cd.map(c => c.id).slice(0, Math.max(k.min || 0, 1)) } });
    if (sp.type === 'relations') return sub({ type: 'relations', data: { relations: [] } });
    if (sp.type === 'text') { const o = (k.options || [])[0], wd = st.waiting_for.data || {}, w = (wd.options || [])[0], names = ['Island', 'Sol Ring', 'Lightning Bolt', 'Swords to Plowshares'], v = o && o.value || o || (typeof w === 'string' ? w : null) || (wd.choice_type === 'CardName' ? names[(mem.rej || 0) % names.length] : ['Green', 'Human', 'Island'][(mem.rej || 0) % 3]); return sub({ type: 'text', data: { values: [v] } }); }
    if (sp.type === 'number') return sub({ type: 'number', data: { value: k.min != null ? k.min : 0 } });
    if (cd.length) { const c = cd[(mem.rej || 0) % cd.length]; return sub(sp.type === 'manaGroups' ? { type: 'manaGroups', data: { choiceIds: [c.id], count: 1 } } : { type: sp.type, data: { choiceIds: [c.id] } }); }
  }
  return witness || null;
}
