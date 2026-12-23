/* Portfolio behaviour. No dependencies.
   Every effect degrades to a fully readable static page: the HTML already
   holds final values, and reduced-motion users get the end state at once. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---------------------------------------------------------------- theme */
  var themeBtn = document.getElementById('themeToggle');
  function effectiveTheme() {
    var set = root.getAttribute('data-theme');
    if (set) return set;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  function syncThemeColor() {
    var bg = getComputedStyle(document.body).backgroundColor;
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', bg); });
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      // background transitions over .4s; sample it once it has settled
      setTimeout(syncThemeColor, 450);
    });
  }

  /* ------------------------------------------------------- nav + progress */
  var nav = document.getElementById('nav');
  var bar = document.getElementById('progressBar');
  var timeline = document.getElementById('timeline');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (nav) nav.classList.toggle('is-scrolled', y > 12);
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (timeline && !reduceMotion) {
      // draw the timeline line as its section passes the lower third of the screen
      var r = timeline.getBoundingClientRect();
      var p = (window.innerHeight * 0.72 - r.top) / r.height;
      timeline.style.setProperty('--tl', Math.max(0, Math.min(1, p)).toFixed(3));
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  // mobile menu
  var menuBtn = document.getElementById('menuBtn');
  var navLinks = document.getElementById('navLinks');
  function setMenu(open) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('menu-open')); });
  if (navLinks) navLinks.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // scrollspy
  var spyLinks = {};
  document.querySelectorAll('.nav-links a[href^="#"]').forEach(function (a) { spyLinks[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(spyLinks).forEach(function (k) { spyLinks[k].classList.toggle('is-active', k === en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ------------------------------------------------------------- counters */
  function fmt(n, decimals, sep) {
    var s = n.toFixed(decimals);
    if (!sep) return s;
    var parts = s.split('.');
    var out = '';
    var int = parts[0];
    for (var i = 0; i < int.length; i++) {
      if (i && (int.length - i) % 3 === 0) out += ',';
      out += int[i];
    }
    return parts.length > 1 ? out + '.' + parts[1] : out;
  }
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var target = parseFloat(el.dataset.count);
    var decimals = parseInt(el.dataset.decimals || '0', 10);
    var sep = !!el.dataset.sep;
    if (reduceMotion || !isFinite(target)) { el.textContent = fmt(target, decimals, sep); return; }
    var dur = 1500, t0 = performance.now(), finished = false;
    var final = fmt(target, decimals, sep);
    function finish() { finished = true; el.textContent = final; }
    // Progress comes from the real clock, not the rAF timestamp. When rAF is
    // throttled (background tabs, low-power mode) a late frame can arrive
    // after the end, carrying an old timestamp, and overwrite the correct
    // final value with a mid-animation one - which is how 6,400 was showing
    // as 6,382. A wrong number on a portfolio is worse than no animation.
    function step() {
      if (finished) return;
      var t = Math.min(1, (performance.now() - t0) / dur);
      if (t >= 1) { finish(); return; }
      el.textContent = fmt(target * (1 - Math.pow(2, -10 * t)), decimals, sep);   // ease-out expo
      requestAnimationFrame(step);
    }
    el.textContent = fmt(0, decimals, sep);
    requestAnimationFrame(step);
    setTimeout(finish, dur + 80);   // guaranteed even if rAF never fires again
  }

  /* --------------------------------------------------------------- reveal */
  var reveals = document.querySelectorAll('.reveal');
  function reveal(el) {
    el.classList.add('is-in');
    el.querySelectorAll('[data-count]').forEach(countUp);
  }
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(reveal);
  }

  /* ------------------------------------------------- spotlight + magnetic */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.spot').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--sx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
      });
    });
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        el.style.setProperty('--mx', (dx * 0.18).toFixed(1) + 'px');
        el.style.setProperty('--my', (dy * 0.28).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--mx', '0px');
        el.style.setProperty('--my', '0px');
      });
    });
  }

  /* ---------------------------------------------------------- copy email */
  var toast = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }
  var copyBtn = document.getElementById('copyEmail');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = email; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        showToast(ok ? 'Email copied' : email);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(function () { showToast('Email copied'); }, fallback);
      } else { fallback(); }
    });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* =====================================================================
     Oscilloscope: a simulated bearing vibration and its live spectrum.

     The signal is the textbook picture of an outer-race bearing defect:
     shaft rotation at 1x and 2x, plus an impulse every time a rolling
     element strikes the defect (the BPFO rate), each impulse ringing a
     structural resonance and decaying. The spectrum underneath is a real
     radix-2 FFT of the latest 256 samples with a Hann window, so the peaks
     it shows are the frequencies actually present in the trace.
     ===================================================================== */
  var canvas = document.getElementById('scope');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  var FS = 4096;                 // virtual sample rate, Hz
  var N_FFT = 256;               // bin width = FS / N_FFT = 16 Hz
  var SHOW = 420;                // samples visible: ~0.1 s, about 11 impacts
  var STEP = 5;                  // samples advanced per frame (slow-motion)
  var SHAFT = 29.5, BPFO = 107, RES = 640;

  var buf = new Float32Array(SHOW);
  var n = 0;                     // global sample counter
  var seed = 7;
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  function sample(i) {
    var t = i / FS;
    var mod = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.35 * t);
    var shaft = 0.34 * Math.sin(2 * Math.PI * SHAFT * t) + 0.12 * Math.sin(2 * Math.PI * 2 * SHAFT * t + 0.9);
    var ph = t % (1 / BPFO);
    var ring = 1.05 * Math.exp(-ph * 330) * Math.sin(2 * Math.PI * RES * ph);
    var noise = (rand() - 0.5) * 0.09;
    return mod * (shaft + ring) + noise;
  }
  function push(k) {
    for (var j = 0; j < k; j++) {
      buf.copyWithin(0, 1);
      buf[SHOW - 1] = sample(n++);
    }
  }
  push(SHOW);   // start with a full screen of signal

  var hann = new Float32Array(N_FFT);
  for (var h = 0; h < N_FFT; h++) hann[h] = 0.5 - 0.5 * Math.cos((2 * Math.PI * h) / (N_FFT - 1));
  var re = new Float32Array(N_FFT), im = new Float32Array(N_FFT);
  var BINS = 104;                                   // 0 .. ~1.66 kHz
  var spec = new Float32Array(BINS);

  function fft() {
    var off = SHOW - N_FFT, i, j, k;
    for (i = 0; i < N_FFT; i++) { re[i] = buf[off + i] * hann[i]; im[i] = 0; }
    // bit-reversal permutation
    for (i = 1, j = 0; i < N_FFT; i++) {
      var bit = N_FFT >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        var tr = re[i]; re[i] = re[j]; re[j] = tr;
        var ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }
    for (var len = 2; len <= N_FFT; len <<= 1) {
      var ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < N_FFT; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < len / 2; k++) {
          var a = i + k, b = a + len / 2;
          var xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
          var ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
    for (k = 0; k < BINS; k++) {
      var mag = Math.sqrt(re[k] * re[k] + im[k] * im[k]) / (N_FFT / 4);
      var v = Math.log10(1 + 30 * mag) / Math.log10(31);       // perceptual scale
      spec[k] = spec[k] * 0.72 + v * 0.28;                       // smooth between frames
    }
  }

  var W = 0, H = 0, DPR = 1;
  function resize() {
    var r = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!running) draw();
  }

  var TRACE = '#d4ff5a';
  var MONO = '500 10px "JetBrains Mono", ui-monospace, monospace';

  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var pad = 14;
    var splitY = Math.round(H * 0.56);
    var tTop = pad, tBot = splitY - 10, tMid = (tTop + tBot) / 2;
    var sTop = splitY + 14, sBot = H - 22;

    // graticule
    ctx.strokeStyle = 'rgba(255,255,255,0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    var cols = 10, i;
    for (i = 0; i <= cols; i++) { var gx = Math.round(pad + ((W - 2 * pad) * i) / cols) + 0.5; ctx.moveTo(gx, tTop); ctx.lineTo(gx, tBot); }
    for (i = 0; i <= 4; i++) { var gy = Math.round(tTop + ((tBot - tTop) * i) / 4) + 0.5; ctx.moveTo(pad, gy); ctx.lineTo(W - pad, gy); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.moveTo(pad, Math.round(tMid) + 0.5); ctx.lineTo(W - pad, Math.round(tMid) + 0.5); ctx.stroke();

    // time trace, drawn twice: a wide soft glow, then the crisp line
    var amp = (tBot - tTop) * 0.42;
    var xs = (W - 2 * pad) / (SHOW - 1);
    function trace() {
      ctx.beginPath();
      for (var s = 0; s < SHOW; s++) {
        var x = pad + s * xs, y = tMid - buf[s] * amp;
        if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(212,255,90,0.16)'; ctx.lineWidth = 5; trace();
    ctx.strokeStyle = TRACE; ctx.lineWidth = 1.5; trace();

    // spectrum
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.moveTo(pad, sBot + 0.5); ctx.lineTo(W - pad, sBot + 0.5); ctx.stroke();
    var bw = (W - 2 * pad) / BINS;
    var sh = sBot - sTop;
    var grad = ctx.createLinearGradient(0, sTop, 0, sBot);
    grad.addColorStop(0, 'rgba(212,255,90,0.95)');
    grad.addColorStop(1, 'rgba(212,255,90,0.18)');
    ctx.fillStyle = grad;
    var peak = 1, peakV = 0;
    for (i = 1; i < BINS; i++) {
      var bh = Math.max(1, spec[i] * sh);
      ctx.fillRect(pad + i * bw + 0.5, sBot - bh, Math.max(1, bw - 1.5), bh);
      if (i > 3 && spec[i] > peakV) { peakV = spec[i]; peak = i; }
    }

    // annotations: the shaft line and the resonance band the impacts excite
    ctx.font = MONO; ctx.textBaseline = 'bottom';
    function mark(bin, label, align) {
      var x = pad + bin * bw + bw / 2;
      var y = sBot - spec[bin] * sh - 6;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.textAlign = align;
      ctx.fillText(label, x + (align === 'left' ? 6 : 0), Math.max(sTop + 10, y));
    }
    mark(2, '1× shaft', 'left');
    mark(peak, 'resonance ' + Math.round(peak * FS / N_FFT) + ' Hz', 'center');

    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.textAlign = 'right'; ctx.fillText('f (Hz) →', W - pad - 2, H - 6);
    ctx.textAlign = 'left'; ctx.fillText('0', pad + 2, H - 6);
  }

  // Only animate while the scope is on screen and the tab is visible.
  var running = false, onScreen = true, raf = 0, frame = 0;
  function loop() {
    if (!running) return;
    push(STEP);
    if ((frame++ & 1) === 0) fft();
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!running && !reduceMotion && onScreen && !document.hidden) { running = true; raf = requestAnimationFrame(loop); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  // settle the spectrum so the first frame (and the reduced-motion still)
  // already shows real peaks rather than empty bars
  for (var w = 0; w < 24; w++) { push(STEP); fft(); }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  resize();
  draw();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      onScreen = en[0].isIntersecting;
      if (onScreen) start(); else stop();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  // fonts arriving changes the label metrics; redraw once they land
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!running) draw(); });
  start();
})();
