/* The Hollow Veil — motion patch v4 (hv-motion-4).
   Loaded after hv.js. Drives movement itself from its own animation-frame
   loop over the public state: HV.Ambient.list (critters), HV.Game.entities
   (monsters), HV.Kids.list. Draw wraps add the step bob/rock and idle breath.
   No new art: procedural transforms only.
   v4 (Nick's call, Dec 4 2026): the cat no longer travels in its sitting
   pose (it read as butt-scooting — the cat has only a sitting sprite).
   Instead it mostly sits in place and flips to look the other way every
   few seconds, with only short 10-20px relocations between long sits.
   Real cat walk frames are a separate art job on the bots' side; once
   they exist the short walks can use them. Everything else is v3.
   v3 fixes from the v2 live test: (a) critters whose home spot sits on a
   solid tile (the fence cat, the porch hound) could never take a step —
   the step check now lets a critter walk OFF a solid tile, only blocking
   entry into a new one; (b) the hound's own brain flips it back to sleep
   the frame it wakes when the hero is far, so while the hound is mid-prowl
   the patch re-asserts its watch pose each frame and releases it when the
   leg ends (it then lies back down on its own); (c) the kids' counter
   could go NaN before the kids are placed — finite guards added;
   (d) the debug critter counter now counts only ground wander kinds.
   Debug: open the game with ?motiondebug to see a live status badge.
   Kill switch: set HV.MOTION = false before this loads. */
(function () {
  if (window.HV && HV.MOTION === false) return;
  var TILE = 32;
  var STATS = window.__motionStats = { critDist: 0, enDist: 0, kidDist: 0, ticks: 0, wraps: '' };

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
  function tileBlocked(game, x, y) {
    if (!game || !game.area || !HV.getTile) return true;
    var ch = HV.getTile(game.area, Math.floor(x / TILE), Math.floor(y / TILE));
    if (ch == null) return true;
    if (HV.tileSolid && HV.tileSolid(ch)) return true;
    if (ch === '~' || ch === 'w') return true;
    var bl = game.area.buildings;
    if (bl) { var btx = Math.floor(x / TILE), bty = Math.floor(y / TILE); for (var bi = 0; bi < bl.length; bi++) { var bb = bl[bi]; if (btx >= bb.x && btx < bb.x + bb.w && bty >= bb.y && bty < bb.y + bb.h) return true; } }
    return false;
  }
  function solidAt(game, x, y, ox, oy) {
    /* blocked only when stepping from a walkable tile into a blocked one;
       a critter already standing on a blocked tile (fence, porch) may walk off it */
    if (!tileBlocked(game, x, y)) return false;
    if (ox != null && tileBlocked(game, ox, oy)) return false;
    return true;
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
    if (solidAt(m._game, nx, ny, o.x, o.y)) { m.tx = null; m.pause = 0.3; m.moving = false; return; }
    o.x = nx; o.y = ny;
    if (Math.abs(dx) > 0.5) o.facing = dx >= 0 ? 1 : -1;
    m.moving = true;
  }
  function trackPhase(o, stride, statKey) {
    var m = o._mv;
    var d = Math.hypot(o.x - m.px, o.y - m.py);
    m.phase += d / stride;
    m.moving = d > 0.12;
    m.px = o.x; m.py = o.y;
    if (statKey) STATS[statKey] += d;
  }
  function catSit(c, dt, m) {
    /* v4: sit and look around; short relocations only. No travelling
       while seated — the cat's only sprite is a sitting pose. */
    if (c.homeX == null) { c.homeX = m.hx; c.homeY = m.hy; }
    m.rest = false;
    if (m.catT == null) m.catT = 2 + Math.random() * 3;
    if (m.catWalk) {
      var dx = m.tx - c.x, dy = m.ty - c.y, len = Math.hypot(dx, dy) || 1;
      if (len < 3 || m.tx == null) { m.catWalk = false; m.tx = null; m.catT = 6 + Math.random() * 8; m.moving = false; return; }
      var step = Math.min(len, 16 * dt);
      var nx = c.x + dx / len * step, ny = c.y + dy / len * step;
      if (solidAt(m._game, nx, ny, c.x, c.y)) { m.catWalk = false; m.tx = null; m.catT = 4 + Math.random() * 4; m.moving = false; return; }
      c.x = nx; c.y = ny;
      if (Math.abs(dx) > 0.5) c.facing = dx >= 0 ? 1 : -1;
      m.moving = true;
      return;
    }
    m.moving = false;
    m.catT -= dt;
    if (m.catT <= 0) {
      if (Math.random() < 0.45) {
        c.facing = -(c.facing || 1); /* look the other way */
        m.catT = 2.5 + Math.random() * 3.5;
      } else {
        var ang = Math.random() * Math.PI * 2, r = 10 + Math.random() * 10;
        m.tx = c.homeX + Math.cos(ang) * r; m.ty = c.homeY + Math.sin(ang) * r * 0.8;
        m.catWalk = true;
      }
    }
  }
  function initMv(o) {
    if (!o._mv) o._mv = { tx: null, ty: null, pause: Math.random() * 2, phase: Math.random(), px: o.x, py: o.y, moving: false, hx: o.x, hy: o.y, rest: false };
    return o._mv;
  }

  /* ---------------- self-driven ticker ---------------- */
  var WANDER = { cat: { r: 46, sp: 16 }, deer: { r: 74, sp: 20 }, hound: { r: 50, sp: 17 }, chicken: { r: 42, sp: 14 }, turtle: { r: 30, sp: 4 }, box_turtle: { r: 30, sp: 3 } };
  var lastT = 0;
  function ticker(ts) {
    requestAnimationFrame(ticker);
    if (!window.HV || !HV.Game) return;
    var dt = Math.min(0.05, lastT ? (ts - lastT) / 1000 : 1 / 60);
    lastT = ts;
    if (dt <= 0) return;
    var game = HV.Game;
    if (game.mode !== 'play' || !game.state || !game.state.world) return;
    STATS.ticks++;
    var hero = game.state.world;
    /* critters */
    try {
      var L = HV.Ambient;
      if (L && L.list) L.list.forEach(function (c) {
        var m = initMv(c); m._game = game;
        var w = WANDER[c.kind];
        if (w && c.state === 'idle' && !c.partHide && !c.hidden && !c._shotLock && c.z < 4) {
          var gated = false;
          if (c.kind === 'hound') {
            if (c.pose === 'sleep' && !m.prowl) {
              /* mostly lie there (the settle draw shows it); sometimes get up and prowl */
              m.pause -= dt;
              if (m.pause <= 0 && Math.random() < 0.35) { c.pose = 'watch'; m.prowl = true; m.pause = 1 + Math.random() * 2; }
              gated = true;
            } else if (m.prowl) {
              c.pose = 'watch'; /* hold the wake: the game re-sleeps a far hound the same frame */
              m.prowlT = (m.prowlT || 0) + dt;
              if (m.prowlT > 24) { m.prowl = false; m.prowlT = 0; m.tx = null; c.pose = 'sleep'; }
            } else if (c.pose !== 'watch' && c.pose !== 'liftHead') gated = true;
          }
          if (c.kind === 'cat' && c.pose !== 'sit' && c.pose !== 'watch') gated = true;
          if (c.kind === 'deer' && c.pose !== 'idle' && c.pose !== 'graze') gated = true;
          if (hero && c.noticeR && Math.hypot(c.x - hero.x, c.y - hero.y) < c.noticeR + 8) gated = true;
          if (!gated) {
            if (c.kind === 'cat') {
              catSit(c, dt, m);
            } else {
              if (c.homeX == null) { c.homeX = m.hx; c.homeY = m.hy; }
              wander(c, dt, { x: c.homeX, y: c.homeY }, w.r, w.sp, 3.2);
              /* resting between legs: the hound sometimes settles where it stops */
              if (!m.moving && c.kind === 'hound') m.rest = Math.random() < 0.5;
              else if (m.moving) m.rest = false;
            }
          }
        }
        trackPhase(c, 11, WANDER[c.kind] ? 'critDist' : null);
      });
    } catch (e) {}
    /* monsters: patrol only the zone the engine freezes (hero far away) */
    try {
      (game.entities || []).forEach(function (en) {
        if (!en || !en.alive) return;
        var m = initMv(en); m._game = game;
        var skip = en.boss || en._first10 || en.winding || en.charging > 0 ||
          (HV.isStunned && HV.isStunned(en)) ||
          Math.hypot(en.x - hero.x, en.y - hero.y) < 250;
        if (!skip) {
          wander(en, dt, { x: m.hx, y: m.hy }, 46, Math.min(17, (en.speed || 70) * 0.25), 4);
          if (game.area) {
            en.x = clamp(en.x, 16, (game.area.w || 1) * TILE - 16);
            en.y = clamp(en.y, 16, (game.area.h || 1) * TILE - 16);
          }
        }
        trackPhase(en, 12, 'enDist');
      });
    } catch (e) {}
    /* kids: gait from real displacement, whatever state they are in */
    try {
      var K = HV.Kids;
      if (K && K.list) (K.list(game) || []).forEach(function (kid) {
        if (!isFinite(kid.x) || !isFinite(kid.y)) return;
        if (!kid._mv) kid._mv = { gait: 0, px: kid.x, py: kid.y };
        var m = kid._mv;
        if (!isFinite(m.px) || !isFinite(m.py)) { m.px = kid.x; m.py = kid.y; }
        var d = Math.hypot(kid.x - m.px, kid.y - m.py);
        if (!isFinite(d)) d = 0;
        if (d > 0.01) m.gait += d / 13;
        m.px = kid.x; m.py = kid.y;
        kid.gait = m.gait;
        kid._mvMoving = d > 0.12;
        STATS.kidDist += d;
      });
    } catch (e) {}
  }
  requestAnimationFrame(ticker);

  /* ---------------- draw wraps ---------------- */
  var AIR = { vulture: 1, bat: 1, moth: 1, firefly: 1 };
  function isAirC(c) { return !!(AIR[c.kind] || c.pose === 'flush' || c.pose === 'fly' || c.pose === 'lift' || (c.kind === 'whip' && c.z > 4)); }
  function installDraws() {
    var done = [];
    var L = HV.Ambient;
    if (L && wrap(L, 'pushSprites', function (prev, args) {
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
            } else if (c.pose === 'sleep' || c._mv.rest) {
              /* settled / lying down: lower, curled a touch, slow breath */
              ctx.translate(0, 2.2 * amp);
              ctx.scale(1.03, 0.88 + Math.sin(now * 0.9 + (c.seed || 0) * 9) * 0.012 * amp);
            } else if (c.pose === 'graze') {
              ctx.rotate(0.05 * amp);
              ctx.scale(1, 1 + Math.sin(now * 1.7 + (c.seed || 0) * 9) * 0.012 * amp);
            } else {
              ctx.scale(1, 1 + Math.sin(now * 1.7 + (c.seed || 0) * 9) * 0.012 * amp);
            }
            ctx.translate(-sx, -sy);
            try { orig(); } finally { ctx.restore(); }
          };
        });
      } catch (e) {}
      return r;
    })) done.push('critters');
    if (HV.Render && wrap(HV.Render, 'creature', function (prev, args) {
      var ctx = args[0], x = args[1], y = args[2], opts = args[4] || {};
      var en = opts.en;
      if (!en || !en._mv || !ctx) return prev.apply(this, args);
      var t = opts.t || 0, amp = lowFx() ? 0.5 : 1;
      /* Build 259: a foe breathing by its own frames stands still under them */
      if (!en.flying && !en._mv.moving && HV.idleLive259 && HV.idleLive259(en)) return prev.apply(this, args);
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
    })) done.push('monsters');
    if (wrap(HV, 'hv124KidDraw', function (prev, args) {
      var ctx = args[0], kid = args[1], x = args[2], y = args[3];
      if (!kid || !kid._mv || !ctx) return prev.apply(this, args);
      if (!kid._mvMoving && HV.idleLive259 && HV.idleLive259('spr122_npc_kid_' + String(kid.name).toLowerCase())) return prev.apply(this, args);
      ctx.save();
      ctx.translate(x, y + 13);
      if (kid._mvMoving) ctx.rotate(Math.sin(kid._mv.gait * Math.PI * 2) * 0.05);
      else ctx.scale(1, 1 + Math.sin((args[6] || 0) * 1.6 + kid._mv.gait) * 0.012);
      ctx.translate(-x, -(y + 13));
      try { return prev.apply(this, args); } finally { ctx.restore(); }
    })) done.push('kids');
    STATS.wraps = done.join('+') || 'none';
    return done.length > 0;
  }
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    var ok = false;
    try { if (window.HV) ok = installDraws(); } catch (e) {}
    if (ok || tries > 40) clearInterval(iv);
  }, 400);

  /* ---------------- debug badge (only with ?motiondebug) ---------------- */
  if (/[?&]motiondebug/.test(location.search)) {
    var bd = document.createElement('div');
    bd.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99999;background:rgba(10,8,6,.85);color:#9fe870;border:1px solid #3a5;padding:6px 10px;font:12px/1.5 monospace;border-radius:8px;pointer-events:none';
    document.body.appendChild(bd);
    setInterval(function () {
      bd.textContent = 'motion4 ticks:' + STATS.ticks + ' crit:' + Math.round(STATS.critDist) + 'px mon:' + Math.round(STATS.enDist) + 'px kid:' + Math.round(STATS.kidDist) + 'px wraps:' + STATS.wraps;
    }, 500);
  }
})();
