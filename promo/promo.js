/* ==========================================================================
   Ayesh — launch film, motion composition
   Fully deterministic: window.renderAt(t) draws the exact frame for time t,
   so the renderer can capture it frame by frame. Timings come from
   timeline.json (generated together with the soundtrack and voiceover).
   ========================================================================== */
(async function () {
  'use strict';

  var TL = await fetch('timeline.json').then(function (r) { return r.json(); });
  var M = TL.marks, W = 1080, H = 1920;
  var RENDER = /render/.test(location.search);
  if (RENDER) document.body.classList.add('render');
  var Art = window.AyeshArt;
  var cam = document.getElementById('cam');

  // ---- seeded random -------------------------------------------------------
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  var R = rng(1234);

  function html(s) { var d = document.createElement('div'); d.innerHTML = s.trim(); return d.firstChild; }
  function scene(id, inner) { var el = html('<section class="sc" id="' + id + '"><div class="sc-bg"></div>' + inner + '</section>'); cam.appendChild(el); return el; }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function canvas(sc) { var c = document.createElement('canvas'); c.width = W; c.height = H; sc.insertBefore(c, sc.children[1]); return c.getContext('2d'); }
  function wordsOf(line) { return TL.words.filter(function (w) { return w.line === line; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); }

  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="url(#sg)"/><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2c09d"/><stop offset="1" stop-color="#a65b37"/></linearGradient></defs></svg>';
  var HEART = '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" fill="#d0705a"/></svg>';
  var FIRE = '<svg viewBox="0 0 24 24"><path d="M12 22c4 0 7-2.7 7-6.6 0-3.6-2.6-6-4.2-8.6-.4 2-1.4 3.2-2.6 3.8.4-3.4-1.2-6.6-4-8.6.2 3.8-3.2 6.2-3.2 10.6C5 18.6 8 22 12 22Z" fill="#e0884f"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ==========================================================================
  // Scenes
  // ==========================================================================
  var hookWords = wordsOf('hook');
  var s1 = scene('s1',
    '<div class="soundon"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>Sound on</div>' +
    '<div class="hook"><span class="hl"><span class="hw">YOUR</span></span><span class="hl"><span class="hw">HEADPHONES</span></span><span class="hl"><span class="hw">HAVE</span> <span class="hw">BEEN</span></span><span class="hl"><span class="hw lying">LYING<i class="strike"></i></span></span><span class="hl"><span class="hw">TO</span> <span class="hw">YOU.</span></span></div>');

  var feelWords = wordsOf('feel');
  var s2 = scene('s2',
    '<div class="feel"><div class="sm"><span>This</span> <span>is</span> <span>what</span></div><div class="sm"><span>music</span> <span>is</span> <span>supposed</span> <span>to</span></div><div><span class="big grad">FEEL</span></div><div><span class="like">like.</span></div></div>');
  var ctx2 = canvas(s2);

  var s3 = scene('s3',
    '<div class="outline">SOUND</div><div class="meet"><div class="m1">Meet your new</div><div class="m2">favourite.</div></div>' +
    '<div class="hp" id="hp3" style="left:120px;top:640px;width:840px;height:900px">' + Art.headphones34({ finish: 'sandstone' }) + '</div>' +
    '<div class="sweep"></div><div class="chip chip--dark" style="top:1540px;opacity:0" id="chip3">Premium Wireless Headphones</div>');
  var ctx3 = canvas(s3);

  var NOISE = [['HONK!', 120, 90, 300, -12], ['bzzzz', 92, 640, 250, 8], ['TRAFFIC', 104, 70, 1380, 6], ['blah blah', 80, 560, 1480, -7], ['BEEP', 110, 760, 470, 14], ['CHATTER', 96, 60, 560, -4], ['DRILL', 100, 700, 1260, -10], ['NOISE', 140, 330, 1640, 3], ['ring ring', 76, 600, 1720, -5]];
  var s4 = scene('s4', '<div class="calm"></div>' +
    NOISE.map(function (n) { return '<div class="nz" style="font-size:' + n[1] + 'px;left:' + n[2] + 'px;top:' + n[3] + 'px;transform:rotate(' + n[4] + 'deg)">' + n[0] + '</div>'; }).join('') +
    '<div class="hp" id="hp4" style="left:210px;top:620px;width:660px;height:700px">' + Art.headphones34({ finish: 'sandstone' }) + '</div>' +
    '<div class="anc-pill"><i></i>Noise Cancelling ON</div>' +
    '<div class="quiet"><div class="q1">The whole world</div><div class="q2">goes <span class="grad">quiet.</span></div></div>');
  var ctx4 = canvas(s4);

  var s5 = scene('s5',
    '<svg class="ring" viewBox="0 0 700 700"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2c09d"/><stop offset=".5" stop-color="#d08a60"/><stop offset="1" stop-color="#a65b37"/></linearGradient></defs>' +
    '<circle cx="350" cy="350" r="300" fill="none" stroke="rgba(60,40,28,.08)" stroke-width="40"/>' +
    '<circle id="arc" cx="350" cy="350" r="300" fill="none" stroke="url(#rg)" stroke-width="40" stroke-linecap="round" stroke-dasharray="1885" stroke-dashoffset="1885" transform="rotate(-90 350 350)"/></svg>' +
    '<div class="count"><b id="cnt">0</b><small class="grad">H</small><span class="lbl">BATTERY</span></div>' +
    '<div class="stamp">1 <em>WEEK</em> · 1 CHARGE</div>' +
    '<div class="days">' + 'MTWTFSS'.split('').map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>');

  var s6 = scene('s6',
    '<div class="bass grad">BASS</div>' +
    '<div class="hp" id="hp6" style="left:250px;top:420px;width:580px;height:620px">' + Art.headphones34({ finish: 'midnight' }) + '</div>' +
    '<div class="crystal"><span>CRYSTAL</span> <span class="grad">CLEAR</span></div>');
  var ctx6 = canvas(s6);

  var s7 = scene('s7',
    '<div class="cloud" style="left:-80px;top:1220px;width:520px;height:260px"></div><div class="cloud" style="left:640px;top:1300px;width:560px;height:280px"></div><div class="cloud" style="left:620px;top:420px;width:360px;height:200px"></div>' +
    '<div class="soft">' + 'SO SOFT.'.split('').map(function (c) { return '<span>' + (c === ' ' ? '&nbsp;' : c) + '</span>'; }).join('') + '</div>' +
    '<div class="cushion"></div>');

  var AV = [['AK', '#c98c69', '#7d4a32'], ['TM', '#e6c2a8', '#a7735a'], ['JO', '#8c6a5a', '#3e2b22'], ['PS', '#d4a487', '#8a5640'], ['KA', '#b98468', '#6b3f2b'], ['LF', '#e2b9a0', '#9d6a52'], ['DN', '#a37762', '#55362a'], ['SR', '#f0c9b2', '#b07a60'], ['CE', '#c4906f', '#704530']];
  var avPos = AV.map(function (a, i) { var ang = -Math.PI * 0.92 + (i / (AV.length - 1)) * Math.PI * 0.84; return [540 + Math.cos(ang) * 425, 610 + Math.sin(ang) * 380]; });
  var s8 = scene('s8',
    '<div class="big-count"><span id="cnt8">0</span>+<small>LISTENERS</small></div>' +
    '<div class="stars">' + [0, 1, 2, 3, 4].map(function () { return STAR; }).join('') + '</div>' +
    AV.map(function (a, i) { return '<div class="av" style="left:' + avPos[i][0] + 'px;top:' + avPos[i][1] + 'px;background:linear-gradient(140deg,' + a[1] + ',' + a[2] + ')">' + a[0] + '</div>'; }).join('') +
    '<div class="bubble" style="left:70px;top:1090px">' + HEART + 'obsessed with these</div>' +
    '<div class="bubble" style="right:70px;top:1220px">the BASS ' + FIRE + '</div>' +
    '<div class="bubble" style="left:110px;top:1350px">' + STAR.replace('id="sg"', 'id="sg2"').replace('url(#sg)', 'url(#sg2)') + 'best buy this year</div>');

  var s9 = scene('s9',
    '<div class="logo"><div class="bars"><i style="height:40%"></i><i style="height:75%"></i><i style="height:100%"></i><i style="height:62%"></i><i style="height:32%"></i><i style="height:55%"></i><i style="height:28%"></i></div></div>' +
    '<div class="tag"><div>Feel Every Beat.</div><div>Live the <span class="grad">Sound.</span></div></div>' +
    '<div class="hp" id="hp9" style="left:295px;top:810px;width:490px;height:525px">' + Art.headphones34({ finish: 'sandstone' }) + '</div>' +
    '<div class="price">$249 <s>$299</s></div>' +
    '<div class="shop">Shop now <span>' + ARROW + '</span></div>' +
    '<div class="bio">LINK IN BIO</div>' +
    '<div class="finger"></div>');
  var ctx9 = canvas(s9);

  var scenes = [s1, s2, s3, s4, s5, s6, s7, s8, s9];
  var flash = document.getElementById('flash');

  // ==========================================================================
  // Master timeline
  // ==========================================================================
  gsap.set('.stamp', { xPercent: -50, rotation: -5, scale: 0 });
  gsap.set('.shop', { xPercent: -50, scale: 0 });
  gsap.set('.chip, .anc-pill', { xPercent: -50 });
  gsap.set('.stars svg, .av', { scale: 0 });
  gsap.set('.bars i', { scaleY: 0, transformOrigin: '50% 50%' });
  var tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
  function show(sc, t0, t1) { tl.set(sc, { visibility: 'visible' }, t0); if (t1 !== undefined) tl.set(sc, { visibility: 'hidden' }, t1); }
  function flashAt(t, peak, dur) { tl.fromTo(flash, { opacity: peak }, { opacity: 0, duration: dur || 0.35, ease: 'power2.out', immediateRender: false }, t); }

  // ---- S1 hook (0 – 2.4) ----
  show(s1, 0, 2.4);
  tl.fromTo('.soundon', { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.4 }, 0.1)
    .to('.soundon', { opacity: 0, duration: 0.3 }, 2.0);
  $$('.hook .hw', s1).forEach(function (w, i) {
    var t = hookWords[i] ? hookWords[i].t0 - 0.04 : 0.2 + i * 0.2;
    tl.fromTo(w, { opacity: 0, scale: 1.7, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power4.out' }, t);
  });
  var lying = $('.lying', s1);
  tl.to(lying, { keyframes: [
      { textShadow: '14px 0 0 rgba(255,60,60,.75), -14px 0 0 rgba(60,200,255,.75)', x: 10, duration: 0.05 },
      { textShadow: '-10px 0 0 rgba(255,60,60,.75), 10px 0 0 rgba(60,200,255,.75)', x: -12, duration: 0.05 },
      { textShadow: '6px 0 0 rgba(255,60,60,.6), -6px 0 0 rgba(60,200,255,.6)', x: 6, duration: 0.05 },
      { textShadow: '0 0 0 rgba(255,60,60,0), 0 0 0 rgba(60,200,255,0)', x: 0, duration: 0.08 }
    ] }, M.lying + 0.02)
    .to($('.strike', s1), { scaleX: 1, duration: 0.25, ease: 'power2.inOut' }, M.lying + 0.32)
    .to('.hook', { scale: 1.06, transformOrigin: '30% 50%', duration: 2.2, ease: 'none' }, 0)
    .to(s1, { keyframes: [{ x: 26, duration: 0.03 }, { x: -34, duration: 0.03 }, { x: 18, duration: 0.03 }, { x: -8, duration: 0.03 }, { x: 0, duration: 0.03 }] }, 2.24)
    .to('.hook', { filter: 'blur(6px)', opacity: 0.4, duration: 0.15 }, 2.25);
  flashAt(2.4, 0.55, 0.25);

  // ---- S2 feel (2.4 – 4.8) ----
  show(s2, 2.4, 4.8);
  $$('.feel .sm span', s2).forEach(function (w, i) {
    var t = feelWords[i] ? feelWords[i].t0 - 0.03 : 2.5 + i * 0.15;
    tl.fromTo(w, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.25 }, t);
  });
  tl.fromTo('.feel .big', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2.2)' }, M.feel - 0.05)
    .fromTo('.feel .like', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.25 }, (feelWords[8] || { t0: 4.5 }).t0 - 0.03)
    .to('.feel', { scale: 9, transformOrigin: '50% 58%', filter: 'blur(16px)', duration: 0.28, ease: 'power3.in' }, 4.52);
  flashAt(4.8, 1, 0.45);

  // ---- S3 meet (4.8 – 7.8) ----
  show(s3, 4.8, 8.0);
  tl.fromTo('#hp3', { y: 700, scale: 0.35, rotation: -32, filter: 'blur(18px)' }, { y: 0, scale: 1, rotation: 0, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out' }, 4.8)
    .fromTo('.outline', { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: 3, ease: 'power2.out' }, 4.8)
    .fromTo('.meet .m1', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3 }, M.meet - 0.03)
    .fromTo('.meet .m2', { opacity: 0, scale: 1.3, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.4 }, M.favourite - 0.05)
    .fromTo('.sweep', { x: 0 }, { x: 2100, duration: 0.9, ease: 'power2.inOut' }, 5.9)
    .fromTo('#chip3', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4 }, 6.25)
    .to('#hp3', { y: -24, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 5.7)
    .to(s3, { x: -1080, filter: 'blur(26px)', duration: 0.2, ease: 'power3.in' }, 7.62);

  // ---- S4 anc (7.8 – 11.4) ----
  show(s4, 7.8, 11.7);
  tl.fromTo(s4, { x: 1080, filter: 'blur(26px)' }, { x: 0, filter: 'blur(0px)', duration: 0.25, ease: 'power3.out', immediateRender: false }, 7.8)
    .fromTo('#hp4', { scale: 0.9 }, { scale: 1, duration: 0.6 }, 7.8)
    .fromTo('.anc-pill', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2.5)' }, M.tap + 0.1)
    .to('.calm', { opacity: 1, duration: 0.7, ease: 'power2.inOut' }, M.world)
    .fromTo('.quiet .q1', { opacity: 0, letterSpacing: '-0.06em' }, { opacity: 1, letterSpacing: '0.01em', duration: 0.9 }, M.world + 0.05)
    .fromTo('.quiet .q2', { opacity: 0, letterSpacing: '-0.08em', y: 20 }, { opacity: 1, letterSpacing: '-0.02em', y: 0, duration: 1.0 }, M.world + 0.45)
    .to('#hp4', { y: -20, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, M.world + 0.2);
  $$('.nz', s4).forEach(function (n, i) {
    var a = Math.atan2(parseFloat(n.style.top) - 960, parseFloat(n.style.left) - 540);
    tl.to(n, { x: Math.cos(a) * 520, y: Math.sin(a) * 520, opacity: 0, scale: 0.4, filter: 'blur(12px)', duration: 0.6, ease: 'power2.in' }, M.world - 0.1 + i * 0.03);
  });

  // ---- S5 battery (11.4 – 15.0) ----
  show(s5, 11.25, 15.0);
  tl.fromTo(s5, { clipPath: 'circle(0% at 50% 45%)' }, { clipPath: 'circle(75% at 50% 45%)', duration: 0.45, ease: 'power3.inOut', immediateRender: false }, 11.2)
    .to('#arc', { attr: { 'stroke-dashoffset': 0 }, duration: 1.35, ease: 'power2.inOut' }, M.forty)
    .fromTo('.count', { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4 }, 11.4)
    .to('.stamp', { scale: 1, duration: 0.5, ease: 'back.out(3)' }, M.week - 0.02)
    .fromTo('.ring', { scale: 1 }, { scale: 1.04, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false }, M.week);
  $$('.days span', s5).forEach(function (d, i) {
    tl.to(d, { background: '#16110e', color: '#f0bf9c', scale: 1.08, duration: 0.15 }, M.week + 0.15 + i * 0.12)
      .to(d, { scale: 1, duration: 0.2 }, M.week + 0.3 + i * 0.12);
  });
  var cntObj = { v: 0 }, cntEl = $('#cnt');
  tl.to(cntObj, { v: 40, duration: 1.2, ease: 'power2.out', onUpdate: function () { cntEl.textContent = Math.round(cntObj.v); } }, M.forty + 0.1);
  tl.to(s5, { y: -1920, filter: 'blur(26px)', duration: 0.2, ease: 'power3.in' }, 14.82);

  // ---- S6 hifi (15.0 – 18.6) ----
  show(s6, 15.0, 18.6);
  tl.fromTo(s6, { y: 1920, filter: 'blur(26px)' }, { y: 0, filter: 'blur(0px)', duration: 0.25, immediateRender: false }, 15.0)
    .fromTo($$('.crystal span', s6), { opacity: 0, y: -60, filter: 'blur(12px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.35, stagger: 0.18 }, M.crystal)
    .fromTo('.bass', { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1, duration: 0.25, ease: 'power4.out' }, M.bass - 0.04)
    .fromTo('#hp6', { scale: 1 }, { scale: 1.16, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false }, M.bass)
    .to(s6, { scale: 1.25, opacity: 0, filter: 'blur(20px)', duration: 0.18, ease: 'power2.in' }, 18.44);
  flashAt(M.bass, 0.35, 0.3);
  flashAt(18.6, 0.6, 0.35);

  // ---- S7 comfort (18.6 – 21.6) ----
  show(s7, 18.6, 21.6);
  tl.fromTo(s7, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, immediateRender: false }, 18.6)
    .fromTo($$('.soft span', s7), { opacity: 0, y: -140, scaleY: 1.4 }, { opacity: 1, y: 0, scaleY: 1, duration: 0.7, stagger: 0.05, ease: 'elastic.out(1, 0.45)' }, M.soft - 0.2)
    .fromTo('.cushion', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.8)' }, 18.65)
    .to('.cushion', { scaleX: 1.14, scaleY: 0.8, duration: 0.14, ease: 'power2.out' }, M.soft)
    .to('.cushion', { scaleX: 1, scaleY: 1, duration: 0.8, ease: 'elastic.out(1.1, 0.3)' }, M.soft + 0.14)
    .to('.cushion', { scaleX: 1.1, scaleY: 0.85, duration: 0.14, ease: 'power2.out' }, M.soft + 0.9)
    .to('.cushion', { scaleX: 1, scaleY: 1, duration: 0.8, ease: 'elastic.out(1.1, 0.3)' }, M.soft + 1.04)
    .to($$('.cloud', s7), { x: function (i) { return i % 2 ? -80 : 90; }, duration: 3, ease: 'none' }, 18.6)
    .to(s7, { x: 1080, filter: 'blur(26px)', duration: 0.2, ease: 'power3.in' }, 21.42);

  // ---- S8 proof (21.6 – 25.2) ----
  show(s8, 21.6, 25.2);
  tl.fromTo(s8, { x: -1080, filter: 'blur(26px)' }, { x: 0, filter: 'blur(0px)', duration: 0.25, immediateRender: false }, 21.6);
  var c8 = { v: 0 }, c8El = $('#cnt8');
  tl.to(c8, { v: 10000, duration: 1.1, ease: 'power3.out', onUpdate: function () { c8El.textContent = Math.round(c8.v / 10) * 10 >= 10000 ? '10,000' : Math.round(c8.v).toLocaleString('en-US'); } }, M.ten - 0.05);
  $$('.av', s8).forEach(function (a, i) { tl.to(a, { scale: 1, duration: 0.45, ease: 'back.out(2.6)' }, M.over + 0.2 + i * 0.16); });
  $$('.stars svg', s8).forEach(function (s, i) { tl.to(s, { scale: 1, duration: 0.4, ease: 'back.out(3)' }, M.ten + 0.9 + i * 0.08); });
  $$('.bubble', s8).forEach(function (b, i) { tl.fromTo(b, { opacity: 0, y: 60, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(2)' }, 23.3 + i * 0.4); });

  // ---- S9 cta (25.2 – end) ----
  show(s9, 25.2);
  flashAt(25.2, 1, 0.5);
  tl.to($$('.bars i', s9), { scaleY: 1, duration: 0.5, stagger: 0.06, ease: 'back.out(2.5)' }, 25.25)
    .fromTo('.bars', { scale: 0.6 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, 25.25)
    .fromTo('.tag div:nth-child(1)', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4 }, M.every - 0.3)
    .fromTo('.tag div:nth-child(2)', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4 }, M.live - 0.05)
    .fromTo('#hp9', { y: 400, opacity: 0, rotation: 12 }, { y: 0, opacity: 1, rotation: 0, duration: 1, ease: 'expo.out' }, 25.5)
    .to('#hp9', { y: -20, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 26.5)
    .to('.price', { opacity: 1, duration: 0.4 }, M.tap2 - 0.5)
    .to('.shop', { scale: 1, duration: 0.5, ease: 'back.out(2.2)' }, M.tap2 - 0.4)
    .fromTo('.finger', { opacity: 0, left: 860, top: 1800 }, { opacity: 1, left: 680, top: 1540, duration: 0.4, ease: 'power2.out' }, M.tap2 - 0.35)
    .to('.finger', { scale: 0.7, duration: 0.1 }, M.tap2 + 0.05)
    .to('.shop', { scale: 0.93, duration: 0.1 }, M.tap2 + 0.05)
    .to('.shop', { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' }, M.tap2 + 0.15)
    .to('.finger', { scale: 1, opacity: 0, duration: 0.4 }, M.tap2 + 0.2)
    .to('.bio', { opacity: 1, duration: 0.4 }, M.tap2 + 0.4)
    .to('#s9 .logo, #s9 .tag', { y: -10, duration: 4, ease: 'none' }, 27.5)
    .fromTo(s9, { scale: 1 }, { scale: 1.04, duration: 6.6, ease: 'none', immediateRender: false }, 25.2);
  tl.to({}, { duration: 0.01 }, TL.duration);

  // ==========================================================================
  // per-frame procedural layers
  // ==========================================================================
  var kicks = TL.kicks;
  function kickEnv(t) {
    var e = 0;
    for (var i = 0; i < kicks.length; i++) { var d = t - kicks[i]; if (d >= 0 && d < 0.4) e = Math.max(e, Math.exp(-d * 9)); }
    return e;
  }

  function silk(ctx, t, amp, alpha, colorA, colorB, yBase) {
    var N = 34;
    for (var i = 0; i < N; i++) {
      var k = i / (N - 1);
      var base = yBase + (k - 0.5) * 360;
      ctx.beginPath();
      for (var x = -20; x <= W + 20; x += 12) {
        var nx = x / W;
        var y = base + Math.sin(nx * 5 + t * 1.2 + k * 1.7) * amp * 0.5 + Math.sin(nx * 2.2 - t * 0.8 + k * 0.8) * amp + Math.sin(nx * 18 + t * 9 + k * 3) * amp * 0.08;
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      var a = (0.08 + Math.sin(k * Math.PI) * 0.5) * alpha;
      ctx.strokeStyle = 'rgba(' + Math.round(colorA[0] + (colorB[0] - colorA[0]) * k) + ',' + Math.round(colorA[1] + (colorB[1] - colorA[1]) * k) + ',' + Math.round(colorA[2] + (colorB[2] - colorA[2]) * k) + ',' + a.toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // particles for the reveal (seeded)
  var parts = [];
  for (var i = 0; i < 140; i++) {
    var ang = R() * Math.PI * 2, sp = 400 + R() * 1600;
    parts.push({ a: ang, sp: sp, r: 2 + R() * 6, life: 0.8 + R() * 1.6, hue: R() });
  }
  var sparks = [];
  for (var j = 0; j < 46; j++) sparks.push({ x: R() * W, y: R() * H, s: 20 + R() * 60, r: 1.5 + R() * 4, ph: R() * 6 });
  var bars = [];
  for (var b = 0; b < 26; b++) bars.push({ f: 2 + R() * 6, p: R() * 6, base: 0.25 + 0.75 * Math.pow(Math.sin((b + 1) / 27 * Math.PI), 0.6) * (1 - b / 40) });

  function frameS2(t) {
    ctx2.clearRect(0, 0, W, H);
    if (t < 2.3 || t > 4.9) return;
    var grow = clamp((t - 2.4) / 2.4, 0, 1);
    silk(ctx2, t, 90 + grow * 220 + kickEnv(t) * 60, 0.5 + grow * 0.6, [214, 150, 112], [166, 91, 55], 1450);
  }
  function frameS3(t) {
    ctx3.clearRect(0, 0, W, H);
    var d = t - 4.8;
    if (d < 0 || d > 3.2) return;
    parts.forEach(function (p) {
      if (d > p.life) return;
      var k = d / p.life;
      var dist = p.sp * (1 - Math.exp(-d * 2.6)) / 2.6;
      var x = 540 + Math.cos(p.a) * dist, y = 1050 + Math.sin(p.a) * dist;
      ctx3.beginPath(); ctx3.arc(x, y, p.r * (1 - k * 0.6), 0, Math.PI * 2);
      ctx3.fillStyle = 'rgba(' + (240 - p.hue * 40 | 0) + ',' + (180 - p.hue * 60 | 0) + ',' + (140 - p.hue * 70 | 0) + ',' + (1 - k).toFixed(3) + ')';
      ctx3.fill();
    });
    // glow pulse
    var g = ctx3.createRadialGradient(540, 1060, 0, 540, 1060, 560);
    var a = 0.25 + kickEnv(t) * 0.25;
    g.addColorStop(0, 'rgba(240,170,120,' + a + ')'); g.addColorStop(1, 'rgba(240,170,120,0)');
    ctx3.fillStyle = g; ctx3.fillRect(0, 0, W, H);
  }
  function frameS4(t) {
    ctx4.clearRect(0, 0, W, H);
    if (t < 7.7 || t > 11.8) return;
    // jitter the noise words until the world goes quiet
    var chaos = 1 - clamp((t - M.world) / 0.3, 0, 1);
    $$('.nz', s4).forEach(function (n, i) {
      var jx = Math.sin(t * (23 + i * 3) + i) * 7 * chaos, jy = Math.cos(t * (19 + i * 5) + i * 2) * 7 * chaos;
      n.style.translate = jx.toFixed(1) + 'px ' + jy.toFixed(1) + 'px';
    });
    // tap ripples from the right cup
    var d = t - M.tap - 0.05;
    if (d > 0 && d < 1.4) {
      for (var r = 0; r < 3; r++) {
        var dd = d - r * 0.18; if (dd < 0) continue;
        var k = dd / 1.0; if (k > 1) continue;
        ctx4.beginPath(); ctx4.arc(640, 930, 40 + ease(k) * 520, 0, Math.PI * 2);
        ctx4.strokeStyle = 'rgba(224,160,120,' + (0.8 * (1 - k)).toFixed(3) + ')'; ctx4.lineWidth = 6; ctx4.stroke();
      }
    }
    // calm silk after the world goes quiet
    var calm = clamp((t - M.world - 0.2) / 0.8, 0, 1);
    if (calm > 0) silk(ctx4, t * 0.5, 40, calm * 0.55, [214, 150, 112], [166, 91, 55], 1500);
  }
  function frameS6(t) {
    ctx6.clearRect(0, 0, W, H);
    if (t < 14.9 || t > 18.7) return;
    var ke = kickEnv(t), bassHit = Math.exp(-Math.max(0, t - M.bass) * 2.5) * (t >= M.bass ? 1 : 0);
    var bw = 30, gap = 10, total = bars.length * (bw + gap) - gap, x0 = (W - total) / 2, base = 1430;
    bars.forEach(function (bb, i) {
      var h = (0.25 + 0.45 * Math.abs(Math.sin(t * bb.f + bb.p)) + ke * 0.5 * bb.base + bassHit * 0.8 * bb.base) * 330 * bb.base + 18;
      var g = ctx6.createLinearGradient(0, base - h, 0, base);
      g.addColorStop(0, '#f2c09d'); g.addColorStop(1, '#a65b37');
      ctx6.fillStyle = g;
      var x = x0 + i * (bw + gap);
      ctx6.beginPath();
      if (ctx6.roundRect) ctx6.roundRect(x, base - h, bw, h, [12, 12, 4, 4]); else ctx6.rect(x, base - h, bw, h);
      ctx6.fill();
      ctx6.fillStyle = 'rgba(242,192,157,0.12)';
      ctx6.fillRect(x, base + 14, bw, h * 0.25);
    });
    var hp = $('#hp6');
    hp.style.translate = '0 ' + (-ke * 18).toFixed(1) + 'px';
  }
  function frameS9(t) {
    ctx9.clearRect(0, 0, W, H);
    if (t < 25.1) return;
    var d = t - 25.2;
    sparks.forEach(function (s) {
      var y = (s.y - d * s.s * 3) % H; if (y < 0) y += H;
      var a = 0.25 + 0.25 * Math.sin(t * 2 + s.ph);
      ctx9.beginPath(); ctx9.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx9.fillStyle = 'rgba(240,190,150,' + a.toFixed(3) + ')'; ctx9.fill();
    });
    var g = ctx9.createRadialGradient(540, 1150, 0, 540, 1150, 520);
    g.addColorStop(0, 'rgba(240,170,120,' + (0.22 + kickEnv(t) * 0.2).toFixed(3) + ')'); g.addColorStop(1, 'rgba(240,170,120,0)');
    ctx9.fillStyle = g; ctx9.fillRect(0, 0, W, H);
  }

  // camera shake + kick pulse
  var IMPACTS = [[0, 10], [4.8, 26], [M.bass, 30], [25.2, 18], [30.0, 10], [M.lying + 0.02, 14], [M.week, 12]];
  function shake(t) {
    var x = 0, y = 0, r = 0;
    IMPACTS.forEach(function (im) {
      var d = t - im[0]; if (d < 0 || d > 0.6) return;
      var e = Math.exp(-d * 9) * im[1];
      x += Math.sin(d * 85) * e; y += Math.cos(d * 70) * e * 0.8; r += Math.sin(d * 50) * e * 0.02;
    });
    var inDrop = t >= TL.drop[0] && t < TL.drop[1];
    var pulse = inDrop ? kickEnv(t) * 0.012 : 0;
    cam.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + r.toFixed(3) + 'deg) scale(' + (1 + pulse).toFixed(4) + ')';
  }

  // captions
  var CAP_LINES = ['anc', 'battery', 'hifi', 'comfort', 'proof'];
  var chunks = [];
  CAP_LINES.forEach(function (line) {
    var ws = wordsOf(line), cur = [];
    ws.forEach(function (w, i) {
      cur.push(w);
      if (cur.length >= 3 || /[.,!?]$/.test(w.w) || i === ws.length - 1) { chunks.push(cur); cur = []; }
    });
  });
  chunks.forEach(function (c, i) {
    var next = chunks[i + 1];
    c.start = c[0].t0 - 0.06;
    c.end = Math.min(next ? next[0].t0 - 0.06 : 99, c[c.length - 1].t1 + 0.4);
  });
  var capsEl = document.getElementById('caps');
  var capKey = '';
  function captions(t) {
    var c = null;
    for (var i = 0; i < chunks.length; i++) if (t >= chunks[i].start && t < chunks[i].end) { c = chunks[i]; break; }
    var key = c ? chunks.indexOf(c) + ':' + c.map(function (w) { return t >= w.t0 - 0.02 ? 1 : 0; }).join('') : '';
    if (key === capKey) return;
    capKey = key;
    if (!c) { capsEl.innerHTML = ''; return; }
    var active = -1;
    c.forEach(function (w, i) { if (t >= w.t0 - 0.02) active = i; });
    capsEl.innerHTML = '<div class="cap">' + c.map(function (w, i) { return '<span class="' + (i === active ? 'on' : '') + '">' + w.w.replace(/[.,]$/, '') + '</span>'; }).join('') + '</div>';
    var since = t - c.start;
    capsEl.firstChild.style.transform = since < 0.12 ? 'scale(' + (0.85 + since / 0.12 * 0.15).toFixed(3) + ')' : '';
  }

  // film grain
  var gctx = document.getElementById('grain').getContext('2d');
  var gtile = document.createElement('canvas'); gtile.width = gtile.height = 256;
  var gt = gtile.getContext('2d'), gimg = gt.createImageData(256, 256), GR = rng(99);
  for (var q = 0; q < gimg.data.length; q += 4) { var v = GR() * 255 | 0; gimg.data[q] = gimg.data[q + 1] = gimg.data[q + 2] = v; gimg.data[q + 3] = 255; }
  gt.putImageData(gimg, 0, 0);
  var gpat = gctx.createPattern(gtile, 'repeat');
  function grain(frame) {
    var FR = rng(frame + 7);
    gctx.save(); gctx.translate(-FR() * 256, -FR() * 256); gctx.fillStyle = gpat; gctx.fillRect(0, 0, 1180 + 256, 2020 + 256); gctx.restore();
  }

  // ==========================================================================
  window.renderAt = function (t) {
    tl.seek(t, false);
    frameS2(t); frameS3(t); frameS4(t); frameS6(t); frameS9(t);
    shake(t);
    captions(t);
    grain(Math.round(t * TL.fps));
  };

  await document.fonts.load('800 100px PJS');
  await document.fonts.load('700 100px PJS');
  await document.fonts.load('600 100px PJS');
  await document.fonts.ready;
  window.renderAt(0);
  window.PROMO = { duration: TL.duration, fps: TL.fps };
  window.promoReady = true;

  // ---- live preview ----------------------------------------------------------
  if (!RENDER) {
    var film = document.getElementById('film');
    function fit() { var s = Math.min(innerWidth / W, innerHeight / H); film.style.transform = 'scale(' + s + ')'; }
    fit(); addEventListener('resize', fit);
    var aud = document.getElementById('aud');
    var t0 = null, useAudio = false;
    function loop(now) {
      requestAnimationFrame(loop);
      var t;
      if (useAudio && !aud.paused) t = aud.currentTime;
      else { if (t0 === null) t0 = now; t = ((now - t0) / 1000) % TL.duration; }
      window.renderAt(t);
    }
    requestAnimationFrame(loop);
    document.getElementById('play').addEventListener('click', function () {
      useAudio = true; aud.currentTime = 0; aud.play();
    });
  }
})();
