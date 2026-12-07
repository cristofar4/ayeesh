/* ==========================================================================
   Ayesh — page interactions
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var Art = window.AyeshArt;
  var Audio = window.AyeshAudio;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- static art ---------- */
  $$('[data-art]').forEach(function (n) {
    var kind = n.getAttribute('data-art');
    var finish = kind === 'cta' ? 'rose' : 'sandstone';
    n.innerHTML = Art.headphones34({ finish: finish });
  });

  /* ---------- hero scene ---------- */
  var stage = $('[data-stage]');
  var scene = stage ? new window.HeroScene(stage) : null;

  /* ---------- intro ---------- */
  function intro() {
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.nav__inner > *', { y: -30, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.35)
      .from('.hero__title .word', { yPercent: 115, rotate: 4, duration: 1.2, stagger: 0.07 }, 0.45)
      .from('[data-hero-in]', { y: 26, autoAlpha: 0, duration: 1, stagger: 0.1 }, 0.6)
      .fromTo('.hero__cards .fcard', { x: 50, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12, clearProps: 'transform' }, 0.8)
      .from('[data-hero-bar]', { y: 40, autoAlpha: 0, duration: 1.1 }, 1.0)
      .from('.hero__stage', { autoAlpha: 0, scale: 0.96, duration: 1.4 }, 0.4);
    if (reduced) tl.progress(1);
    if (scene) {
      var r = stage.getBoundingClientRect();
      var inView = r.top < window.innerHeight * 0.6 && r.bottom > 0;
      if (inView || reduced) gsap.delayedCall(reduced ? 0 : 0.6, function () { scene.play(); });
      else {
        scene.render();
        var io = new IntersectionObserver(function (en) {
          if (en[0].intersectionRatio >= 0.45) { io.disconnect(); scene.play(); }
        }, { threshold: [0, 0.45, 0.6] });
        io.observe(stage);
      }
    }
  }
  var started = false;
  function start() { if (started) return; started = true; intro(); }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(start, 650); });
  setTimeout(start, 1800);

  /* ---------- navigation ---------- */
  var nav = $('[data-nav]');
  var progress = $('[data-progress]');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 30);
    var goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (!document.body.classList.contains('menu-open')) {
      if (goingDown && y > 500) nav.classList.add('is-hidden');
      else if (goingUp || y < 500) nav.classList.remove('is-hidden');
    }
    lastY = y;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // sliding pill
  var links = $('.nav__links');
  var pill = $('.nav__pill');
  function movePill(a) {
    if (!a) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  function activeLink() { return $('.nav__links a.is-active'); }
  $$('.nav__links a').forEach(function (a) {
    a.addEventListener('mouseenter', function () { movePill(a); });
  });
  links.addEventListener('mouseleave', function () { movePill(activeLink()); });
  window.addEventListener('resize', function () { movePill(activeLink()); });
  setTimeout(function () { movePill(activeLink()); }, 50);
  if (document.fonts) document.fonts.ready.then(function () { movePill(activeLink()); });

  // scroll spy
  var spyTargets = $$('[data-spy]').map(function (a) { return document.getElementById(a.getAttribute('data-spy')); }).filter(Boolean);
  function spy() {
    var mid = window.innerHeight * 0.35, current = 'top';
    spyTargets.forEach(function (sec) { if (sec.getBoundingClientRect().top <= mid) current = sec.id; });
    var film = document.getElementById('film'), shop = document.getElementById('shop'), faq = document.getElementById('faq');
    // sections without a nav link fall back to the previous linked section
    [film, shop].forEach(function (s) { if (s && s.getBoundingClientRect().top <= mid && document.getElementById('reviews').getBoundingClientRect().top > mid) current = 'sound'; });
    if (faq && faq.getBoundingClientRect().top <= mid) current = 'about';
    $$('.nav__links a').forEach(function (a) {
      var on = a.getAttribute('data-spy') === current;
      if (on !== a.classList.contains('is-active')) a.classList.toggle('is-active', on);
    });
    if (!links.matches(':hover')) movePill(activeLink());
  }
  window.addEventListener('scroll', spy, { passive: true });

  // menu
  var burger = $('[data-burger]'), menu = $('[data-menu]');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) nav.classList.remove('is-hidden');
  }
  burger.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setMenu(false); closeModal(); }
  });

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduced) {
    $$('.magnetic').forEach(function (b) {
      var xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
      var yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.22);
        yTo((e.clientY - r.top - r.height / 2) * 0.3);
      });
      b.addEventListener('mouseleave', function () { xTo(0); yTo(0); });
    });
  }

  /* ---------- hero waves ---------- */
  (function waves() {
    var c = $('[data-waves]');
    if (!c) return;
    var ctx = c.getContext('2d'), w = 0, h = 0, dpr = 1;
    var energy = 0, target = 0, pulse = 0, visible = true;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);
    window.addEventListener('ayesh:music', function (e) { target = e.detail.on ? 1 : 0; });
    window.addEventListener('ayesh:beat', function () { pulse = 1; });
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(c);
    var N = 30;
    function draw(t) {
      requestAnimationFrame(draw);
      if (!visible) return;
      t /= 1000;
      energy += (target - energy) * 0.03;
      pulse *= 0.92;
      var lvl = Audio ? Audio.level() : 0;
      var e = energy * (0.5 + pulse * 0.6 + lvl * 0.8);
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < N; i++) {
        var k = i / (N - 1);
        var base = h * 0.62 + (k - 0.5) * h * 0.22;
        var amp = h * (0.1 + k * 0.05);
        ctx.beginPath();
        for (var x = -20; x <= w + 20; x += 10) {
          var nx = x / w;
          var y = base
            + Math.sin(nx * 5.2 + t * 0.45 + k * 1.6) * amp * 0.55
            + Math.sin(nx * 2.1 - t * 0.28 + k * 0.7) * amp
            + Math.sin(nx * 22 + t * 5 + k * 3) * e * 10 * Math.sin(nx * Math.PI);
          if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        var a = 0.06 + Math.sin(k * Math.PI) * 0.34 + e * 0.15;
        ctx.strokeStyle = 'rgba(' + (190 + k * 30 | 0) + ',' + (112 + k * 40 | 0) + ',' + (72 + k * 30 | 0) + ',' + a.toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    requestAnimationFrame(draw);
  })();

  /* ---------- marquee ---------- */
  (function marquee() {
    var track = $('[data-marquee]');
    if (!track) return;
    track.innerHTML += track.innerHTML;
    var x = 0, speed = 1, half = 0;
    function measure() { half = track.scrollWidth / 2; }
    measure(); window.addEventListener('resize', measure);
    var vel = 0;
    ScrollTrigger.create({ onUpdate: function (self) { vel = self.getVelocity(); } });
    gsap.ticker.add(function () {
      if (reduced) return;
      var boost = 1 + Math.min(6, Math.abs(vel) / 300);
      speed += ((vel < 0 ? -1 : 1) * boost - speed) * 0.08;
      vel *= 0.9;
      x -= speed * 0.9;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
    });
  })();

  /* ---------- reveals ---------- */
  if (!reduced) {
    gsap.set('[data-reveal]', { y: 50, autoAlpha: 0 });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      once: true,
      onEnter: function (batch) { gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.1, overwrite: true }); }
    });
    // parallax glow
    gsap.to('.sound__glow', { yPercent: 30, ease: 'none', scrollTrigger: { trigger: '.sound', scrub: true } });
    gsap.fromTo('.phone-frame', { rotate: -8, y: 40 }, { rotate: 2, y: -30, ease: 'none', scrollTrigger: { trigger: '.film', scrub: true } });
    gsap.fromTo('.shop__art', { rotate: -6 }, { rotate: 4, ease: 'none', scrollTrigger: { trigger: '.shop', scrub: true } });
  }

  /* ---------- counters ---------- */
  $$('[data-count]').forEach(function (n) {
    var end = parseFloat(n.getAttribute('data-count'));
    var suffix = n.getAttribute('data-suffix') || '';
    var o = { v: 0 };
    ScrollTrigger.create({
      trigger: n, start: 'top 92%', once: true,
      onEnter: function () {
        gsap.to(o, { v: end, duration: reduced ? 0 : 2, ease: 'power3.out', onUpdate: function () { n.textContent = Math.round(o.v) + suffix; } });
      }
    });
  });

  /* ---------- bento: battery ---------- */
  ScrollTrigger.create({
    trigger: '.tile--battery', start: 'top 85%', once: true,
    onEnter: function () { gsap.to('[data-battery-fill]', { width: '100%', duration: 2, ease: 'power3.out' }); }
  });

  /* ---------- bento: eq bars ---------- */
  $$('.eq-bars i').forEach(function (bar, i) {
    gsap.to(bar, { scaleY: function () { return 0.2 + Math.random() * 0.8; }, duration: 0.35 + (i % 4) * 0.08, repeat: -1, yoyo: true, repeatRefresh: true, ease: 'sine.inOut', delay: i * 0.03 });
  });

  /* ---------- bento: cushion ---------- */
  var cushion = $('.cushion');
  if (cushion) {
    cushion.addEventListener('pointerdown', function () { cushion.classList.add('is-pressed'); });
    ['pointerup', 'pointerleave'].forEach(function (ev) { cushion.addEventListener(ev, function () { cushion.classList.remove('is-pressed'); }); });
  }

  /* ---------- bento: touch ---------- */
  (function touch() {
    var dot = $('.touch__dot'), items = $$('.touch__list li');
    if (!dot) return;
    var tl = gsap.timeline({ repeat: -1 });
    function set(i) { return function () { items.forEach(function (li, k) { li.classList.toggle('is-on', k === i); }); }; }
    tl.add(set(0)).fromTo(dot, { top: '75%', scale: 1 }, { top: '20%', duration: 0.9, ease: 'power2.inOut' }).to({}, { duration: 0.6 })
      .add(set(1)).set(dot, { top: '50%' }).to(dot, { scale: 0.6, duration: 0.12, yoyo: true, repeat: 3 }).to({}, { duration: 0.7 })
      .add(set(2)).to(dot, { scale: 1.6, duration: 0.9, ease: 'power1.inOut' }).to(dot, { scale: 1, duration: 0.3 }).to({}, { duration: 0.5 });
  })();

  /* ---------- bento: ANC canvas ---------- */
  (function anc() {
    var c = $('[data-anc-canvas]'), btn = $('[data-anc-toggle]'), state = $('[data-anc-state]');
    if (!c) return;
    var ctx = c.getContext('2d'), on = false, mix = 0, visible = false, w, h;
    function size() { var d = Math.min(devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
    size(); window.addEventListener('resize', size);
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(c);
    btn.addEventListener('click', function () {
      on = !on; btn.setAttribute('aria-checked', String(on)); state.textContent = on ? 'ANC on' : 'ANC off';
    });
    // auto-demo once when it scrolls in
    ScrollTrigger.create({ trigger: c, start: 'top 70%', once: true, onEnter: function () { setTimeout(function () { if (!on) btn.click(); }, 1400); } });
    function noise(x, t) {
      return Math.sin(x * 0.09 + t * 7) * 0.35 + Math.sin(x * 0.23 - t * 11) * 0.25 + Math.sin(x * 0.051 + t * 3) * 0.3 + Math.sin(x * 0.57 + t * 17) * 0.12;
    }
    function draw(t) {
      requestAnimationFrame(draw);
      if (!visible) return;
      t /= 1000;
      mix += ((on ? 1 : 0) - mix) * 0.05;
      ctx.clearRect(0, 0, w, h);
      var mid = h / 2;
      for (var L = 0; L < 3; L++) {
        ctx.beginPath();
        for (var x = 0; x <= w; x += 3) {
          var n = noise(x + L * 40, t + L) * (1 - mix);
          var calm = Math.sin(x * 0.02 - t * 2 + L * 0.6) * 0.35 * mix;
          var env = Math.sin((x / w) * Math.PI);
          var y = mid + (n + calm) * h * 0.42 * env * (1 - L * 0.22);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        var r = 160 + (224 - 160) * mix, g = 150 + (169 - 150) * mix, b = 145 + (133 - 145) * mix;
        ctx.strokeStyle = 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + (0.9 - L * 0.28) + ')';
        ctx.lineWidth = L === 0 ? 2.5 : 1.3;
        ctx.stroke();
      }
    }
    requestAnimationFrame(draw);
  })();

  /* ---------- sound: EQ ---------- */
  (function eq() {
    var line = $('[data-eq-line]'), area = $('[data-eq-area]'), knobs = $('[data-eq-knobs]');
    var desc = $('[data-eq-desc]'), playBtn = $('[data-eq-play]'), playLabel = $('[data-eq-play-label]');
    if (!line) return;
    var DESC = {
      bass: 'Sub-bass lift for beats you feel in your chest.',
      balanced: 'Flat, honest tuning — the track exactly as mixed.',
      vocal: 'Forward mids so every lyric cuts through.',
      studio: 'Crisp, airy highs with tight, controlled lows.'
    };
    var cur = Object.assign({}, Audio.PROFILES.bass);
    var playing = false, current = 'bass';
    var NS = 'http://www.w3.org/2000/svg';
    var dots = [0, 1, 2, 3].map(function () {
      var g = document.createElementNS(NS, 'circle');
      g.setAttribute('r', 7); g.setAttribute('fill', '#15110f'); g.setAttribute('stroke', '#e0a985'); g.setAttribute('stroke-width', 3);
      knobs.appendChild(g); return g;
    });
    function y(db) { return 130 - db * 9; }
    function render() {
      var pts = [[0, y(cur.low * 1.05)], [120, y(cur.low)], [270, y(cur.mid * 0.6 + cur.low * 0.15)], [380, y(cur.mid)], [470, y(cur.pres)], [600, y(cur.high)]];
      var d = 'M ' + pts[0][0] + ' ' + pts[0][1];
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
        var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ' C ' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ', ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ', ' + p2[0] + ' ' + p2[1].toFixed(1);
      }
      line.setAttribute('d', d);
      area.setAttribute('d', d + ' L 600 260 L 0 260 Z');
      [pts[1], pts[3], pts[4], pts[5]].forEach(function (p, i) { dots[i].setAttribute('cx', i === 3 ? 580 : p[0]); dots[i].setAttribute('cy', i === 3 ? y(cur.high * 0.98) : p[1]); });
    }
    render();
    function select(name) {
      current = name;
      $$('.eq-tabs button').forEach(function (b) { var on = b.getAttribute('data-profile') === name; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
      gsap.to(cur, Object.assign({}, Audio.PROFILES[name], { duration: reduced ? 0 : 0.9, ease: 'elastic.out(1, 0.6)', onUpdate: render }));
      gsap.fromTo(desc, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.5 });
      desc.textContent = DESC[name];
      Audio.setProfile(name);
    }
    $$('.eq-tabs button').forEach(function (b) { b.addEventListener('click', function () { select(b.getAttribute('data-profile')); }); });
    function setPlaying(on) {
      playing = on;
      playBtn.classList.toggle('is-playing', on);
      playLabel.textContent = on ? 'Pause demo' : 'Play demo';
    }
    playBtn.addEventListener('click', function () {
      if (playing) { Audio.stop(); setPlaying(false); return; }
      window.dispatchEvent(new CustomEvent('ayesh:eq-demo'));
      if (Audio.start()) { Audio.setProfile(current); setPlaying(true); }
    });
    window.addEventListener('ayesh:hero-sound', function () { setPlaying(false); });
    ScrollTrigger.create({ trigger: '.sound', start: 'top bottom', end: 'bottom top', onLeave: stopDemo, onLeaveBack: stopDemo });
    function stopDemo() { if (playing) { Audio.stop(); setPlaying(false); } }
  })();

  /* ---------- sound: hotspots ---------- */
  (function hotspots() {
    var tip = $('[data-hotspot-tip]');
    $$('.hotspot').forEach(function (h) {
      function show() { $$('.hotspot').forEach(function (o) { o.classList.toggle('is-on', o === h); }); tip.textContent = h.getAttribute('data-tip'); tip.classList.add('is-on'); }
      h.addEventListener('mouseenter', show); h.addEventListener('focus', show); h.addEventListener('click', show);
    });
    var wrap = $('.anatomy');
    if (wrap) wrap.addEventListener('mouseleave', function () { tip.classList.remove('is-on'); $$('.hotspot').forEach(function (o) { o.classList.remove('is-on'); }); });
  })();

  /* ---------- film ---------- */
  var inline = $('[data-film-inline]'), unmute = $('[data-film-unmute]');
  var modal = $('[data-modal]'), modalVideo = $('[data-film-modal]');
  if (inline) {
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting && !modal.classList.contains('is-open')) { var p = inline.play(); if (p && p.catch) p.catch(function () {}); }
      else inline.pause();
    }, { threshold: 0.35 }).observe(inline);
    unmute.addEventListener('click', function () {
      inline.muted = !inline.muted;
      if (!inline.muted) { Audio.stop(); inline.currentTime = 0; inline.play(); }
      unmute.innerHTML = inline.muted
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor"/><path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>Tap for sound'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>Sound on';
      unmute.setAttribute('aria-label', inline.muted ? 'Turn sound on' : 'Turn sound off');
    });
  }
  var lastFocus = null;
  function openModal() {
    lastFocus = document.activeElement;
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    if (inline) inline.pause();
    Audio.stop();
    modalVideo.currentTime = 0;
    var p = modalVideo.play(); if (p && p.catch) p.catch(function () {});
    $('.modal__close').focus();
  }
  function closeModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    modalVideo.pause();
    if (lastFocus) lastFocus.focus();
  }
  $$('[data-open-film]').forEach(function (b) { b.addEventListener('click', openModal); });
  $$('[data-modal-close]').forEach(function (b) { b.addEventListener('click', closeModal); });

  /* ---------- shop ---------- */
  (function shop() {
    var art = $('[data-shop-art]'), label = $('[data-shop-finish]');
    var qty = 1, qtyOut = $('[data-qty-val]'), cart = 0, cartCount = $('[data-cart-count]'), cartBtn = $('[data-cart-btn]');
    function setFinish(f, animate) {
      var html = Art.headphones34({ finish: f });
      if (!animate) { art.innerHTML = html; label.textContent = Art.FINISHES[f].name; return; }
      gsap.timeline()
        .to(art, { autoAlpha: 0, scale: 0.85, rotate: -10, duration: 0.3, ease: 'power2.in' })
        .add(function () { art.innerHTML = html; label.textContent = Art.FINISHES[f].name; })
        .fromTo(art, { autoAlpha: 0, scale: 1.1, rotate: 8 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.9, ease: 'elastic.out(1, 0.7)' });
      var bg = { sandstone: 'linear-gradient(160deg,#f8f1eb,#e6d7ca)', midnight: 'linear-gradient(160deg,#e9e1db,#bfb1a6)', rose: 'linear-gradient(160deg,#fbefea,#efd2c7)' }[f];
      gsap.to('.shop__visual', { background: bg, duration: 0.6 });
    }
    setFinish('sandstone');
    $$('.swatch').forEach(function (s) {
      s.addEventListener('click', function () {
        $$('.swatch').forEach(function (o) { o.classList.toggle('is-active', o === s); o.setAttribute('aria-checked', String(o === s)); });
        setFinish(s.getAttribute('data-finish'), true);
      });
    });
    $$('[data-qty]').forEach(function (b) {
      b.addEventListener('click', function () { qty = Math.max(1, Math.min(9, qty + parseInt(b.getAttribute('data-qty'), 10))); qtyOut.textContent = qty; });
    });
    $('[data-add-cart]').addEventListener('click', function (e) {
      cart += qty;
      // fly a dot to the cart
      var from = e.currentTarget.getBoundingClientRect(), to = cartBtn.getBoundingClientRect();
      var visibleCart = to.width > 0 && !nav.classList.contains('is-hidden');
      var dot = document.createElement('span');
      dot.style.cssText = 'position:fixed;z-index:400;width:18px;height:18px;border-radius:50%;background:linear-gradient(140deg,#e9b48f,#a35a37);left:' + (from.left + from.width / 2 - 9) + 'px;top:' + (from.top + from.height / 2 - 9) + 'px;pointer-events:none';
      document.body.appendChild(dot);
      var tx = visibleCart ? to.left + to.width / 2 - 9 : window.innerWidth - 60, ty = visibleCart ? to.top + to.height / 2 - 9 : 30;
      gsap.timeline({ onComplete: function () { dot.remove(); } })
        .to(dot, { left: tx, duration: 0.8, ease: 'power1.inOut' }, 0)
        .to(dot, { top: ty, duration: 0.8, ease: 'back.in(1.4)' }, 0)
        .to(dot, { scale: 0.4, duration: 0.2 }, 0.6);
      nav.classList.remove('is-hidden');
      setTimeout(function () {
        cartCount.textContent = cart;
        cartCount.classList.add('has-items');
        cartCount.classList.remove('bump'); void cartCount.offsetWidth; cartCount.classList.add('bump');
        cartBtn.setAttribute('aria-label', 'Cart, ' + cart + ' items');
      }, 780);
      toast('Added ' + qty + ' × Wireless Pro (' + label.textContent + ') to your cart');
    });
  })();

  var toastEl = $('[data-toast]'), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  /* ---------- reviews ---------- */
  (function reviews() {
    var R = [
      ['Amara K.', 'Lagos', 'The bass is unreal. I wore them on a 9-hour flight and forgot they were on.', '#c98c69', '#7d4a32'],
      ['Tobi M.', 'Abuja', 'Noise cancelling is next level. My open-plan office just disappeared.', '#e6c2a8', '#a7735a'],
      ['Jordan O.', 'London', 'Paired in seconds, and the battery genuinely lasts all week.', '#8c6a5a', '#3e2b22'],
      ['Priya S.', 'Toronto', 'Vocals sound so clear. I hear details in songs I’ve played 100 times.', '#d4a487', '#8a5640'],
      ['Kwame A.', 'Accra', 'The Sandstone finish is gorgeous. People ask me about them every day.', '#b98468', '#6b3f2b'],
      ['Lena F.', 'Berlin', 'Comfier than anything I’ve owned. The cushions feel like clouds.', '#e2b9a0', '#9d6a52'],
      ['David N.', 'Nairobi', 'Switching between laptop and phone is seamless. Calls sound crisp.', '#a37762', '#55362a'],
      ['Sofia R.', 'Madrid', 'Studio mode is perfect for mixing. Honest, tight and detailed.', '#f0c9b2', '#b07a60'],
      ['Chidi E.', 'Enugu', 'Best headphones I’ve bought. Deep bass without the mud.', '#c4906f', '#704530'],
      ['Mia L.', 'Sydney', 'Gym, commute, sleep on the train. They do it all. Obsessed.', '#e8c4ad', '#a06e57']
    ];
    function card(r) {
      var ini = r[0].split(' ').map(function (s) { return s[0]; }).join('');
      return '<article class="rv-card"><span class="stars" aria-label="5 stars">★★★★★</span><p>“' + r[2] + '”</p><footer><span style="--a:' + r[3] + ';--b:' + r[4] + '">' + ini + '</span><div><b>' + r[0] + '</b><small>Verified buyer · ' + r[1] + '</small></div></footer></article>';
    }
    var row1 = $('[data-rv-row="1"]'), row2 = $('[data-rv-row="2"]');
    var a = R.slice(0, 5).map(card).join(''), b = R.slice(5).map(card).join('');
    row1.innerHTML = a + a + a; row2.innerHTML = b + b + b;
    [[row1, -1], [row2, 1]].forEach(function (pair) {
      var row = pair[0], dir = pair[1];
      var third = row.scrollWidth / 3;
      var tw = gsap.fromTo(row, { x: dir < 0 ? 0 : -third }, { x: dir < 0 ? -third : 0, duration: 45, ease: 'none', repeat: -1 });
      if (reduced) tw.pause();
      row.addEventListener('mouseenter', function () { gsap.to(tw, { timeScale: 0.15, duration: 0.6 }); });
      row.addEventListener('mouseleave', function () { gsap.to(tw, { timeScale: 1, duration: 0.6 }); });
    });
  })();

  /* ---------- FAQ: one open at a time ---------- */
  $$('.faq__list details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) $$('.faq__list details').forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- signup ---------- */
  var form = $('[data-signup]'), msg = $('[data-signup-msg]');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = form.querySelector('input');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
      msg.textContent = 'Please enter a valid email address.';
      gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      return;
    }
    msg.textContent = 'You’re on the list. Check your inbox for 10% off.';
    input.value = '';
  });

  var year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
