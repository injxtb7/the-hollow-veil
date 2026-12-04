/* The Hollow Veil — motion patch (hv-motion-1).
   Loaded after hv.js. Makes the world move without touching the bundle:
   1) Town critters wander (wrap HV.Ambient.tick).
   2) Out-of-aggro monsters patrol their spawn ground (wrap HV.Game.tickEnemies).
   3) Kids' step rhythm is re-derived from real ground speed (wrap HV.Kids.tick)
      and their sprite rocks as it steps (wrap HV.hv124KidDraw).
   4) Step bob/rock + idle breath at the two wrappable draw points
      (HV.Ambient.pushSprites, HV.Render.creature).
   No new art: all motion is procedural transforms of the existing sprites.
   Kill switch: set HV.MOTION = false before this loads. */
(function () {
  if (window.HV && HV.MOTION === false) return;
  var TILE = 32;
  function wrap(obj, key, fn) {
    if (!obj || typeof obj[key] !== 'function' || obj[key]._hvMotion) return false;
    var prev = obj[key];
    var w = function () { return fn.call(this, prev, arguments); };
    for (var k in prev) if (Object.prototype.hasOwnProperty.call(prev, k)) w[k] = prev[k];
    w._hvMotion = true;
    obj[key] = w;
    return true;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lowFx() { try { return !!(HV.LowFx && HV.LowFx.on && HV.LowFx.on()); } catch (e) { return false; } }
  function solidAt(game, x, y) {
    if (!game || !game.area || !HV.getTile) return true;
    var ch = HV.getTile(game.area, Math.floor(x / TILE), Math.floor(y / TILE));
    if (ch == null) return true;
    if (HV.tileSolid && HV.tileSolid(ch)) return true;
    if (ch === '~' || ch === 'w') return true;
    return false;
  }
  function wander(o, dt, home, radius, speed, pauseMax) {
    var m = o._mv;
    m.pause -= dt;
    if (m.tx == null || Math.hypot(o.x - m.tx, o.y - m.ty) < 4) {
      if (m.pause > 0) { m.moving = false; return; }
      var ang = Math.random() * Math.PI * 2, r = radius * (0.35 + Math.random() * 0.65);
      m.tx = home.x + Math.cos(ang) * r; m.ty = home.y + Math.sin(ang) * r * 0.8;
      m.pause = pauseMax * (0.4 + Math.random() * 0.6);
      return;
    }
    var dx = m.tx - o.x, dy = m.ty - o.y, len = Math.hypot(dx, dy) || 1;
    var step = Math.min(len, speed * dt);
    var nx = o.x + dx / len * step, ny = o.y + dy / len * step;
    if (solidAt(m._game, nx, ny)) { m.tx = null; m.pause = 0.3; m.moving = false; return; }
    o.x = nx; o.y = ny;
    if (Math.abs(dx) > 0.5) o.facing = dx >= 0 ? 1 : -1;
    m.moving = true;
  }
  function trackPhase(o, stride) {
    var m = o._mv;
    var d = Math.hypot(o.x - m.px, o.y - m.py);
    m.phase += d / stride;
    m.moving = d > 0.12;
    m.px = o.x; m.py = o.y;
  }
  function initMv(o) {
    if (!o._mv) o._mv = { tx: null, ty: null, pause: Math.random() * 2, phase: Math.random(), px: o.x, py: o.y, moving: false, hx: o.x, hy: o.y };
    return o._mv;
  }
  var WANDER = { cat: { r: 44, sp: 15 }, deer: { r: 72, sp: 20 }, hound: { r: 48, sp: 16 }, chicken: { r: 40, sp: 14 }, turtle: { r: 30, sp: 4 }, box_turtle: { r: 30, sp: 3 } };
  var AIR = { vulture: 1, bat: 1, moth: 1, firefly: 1 };
  function isAirC(c) { return !!(AIR[c.kind] || c.pose === 'flush' || c.pose === 'fly' || c.pose === 'lift' || (c.kind === 'whip' && c.z > 4)); }
  function installCritters() {
    var L = HV.Ambient;
    if (!L) return false;
    var okTick = wrap(L, 'tick', function (prev, args) {
      var game = args[0], dt = args[1] || 1 / 60;
      try {
        (L.list || []).forEach(function (c) {
          var m = initMv(c); m._game = game;
          var w = WANDER[c.kind];
          if (!w || c.state !== 'idle' || c.partHide || c.hidden || c._shotLock || c.z >= 4) return;
          if (c.kind === 'hound' && c.pose !== 'watch') return;
          if (c.kind === 'cat' && c.pose !== 'sit' && c.pose !== 'watch') return;
          if (c.kind === 'deer' && c.pose !== 'idle' && c.pose !== 'graze') return;
          var hero = game.state && game.state.world;
          if (hero && c.noticeR && Math.hypot(c.x - hero.x, c.y - hero.y) < c.noticeR + 8) return;
          if (c.homeX == null) { c.homeX = m.hx; c.homeY = m.hy; }
          wander(c, dt, { x: c.homeX, y: c.homeY }, w.r, w.sp, 3.2);
        });
      } catch (e) { }
      var r = prev.apply(this, args);
      try { (L.list || []).forEach(function (c) { trackPhase(c, 11); }); } catch (e) {}
      return r;
    });
    var okPush = wrap(L, 'pushSprites', function (prev, args) {
      var game = args[0], sprites = args[1], camX = args[2], camY = args[3], now = args[4] || 0;
      var n0 = sprites ? sprites.length : 0;
      var r = prev.apply(this, args);
      try {
        if (!sprites || !game || !game.ctx) return r;
        var expected = (L.list || []).filter(function (c) { return !(c.alpha < 0.04 || c.hidden || isAirC(c)); });
        var added = sprites.slice(n0);
        if (added.length !== expected.length) return r;
        var amp = lowFx() ? 0.5 : 1;
        added.forEach(function (sp, i) {
          var c = expected[i], orig = sp.draw;
          sp.draw = function () {
            if (!c._mv) return orig();
            var ctx = game.ctx;
            ctx.save();
            var sx = c.x - camX, sy = c.y - camY;
            ctx.translate(sx, sy);
            if (c._mv.moving) {
              var s = Math.sin(c._mv.phase * Math.PI * 2);
              ctx.translate(0, -Math.abs(s) * 1.7 * amp);
              ctx.rotate(s * 0.045 * amp);
            } else {
              ctx.scale(1, 1 + Math.sin(now * 1.7 + (c.seed || 0) * 9) * 0.012 * amp);
            }
            ctx.translate(-sx, -sy);
            try { orig(); } finally { ctx.restore(); }
          };
        });
      } catch (e) { }
      return r;
    });
    return okTick || okPush;
  }
  function installEnemies() {
    var G = HV.Game;
    if (!G) return false;
    var okTick = wrap(G, 'tickEnemies', function (prev, args) {
      var game = this, dt = args[0] || 1 / 60;
      try {
        var s = game.state, hero = s && s.world;
        (game.entities || []).forEach(function (en) {
          if (!en || !en.alive) return;
          var m = initMv(en); m._game = game;
          if (!hero || game.mode !== 'play' || en.boss || en._first10 || en.winding || en.charging > 0) return;
          if (HV.isStunned && HV.isStunned(en)) return;
          if (Math.hypot(en.x - hero.x, en.y - hero.y) < 250) return;
          wander(en, dt, { x: m.hx, y: m.hy }, 44, Math.min(16, (en.speed || 70) * 0.25), 4);
          if (game.area) {
            en.x = clamp(en.x, 16, (game.area.w || 1) * TILE - 16);
            en.y = clamp(en.y, 16, (game.area.h || 1) * TILE - 16);
          }
        });
      } catch (e) {}
      var r = prev.apply(this, args);
      try { (game.entities || []).forEach(function (en) { if (en && en._mv) trackPhase(en, 12); }); } catch (e) {}
      return r;
    });
    var okDraw = wrap(HV.Render, 'creature', function (prev, args) {
      var ctx = args[0], x = args[1], y = args[2], opts = args[4] || {};
      var en = opts.en;
      if (!en || !en._mv || !ctx) return prev.apply(this, args);
      var t = opts.t || 0, amp = lowFx() ? 0.5 : 1;
      ctx.save();
      ctx.translate(x, y);
      if (en.flying) {
        ctx.translate(0, Math.sin(t * 2.3 + en._mv.phase) * 2.2 * amp);
      } else if (en._mv.moving) {
        var s = Math.sin(en._mv.phase * Math.PI * 2);
        ctx.translate(0, -Math.abs(s) * 2 * amp);
        ctx.rotate(s * 0.05 * amp);
      } else {
        ctx.rotate(Math.sin(t * 0.8 + en._mv.phase * 7) * 0.018 * amp);
        ctx.scale(1, 1 + Math.sin(t * 1.5 + en._mv.phase * 5) * 0.01 * amp);
      }
      ctx.translate(-x, -y);
      try { return prev.apply(this, args); } finally { ctx.restore(); }
    });
    return okTick || okDraw;
  }
  function installKids() {
    var K = HV.Kids;
    if (!K) return false;
    var okTick = wrap(K, 'tick', function (prev, args) {
      var r = prev.apply(this, args);
      try {
        var game = args[0];
        (K.list(game) || []).forEach(function (kid) {
          if (!kid._mv) kid._mv = { gait: 0, px: kid.x, py: kid.y };
          var m = kid._mv;
          var d = Math.hypot(kid.x - m.px, kid.y - m.py);
          var st = kid.state;
          if (st === 'run' || st === 'chase' || st === 'dart' || st === 'skip') m.gait += d / 13;
          m.px = kid.x; m.py = kid.y;
          kid.gait = m.gait;
          kid._mvMoving = d > 0.12;
        });
      } catch (e) {}
      return r;
    });
    var okDraw = wrap(HV, 'hv124KidDraw', function (prev, args) {
      var ctx = args[0], kid = args[1], x = args[2], y = args[3];
      if (!kid || !kid._mv || !ctx) return prev.apply(this, args);
      ctx.save();
      ctx.translate(x, y + 13);
      if (kid._mvMoving) ctx.rotate(Math.sin(kid._mv.gait * Math.PI * 2) * 0.05);
      else ctx.scale(1, 1 + Math.sin((args[6] || 0) * 1.6 + kid._mv.gait) * 0.012);
      ctx.translate(-x, -(y + 13));
      try { return prev.apply(this, args); } finally { ctx.restore(); }
    });
    return okTick || okDraw;
  }
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    var done = false;
    try {
      if (window.HV) {
        installCritters(); installEnemies(); installKids();
        done = !!(HV.Ambient && HV.Ambient.tick._hvMotion && HV.Game && HV.Game.tickEnemies._hvMotion);
      }
    } catch (e) { }
    if (done || tries > 40) clearInterval(iv);
  }, 400);
})();
