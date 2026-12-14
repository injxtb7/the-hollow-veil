/* The Hollow Veil — desktop playability patch (hv-desktop-3).
   Loaded after hv.js. Adds these things for computer players, changes nothing on touch:
   1) Tap-friendly movement keys: a quick tap of WASD/arrows now moves the hero a visible
      step (keys are guaranteed ~200ms down), while holding works exactly as before.
   2) Mouse steering: press and hold on the game view and the hero walks toward the
      pointer relative to the hero; a short click steps toward the click.
   3) A one-time on-screen controls hint when play begins on a fine-pointer device.
   4) Dialogue advance: in a conversation with a single answer/continue choice,
      pressing E, Enter or Space — or clicking anywhere on the talk panel that is not
      a choice button — takes that choice. Real either/or choices still need a
      deliberate click or number key, exactly as before. (This is the Granny Ila
      opening-talk trap: before, only pressing 1 or clicking precisely on the
      answer moved the talk on.)
   v3: the v2 key handler never fired in the live game (click advance worked,
   keys did not — the bundle appears to swallow key events before a lone
   window-capture listener sees them). v3 listens on several paths at once
   (window/document, capture and bubble), accepts e.code or e.key, and
   debounces so the paths cannot double-advance. Debug: ?desktopdebug shows
   which listener paths actually receive keys. */
(function () {
  var MV = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
  var MIN = 200;
  var downAt = {}, timers = {};
  function G() { return (window.HV && HV.Game) || null; }
  window.addEventListener('keydown', function (e) {
    var g = G(); if (!g || !MV[e.code] || e.repeat) return;
    downAt[e.code] = Date.now();
    if (timers[e.code]) { clearTimeout(timers[e.code]); timers[e.code] = null; }
    if (g.keys) g.keys[e.code] = true;
  }, true);
  window.addEventListener('keyup', function (e) {
    var g = G(); if (!g || !MV[e.code]) return;
    var held = Date.now() - (downAt[e.code] || 0);
    if (held < MIN) {
      setTimeout(function () {
        var g2 = G(); if (!g2 || !g2.keys) return;
        g2.keys[e.code] = true;
        timers[e.code] = setTimeout(function () { var g3 = G(); if (g3 && g3.keys) g3.keys[e.code] = false; timers[e.code] = null; }, MIN - held);
      }, 0);
    }
  }, true);
  window.addEventListener('blur', function () {
    for (var k in timers) { if (timers[k]) clearTimeout(timers[k]); timers[k] = null; }
  });
  var steering = false, steerDownAt = 0, clickTimer = null;
  function heroScreen(g) {
    var s = g.state; if (!s || !s.world || !g.cam) return null;
    var zoom = g.camZoom || 1;
    return { x: (s.world.x - g.cam.x) * zoom, y: (s.world.y - g.cam.y) * zoom };
  }
  function steerTo(e) {
    var g = G(); if (!g || g.mode !== 'play' || !g.canvas) return;
    var r = g.canvas.getBoundingClientRect();
    var hs = heroScreen(g); if (!hs) return;
    var dx = (e.clientX - r.left) - hs.x, dy = (e.clientY - r.top) - hs.y;
    var len = Math.hypot(dx, dy);
    if (len < 24) { g.touchMove = { x: 0, y: 0 }; return; }
    var m = Math.min(1, len / 120);
    g.touchMove = { x: dx / len * m, y: dy / len * m };
  }
  function stopSteer() { var g = G(); if (g) g.touchMove = { x: 0, y: 0 }; }
  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse') return;
    var g = G(); if (!g || !g.canvas || e.target !== g.canvas || g.mode !== 'play') return;
    steering = true; steerDownAt = Date.now();
    if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
    steerTo(e);
  });
  window.addEventListener('pointermove', function (e) {
    if (steering && e.pointerType === 'mouse') steerTo(e);
  });
  window.addEventListener('pointerup', function (e) {
    if (e.pointerType !== 'mouse' || !steering) return;
    steering = false;
    if (Date.now() - steerDownAt < 250) {
      clickTimer = setTimeout(function () { stopSteer(); clickTimer = null; }, 320);
    } else stopSteer();
  });
  function dlgButtons() {
    var dlg = document.getElementById('dialog');
    if (!dlg || dlg.classList.contains('hidden')) return [];
    return Array.prototype.slice.call(dlg.querySelectorAll('.choices button'));
  }
  function advanceDialog() {
    var g = G(); if (!g || g.mode !== 'dialogue') return false;
    var btns = dlgButtons();
    if (btns.length === 1) { btns[0].click(); return true; }
    return false;
  }
  var KEYDBG = window.__desktopKeys = { wc: '-', dc: '-', wb: '-', db: '-' };
  var lastAdvAt = 0;
  function isAdvanceKey(e) {
    return e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' ||
      e.key === 'e' || e.key === 'E' || e.key === 'Enter' || e.key === ' ';
  }
  function keyPath(path) {
    return function (e) {
      KEYDBG[path] = (e.code || '?') + '/' + (e.key || '?');
      if (e.repeat || !isAdvanceKey(e)) return;
      var now = Date.now();
      if (now - lastAdvAt < 300) return;
      if (advanceDialog()) { lastAdvAt = now; e.preventDefault(); }
    };
  }
  window.addEventListener('keydown', keyPath('wc'), true);
  document.addEventListener('keydown', keyPath('dc'), true);
  window.addEventListener('keydown', keyPath('wb'), false);
  document.addEventListener('keydown', keyPath('db'), false);
  if (/[?&]desktopdebug/.test(location.search)) {
    var kbd = document.createElement('div');
    kbd.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99999;background:rgba(10,8,6,.85);color:#9fe870;border:1px solid #3a5;padding:6px 10px;font:12px/1.5 monospace;border-radius:8px;pointer-events:none';
    document.body.appendChild(kbd);
    setInterval(function () {
      kbd.textContent = 'keys wc:' + KEYDBG.wc + ' dc:' + KEYDBG.dc + ' wb:' + KEYDBG.wb + ' db:' + KEYDBG.db;
    }, 300);
  }
  window.addEventListener('pointerdown', function (e) {
    var dlg = document.getElementById('dialog');
    if (!dlg || dlg.classList.contains('hidden')) return;
    if (!dlg.contains(e.target)) return;
    if (e.target.closest && e.target.closest('button')) return;
    advanceDialog();
  }, true);
  var hintShown = false;
  setInterval(function () {
    if (hintShown) return;
    var g = G(); if (!g || g.mode !== 'play') return;
    if (!(window.matchMedia && matchMedia('(pointer:fine)').matches)) return;
    hintShown = true;
    var d = document.createElement('div');
    d.textContent = 'Computer controls — WASD or arrow keys to move, or hold the mouse to steer · E: use / continue talk · Space: dodge · F: attack · 1: poultice · I: pack · Esc: pause';
    d.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9999;max-width:92vw;background:rgba(16,13,9,.88);color:#f3e6c8;border:1px solid rgba(232,131,58,.55);border-radius:999px;padding:8px 16px;font:14px/1.35 Georgia,serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .8s';
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.style.opacity = '1'; });
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { d.remove(); }, 900); }, 14000);
  }, 800);
})();
