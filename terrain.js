/* Hero "signal terrain": stacked waveforms in perspective, drawn back to
   front so each ridge occludes the ones behind it (the Unknown Pleasures
   look). Peaks come from flowing value noise under a centre envelope, the
   cursor raises a bump where it points, and every few seconds a pulse rolls
   from the horizon toward the viewer like an impact travelling through a
   structure.

   Exposes window.Terrain.state so anim.js can drive `riseTarget` (intro)
   and `flatten` (scroll). Works without anim.js: it rises on its own. */
(function () {
  'use strict';

  var canvas = document.getElementById('terrain');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;

  var ROWS = small ? 28 : 46;
  var PTS = small ? 80 : 150;

  var state = {
    rise: reduceMotion ? 1 : 0,                       // eased toward riseTarget
    riseTarget: root.classList.contains('intro') ? 0 : 1,
    flatten: 0,                                       // 0..1, set by scroll
    mx: -1, my: -1, mInfluence: 0                     // cursor, in field coords
  };
  window.Terrain = { state: state };

  /* ---- value noise ---- */
  function hash(i, j) {
    var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function vnoise(x, y) {
    var i = Math.floor(x), j = Math.floor(y);
    var fx = x - i, fy = y - j;
    var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(x, y) {
    return 0.62 * vnoise(x, y) + 0.28 * vnoise(x * 2.1, y * 2.1) + 0.1 * vnoise(x * 4.3, y * 4.3);
  }

  /* ---- colours follow the theme ---- */
  var BG = '#07080a', LINE = [212, 255, 90];
  function readColors() {
    var cs = getComputedStyle(document.body);
    BG = cs.backgroundColor || BG;
    var light = (root.getAttribute('data-theme') === 'light') ||
      (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: light)').matches);
    LINE = light ? [75, 107, 0] : [212, 255, 90];
  }
  readColors();
  document.addEventListener('themechange', function () { setTimeout(function () { readColors(); if (!running) draw(0); }, 60); });

  /* ---- geometry ---- */
  var W = 0, H = 0, DPR = 1;
  var horizon = 0, base = 0, cx = 0;
  function resize() {
    var r = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    horizon = H * (small ? 0.5 : 0.34);
    base = H * 1.04;
    cx = W * (small ? 0.5 : 0.64);
    if (!running) draw(lastT);
  }
  // depth z in [0,1] (0 = horizon) -> screen y of that row's baseline
  function rowY(z) { return horizon + (base - horizon) * (0.35 * z + 0.65 * z * z); }
  function rowSpread(z) { return W * (small ? 0.75 + 0.75 * z : 0.55 + 0.6 * z); }

  /* ---- cursor -> field coordinates ---- */
  window.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect();
    var y = e.clientY - r.top, x = e.clientX - r.left;
    if (y < horizon || y > r.height || x < 0 || x > r.width) { state.mInfluence = 0; return; }
    // invert rowY approximately by search; cheap and only on pointer move
    var z = 0, best = 1e9;
    for (var k = 0; k <= 40; k++) {
      var zz = k / 40, d = Math.abs(rowY(zz) - y);
      if (d < best) { best = d; z = zz; }
    }
    state.mx = (x - cx) / rowSpread(z) + 0.5;
    state.my = z;
    state.mInfluence = 1;
  }, { passive: true });
  canvas.parentElement.addEventListener('pointerleave', function () { state.mInfluence = 0; });

  /* ---- draw ---- */
  var mInf = 0;            // eased cursor influence
  var lastT = 0;
  function draw(t) {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var rise = state.rise * (1 - 0.85 * state.flatten);
    var flow = t * 0.00016;                          // terrain drifts toward the viewer
    var pulseZ = ((t * 0.00022) % 1.6) - 0.15;        // a pulse every ~7 s
    mInf += (state.mInfluence - mInf) * 0.08;
    var r, i;

    for (r = 0; r < ROWS; r++) {
      var z = r / (ROWS - 1);
      var y0 = rowY(z);
      var spread = rowSpread(z);
      var amp = (16 + (small ? 95 : 230) * Math.pow(z, 1.3)) * rise;
      var pulse = Math.exp(-((z - pulseZ) * (z - pulseZ)) / 0.0018);

      ctx.beginPath();
      for (i = 0; i < PTS; i++) {
        var u = i / (PTS - 1);
        var du = (u - 0.5) / 0.17;
        var env = Math.exp(-du * du) * 0.94 + 0.06;
        var n = fbm(u * 9 + 3.1, z * 5.2 - flow * 9);
        var h = env * Math.pow(Math.max(0, n - 0.3) / 0.7, 1.35);
        if (pulse > 0.01) h += pulse * env * 0.55 * (0.55 + 0.45 * Math.sin(u * 70 + t * 0.012));
        if (mInf > 0.01) {
          var bu = u - state.mx, bz = z - state.my;
          h += mInf * 0.9 * Math.exp(-(bu * bu) / 0.004 - (bz * bz) / 0.006);
        }
        var x = cx + (u - 0.5) * spread;
        var y = y0 - h * amp;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      // close the shape downward and fill with the page colour: this is what
      // makes nearer ridges hide the ones behind them
      ctx.lineTo(cx + 0.5 * spread, H + 4);
      ctx.lineTo(cx - 0.5 * spread, H + 4);
      ctx.closePath();
      ctx.fillStyle = BG;
      ctx.fill();

      var a = (0.1 + 0.75 * Math.pow(z, 1.1)) * (0.35 + 0.65 * state.rise);
      ctx.strokeStyle = 'rgba(' + LINE[0] + ',' + LINE[1] + ',' + LINE[2] + ',' + a.toFixed(3) + ')';
      ctx.lineWidth = 0.8 + 0.9 * z;
      ctx.stroke();
    }
  }

  /* ---- loop ---- */
  var running = false, onScreen = true, raf = 0, t0 = performance.now();
  function loop(now) {
    if (!running) return;
    if (root.classList.contains('anim-failed')) state.riseTarget = 1;
    state.rise += (state.riseTarget - state.rise) * 0.035;
    lastT = now - t0;
    draw(lastT);
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || reduceMotion || !onScreen || document.hidden) return;
    running = true; raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  resize();
  draw(9000);   // a settled still frame: the reduced-motion view, and the first paint

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      onScreen = en[0].isIntersecting;
      if (onScreen) start(); else stop();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  window.Terrain.redraw = function () { if (!running) draw(lastT); };
  start();
})();
