(function () {
  'use strict';
  if (window.TTCursor) return;
  var KEY = 'tt.cursor', MODES = ['noctem', 'signature', 'system'], NAMES = { noctem: 'Noctem', signature: 'Signature', system: 'System' };
  var A = 'url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2228%22%20height=%2228%22%20viewBox=%220%200%2028%2028%22%3E%3Cdefs%3E%3ClinearGradient%20id=%22f%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%22%20stop-color=%22%232a1f45%22/%3E%3Cstop%20offset=%221%22%20stop-color=%22%23120d20%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath%20d=%22M3%202.2%20L20%2012.6%20L11.8%2014.3%20L7.8%2022.6%20Z%22%20fill=%22%23000%22%20opacity=%22.28%22%20transform=%22translate(1%201.3)%22/%3E%3Cpath%20d=%22M3%202.2%20L20%2012.6%20L11.8%2014.3%20L7.8%2022.6%20Z%22%20fill=%22none%22%20stroke=%22%2307050d%22%20stroke-width=%223.4%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22M3%202.2%20L20%2012.6%20L11.8%2014.3%20L7.8%2022.6%20Z%22%20fill=%22url(%23f)%22%20stroke=%22%23ece6ff%22%20stroke-width=%221.5%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22M5.3%205.6%20L15.2%2011.7%20L10.6%2012.7%20Z%22%20fill=%22%23b99cff%22%20opacity=%22.55%22/%3E%3C/svg%3E") 3 2', H = 'url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2228%22%20height=%2228%22%20viewBox=%220%200%2028%2028%22%3E%3Cdefs%3E%3ClinearGradient%20id=%22f%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%22%20stop-color=%22%23c9a6ff%22/%3E%3Cstop%20offset=%221%22%20stop-color=%22%237a2bff%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath%20d=%22M3%202.2%20L20%2012.6%20L11.8%2014.3%20L7.8%2022.6%20Z%22%20fill=%22%23000%22%20opacity=%22.28%22%20transform=%22translate(1%201.3)%22/%3E%3Cpath%20d=%22M3%202.2%20L20%2012.6%20L11.8%2014.3%20L7.8%2022.6%20Z%22%20fill=%22none%22%20stroke=%22%2307050d%22%20stroke-width=%223.4%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22M3%202.2%20L20%2012.6%20L11.8%2014.3%20L7.8%2022.6%20Z%22%20fill=%22url(%23f)%22%20stroke=%22%23ffffff%22%20stroke-width=%221.5%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22M5.3%205.6%20L15.2%2011.7%20L10.6%2012.7%20Z%22%20fill=%22%23ffffff%22%20opacity=%22.5%22/%3E%3C/svg%3E") 3 2';
  var CSS =
    'html[data-cursor="noctem"] *{cursor:' + A + ',auto!important}' +
    'html[data-cursor="noctem"] :is(input,textarea,[contenteditable]),html[data-cursor="noctem"] :is(input,textarea,[contenteditable]) *{cursor:auto!important}' +
    'html[data-cursor="noctem"] :is(a,button,summary,label,select,[role=button],[role=tab],[role=menuitem],[role=option],.btn,.card,.sk,.vc,.pp,.mp,.sxr,input[type=range],input[type=checkbox],input[type=radio],input[type=button],input[type=submit]),html[data-cursor="noctem"] :is(a,button,summary,[role=button],[role=menuitem],.btn,.card,.sk,.vc,.sxr) *{cursor:' + H + ',pointer!important}' +
    'html[data-cursor="noctem"] :disabled,html[data-cursor="noctem"] :disabled *{cursor:' + A + ',not-allowed!important}';
  function get() { var v = null; try { v = localStorage.getItem(KEY); } catch (e) { } return MODES.indexOf(v) >= 0 ? v : 'noctem'; }
  function apply() {
    if (!document.getElementById('tt-cursor-css')) { var s = document.createElement('style'); s.id = 'tt-cursor-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
    document.documentElement.setAttribute('data-cursor', get());
  }
  function set(m) {
    if (MODES.indexOf(m) < 0) return;
    try { localStorage.setItem(KEY, m); } catch (e) { }
    apply();
    try { document.dispatchEvent(new CustomEvent('tt-cursor', { detail: m })); } catch (e) { }
  }
  function cycle() { var i = MODES.indexOf(get()); set(MODES[(i + 1) % MODES.length]); return get(); }
  addEventListener('storage', function (e) { if (e.key === KEY) { apply(); try { document.dispatchEvent(new CustomEvent('tt-cursor', { detail: get() })); } catch (x) { } } });
  apply();
  window.TTCursor = { get: get, set: set, cycle: cycle, name: function () { return NAMES[get()]; }, MODES: MODES, NAMES: NAMES };
})();
