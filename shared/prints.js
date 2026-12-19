window.TTPrints = (function () {
  'use strict';
  var key = function (n) { return String(n || '').toLowerCase().split(' // ')[0].trim(); };
  var prefs = function () { var v = window.TTLibPrefs ? TTLibPrefs.get() : {}; return v && typeof v === 'object' ? v : {}; };
  var map = function () { var p = prefs().prints; return p && typeof p === 'object' ? p : {}; };
  var parse = function (s) { s = String(s || ''); return s ? { id: s.replace(/\*$/, ''), foil: /\*$/.test(s) } : null; };
  function save(fn) {
    var v = JSON.parse(JSON.stringify(prefs()));
    if (!v.prints || typeof v.prints !== 'object') v.prints = {};
    fn(v);
    if (window.TTLibPrefs) TTLibPrefs.set(v);
    try { document.dispatchEvent(new CustomEvent('tt-prints')); } catch (e) { }
  }
  var RULES = { newest: 'prefer:newest', oldest: 'prefer:oldest', cheapest: 'prefer:usd-low', regular: 'prefer:default' };
  var NAMES = { '': 'Scryfall\u2019s pick', newest: 'Newest printing', oldest: 'Oldest printing', cheapest: 'Cheapest printing', regular: 'Regular frame' };
  return {
    key: key,
    get: function (name) { return parse(map()[key(name)]); },
    isDefault: function (card) { var p = card && parse(map()[key(card.name)]); return !!(p && p.id === card.id); },
    set: function (name, id, foil) { save(function (v) { v.prints[key(name)] = id + (foil ? '*' : ''); }); },
    clear: function (name) { save(function (v) { delete v.prints[key(name)]; }); },
    list: function () { var m = map(); return Object.keys(m).map(function (k) { var p = parse(m[k]); return { key: k, id: p.id, foil: p.foil }; }); },
    count: function () { return Object.keys(map()).length; },
    rule: function () { var r = prefs().printRule; return RULES[r] ? r : ''; },
    rules: NAMES,
    setRule: function (r) { save(function (v) { if (RULES[r]) v.printRule = r; else delete v.printRule; }); },
    prefer: function () { return RULES[this.rule()] || ''; },
    withRule: function (q) { var p = this.prefer(); return p && !/(^|\s)prefer:/i.test(q) ? q + ' ' + p : q; },
    swap: async function (cards, fetchIds, nameOf) {
      var m = map(), want = [];
      (cards || []).forEach(function (c, i) { var p = parse(m[key(nameOf ? nameOf(c) : c.name)]); if (p && p.id !== c.id) want.push({ i: i, p: p }); });
      if (!want.length) return 0;
      var got = {}, n = 0;
      for (var s = 0; s < want.length; s += 75) {
        var chunk = want.slice(s, s + 75), list = await fetchIds(chunk.map(function (w) { return w.p.id; }));
        (list || []).forEach(function (c) { got[c.id] = c; });
      }
      want.forEach(function (w) { var c = got[w.p.id]; if (c) { cards[w.i] = c; c._foil = w.p.foil; n++; } });
      return n;
    }
  };
})();
