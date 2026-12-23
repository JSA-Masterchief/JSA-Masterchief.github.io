/* Hero: a quiet terrain behind the headline, and the lens that reveals the
   headline hidden underneath it.

   Performance is deliberate here. The previous version redrew 46 rows x 150
   points at up to 1.75x resolution every frame and kept a laptop's main
   thread ~23% busy at idle. This one draws far fewer lines, at 1x, and at
   most 30 times a second, and stops completely when the hero is off screen
   or the tab is hidden.

   window.Terrain.state: anim.js drives riseTarget (intro) and flatten (scroll).
   window.Lens.sweep():  one pass of the lens across the headline, so people
                         discover there is something under it. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ================================================================ lens */
  var title = document.getElementById('heroTitle');
  var lens = { x: -1000, y: -1000, r: small ? 90 : 130, dirty: false, sweeping: false };
  function writeLens() {
    if (!lens.dirty || !title) return;
    lens.dirty = false;
    title.style.setProperty('--lx', lens.x.toFixed(1) + 'px');
    title.style.setProperty('--ly', lens.y.toFixed(1) + 'px');
    title.style.setProperty('--lr', lens.r + 'px');
  }
  function placeLens(clientX, clientY) {
    var r = title.getBoundingClientRect();
    lens.x = clientX - r.left; lens.y = clientY - r.top; lens.dirty = true;
    requestAnimationFrame(writeLens);       // at most one style write per frame
  }
  function hideLens() { lens.x = -1000; lens.y = -1000; lens.dirty = true; requestAnimationFrame(writeLens); }

  if (title && !reduce) {
    if (finePointer) {
      title.addEventListener('pointermove', function (e) { if (!lens.sweeping) placeLens(e.clientX, e.clientY); });
      title.addEventListener('pointerleave', function () { if (!lens.sweeping) hideLens(); });
    } else {
      // on a phone, the lens follows a finger on the headline, then fades
      var fade = 0;
      title.addEventListener('pointerdown', function (e) { clearTimeout(fade); placeLens(e.clientX, e.clientY); });
      title.addEventListener('pointermove', function (e) { clearTimeout(fade); placeLens(e.clientX, e.clientY); });
      title.addEventListener('pointerup', function () { fade = setTimeout(hideLens, 1400); });
    }
  }

  // One slow pass along the headline, left to right.
  function sweep() {
    if (!title || reduce) return;
    var r = title.getBoundingClientRect();
    var dur = 2600, t0 = performance.now();
    lens.sweeping = true;
    (function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;      // ease in-out
      lens.x = -lens.r + e * (r.width * 0.92 + lens.r);
      lens.y = r.height * (0.3 + 0.45 * Math.sin(e * Math.PI));            // dips through the middle line
      lens.dirty = true; writeLens();
      if (p < 1) requestAnimationFrame(frame);
      else { lens.sweeping = false; hideLens(); }
    })(t0);
  }
  window.Lens = { sweep: sweep };

  /* ============================================================= terrain */
  var canvas = document.getElementById('heroCanvas');
  var state = {
    rise: reduce ? 1 : 0,
    riseTarget: root.classList.contains('intro') ? 0 : 1,
    flatten: 0, mx: -1, my: -1, mInfluence: 0
  };
  window.Terrain = { state: state };
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  function hash(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(x, y) { return 0.7 * vnoise(x, y) + 0.3 * vnoise(x * 2.1, y * 2.1); }

  var ROWS = small ? 18 : 28, PTS = small ? 56 : 84;
  var W = 0, H = 0;
  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W); canvas.height = Math.round(H);     // 1x on purpose
    if (!running) draw(lastT);
  }
  function horizon() { return H * (small ? 0.55 : 0.38); }
  function rowY(z) { var h0 = horizon(), b = H * 1.04; return h0 + (b - h0) * (0.35 * z + 0.65 * z * z); }
  function rowSpread(z) { return W * (small ? 0.8 + 0.7 * z : 0.55 + 0.6 * z); }
  function cx() { return W * (small ? 0.5 : 0.66); }

  var mInf = 0, lastT = 9000;
  function draw(t) {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var rise = state.rise * (1 - 0.9 * state.flatten);
    if (rise < 0.01) return;
    var c = cx(), flow = t * 0.00012, pulseZ = ((t * 0.00018) % 1.6) - 0.15;
    mInf += (state.mInfluence - mInf) * 0.12;
    for (var r = 0; r < ROWS; r++) {
      var z = r / (ROWS - 1), y0 = rowY(z), spread = rowSpread(z);
      var amp = (12 + (small ? 70 : 190) * Math.pow(z, 1.3)) * rise;
      var pulse = Math.exp(-((z - pulseZ) * (z - pulseZ)) / 0.002);
      ctx.beginPath();
      for (var i = 0; i < PTS; i++) {
        var u = i / (PTS - 1), du = (u - 0.5) / 0.17;
        var env = Math.exp(-du * du) * 0.94 + 0.06;
        var h = env * Math.pow(Math.max(0, fbm(u * 8 + 3.1, z * 4.6 - flow * 9) - 0.3) / 0.7, 1.35);
        if (pulse > 0.02) h += pulse * env * 0.45 * (0.6 + 0.4 * Math.sin(u * 60 + t * 0.01));
        if (mInf > 0.02) { var bu = u - state.mx, bz = z - state.my; h += mInf * 0.8 * Math.exp(-(bu * bu) / 0.004 - (bz * bz) / 0.008); }
        var x = c + (u - 0.5) * spread, y = y0 - h * amp;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.lineTo(c + 0.5 * spread, H + 4); ctx.lineTo(c - 0.5 * spread, H + 4); ctx.closePath();
      ctx.fillStyle = '#09090b'; ctx.fill();
      ctx.strokeStyle = 'rgba(201,164,92,' + ((0.06 + 0.5 * Math.pow(z, 1.2)) * rise).toFixed(3) + ')';
      ctx.lineWidth = 1; ctx.stroke();
    }
  }

  window.addEventListener('pointermove', function (e) {
    var b = canvas.getBoundingClientRect(), y = e.clientY - b.top, x = e.clientX - b.left;
    if (y < horizon() || y > b.height || x < 0 || x > b.width) { state.mInfluence = 0; return; }
    var z = 0, best = 1e9;
    for (var k = 0; k <= 24; k++) { var zz = k / 24, d = Math.abs(rowY(zz) - y); if (d < best) { best = d; z = zz; } }
    state.mx = (x - cx()) / rowSpread(z) + 0.5; state.my = z; state.mInfluence = 1;
  }, { passive: true });

  var running = false, onScreen = true, raf = 0, t0 = performance.now(), lastDraw = 0;
  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (now - lastDraw < 40) return;                 // cap at ~25fps: slow motion needs no more
    lastDraw = now;
    if (root.classList.contains('anim-failed')) state.riseTarget = 1;
    state.rise += (state.riseTarget - state.rise) * 0.06;
    lastT = now - t0;
    draw(lastT);
  }
  function start() { if (running || reduce || !onScreen || document.hidden) return; running = true; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);
  resize(); draw(lastT);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) start(); else stop(); }).observe(canvas);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  start();
})();
