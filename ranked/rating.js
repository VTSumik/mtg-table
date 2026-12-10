// Noctem Tabletop · ranked rating maths
// One visible number per player per ladder. No hidden rating, no decay.
// Pure functions only: no database, no network. Used by the accounts Worker.

export const START = 1000;          // every new ladder entry starts here (the Gold line)
export const PLACEMENT_GAMES = 10;  // first 10 games move twice as far
export const PLACEMENT_MULT = 3;    // placement steps are 3x so players land near their level within 10 games
export const VS_PROVISIONAL = 0.5;  // an established player's result vs a placement player counts half
export const FLOOR = 0;

// Points per opponent at equal ratings (S - E = 0.5), after placement:
//   duel:      20 -> +10 / -10
//   placement: 10 -> 4-pod at equal ratings: +15, +5, -5, -15
//   winner:    12 -> 4-pod at equal ratings: +18, -6, -6, -6
// Magic is high-luck: bigger steps make a rating mostly a record of recent luck (tested in sim.mjs).
export const C = { duel: 20, placement: 10, winner: 12 };

export const LADDERS = {
  'cedh':             { name: 'cEDH',                 mode: 'winner',    seats: 4 },
  'commander':        { name: 'Commander',            mode: 'placement', seats: 4 },
  'noctem-commander': { name: 'Noctem Commander',     mode: 'placement', seats: 4 },
  'noctem-cedh':      { name: 'Noctem cEDH',          mode: 'winner',    seats: 4 },
  'noctem-anything':  { name: 'Noctem Anything Goes', mode: 'placement', seats: 4 },
  'standard':         { name: 'Standard',             mode: 'duel',      seats: 2 },
  'modern':           { name: 'Modern',               mode: 'duel',      seats: 2 },
  'pioneer':          { name: 'Pioneer',              mode: 'duel',      seats: 2 },
  'legacy':           { name: 'Legacy',               mode: 'duel',      seats: 2 },
  'pauper':           { name: 'Pauper',               mode: 'duel',      seats: 2 }
};

export const TIERS = [
  { n: 'Bronze',   min: 0 },
  { n: 'Silver',   min: 900 },
  { n: 'Gold',     min: 1000 },
  { n: 'Platinum', min: 1100 },
  { n: 'Diamond',  min: 1200 },
  { n: 'Eclipse',  min: 1300 }   // no divisions; leaderboard position instead
];
export const NOCTEM_TOP = 25;        // top 25 active Eclipse players carry the Noctem title
export const ACTIVE_DAYS = 14;       // off the visible board after 14 days without a rated game

// Tier label from the displayed (rounded) rating, so the label always matches the number shown.
export function tierOf(rating, games = PLACEMENT_GAMES) {
  if (games < PLACEMENT_GAMES) return { n: 'Unranked', div: '', label: `Placement ${games}/${PLACEMENT_GAMES}` };
  const r = Math.round(rating);
  let i = 0;
  TIERS.forEach((t, k) => { if (r >= t.min) i = k; });
  const t = TIERS[i], next = TIERS[i + 1];
  if (!next) return { n: t.n, div: '', label: t.n };
  const lo = i === 0 ? next.min - 100 : t.min;          // Bronze divisions cover 800-899; below 800 is Bronze III
  const d = Math.max(0, Math.min(2, Math.floor((r - lo) / ((next.min - lo) / 3))));
  const div = ['III', 'II', 'I'][d];
  return { n: t.n, div, label: `${t.n} ${div}` };
}

export function expected(a, b) {
  return 1 / (1 + Math.pow(10, (b - a) / 400));
}

// Win-trading guard. What you GAIN from beating the same opponent shrinks after
// your 3rd win over them in the last 7 days: 1, 1, 1, 0.5, 0.25, then 0.1 from then on.
// Losses are never reduced, so throwing games to a friend only burns the thrower's rating.
// Legit repeat wins against weaker players are already worth little (high expected score).
export const BEAT_WINDOW_DAYS = 7;
export function beatFactor(priorWinsOverThem7d) {
  const n = priorWinsOverThem7d | 0;
  return n < 3 ? 1 : n === 3 ? 0.5 : n === 4 ? 0.25 : 0.1;
}

/*
  rate(ladderSlug, players, opts)

  players: [{
    id,            // user id
    rating,        // current stored rating (float)
    games,         // rated games already played on this ladder this season
    place,         // 1 = winner. Players eliminated at the same instant share a place.
    earlyConcede,  // true if they conceded/abandoned before taking their 2nd turn
    beaten         // { [opponentId]: rated wins over that opponent in the last 7 days }
  }]

  Returns { draw, results: [{ id, before, after, shownBefore, shownAfter, delta, change }] }
  delta = shownAfter - shownBefore, so what the player sees always adds up.
*/
export function rate(slug, players) {
  const L = LADDERS[slug];
  if (!L) throw new Error('unknown ladder ' + slug);
  if (players.length !== L.seats) throw new Error(`${L.name} needs ${L.seats} players`);
  const ids = new Set(players.map(p => p.id));
  if (ids.size !== players.length) throw new Error('same player twice');
  for (const p of players) {
    if (!Number.isFinite(p.rating) || !Number.isInteger(p.games) || p.games < 0) throw new Error('bad player row');
    if (!Number.isInteger(p.place) || p.place < 1 || p.place > players.length) throw new Error('bad place');
  }
  const best = Math.min(...players.map(p => p.place));
  if (best !== 1) throw new Error('places must start at 1');

  const out = players.map(p => ({ id: p.id, before: p.rating, change: 0 }));
  const winners = players.filter(p => p.place === 1).length;
  const draw = winners === players.length || (L.mode === 'winner' && winners > 1);
  // A whole-table draw (or a shared win in cEDH) is unrated: nobody moves.
  if (!draw) {
    const c = C[L.mode];
    const prov = p => p.games < PLACEMENT_GAMES;
    for (let i = 0; i < players.length; i++) {
      const a = players[i];
      let sum = 0;
      for (let j = 0; j < players.length; j++) {
        if (i === j) continue;
        const b = players[j];
        // cEDH: only the winner-vs-loser pairs count. Losers never trade rating with each other,
        // so the order the table died in can't be used to hand anyone points.
        if (L.mode === 'winner' && a.place !== 1 && b.place !== 1) continue;
        const s = a.place < b.place ? 1 : a.place > b.place ? 0 : 0.5;
        let w = 1;
        if (!prov(a) && prov(b)) w *= VS_PROVISIONAL;
        // Beating someone who quit before their 2nd turn earns nothing; the quitter still loses.
        if (s > 0.5 && b.earlyConcede) w = 0;
        if (s > 0.5) w *= beatFactor(a.beaten && a.beaten[b.id]);
        sum += w * (s - expected(a.rating, b.rating));
      }
      const m = prov(a) ? PLACEMENT_MULT : 1;
      out[i].change = c * m * sum;
    }
  }
  for (const o of out) {
    o.after = Math.max(FLOOR, o.before + o.change);
    o.shownBefore = Math.round(o.before);
    o.shownAfter = Math.round(o.after);
    o.delta = o.shownAfter - o.shownBefore;
  }
  return { draw, results: out };
}

// Season start: pull everyone halfway back toward the start, then a short re-placement.
export function seasonCarry(rating) {
  return START + 0.5 * (rating - START);
}
export const SEASON_REPLACEMENT_GAMES = 5; // returning players get games = PLACEMENT_GAMES - 5
