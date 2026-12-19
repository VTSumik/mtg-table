window.TTSets = (function () {
  'use strict';
  var API = 'https://api.scryfall.com';
  var KINDS = {
    main: ['expansion', 'core'],
    cmdr: ['commander'],
    special: ['masters', 'draft_innovation', 'funny', 'masterpiece', 'arsenal', 'from_the_vault', 'spellbook', 'premium_deck', 'duel_deck', 'eternal']
  };
  var KIND_NAME = { main: 'Expansion', cmdr: 'Commander', special: 'Special' };
  function kindOf(t) { for (var k in KINDS) if (KINDS[k].indexOf(t) >= 0) return k; return ''; }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), v: v })); } catch (e) { } }
  function recall(k, age) { try { var j = JSON.parse(localStorage.getItem(k) || 'null'); if (j && Date.now() - j.at < age) return j.v; } catch (e) { } return null; }
  function day(s) { var p = String(s || '').split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function daysTo(s) { return Math.round((day(s) - today()) / 864e5); }
  function when(s) {
    var n = daysTo(s), d = day(s);
    var label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
    if (n > 1) return { soon: true, text: 'Releases ' + label, count: n + ' days to go' };
    if (n === 1) return { soon: true, text: 'Releases tomorrow', count: 'Tomorrow' };
    if (n === 0) return { soon: false, text: 'Out today', count: 'Out today' };
    return { soon: false, text: 'Released ' + label, count: 'Out now' };
  }
  var setsP = null;
  function sets() {
    if (setsP) return setsP;
    var hit = recall('tt.sets', 6 * 36e5);
    if (hit) return (setsP = Promise.resolve(hit));
    setsP = fetch(API + '/sets').then(function (r) { if (!r.ok) throw new Error('sets ' + r.status); return r.json(); }).then(function (j) {
      var out = (j.data || []).filter(function (s) { return !s.digital && kindOf(s.set_type) && s.released_at; }).map(function (s) {
        return { code: s.code, name: s.name, date: s.released_at, type: s.set_type, kind: kindOf(s.set_type), count: s.card_count || 0, icon: s.icon_svg_uri || '', parent: s.parent_set_code || '' };
      });
      store('tt.sets', out);
      return out;
    }).catch(function (e) { setsP = null; throw e; });
    return setsP;
  }
  function window_(list, back) {
    var t = today(), lo = new Date(t - back * 864e5);
    return list.filter(function (s) { return day(s.date) >= lo; }).sort(function (a, b) { return day(a.date) - day(b.date); });
  }
  function featured(list) {
    var t = today(), main = list.filter(function (s) { return s.kind === 'main'; });
    var up = main.filter(function (s) { return day(s.date) > t; }).sort(function (a, b) { return day(a.date) - day(b.date); });
    var recent = main.filter(function (s) { return day(s.date) <= t && t - day(s.date) <= 21 * 864e5; }).sort(function (a, b) { return day(b.date) - day(a.date); });
    var latest = main.filter(function (s) { return day(s.date) <= t; }).sort(function (a, b) { return day(b.date) - day(a.date); })[0];
    var pick = up[0] && daysTo(up[0].date) <= 75 ? up[0] : recent[0] || up[0] || latest;
    if (!pick) return null;
    var kin = list.filter(function (s) { return s !== pick && (s.parent === pick.code || (s.kind !== 'main' && Math.abs(day(s.date) - day(pick.date)) <= 3 * 864e5)); });
    var other = pick === up[0] ? recent[0] || null : up[0] || null;
    return { set: pick, also: kin, other: other };
  }
  function face(c) {
    var f = c.image_uris ? c : (c.card_faces || [])[0] || {};
    var u = f.image_uris || {};
    var fe = c.frame_effects || [], tag = c.border_color === 'borderless' ? 'Borderless' : fe.indexOf('showcase') >= 0 ? 'Showcase' : fe.indexOf('extendedart') >= 0 ? 'Extended art' : fe.indexOf('etched') >= 0 ? 'Etched' : c.full_art ? 'Full art' : '';
    return { id: c.id, oracle: c.oracle_id || (c.card_faces || [{}])[0].oracle_id || c.name, tag: tag, name: c.name, img: u.normal || u.large || '', small: u.small || u.normal || '', art: u.art_crop || '', type: c.type_line || f.type_line || '', text: c.oracle_text || (c.card_faces || []).map(function (x) { return x.oracle_text || ''; }).join('\n//\n'), cost: c.mana_cost || f.mana_cost || '', rarity: c.rarity || '', usd: (c.prices || {}).usd || '', reprint: !!c.reprint, set: c.set, num: c.collector_number, uri: c.scryfall_uri || '' };
  }
  function cards(code, kind, page) {
    var q = 'e:' + code + (kind === 'new' ? ' not:reprint' : kind === 'reprint' ? ' is:reprint' : '');
    var key = 'tt.seta.' + code + '.' + (kind || 'all') + '.' + (page || 1);
    var hit = recall(key, 36e5);
    if (hit) return Promise.resolve(hit);
    var url = API + '/cards/search?order=spoiled&dir=desc&unique=art&include_extras=false&page=' + (page || 1) + '&q=' + encodeURIComponent(q);
    return fetch(url).then(function (r) { if (r.status === 404) return { data: [], total_cards: 0 }; if (!r.ok) throw new Error('cards ' + r.status); return r.json(); }).then(function (j) {
      var v = { total: j.total_cards || 0, more: !!j.has_more, cards: (j.data || []).map(face) };
      store(key, v);
      return v;
    });
  }
  function count(code, kind) {
    var q = 'e:' + code + (kind === 'new' ? ' not:reprint' : kind === 'reprint' ? ' is:reprint' : '');
    var key = 'tt.setn.' + code + '.' + (kind || 'all');
    var hit = recall(key, 36e5);
    if (hit != null) return Promise.resolve(hit);
    return fetch(API + '/cards/search?unique=cards&include_extras=false&q=' + encodeURIComponent(q)).then(function (r) { if (r.status === 404) return { total_cards: 0 }; if (!r.ok) throw new Error('count ' + r.status); return r.json(); }).then(function (j) {
      var n = j.total_cards || 0;
      store(key, n);
      return n;
    });
  }
  return { count: count, sets: sets, featured: featured, recent: window_, cards: cards, when: when, daysTo: daysTo, day: day, KIND_NAME: KIND_NAME };
})();
