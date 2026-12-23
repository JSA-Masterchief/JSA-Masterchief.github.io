/* Hero: the identity controller and the canvas behind it.

   The hero holds four identities - signal (the engineer), taal (the
   musician), phulkari (the roots), lab (the experimenter) - and shows one at
   a time. window.Hero.setMode() switches; anim.js listens and choreographs
   the transition. Without anim.js the switch still works: CSS swaps the
   headline, this file swaps the visual.

   One canvas draws whichever visual belongs to the active identity, and
   crossfades into the next on a switch:
     signal   - stacked waveforms in perspective (a signal terrain)
     taal     - a live Teentaal cycle, 16 beats, struck in order
     phulkari - a lattice of satin-stitched diamonds, breathing in waves
     lab      - graph paper (the findings blocks are DOM, see index.html)

   It only animates while the hero is on screen and the tab is visible. */
(function () {
  'use strict';

  var MODES = ['signal', 'taal', 'phulkari', 'lab'];
  var hero = document.getElementById('top');
  var canvas = document.getElementById('heroCanvas');
  if (!hero || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;

  var mode = hero.getAttribute('data-mode') || 'signal';
  var prev = null, mixStart = 0, MIX_MS = 750;
  var listeners = [];

  // anim.js drives riseTarget (intro) and flatten (scroll) for the terrain
  var state = {
    rise: reduce ? 1 : 0,
    riseTarget: root.classList.contains('intro') ? 0 : 1,
    flatten: 0, mx: -1, my: -1, mInfluence: 0
  };

  function setMode(m) {
    if (MODES.indexOf(m) < 0 || m === mode) return;
    prev = mode; mode = m; mixStart = performance.now();
    hero.setAttribute('data-mode', m);
    listeners.forEach(function (fn) { fn(m, prev); });
    if (!running) draw(lastT);
  }
  window.Hero = {
    modes: MODES,
    state: state,
    current: function () { return mode; },
    setMode: setMode,
    next: function () { setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); },
    onChange: function (fn) { listeners.push(fn); }
  };
  window.Terrain = { state: state };   // the scroll/intro hooks in anim.js

  /* ---------------------------------------------------------- geometry */
  var W = 0, H = 0, DPR = 1;
  function resize() {
    var r = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!running) draw(lastT);
  }

  /* ============================================================ signal */
  function hash(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(x, y) { return 0.62 * vnoise(x, y) + 0.28 * vnoise(x * 2.1, y * 2.1) + 0.1 * vnoise(x * 4.3, y * 4.3); }

  var ROWS = small ? 28 : 46, PTS = small ? 80 : 150;
  function horizon() { return H * (small ? 0.5 : 0.34); }
  function rowY(z) { var h0 = horizon(), b = H * 1.04; return h0 + (b - h0) * (0.35 * z + 0.65 * z * z); }
  function rowSpread(z) { return W * (small ? 0.75 + 0.75 * z : 0.55 + 0.6 * z); }
  function terrainCx() { return W * (small ? 0.5 : 0.64); }

  var mInf = 0;
  function drawSignal(t, alpha) {
    var cx = terrainCx();
    var rise = state.rise * (1 - 0.85 * state.flatten);
    var flow = t * 0.00016, pulseZ = ((t * 0.00022) % 1.6) - 0.15;
    mInf += (state.mInfluence - mInf) * 0.08;
    for (var r = 0; r < ROWS; r++) {
      var z = r / (ROWS - 1), y0 = rowY(z), spread = rowSpread(z);
      var amp = (16 + (small ? 95 : 230) * Math.pow(z, 1.3)) * rise;
      var pulse = Math.exp(-((z - pulseZ) * (z - pulseZ)) / 0.0018);
      ctx.beginPath();
      for (var i = 0; i < PTS; i++) {
        var u = i / (PTS - 1), du = (u - 0.5) / 0.17;
        var env = Math.exp(-du * du) * 0.94 + 0.06;
        var n = fbm(u * 9 + 3.1, z * 5.2 - flow * 9);
        var h = env * Math.pow(Math.max(0, n - 0.3) / 0.7, 1.35);
        if (pulse > 0.01) h += pulse * env * 0.55 * (0.55 + 0.45 * Math.sin(u * 70 + t * 0.012));
        if (mInf > 0.01) {
          var bu = u - state.mx, bz = z - state.my;
          h += mInf * 0.9 * Math.exp(-(bu * bu) / 0.004 - (bz * bz) / 0.006);
        }
        var x = cx + (u - 0.5) * spread, y = y0 - h * amp;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.lineTo(cx + 0.5 * spread, H + 4); ctx.lineTo(cx - 0.5 * spread, H + 4); ctx.closePath();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#07080a'; ctx.fill();          // occlusion: nearer ridges hide farther ones
      ctx.strokeStyle = 'rgba(212,255,90,' + ((0.1 + 0.75 * Math.pow(z, 1.1)) * (0.35 + 0.65 * state.rise)).toFixed(3) + ')';
      ctx.lineWidth = 0.8 + 0.9 * z; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ============================================================== taal
     Teentaal: 16 beats in four vibhags. Sam (X) on 1, tali on 5 and 13,
     khali (0) on 9. The playhead sweeps the cycle; each beat rings as it is
     struck, and the outer trace is the decaying stroke. */
  var BOLS = ['Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Tin', 'Tin', 'Ta', 'Ta', 'Dhin', 'Dhin', 'Dha'];
  var MARK = { 0: 'X', 4: '2', 8: '0', 12: '3' };
  function drawTaal(t, alpha) {
    // on a phone the ring sits behind the buttons: let it recede to texture
    if (small) alpha *= 0.32;
    ctx.globalAlpha = alpha;
    var cx = W * (small ? 0.5 : 0.76), cy = H * (small ? 0.8 : 0.43), R = Math.min(W, H) * (small ? 0.3 : 0.235);
    var period = 6400, ph = (t % period) / period, beatF = ph * 16, cur = Math.floor(beatF), frac = beatF - cur;
    var k, b;
    for (k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.arc(cx, cy, R * (0.55 + k * 0.15), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(232,176,74,' + (0.07 + k * 0.03) + ')'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.beginPath();
    for (var i = 0; i <= 360; i++) {
      var a = i / 360 * Math.PI * 2 - Math.PI / 2;
      var d = ((a + Math.PI / 2) / (Math.PI * 2) * 16 - beatF + 16) % 16;
      var amp = Math.exp(-d * 1.4) * 18 * Math.sin(i * 1.9 + t * 0.02);
      var r = R * 1.08 + amp, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255,106,61,.75)'; ctx.lineWidth = 1.6; ctx.stroke();
    for (b = 0; b < 16; b++) {
      var ang = b / 16 * Math.PI * 2 - Math.PI / 2, bx = cx + Math.cos(ang) * R, by = cy + Math.sin(ang) * R;
      var since = (cur - b + 16) % 16 + frac, hit = Math.exp(-since * 2.2);
      var khali = b >= 8 && b < 12;
      ctx.beginPath(); ctx.arc(bx, by, 6 + hit * 9, 0, Math.PI * 2);
      ctx.fillStyle = khali ? 'rgba(201,194,230,' + (0.25 + hit * 0.7) + ')' : 'rgba(232,176,74,' + (0.3 + hit * 0.7) + ')';
      ctx.fill();
      if (hit > 0.05) {
        ctx.beginPath(); ctx.arc(bx, by, 6 + hit * 9 + (1 - hit) * 26, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(232,176,74,' + hit * 0.6 + ')'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.font = (b === cur ? '600 ' : '400 ') + '13px Fraunces, Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = b === cur ? '#f4ead8' : 'rgba(201,194,230,.55)';
      ctx.fillText(BOLS[b], cx + Math.cos(ang) * R * 1.28, cy + Math.sin(ang) * R * 1.28);
      if (MARK[b] !== undefined) {
        ctx.font = '500 11px "JetBrains Mono", monospace'; ctx.fillStyle = '#ff6a3d';
        ctx.fillText(MARK[b], cx + Math.cos(ang) * R * 0.82, cy + Math.sin(ang) * R * 0.82);
      }
    }
    var pa = ph * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(pa) * R * 1.12, cy + Math.sin(pa) * R * 1.12);
    ctx.strokeStyle = 'rgba(244,234,216,.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'italic 400 22px Fraunces, Georgia, serif'; ctx.fillStyle = '#e8b04a'; ctx.fillText('Teentaal', cx, cy - 8);
    ctx.font = '500 11px "JetBrains Mono", monospace'; ctx.fillStyle = 'rgba(201,194,230,.6)'; ctx.fillText('16 beats · 4 × 4', cx, cy + 16);
    ctx.globalAlpha = 1;
  }

  /* =========================================================== phulkari */
  var THREADS = ['#ffb400', '#ff2d87', '#1fd38a', '#ff7a1a', '#ffe14d'];
  function drawPhulkari(t, alpha) {
    var x0 = small ? 0 : W * 0.56;
    var s = Math.max(46, Math.min(W, H) / 8);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, 0, W - x0, H); ctx.clip();
    for (var gy = -1; gy * s / 2 < H + s; gy++) {
      for (var gx = -1; x0 + gx * s < W + s; gx++) {
        var x = x0 + gx * s + (gy % 2 ? s / 2 : 0), y = gy * s / 2;
        var wave = 0.5 + 0.5 * Math.sin(t * 0.0016 - (gx * 0.6 + gy * 0.35));
        var sc = 0.32 + 0.6 * wave, hw = s / 2 * sc, hh = s / 2 * sc;
        ctx.save();
        ctx.beginPath(); ctx.moveTo(x, y - hh); ctx.lineTo(x + hw, y); ctx.lineTo(x, y + hh); ctx.lineTo(x - hw, y); ctx.closePath(); ctx.clip();
        ctx.strokeStyle = THREADS[Math.abs(gx * 3 + gy * 7) % THREADS.length];
        ctx.lineWidth = 1.6; ctx.globalAlpha = alpha * (0.55 + 0.45 * wave) * (small ? 0.4 : 1);
        for (var k = -s; k < s; k += 4) { ctx.beginPath(); ctx.moveTo(x - s + k, y - s); ctx.lineTo(x + k, y + s); ctx.stroke(); }
        ctx.restore();
      }
    }
    ctx.restore();
    // fade the lattice's leading edge into the ground so the copy stays clear
    if (!small) {
      var g = ctx.createLinearGradient(x0, 0, x0 + W * 0.16, 0);
      g.addColorStop(0, 'rgba(23,11,19,' + alpha + ')'); g.addColorStop(1, 'rgba(23,11,19,0)');
      ctx.fillStyle = g; ctx.fillRect(x0, 0, W * 0.16, H);
    }
    ctx.globalAlpha = 1;
  }

  /* ================================================================ lab */
  function drawLab(t, alpha) {
    // graph paper: a lab notebook under the findings blocks
    var step = 28;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1;
    for (var x = 0.5; x < W; x += step) {
      ctx.strokeStyle = (Math.round(x / step) % 5 === 0) ? 'rgba(35,55,255,.14)' : 'rgba(35,55,255,.06)';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (var y = 0.5; y < H; y += step) {
      ctx.strokeStyle = (Math.round(y / step) % 5 === 0) ? 'rgba(35,55,255,.14)' : 'rgba(35,55,255,.06)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  var RENDER = { signal: drawSignal, taal: drawTaal, phulkari: drawPhulkari, lab: drawLab };

  var lastT = 9000;
  function draw(t) {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var k = prev ? Math.min(1, (performance.now() - mixStart) / MIX_MS) : 1;
    if (k >= 1) prev = null;
    if (prev) RENDER[prev](t, 1 - k);
    RENDER[mode](t, k);
  }

  /* ------------------------------------------------------- cursor bump */
  window.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect();
    var y = e.clientY - r.top, x = e.clientX - r.left, h0 = horizon();
    if (y < h0 || y > r.height || x < 0 || x > r.width) { state.mInfluence = 0; return; }
    var z = 0, best = 1e9;
    for (var k = 0; k <= 40; k++) { var zz = k / 40, d = Math.abs(rowY(zz) - y); if (d < best) { best = d; z = zz; } }
    state.mx = (x - terrainCx()) / rowSpread(z) + 0.5; state.my = z; state.mInfluence = 1;
  }, { passive: true });
  hero.addEventListener('pointerleave', function () { state.mInfluence = 0; });

  /* -------------------------------------------------------------- loop */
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
    if (running || reduce || !onScreen || document.hidden) return;
    running = true; raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  resize();
  draw(lastT);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) start(); else stop(); }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  // the taal labels use Fraunces; redraw once it has actually loaded
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!running) draw(lastT); });
  start();
})();
