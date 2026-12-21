window.NOCTEM = (function () {
  'use strict';
  var BACK = ['Rofellos, Llanowar Emissary', 'Jeweled Lotus', 'Fastbond', 'Library of Alexandria', 'Primeval Titan',
    'Recurring Nightmare', 'Prophet of Kruphix', 'Emrakul, the Aeons Torn', 'Ancestral Recall', 'Nadu, Winged Wisdom',
    'Karakas', 'Upheaval', 'Sundering Titan', 'Leovold, Emissary of Trest', 'Erayo, Soratami Ascendant',
    'Paradox Engine', 'Golos, Tireless Pilgrim'];
  var BANNED = ['Black Lotus', 'Mox Emerald', 'Mox Jet', 'Mox Pearl', 'Mox Ruby', 'Mox Sapphire', 'Mana Crypt',
    'Tolarian Academy', 'Channel', 'Dockside Extortionist', 'Hullbreacher', 'Tinker', 'Balance', 'Limited Resources',
    'Iona, Shield of Emeria', 'Flash', 'Time Walk', 'Time Vault', 'Trade Secrets', "Yawgmoth's Bargain"];
  var NEVER = ['Chaos Orb', 'Falling Star', 'Shahrazad'];
  var ECLIPSE_BACK = ['Rofellos, Llanowar Emissary', 'Jeweled Lotus', 'Fastbond', 'Primeval Titan', 'Recurring Nightmare',
    'Prophet of Kruphix', 'Emrakul, the Aeons Torn', 'Ancestral Recall', 'Karakas', 'Upheaval', 'Sundering Titan',
    'Leovold, Emissary of Trest', 'Paradox Engine', 'Nadu, Winged Wisdom', 'Erayo, Soratami Ascendant'];
  var NOT_ECLIPSE = ['Mox Opal', 'Mox Amber'];
  var DACK = 'dack fayden, helping hand';
  var NADU = 'nadu, winged wisdom';
  var FREE_NAMES = ['Shuko', 'Lightning Greaves', 'Grafted Wargear'];
  var EQUIP_RX = /equip \{(\d+)\}(?!\{)/i, CUT_RX = /equip abilities you activate cost \{(\d+)\} less/i, ALL0_RX = /have equip \{0\}/i;
  var FREE_RX = /equip \{0\}|(^|\n)(\{0\}|pay \d+ life):[^\n]*\btarget\b/i;
  var DACK_PIECES = ['Preston, the Vanisher', 'Felidar Guardian', 'Radiant Solar', 'Fiend Hunter', 'Flickerwisp', 'All-Fates Stalker'];
  var FLOOR99 = { 'library of alexandria': 2, 'primeval titan': 3, 'leovold, emissary of trest': 2, 'rofellos, llanowar emissary': 3, 'jeweled lotus': 3, 'fastbond': 3, 'karakas': 3, 'recurring nightmare': 3, 'paradox engine': 3, 'prophet of kruphix': 3, 'upheaval': 3, 'emrakul, the aeons torn': 3, 'sundering titan': 3, 'ancestral recall': 3, 'nadu, winged wisdom': 3, 'erayo, soratami ascendant': 3 };
  var FAST_BACK = ['Rofellos, Llanowar Emissary', 'Jeweled Lotus', 'Fastbond'];
  var CZ = { 'golos, tireless pilgrim': { t: 2 }, 'karn, the great creator': { t: 3 }, 'oko, thief of crowns': { t: 3 }, 'narset, parter of veils': { t: 3 }, 'leovold, emissary of trest': { t: 4 }, 'nadu, winged wisdom': { t: 4 }, 'erayo, soratami ascendant': { t: 4 } };
  var TIER = { 1: 'Battlecruiser', 2: 'Clash', 3: 'High-Power', 4: 'Limitless', 5: 'cEDH' };
  var NO_LEAD = [];
  var WHEELS = ['Wheel of Fortune', 'Timetwister', 'Windfall', 'Echo of Eons', 'Time Spiral', 'Reforge the Soul', 'Magus of the Wheel', "Day's Undoing", 'Whispering Madness', 'Winds of Change', "Jace's Archivist", 'Wheel of Fate', "Teferi's Puzzle Box", 'Incendiary Command'];
  var key = function (n) { return String(n || '').split(' // ')[0].trim().toLowerCase(); };
  var set = function (a) { var s = {}; a.forEach(function (n) { s[key(n)] = 1; }); return s; };
  var LOCKS = [
    { a: ['Leovold, Emissary of Trest', 'Narset, Parter of Veils', 'Notion Thief'], b: WHEELS, k: 'Draw lock', what: 'plus a wheel' },
    { a: ['Erayo, Soratami Ascendant'], b: ['Rule of Law', 'Arcane Laboratory', 'Eidolon of Rhetoric'], k: 'Spell lock', what: 'plus a one-spell-a-turn effect' },
    { a: ['Karn, the Great Creator'], b: ['Mycosynth Lattice'], k: 'Artifact lock', what: 'plus Mycosynth Lattice' }
  ];
  var DP = set(DACK_PIECES), FB = set(FAST_BACK), FN = set(FREE_NAMES);
  var B = set(BACK), X = set(BANNED.concat(NEVER)), L = set(NO_LEAD), EB = set(ECLIPSE_BACK), NE = set(NOT_ECLIPSE);
  var ex = function (a) { return a.map(function (n) { return '!"' + n + '"'; }); };
  function legal(name, official) {
    var k = key(name);
    if (X[k]) return 'banned';
    if (B[k]) return 'legal';
    return official;
  }
  var NV = set(NEVER);
  function agLegal(name, official) {
    if (NV[key(name)]) return 'banned';
    return official === 'banned' ? 'legal' : official;
  }
  function tierName(t) { return 'Bracket ' + t + ' (' + TIER[t] + ')'; }
  function notes(name, gc) {
    var k = key(name), out = [];
    if (X[k]) return null;
    var back = !!B[k], z = CZ[k], fl = FLOOR99[k];
    if (back) out.push(fl ? 'Back in Noctem formats. Allowed in the 99 from ' + tierName(fl) + ' up.' : 'Back in Noctem formats. Allowed in the 99 in every bracket.');
    if (EB[k]) out.push(FB[k] ? 'Counts as an Eclipse and as fast mana.' : 'Counts as an Eclipse.');
    if (NE[k] && gc) out.push('A Game Changer elsewhere, but not an Eclipse in Noctem.');
    if (k === 'jeweled lotus') out.push('Only in decks where every commander has a mana value of 5 or more.');
    if (z) out.push(z.t === 5 ? 'As your commander, it can lead a deck only in ' + tierName(5) + '.' : 'As your commander, allowed from ' + tierName(z.t) + ' up.');
    if (k === NADU) out.push('A Nadu deck running two or more free abilities that target, like Shuko or Lightning Greaves, is placed in ' + tierName(5) + '.');
    if (k === DACK) out.push('As your commander, a cEDH build is placed in ' + tierName(5) + ': four or more of the creatures Dack wins with, or eight or fewer creatures in the deck.');
    LOCKS.forEach(function (L) {
      if (L.a.some(function (n) { return key(n) === k; })) out.push('Paired with ' + L.what.replace(/^plus /, '') + ', it\u2019s a two-card lock, so the deck goes to ' + tierName(3) + ' or up.');
    });
    return out.length ? { back: back, lines: out } : null;
  }
  return {
    back: BACK, banned: BANNED, never: NEVER, noLead: NO_LEAD,
    legal: legal, agLegal: agLegal, notes: notes,
    canLead: function (name) { return !L[key(name)]; },
    dackPieces: DACK_PIECES,
    tiers: TIER,
    rules: function (cmdrs, main, isGC, isFast) {
      var self = this, why = [], tier = 1, up = function (t, r) { why.push({ t: t, r: r }); if (t > tier) tier = t; };
      var ecl = [], fast = [], seen = {};
      var add = function (c, viaCz) { var k = key(c.name); if (seen[k]) return; seen[k] = 1; ecl.push(c); if ((isFast && isFast(c.name)) || FB[k]) fast.push(c); };
      (cmdrs || []).forEach(function (c) { var z = CZ[key(c.name)]; if (self.isEclipse(c, isGC) || (z && z.ecl)) add(c, 1); });
      (main || []).forEach(function (c) { if (self.isEclipse(c, isGC)) add(c); });
      var en = ecl.map(function (c) { return c.name; }), fn = fast.map(function (c) { return c.name; });
      if (fast.length > 3) up(4, { k: 'Fast mana Eclipses', n: fast.length, cards: fn, line: 'Bracket 3 (High-Power) allows up to three fast mana Eclipses. Bracket 4 (Limitless) has no limit.' });
      else if (fast.length) up(3, { k: 'Fast mana Eclipses', n: fast.length, cards: fn, line: 'Brackets 1 and 2 allow no fast mana Eclipses. Bracket 3 (High-Power) allows up to three.' });
      if (ecl.length > 10) up(4, { k: 'Eclipses', n: ecl.length, cards: en, line: 'Bracket 3 (High-Power) allows up to ten Eclipses. Bracket 4 (Limitless) has no limit.' });
      else if (ecl.length > 3) up(3, { k: 'Eclipses', n: ecl.length, cards: en, line: 'Bracket 2 (Clash) allows up to three Eclipses. Bracket 3 (High-Power) allows up to ten.' });
      else if (ecl.length > 1) up(2, { k: 'Eclipses', n: ecl.length, cards: en, line: 'Bracket 1 (Battlecruiser) allows one Eclipse. Bracket 2 (Clash) allows up to three.' });
      else if (ecl.length) why.push({ t: 1, r: { k: 'Eclipses', n: 1, cards: en, line: 'Bracket 1 (Battlecruiser) allows one Eclipse, as long as it is not fast mana.' } });
      var fl = {};
      (main || []).forEach(function (c) { var t = FLOOR99[key(c.name)]; if (t) (fl[t] = fl[t] || []).push(c.name); });
      var all = (cmdrs || []).concat(main || []), has = function (list) { var k = set(list); return all.filter(function (c) { return k[key(c.name)]; }).map(function (c) { return c.name; }); };
      LOCKS.forEach(function (L) { var a = has(L.a), b = has(L.b); if (a.length && b.length) up(3, { k: L.k, n: a.length + b.length, cards: a.concat(b), line: a.join(', ') + ' ' + L.what + ' is a two-card lock, so the deck goes to Bracket 3 (High-Power) or up.' }); });
      Object.keys(fl).forEach(function (t) { t = +t; up(t, { k: 'Cards back from the banlist', n: fl[t].length, cards: fl[t], line: 'These are legal from Bracket ' + t + ' (' + TIER[t] + ') up in Noctem.' }); });
      (cmdrs || []).forEach(function (c) { var z = CZ[key(c.name)]; if (z && z.t > 1) up(z.t, { k: 'Commander rule', n: 1, cards: [c.name], line: z.t === 5 ? 'Can lead a deck only in Bracket 5 (cEDH). The deck is placed there.' : 'As a commander, legal from Bracket ' + z.t + ' (' + TIER[z.t] + ') up' + (z.ecl ? ', and counts as an Eclipse.' : '.') }); });
      var nf = (cmdrs || []).some(function (c) { return key(c.name) === NADU; }) ? self.freeTargets(main) : [];
      if (nf.length >= 2) up(5, { k: 'cEDH Nadu build', n: nf.length, cards: nf, line: 'Placed in Bracket 5 (cEDH) because it runs ' + nf.slice(0, -1).join(', ') + ' and ' + nf[nf.length - 1] + ', free abilities that let Nadu trigger as often as he can.' });
      var dk = self.cedhBuild((cmdrs || []).map(function (c) { return c.name; }), main);
      if (dk) up(5, { k: 'cEDH Dack build', n: 1, cards: ['Dack Fayden, Helping Hand'], line: 'Placed in Bracket 5 (cEDH) because ' + dk + '.' });
      var lotus = (main || []).some(function (c) { return key(c.name) === 'jeweled lotus'; }), cheap = (cmdrs || []).filter(function (c) { return (c.cmc || 0) < 5; });
      return { tier: tier, why: why, ecl: ecl, fast: fast, lotusBad: lotus && cheap.length ? cheap.map(function (c) { return c.name; }) : null };
    },
    band: function (power, floor) { var p = power >= 8.6 ? 5 : power >= 8.0 ? 4 : power >= 6.2 ? 3 : power >= 4.0 ? 2 : 1, t = Math.max(p, floor || 1); return [t, TIER[t]]; },
    cedhBuild: function (cmdrs, main) {
      if (!(cmdrs || []).some(function (n) { return key(n) === DACK; })) return '';
      var cr = 0, n = 0, hit = [];
      (main || []).forEach(function (c) { var q = c.qty || 1; n += q; if (/creature/i.test(c.type || '')) cr += q; if (DP[key(c.name)] && hit.indexOf(c.name) < 0) hit.push(c.name); });
      if (hit.length >= 4) return 'it plays ' + hit.slice(0, -1).join(', ') + ' and ' + hit[hit.length - 1] + ', the creatures Dack wins with';
      if (n >= 90 && cr <= 8) return 'it plays only ' + cr + ' creature' + (cr === 1 ? '' : 's') + ', so Dack always finds the ones it wants';
      return '';
    },
    freeTargets: function (main) {
      var out = [], cut = 0, all0 = false, src = [], add = function (n) { if (out.indexOf(n) < 0) out.push(n); };
      (main || []).forEach(function (c) { var o = c.oracle || '', m = CUT_RX.exec(o); if (m) { cut = Math.max(cut, +m[1]); src.push(c.name); } if (ALL0_RX.test(o)) { all0 = true; src.push(c.name); } });
      var made = false;
      (main || []).forEach(function (c) { var o = c.oracle || '', m = EQUIP_RX.exec(o); if (FN[key(c.name)] || FREE_RX.test(o)) add(c.name); else if (m && (all0 || +m[1] <= cut)) { add(c.name); made = true; } });
      if (made) src.forEach(add);
      return out;
    },
    isEclipse: function (c, isGC) { if (!c) return false; var k = key(c.name); if (NE[k]) return false; return !!EB[k] || !!(isGC && isGC(c)); },
    eclipseQuery: function (q) {
      var yes = '(is:gamechanger ' + ex(NOT_ECLIPSE).map(function (x) { return '-' + x; }).join(' ') + ' or ' + ex(ECLIPSE_BACK).join(' or ') + ')';
      var no = '(-is:gamechanger or ' + ex(NOT_ECLIPSE).join(' or ') + ') ' + ex(ECLIPSE_BACK).map(function (x) { return '-' + x; }).join(' ');
      return String(q).replace(/(^|[\s(])(-?)is:(gamechanger|gc|eclipse)(?=$|[\s)])/gi, function (m, a, neg) { return a + (neg ? no : yes); });
    },
    query: function () { return '(f:commander or ' + ex(BACK).join(' or ') + ')'; }
  };
})();
