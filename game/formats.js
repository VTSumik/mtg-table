window.TTF = (function () {
  'use strict';
  var NAMES = { commander: 'Commander', standard: 'Standard', pioneer: 'Pioneer', modern: 'Modern', legacy: 'Legacy', vintage: 'Vintage', pauper: 'Pauper' };
  var ENGINE = { commander: 'FreeformCommander', standard: 'Standard', pioneer: 'Pioneer', modern: 'Modern', legacy: 'Legacy', vintage: 'Vintage', pauper: 'Pauper' };
  function count(d) { return (d.cards || []).filter(function (e) { return e.section === 'main' || e.section === 'cmdr'; }).reduce(function (a, e) { return a + (e.qty || 1); }, 0); }
  function of(d) {
    if (!d) return '';
    if (NAMES[d.format]) return d.format;
    return (d.cards || []).some(function (e) { return e.section === 'cmdr'; }) || count(d) >= 90 ? 'commander' : '';
  }
  function fromEngine(f) { for (var k in ENGINE) if (ENGINE[k] === f) return k; return ''; }

  var aiP = null;
  function aiDecks() {
    if (aiP) return aiP;
    aiP = fetch(new URL('../data/ai-decks.json', document.baseURI).href, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var out = {};
        if (!j || !j.formats) return out;
        var C = j.cards || [], names = function (ix) { return (ix || []).map(function (i) { return C[i]; }).filter(Boolean); };
        Object.keys(j.formats).forEach(function (f) {
          out[f] = j.formats[f].map(function (x) {
            var main = names(x.m), cmd = names(x.c);
            var place = x.p === 1 ? '1st' : x.p === 2 ? '2nd' : x.p === 3 ? '3rd' : x.p + 'th';
            return { name: (cmd.length ? cmd.map(function (n) { return n.split(',')[0]; }).join(' & ') : (NAMES[f] + ' deck')) + ' · ' + place + (x.of ? ' of ' + x.of : ''),
                     event: x.e || '', place: x.p, of: x.of, main: main, commander: cmd,
                     tier: x.t === 'x' || (!x.t && /budget|casual|precon|bracket\s*[1-4]|\bb[1-4]\b|low.?power|upgraded/i.test(x.e || '')) ? 'casual' : 'cedh' };
          });
        });
        return out;
      })
      .catch(function () { return {}; });
    return aiP;
  }
  return { NAMES: NAMES, ENGINE: ENGINE, of: of, name: function (f) { return NAMES[f] || 'No format'; }, fromEngine: fromEngine, aiDecks: aiDecks };
})();
