(function () {
  'use strict';
  var ROOM_API = 'https://noctem-rooms.noctem.workers.dev';

  function signedIn() { return !!(window.TTAccount && TTAccount.user && TTAccount.user()); }
  function getTicket(ladder) {
    if (!signedIn()) return Promise.resolve(null);
    return TTAccount.api('GET', '/ranked/ticket' + (ladder ? '?ladder=' + encodeURIComponent(ladder) : ''));
  }
  function guestPid() {
    var k = 'tt.mp.pid', id = null;
    try { id = localStorage.getItem(k); } catch (e) { }
    if (!id) { id = 'p_' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem(k, id); } catch (e) { } }
    return id;
  }

  async function createRoom() {
    var r = await fetch(ROOM_API + '/room', { method: 'POST' });
    if (!r.ok) throw new Error('Could not create room (' + r.status + ')');
    var j = await r.json();
    return j.code;
  }

  function connect(code, handlers) {
    handlers = handlers || {};
    var cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    var ws = null, closed = false, retry = 1000, outbox = [];

    async function wsUrl() {
      var base = ROOM_API.replace(/^http/, 'ws') + '/room/' + cleanCode;
      if (signedIn()) {
        var t = await getTicket();
        return base + '?ticket=' + encodeURIComponent(t.ticket);
      }
      var u = window.TTAccount && TTAccount.user ? TTAccount.user() : null;
      return base + '?pid=' + encodeURIComponent(guestPid()) + '&name=' + encodeURIComponent((u && (u.display || u.handle)) || 'Player');
    }

    async function open() {
      var url;
      try { url = await wsUrl(); }
      catch (e) {
        if (e && e.status === 409) { closed = true; if (handlers.onDenied) handlers.onDenied('Pick a handle on your profile first'); return; }
        if (!closed) { setTimeout(open, retry); retry = Math.min(retry * 1.5, 10000); }
        return;
      }
      if (closed) return;
      ws = new WebSocket(url);
      ws.onopen = function () {
        retry = 1000;

        while (outbox.length && ws.readyState === 1) ws.send(outbox.shift());
        if (handlers.onOpen) handlers.onOpen(cleanCode);
      };
      ws.onmessage = function (ev) {
        try {
          var data = JSON.parse(ev.data);
          if (data.type === 'state' && handlers.onState) handlers.onState(data);
          else if (data.type === 'mpAction' && handlers.onAction) handlers.onAction(data);
          else if (data.type === 'mpBatch') {
            if (handlers.onBatch) handlers.onBatch(data);
            else if (handlers.onAction) (data.actions || []).forEach(handlers.onAction);
          }
          else if (data.type === 'denied') { closed = true; if (handlers.onDenied) handlers.onDenied(data.error); }
          else if (handlers.onMessage) handlers.onMessage(data);
        } catch (e) {}
      };
      ws.onclose = function () {
        if (handlers.onClose && !closed) handlers.onClose();
        if (!closed) {
          setTimeout(open, retry);
          retry = Math.min(retry * 1.5, 10000);
        }
      };
    }

    open();

    return {
      code: cleanCode,

      send: function (msg) {
        var t = JSON.stringify(msg);
        if (ws && ws.readyState === 1) { ws.send(t); return true; }
        if (msg && msg.type === 'mpAction') { outbox.push(t); if (outbox.length > 500) outbox.shift(); }
        return false;
      },
      connected: function () { return !!(ws && ws.readyState === 1); },
      loadDeck: function (deck) {
        var cards = (deck.cards || []).filter(function (e) { return e.section === 'main' || e.section === 'cmdr'; })
          .map(function (e) {
            return {
              qty: e.qty || 1,
              section: e.section,
              name: (e.card && e.card.name) || e.asked || 'Card',
              img: (e.card && (e.card.img || e.card.big)) || '',
            };
          });
        this.send({ type: 'loadDeck', name: deck.name || 'Deck', cards: cards });
      },
      close: function () { closed = true; if (ws) ws.close(); },
    };
  }

  function queue(ladder, handlers) {
    handlers = handlers || {};
    var ws = null, done = false, ping = null;
    function stop() { done = true; clearInterval(ping); try { if (ws && ws.readyState === 1) { ws.send(JSON.stringify({ type: 'leave' })); ws.close(); } } catch (e) { } }
    (async function open() {
      var t;
      try { t = await getTicket(ladder); }
      catch (e) { done = true; if (handlers.onError) handlers.onError(e.status === 409 ? 'Pick a handle on your profile first' : (e.message || 'Could not reach the server')); return; }
      if (!t) { done = true; if (handlers.onError) handlers.onError('Sign in to play ranked'); return; }
      if (!t.unlocked) { done = true; if (handlers.onError) handlers.onError('Ranked opens after ' + t.need + ' finished online games. You have ' + t.played + '.'); return; }
      if (done) return;
      ws = new WebSocket(ROOM_API.replace(/^http/, 'ws') + '/queue/' + encodeURIComponent(ladder) + '?ticket=' + encodeURIComponent(t.ticket));
      ws.onopen = function () { ping = setInterval(function () { try { ws.send(JSON.stringify({ type: 'ping' })); } catch (e) { } }, 20000); };
      ws.onmessage = function (ev) {
        var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.type === 'queued' && handlers.onQueued) handlers.onQueued(m);
        else if (m.type === 'queue' && handlers.onStatus) handlers.onStatus(m);
        else if (m.type === 'matched') { done = true; clearInterval(ping); if (handlers.onMatched) handlers.onMatched(m.room); }
        else if (m.type === 'queueError') { done = true; clearInterval(ping); if (handlers.onError) handlers.onError(m.error); }
      };
      ws.onclose = function () {
        clearInterval(ping);
        if (!done) { setTimeout(open, 2000); }
      };
    })();
    return { leave: stop };
  }

  window.TTMultiplayer = {
    API: ROOM_API,
    createRoom: createRoom,
    connect: connect,
    queue: queue,
    ticket: getTicket,
  };
})();
