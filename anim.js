/* Motion layer: GSAP + ScrollTrigger + SplitText + ScrambleText.
   Everything here is enhancement; the page is complete without it. If the
   libraries fail to load, or anything below throws, the page is released
   (html.anim-failed) rather than left half-hidden.

   Native scrolling, deliberately. A JS smooth-scroller adds work to every
   frame, and on a modest laptop the browser's own scrolling is smoother. */
(function () {
  'use strict';

  var root = document.documentElement;

  function release() {
    root.classList.add('anim-failed');
    root.classList.remove('intro');
    if (window.Terrain) window.Terrain.state.riseTarget = 1;
  }

  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) { release(); return; }
  // The failsafe already released the page (the libraries arrived very late).
  // Someone may be reading it by now; do not start animating content away.
  if (root.classList.contains('anim-failed')) { root.classList.remove('intro'); return; }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var SplitText = window.SplitText;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  var hasScramble = !!window.ScrambleTextPlugin;
  if (hasScramble) gsap.registerPlugin(window.ScrambleTextPlugin);

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var terrain = window.Terrain ? window.Terrain.state : null;

  if (reduce) {
    clearTimeout(window.__releaseTimer);
    root.classList.remove('intro');
    root.classList.add('anim-ready');
    if (terrain) { terrain.rise = 1; terrain.riseTarget = 1; }
    return;
  }

  /* SplitText measures lines, so wait for the real fonts: first the
     (non-blocking) stylesheet, then the specific faces. Capped. */
  function fontsLoaded() {
    var link = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis"]');
    var sheet = (!link || link.media === 'all') ? Promise.resolve() : new Promise(function (r) {
      link.addEventListener('load', r, { once: true });
      link.addEventListener('error', r, { once: true });
    });
    return sheet.then(function () {
      if (!document.fonts || !document.fonts.load) return null;
      return Promise.all([
        document.fonts.load('400 1em "Instrument Serif"'),
        document.fonts.load('italic 400 1em "Instrument Serif"'),
        document.fonts.load('400 1em "Inter"'),
        document.fonts.load('400 1em "JetBrains Mono"')
      ]).then(function () { return document.fonts.ready; });
    });
  }

  // The loader counts while the fonts load in parallel; the curtain lifts
  // once both are done.
  var intro = root.classList.contains('intro');
  var calibrated = intro ? startCalibration() : Promise.resolve();
  Promise.race([fontsLoaded(), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
    try {
      var heroTl = buildHero();
      clearTimeout(window.__releaseTimer);
      root.classList.add('anim-ready');
      buildKickers();
      buildHeadings();
      buildReveals();
      buildCounters();
      buildFindings();
      buildCards();
      buildMarquee();
      buildTimeline();
      buildAbout();
      buildContact();
      buildWordmark();
      buildScrollChrome();
      if (finePointer) { buildCursor(); buildMagnetic(); buildTilt(); }
      window.addEventListener('load', function () { ScrollTrigger.refresh(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

      if (intro) calibrated.then(function () { liftCurtain(heroTl); });
      else gsap.delayedCall(0.15, function () { heroTl.play(); });
    } catch (err) {
      if (window.console) console.error('Animation layer failed; showing static page.', err);
      release();
    }
  });

  /* ================================================================ intro */
  function startCalibration() {
    var count = document.getElementById('loaderCount');
    var barEl = document.getElementById('loaderBar');
    var label = document.getElementById('loaderLabel');
    var start = window.__loader ? window.__loader.value() : 0;
    if (window.__loader) window.__loader.stop();
    var o = { v: start };
    var done;
    var p = new Promise(function (r) { done = r; });
    var tl = gsap.timeline({ onComplete: function () { done(); } });
    tl.to(o, {
      v: 100, duration: 0.35 + 0.9 * (1 - start / 100), ease: 'power2.inOut',
      onUpdate: function () {
        var v = Math.round(o.v);
        count.textContent = (v < 10 ? '00' : v < 100 ? '0' : '') + v;
        barEl.style.transform = 'scaleX(' + (o.v / 100) + ')';
      }
    }, 0);
    if (hasScramble) tl.to(label, { duration: 0.5, scrambleText: { text: 'READY', chars: '01#<>/', speed: 0.8 } }, '-=0.35');
    else tl.add(function () { label.textContent = 'READY'; }, '-=0.2');
    return p;
  }

  function liftCurtain(heroTl) {
    gsap.timeline({
      onComplete: function () {
        root.classList.remove('intro');
        try { sessionStorage.setItem('intro-seen', '1'); } catch (e) {}
      }
    })
      .to('.loader-inner', { y: -24, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 0.05)
      .to('#loader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, 0.25)
      .add(heroTl.paused(false), 0.4);
  }

  /* ================================================================= hero */
  var FACETS = [
    'AI & Software Engineer · Pune, India',
    'Two papers · Wiley & IEEE',
    'Evaluation first · CGPA 9.42',
    'Tabla Visharad · Four languages'
  ];

  function buildHero() {
    var tl = gsap.timeline({ paused: true });
    var split = SplitText.create('.ht-front .ht-split', { type: 'chars', charsClass: 'hc' });
    var lede = SplitText.create('.hero-lede', { type: 'lines', mask: 'lines', linesClass: 'hl-line' });

    gsap.set(['.hero-title', '.hero-eyebrow', '.hero-bottom', '.hero-hint'], { visibility: 'visible' });
    gsap.set(split.chars, { yPercent: 118, rotate: 6, transformOrigin: '0% 100%' });
    gsap.set(lede.lines, { yPercent: 105 });
    gsap.set(['.hero-eyebrow', '.hero-ctas .btn', '.hero-hint'], { autoAlpha: 0, y: 16 });

    tl.add(function () { if (terrain) terrain.riseTarget = 1; }, 0)
      .to('.hero-eyebrow', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0)
      .to(split.chars, {
        yPercent: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: 0.02,
        // drop the per-character transforms once settled, so the browser is
        // not left holding one composited layer per letter
        onComplete: function () { gsap.set(split.chars, { clearProps: 'transform' }); }
      }, 0.05)
      .to(lede.lines, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.07 }, 0.6)
      .to('.hero-ctas .btn', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 0.85)
      .to('.hero-hint', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 1.15)
      // one pass of the lens, so people learn there is something under it
      .add(function () { if (window.Lens) window.Lens.sweep(); }, 1.5)
      .add(startFacets, 2.2);

    if (hasScramble) {
      var eyebrow = document.getElementById('heroEyebrow');
      tl.to(eyebrow, { duration: 1.1, scrambleText: { text: FACETS[0], chars: 'upperCase', speed: 0.5, revealDelay: 0.15 } }, 0.1);
    }

    gsap.to('.hero-inner', {
      yPercent: -16, autoAlpha: 0.2, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    if (terrain) {
      ScrollTrigger.create({
        trigger: '.hero', start: 'top top', end: 'bottom top',
        onUpdate: function (self) { terrain.flatten = self.progress; }
      });
    }
    return tl;
  }

  // The eyebrow quietly decodes between facts. Same place, same type -
  // just never quite the same line twice in a row.
  function startFacets() {
    var el = document.getElementById('heroEyebrow');
    if (!el || !hasScramble) return;
    var i = 0, heroOn = true;
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: function (s) { heroOn = s.isActive; } });
    setInterval(function () {
      if (!heroOn || document.hidden) return;
      i = (i + 1) % FACETS.length;
      gsap.to(el, { duration: 1, scrambleText: { text: FACETS[i], chars: 'upperCase', speed: 0.5 } });
    }, 4800);
  }

  /* ========================================================= scroll chrome */
  function buildScrollChrome() {
    var nav = document.getElementById('nav');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: function (self) {
        if (!nav || nav.classList.contains('menu-open')) return;
        nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 320);
      }
    });
  }

  /* ============================================================== kickers */
  function buildKickers() {
    if (!hasScramble) return;
    document.querySelectorAll('.kicker .scramble').forEach(function (el) {
      var text = el.getAttribute('data-text');
      el.setAttribute('aria-label', text);
      el.textContent = '';
      gsap.to(el, {
        duration: 1.1, ease: 'none',
        scrambleText: { text: text, chars: '01<>/#*+=', speed: 0.6, revealDelay: 0.25 },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });
  }

  /* ============================================================= headings */
  function buildHeadings() {
    document.querySelectorAll('.split-lines').forEach(function (el) {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'sl', autoSplit: true,
        onSplit: function (self) {
          return gsap.from(self.lines, {
            yPercent: 110, duration: 1.15, ease: 'expo.out', stagger: 0.09,
            scrollTrigger: { trigger: el, start: 'top 86%', once: true }
          });
        }
      });
    });
  }

  /* ======================================================= generic reveals */
  function buildReveals() {
    gsap.set('[data-reveal]', { y: 40, autoAlpha: 0 });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%', once: true,
      onEnter: function (els) { gsap.to(els, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.09, overwrite: true }); }
    });
  }

  /* ============================================================= counters */
  function fmt(n, decimals, sep) {
    var s = n.toFixed(decimals);
    if (!sep) return s;
    var parts = s.split('.'), int = parts[0], out = '';
    for (var i = 0; i < int.length; i++) { if (i && (int.length - i) % 3 === 0) out += ','; out += int[i]; }
    return parts.length > 1 ? out + '.' + parts[1] : out;
  }
  function countTween(el, vars) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var sep = el.hasAttribute('data-sep');
    var final = fmt(target, decimals, sep);
    var o = { v: 0 };
    // keeps its true value until the count starts: a missed trigger shows
    // the right number, never "0"
    return gsap.to(o, Object.assign({
      v: target, duration: 1.6, ease: 'expo.out',
      onStart: function () { el.textContent = fmt(0, decimals, sep); },
      onUpdate: function () { el.textContent = fmt(o.v, decimals, sep); },
      onComplete: function () { el.textContent = final; }
    }, vars || {}));
  }
  function buildCounters() {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      if (el.closest('.findings-track')) return;
      var tw = countTween(el, { paused: true });
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () { tw.play(); } });
    });
  }

  /* ============================================== findings: horizontal pin */
  function buildFindings() {
    var section = document.querySelector('.findings-sec');
    var track = document.getElementById('findingsTrack');
    if (!section || !track) return;
    var cards = track.querySelectorAll('.finding');
    var fpNum = document.getElementById('fpNum');
    var fpBar = document.getElementById('fpBar');
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', function () {
      root.classList.add('findings-pinned');
      function distance() { return Math.max(0, track.scrollWidth - window.innerWidth); }
      var move = gsap.to(track, {
        x: function () { return -distance(); }, ease: 'none',
        scrollTrigger: {
          trigger: section, pin: true, start: 'top top',
          end: function () { return '+=' + distance(); },
          scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (self) {
            var idx = Math.min(cards.length, Math.floor(self.progress * cards.length) + 1);
            if (fpNum) fpNum.textContent = (idx < 10 ? '0' : '') + idx;
            if (fpBar) fpBar.style.transform = 'scaleX(' + self.progress + ')';
          }
        }
      });
      cards.forEach(function (card) {
        gsap.fromTo(card, { autoAlpha: 0.25, y: 30 }, {
          autoAlpha: 1, y: 0, ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: move, start: 'left 98%', end: 'left 60%', scrub: true }
        });
        var startsVisible = card.getBoundingClientRect().left < window.innerWidth * 0.85;
        card.querySelectorAll('[data-count]').forEach(function (el) {
          var tw = countTween(el, { paused: true });
          ScrollTrigger.create(startsVisible
            ? { trigger: section, start: 'top 65%', once: true, onEnter: function () { tw.play(); } }
            : { trigger: card, containerAnimation: move, start: 'left 96%', once: true, onEnter: function () { tw.play(); } });
        });
      });
      return function () { root.classList.remove('findings-pinned'); gsap.set(track, { clearProps: 'x' }); };
    });
    mm.add('(max-width: 1023px)', function () {
      cards.forEach(function (card) {
        gsap.from(card, { y: 50, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%', once: true } });
        card.querySelectorAll('[data-count]').forEach(function (el) {
          var tw = countTween(el, { paused: true });
          ScrollTrigger.create({ trigger: card, start: 'top 85%', once: true, onEnter: function () { tw.play(); } });
        });
      });
    });
  }

  /* ================================================================ cards */
  function buildCards() {
    var cards = gsap.utils.toArray('[data-card]');
    gsap.set(cards, { autoAlpha: 0, y: 50 });
    ScrollTrigger.batch(cards, {
      start: 'top 92%', once: true,
      onEnter: function (els) {
        gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.15, ease: 'expo.out', stagger: 0.09, onComplete: function () { gsap.set(els, { clearProps: 'transform' }); } });
      }
    });
    document.querySelectorAll('.delta').forEach(function (d) {
      gsap.from(d.querySelectorAll('.delta-bar'), {
        scaleX: 0, transformOrigin: '0% 50%', duration: 1.6, ease: 'expo.out', stagger: 0.18,
        scrollTrigger: { trigger: d, start: 'top 85%', once: true }
      });
    });
  }

  /* ============================================================== marquee */
  function buildMarquee() {
    document.querySelectorAll('.marquee').forEach(function (row) {
      var track = row.querySelector('.marquee-track');
      var original = track.innerHTML, guard = 0;
      while (track.scrollWidth < window.innerWidth * 1.2 && guard++ < 8) track.innerHTML += original;
      track.innerHTML += track.innerHTML;
      var tw = gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: track.scrollWidth / 2 / 45, ease: 'none', repeat: -1 });
      // only runs while it can be seen
      ScrollTrigger.create({ trigger: row, start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? tw.resume() : tw.pause(); } });
    });
  }

  /* ============================================================= timeline */
  function buildTimeline() {
    var tl = document.getElementById('timeline');
    if (!tl) return;
    gsap.fromTo(tl, { '--tl': 0 }, { '--tl': 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 72%', end: 'bottom 55%', scrub: 0.6 } });
    tl.querySelectorAll('.tl-item').forEach(function (item) {
      gsap.from(item.children, {
        x: -30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.06,
        scrollTrigger: { trigger: item, start: 'top 80%', once: true, onEnter: function () { item.classList.add('is-in'); } }
      });
    });
  }

  /* ================================================================ about */
  function buildAbout() {
    var clip = document.querySelector('.about-photo-clip');
    if (!clip) return;
    gsap.fromTo(clip, { clipPath: 'inset(100% 0% 0% 0% round 22px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.4, ease: 'expo.inOut',
      scrollTrigger: { trigger: '#aboutPhoto', start: 'top 82%', once: true }
    });
  }

  /* ============================================================== contact */
  function buildContact() {
    var card = document.getElementById('contactCard');
    var glow = document.getElementById('contactGlow');
    if (!card || !glow || !finePointer) return;
    var gx = gsap.quickTo(glow, 'x', { duration: 1.2, ease: 'power3.out' });
    var gy = gsap.quickTo(glow, 'y', { duration: 1.2, ease: 'power3.out' });
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      gx((e.clientX - r.left - r.width / 2) * 0.6);
      gy((e.clientY - r.top - r.height) * 0.6);
    });
    card.addEventListener('pointerleave', function () { gx(0); gy(0); });
  }

  /* ============================================================= wordmark */
  function buildWordmark() {
    var el = document.getElementById('wordmark');
    if (!el) return;
    var s = SplitText.create(el, { type: 'chars', charsClass: 'wm' });
    gsap.from(s.chars, {
      yPercent: 100, ease: 'none', stagger: 0.06,
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 }
    });
  }

  /* =============================================================== cursor */
  function buildCursor() {
    var cursor = document.getElementById('cursor');
    var dot = document.getElementById('cursorDot');
    var ring = document.getElementById('cursorRing');
    if (!cursor || !dot || !ring) return;
    root.classList.add('has-cursor');
    var dx = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3' });
    var dy = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3' });
    var rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
    var ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    var shown = false;
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!shown) { shown = true; cursor.classList.add('is-on'); gsap.set([dot, ring], { x: e.clientX, y: e.clientY }); }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { cursor.classList.remove('is-on'); shown = false; });
    document.addEventListener('pointerdown', function () { cursor.classList.add('is-down'); });
    document.addEventListener('pointerup', function () { cursor.classList.remove('is-down'); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target;
      var card = t.closest && t.closest('[data-card]');
      var link = t.closest && t.closest('a, button');
      var lensOn = t.closest && t.closest('.hero-title');
      cursor.classList.toggle('is-lens', !!lensOn);
      cursor.classList.toggle('is-card', !lensOn && !!card && !(link && link.classList.contains('text-link')));
      cursor.classList.toggle('is-link', !lensOn && !card && !!link);
    });
    document.querySelectorAll('[data-card]').forEach(function (card) {
      var main = card.querySelector('.card-link');
      if (!main) return;
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        window.open(main.href, '_blank', 'noopener');
      });
    });
  }

  /* ============================================================= magnetic */
  function buildMagnetic() {
    document.querySelectorAll('.magnetic').forEach(function (el) {
      var label = el.querySelector('.btn-label');
      var xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      var yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      var lx = label ? gsap.quickTo(label, 'x', { duration: 0.6, ease: 'power3' }) : null;
      var ly = label ? gsap.quickTo(label, 'y', { duration: 0.6, ease: 'power3' }) : null;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2);
        xTo(mx * 0.25); yTo(my * 0.35);
        if (lx) { lx(mx * 0.1); ly(my * 0.12); }
      });
      el.addEventListener('pointerleave', function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
        if (label) gsap.to(label, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
      });
    });
  }

  /* ================================================================= tilt */
  function buildTilt() {
    document.querySelectorAll('.tilt').forEach(function (card) {
      gsap.set(card, { transformPerspective: 1100 });
      var rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
      var ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 5); rx(-((e.clientY - r.top) / r.height - 0.5) * 5);
      });
      card.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }
})();
