/* ==========================================================================
   Ayesh — hero scene
   A listener walks in, picks the headphones up from the stone, pairs them
   with a phone, puts them on, hits play and vibes to the music.
   Built as a small 2-bone IK rig rendered into SVG, choreographed with GSAP.
   ========================================================================== */
(function (global) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var DEG = Math.PI / 180;

  // ---- world layout (viewBox 0 0 600 660) --------------------------------
  var GROUND = 640;
  var ROCK = { x: 272, y: 474, s: 0.95 };
  var HP_REST = { x: 274, y: 470, s: 0.4 };
  var CHAR_X = 438;
  var L1 = 80, L2 = 84;                       // upper arm, forearm (to hand centre)
  var SHOULDER = { x: 56, y: -318 };
  var HIP_PIVOT = { x: 0, y: -200 };
  var NECK = { x: 0, y: -352 };

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function rot(p, a, c) {
    var s = Math.sin(a * DEG), co = Math.cos(a * DEG);
    var dx = p.x - c.x, dy = p.y - c.y;
    return { x: c.x + dx * co - dy * s, y: c.y + dx * s + dy * co };
  }
  // vector (0, L) rotated clockwise by `a` degrees (SVG convention)
  function dirDown(a, L) { return { x: -L * Math.sin(a * DEG), y: L * Math.cos(a * DEG) }; }

  /**
   * 2-bone IK in character space.
   * side: -1 = viewer-left arm, 1 = viewer-right arm.
   * w blends between the "relaxed" elbow solution (0, elbow out/down when
   * hanging) and the alternate one (1) so poses can change without flips.
   */
  function solveArm(shoulder, target, side, w) {
    var vx = target.x - shoulder.x, vy = target.y - shoulder.y;
    var d = Math.sqrt(vx * vx + vy * vy);
    d = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - 0.5, d));
    var phi = Math.atan2(-vx, vy) / DEG;
    var alpha = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)) / DEG;
    var bend = 180 - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)) / DEG;
    var k = side < 0 ? 1 : -1;                 // relaxed solution sign
    var a = { a1: phi + k * alpha, a2: -k * bend };
    var b = { a1: phi - k * alpha, a2: k * bend };
    w = w || 0;
    return { a1: a.a1 + (b.a1 - a.a1) * w, a2: a.a2 + (b.a2 - a.a2) * w };
  }

  // ---- build the SVG --------------------------------------------------------
  function buildScene(svg) {
    var art = global.AyeshArt;
    var defs = el('defs', null, svg);
    defs.innerHTML =
      '<radialGradient id="sc-skin" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#9a6444"/><stop offset=".7" stop-color="#7d4d31"/><stop offset="1" stop-color="#5f3822"/></radialGradient>' +
      '<linearGradient id="sc-skin-l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a3f27"/><stop offset="1" stop-color="#875437"/></linearGradient>' +
      '<linearGradient id="sc-jacket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4d3a30"/><stop offset=".55" stop-color="#35271f"/><stop offset="1" stop-color="#211812"/></linearGradient>' +
      '<linearGradient id="sc-sleeve" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3d2d24"/><stop offset=".5" stop-color="#4b382d"/><stop offset="1" stop-color="#2e221b"/></linearGradient>' +
      '<linearGradient id="sc-pants" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cbb8a7"/><stop offset=".5" stop-color="#e2d4c7"/><stop offset="1" stop-color="#b9a493"/></linearGradient>' +
      '<linearGradient id="sc-tee" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ede5"/><stop offset="1" stop-color="#e4d5c8"/></linearGradient>' +
      '<radialGradient id="sc-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7f0" stop-opacity=".95"/><stop offset="1" stop-color="#fff7f0" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="sc-floor" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7a5a45" stop-opacity=".28"/><stop offset="1" stop-color="#7a5a45" stop-opacity="0"/></radialGradient>' +
      '<filter id="sc-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<linearGradient id="sc-copper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3c8a8"/><stop offset=".5" stop-color="#d1916a"/><stop offset="1" stop-color="#a35a37"/></linearGradient>';

    var cam = el('g', { 'class': 'sc-cam' }, svg);

    // ambience
    el('ellipse', { cx: 300, cy: GROUND + 4, rx: 300, ry: 26, fill: 'url(#sc-floor)' }, cam);
    var glow = el('ellipse', { cx: HP_REST.x, cy: 400, rx: 190, ry: 170, fill: 'url(#sc-glow)', 'class': 'sc-glow' }, cam);

    // rock + resting headphones shadow
    var rockG = el('g', { transform: 'translate(' + ROCK.x + ' ' + ROCK.y + ') scale(' + ROCK.s + ')' }, cam);
    rockG.innerHTML = art.rock();
    var restShadow = el('ellipse', { cx: HP_REST.x - 2, cy: HP_REST.y + 1, rx: 46, ry: 4.5, fill: 'rgba(30,18,10,.45)', filter: 'url(#sc-soft)' }, cam);

    // ---- character ----
    var charShadow = el('ellipse', { cx: CHAR_X, cy: GROUND + 2, rx: 66, ry: 8, fill: 'rgba(40,24,14,.28)', filter: 'url(#sc-soft)' }, cam);
    var ch = el('g', { 'class': 'sc-char' }, cam);

    // legs (each leg in its own group so it can lift while walking)
    function leg(side) {
      var g = el('g', { 'class': 'sc-leg' }, ch);
      var x = 18 * side;
      el('path', { d: 'M ' + (x - 19) + ' -212 L ' + (x + 19) + ' -212 C ' + (x + 19) + ' -150, ' + (x + 16) + ' -80, ' + (x + 14) + ' -20 L ' + (x - 14) + ' -20 C ' + (x - 15) + ' -80, ' + (x - 19) + ' -150, ' + (x - 19) + ' -212 Z', fill: 'url(#sc-pants)' }, g);
      el('path', { d: 'M ' + (x - 14) + ' -34 L ' + (x + 14) + ' -34 L ' + (x + 14) + ' -20 L ' + (x - 14) + ' -20 Z', fill: 'rgba(120,96,78,.22)' }, g);
      el('path', { d: 'M ' + (x + 6 * side) + ' -190 C ' + (x + 6 * side) + ' -130, ' + (x + 4 * side) + ' -70, ' + (x + 3 * side) + ' -24', stroke: 'rgba(80,60,45,.18)', 'stroke-width': 2, fill: 'none' }, g);
      // sneaker
      var sx = x + 3 * side;
      var shoe = el('g', { 'class': 'sc-shoe' }, g);
      el('path', { d: 'M ' + (sx - 15) + ' -22 L ' + (sx + 14) + ' -22 C ' + (sx + 19 * 1) + ' -22, ' + (sx + 22) + ' -12, ' + (sx + 22) + ' -5 L ' + (sx + 22) + ' 0 L ' + (sx - 20) + ' 0 L ' + (sx - 20) + ' -6 C ' + (sx - 20) + ' -14, ' + (sx - 18) + ' -20, ' + (sx - 15) + ' -22 Z', fill: '#fbf7f3' }, shoe);
      el('rect', { x: sx - 20, y: -4, width: 42, height: 4, rx: 2, fill: '#d6a283' }, shoe);
      el('path', { d: 'M ' + (sx - 8) + ' -18 L ' + (sx + 8) + ' -12', stroke: '#d6a283', 'stroke-width': 2, 'stroke-linecap': 'round' }, shoe);
      return { g: g, shoe: shoe };
    }
    var legL = leg(-1), legR = leg(1);

    var torso = el('g', { 'class': 'sc-torso' }, ch);
    // neck
    el('path', { d: 'M -10 -356 L 10 -356 L 11 -326 L -11 -326 Z', fill: 'url(#sc-skin-l)' }, torso);
    // jacket body
    el('path', { d: 'M -48 -324 C -60 -322, -64 -308, -63 -292 L -59 -212 C -59 -202, -53 -196, -46 -196 L 46 -196 C 53 -196, 59 -202, 59 -212 L 63 -292 C 64 -308, 60 -322, 48 -324 C 30 -334, 16 -336, 0 -336 C -16 -336, -30 -334, -48 -324 Z', fill: 'url(#sc-jacket)' }, torso);
    // tee
    el('path', { d: 'M -15 -334 C -8 -330, 8 -330, 15 -334 L 11 -200 L -11 -200 Z', fill: 'url(#sc-tee)' }, torso);
    el('path', { d: 'M -8 -332 Q 0 -316 8 -332', stroke: 'url(#sc-copper)', 'stroke-width': 1.6, fill: 'none' }, torso);
    // zip + collar + hem
    el('path', { d: 'M -14 -334 L -11 -200 M 14 -334 L 11 -200', stroke: '#c48a64', 'stroke-width': 1.6, fill: 'none', opacity: .9 }, torso);
    el('path', { d: 'M -26 -332 C -18 -340, 18 -340, 26 -332', stroke: '#2a1e18', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, torso);
    el('rect', { x: -58, y: -214, width: 116, height: 18, rx: 6, fill: '#2a1f19' }, torso);
    el('path', { d: 'M -52 -205 L 52 -205', stroke: 'rgba(255,255,255,.06)', 'stroke-width': 8 }, torso);
    el('path', { d: 'M -40 -300 C -36 -270, -38 -240, -42 -222', stroke: 'rgba(255,255,255,.07)', 'stroke-width': 3, fill: 'none' }, torso);

    // head
    var head = el('g', { 'class': 'sc-head' }, torso);
    el('ellipse', { cx: -32, cy: -388, rx: 6, ry: 9, fill: '#6f4329' }, head);
    el('ellipse', { cx: 32, cy: -388, rx: 6, ry: 9, fill: '#6f4329' }, head);
    el('ellipse', { cx: 0, cy: -392, rx: 32, ry: 38, fill: 'url(#sc-skin)' }, head);
    // hair: low fade + curly top
    var hair = el('g', { 'class': 'sc-hair' }, head);
    el('path', { d: 'M -33 -396 C -37 -432, -20 -446, 0 -446 C 20 -446, 37 -432, 33 -396 C 31 -408, 25 -416, 18 -419 C 6 -414, -8 -415, -20 -421 C -27 -415, -31 -406, -33 -396 Z', fill: '#1c1411' }, hair);
    [[-24, -436, 7], [-14, -443, 7.5], [-3, -446, 7.5], [8, -445, 7.5], [18, -440, 7], [26, -431, 6], [-29, -426, 5.5], [-8, -437, 6], [12, -436, 6]].forEach(function (c) {
      el('circle', { cx: c[0], cy: c[1], r: c[2], fill: '#1c1411' }, hair);
    });
    el('path', { d: 'M -18 -444 C -10 -449, 2 -450, 10 -448', stroke: 'rgba(255,255,255,.12)', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, hair);
    el('path', { d: 'M -33 -396 C -34 -386, -33 -380, -31 -376 M 33 -396 C 34 -386, 33 -380, 31 -376', stroke: 'rgba(28,20,17,.55)', 'stroke-width': 3, fill: 'none' }, hair);
    // face
    var face = el('g', { 'class': 'sc-face' }, head);
    el('path', { d: 'M -19 -404 Q -12 -408 -5 -404', stroke: '#1c1411', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, face);
    el('path', { d: 'M 5 -404 Q 12 -408 19 -404', stroke: '#1c1411', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, face);
    var eyesOpen = el('g', { 'class': 'sc-eyes-open' }, face);
    var pupils = el('g', null, eyesOpen);
    el('ellipse', { cx: -12, cy: -392, rx: 3.3, ry: 4.2, fill: '#1c1411' }, pupils);
    el('ellipse', { cx: 12, cy: -392, rx: 3.3, ry: 4.2, fill: '#1c1411' }, pupils);
    el('circle', { cx: -11, cy: -393.5, r: 1.1, fill: '#fff' }, pupils);
    el('circle', { cx: 13, cy: -393.5, r: 1.1, fill: '#fff' }, pupils);
    var eyesClosed = el('g', { 'class': 'sc-eyes-closed', opacity: 0 }, face);
    el('path', { d: 'M -17 -391 Q -12 -396 -7 -391', stroke: '#1c1411', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, eyesClosed);
    el('path', { d: 'M 7 -391 Q 12 -396 17 -391', stroke: '#1c1411', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, eyesClosed);
    el('path', { d: 'M -1 -386 Q -5 -377 0 -375 Q 4 -375 5 -378', stroke: '#5a3420', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, face);
    var mouthSmile = el('path', { d: 'M -9 -366 Q 0 -359 9 -366', stroke: '#3a1e14', 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round' }, face);
    var mouthOpen = el('g', { opacity: 0 }, face);
    el('path', { d: 'M -11 -368 Q 0 -352 11 -368 Q 0 -364 -11 -368 Z', fill: '#4a2016' }, mouthOpen);
    el('path', { d: 'M -8.5 -367 Q 0 -364.5 8.5 -367 L 7 -364.5 Q 0 -362.5 -7 -364.5 Z', fill: '#fff' }, mouthOpen);
    el('path', { d: 'M -18 -362 C -14 -354, -6 -350, 0 -350 C 6 -350, 14 -354, 18 -362', stroke: 'rgba(28,20,17,.35)', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, face);
    el('ellipse', { cx: -20, cy: -378, rx: 5, ry: 3, fill: '#c0715a', opacity: .25 }, face);
    el('ellipse', { cx: 20, cy: -378, rx: 5, ry: 3, fill: '#c0715a', opacity: .25 }, face);

    // worn headphones (front view) — positioned at head centre
    var worn = el('g', { 'class': 'sc-worn', opacity: 0, transform: 'translate(0 -392)' }, head);
    worn.innerHTML = art.headphonesFront({ wrap: false });
    // ear sound arcs
    var arcs = el('g', { 'class': 'sc-arcs', opacity: 0, transform: 'translate(0 -382)' }, head);
    [-1, 1].forEach(function (s) {
      el('path', { d: 'M ' + (66 * s) + ' -14 Q ' + (76 * s) + ' 0 ' + (66 * s) + ' 14', stroke: '#c27c56', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round', 'class': 'sc-arc1' }, arcs);
      el('path', { d: 'M ' + (76 * s) + ' -24 Q ' + (92 * s) + ' 0 ' + (76 * s) + ' 24', stroke: '#c27c56', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', opacity: .55, 'class': 'sc-arc2' }, arcs);
    });

    // arms
    function arm(side) {
      var sx = SHOULDER.x * side;
      var upper = el('g', { 'class': 'sc-arm' }, torso);
      el('line', { x1: sx, y1: SHOULDER.y, x2: sx, y2: SHOULDER.y + L1, stroke: 'url(#sc-sleeve)', 'stroke-width': 25, 'stroke-linecap': 'round' }, upper);
      var fore = el('g', null, upper);
      el('line', { x1: sx, y1: SHOULDER.y + L1, x2: sx, y2: SHOULDER.y + L1 + L2 - 18, stroke: 'url(#sc-sleeve)', 'stroke-width': 22, 'stroke-linecap': 'round' }, fore);
      el('rect', { x: sx - 11.5, y: SHOULDER.y + L1 + L2 - 22, width: 23, height: 7, rx: 3, fill: '#2a1f19' }, fore);
      var hand = el('g', null, fore);
      el('ellipse', { cx: sx, cy: SHOULDER.y + L1 + L2, rx: 10, ry: 11, fill: 'url(#sc-skin)' }, hand);
      el('ellipse', { cx: sx - 7 * side, cy: SHOULDER.y + L1 + L2 - 3, rx: 3.6, ry: 6, fill: '#7d4d31', transform: 'rotate(' + (-25 * side) + ' ' + (sx - 7 * side) + ' ' + (SHOULDER.y + L1 + L2 - 3) + ')' }, hand);
      return { upper: upper, fore: fore, hand: hand, sx: sx };
    }
    var armR = arm(-1); // viewer-left
    var armL = arm(1);  // viewer-right (holds the phone)

    // phone (lives in the left hand, kept upright in render)
    var phone = el('g', { 'class': 'sc-phone', opacity: 0 }, armL.fore);
    el('rect', { x: -9, y: -17, width: 18, height: 32, rx: 4, fill: '#16110f' }, phone);
    el('rect', { x: -7.5, y: -15.5, width: 15, height: 29, rx: 3, fill: 'none', stroke: '#3b302a', 'stroke-width': 1 }, phone);
    el('circle', { cx: -3.5, cy: -11, r: 2, fill: '#2d2420', stroke: '#d6a283', 'stroke-width': .8 }, phone);
    el('circle', { cx: 1, cy: -11, r: 1, fill: '#d6a283' }, phone);
    var phoneGlow = el('rect', { x: -10, y: -18, width: 20, height: 34, rx: 5, fill: 'none', stroke: '#e0a985', 'stroke-width': 2, opacity: 0 }, phone);
    // re-attach the hand on top of the phone so fingers wrap it
    armL.fore.appendChild(armL.hand);

    // ---- product headphones (3/4) ----
    var hp = el('g', { 'class': 'sc-hp' }, cam);
    hp.innerHTML = art.headphones34({ wrap: false, shadow: false });
    var hpLed = hp.querySelector('.hp-led');

    // bluetooth link
    var link = el('path', { 'class': 'sc-link', fill: 'none', stroke: '#c27c56', 'stroke-width': 2.2, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round', opacity: 0 }, cam);
    var rings = [];
    for (var i = 0; i < 4; i++) rings.push(el('circle', { cx: 0, cy: 0, r: 4, fill: 'none', stroke: '#c27c56', 'stroke-width': 2, opacity: 0 }, cam));
    var sparkle = el('g', { opacity: 0 }, cam);
    el('path', { d: 'M 0 -12 L 2.5 -2.5 L 12 0 L 2.5 2.5 L 0 12 L -2.5 2.5 L -12 0 L -2.5 -2.5 Z', fill: '#f3c8a8' }, sparkle);

    // music notes
    var notesG = el('g', { 'class': 'sc-notes' }, cam);
    var notes = [];
    for (var n = 0; n < 8; n++) {
      var t = el('text', { 'font-size': 30 + (n % 3) * 6, fill: n % 2 ? '#c27c56' : '#a8603d', opacity: 0, 'font-family': 'Plus Jakarta Sans, system-ui, sans-serif', 'font-weight': 700 }, notesG);
      t.textContent = ['♪', '♫', '♬', '♩'][n % 4];
      notes.push(t);
    }

    return {
      cam: cam, glow: glow, restShadow: restShadow, ch: ch, charShadow: charShadow,
      legL: legL, legR: legR, torso: torso, head: head, pupils: pupils,
      eyesOpen: eyesOpen, eyesClosed: eyesClosed, mouthSmile: mouthSmile, mouthOpen: mouthOpen,
      worn: worn, arcs: arcs, armR: armR, armL: armL, phone: phone, phoneGlow: phoneGlow,
      hp: hp, hpLed: hpLed, link: link, rings: rings, sparkle: sparkle, notes: notes
    };
  }

  // ---- the scene controller -------------------------------------------------
  function HeroScene(root) {
    this.root = root;
    this.svg = root.querySelector('[data-stage-svg]');
    this.ui = {
      phone: root.querySelector('[data-phone-ui]'),
      bt: root.querySelector('[data-screen="bt"]'),
      np: root.querySelector('[data-screen="np"]'),
      btLabel: root.querySelector('[data-bt-label]'),
      btDevice: root.querySelector('[data-bt-device]'),
      btState: root.querySelector('[data-bt-state]'),
      btBattery: root.querySelector('[data-bt-battery]'),
      npPlay: root.querySelector('[data-np-play]'),
      npProgress: root.querySelector('[data-np-progress]'),
      npTime: root.querySelector('[data-np-time]'),
      chip: root.querySelector('[data-stage-chip]'),
      chipText: root.querySelector('[data-stage-chip-text]'),
      soundBtn: root.querySelector('[data-sound-toggle]'),
      soundLabel: root.querySelector('[data-sound-label]'),
      replay: root.querySelector('[data-replay]')
    };
    this.cards = {};
    var self = this;
    document.querySelectorAll('[data-card]').forEach(function (c) { self.cards[c.getAttribute('data-card')] = c; });
    this.parts = buildScene(this.svg);
    this.reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.soundOn = false;
    this.musicOn = false;
    this.visible = true;
    this.beatCount = 0;
    this.listeners = [];
    this.reset();
    this.render = this.render.bind(this);
    gsap.ticker.add(this.render);
    this.bindUI();
    this.observe();
  }

  HeroScene.prototype.reset = function () {
    this.rig = {
      cx: 760, bob: 0, lean: 0, tilt: 0, nod: 0,
      walk: 0, walkAmt: 0,
      handR: { x: -64, y: -158 }, handL: { x: 64, y: -158 },
      elbR: 0, elbL: 0,
      look: { x: 0, y: 0 },
      footTap: 0
    };
    this.cam = { s: 3.1, fx: HP_REST.x + 2, fy: 418 };
    this.hpState = { mode: 'rest', x: HP_REST.x, y: HP_REST.y, s: HP_REST.s, r: 0, float: 0, floatAmt: 1, sx: 1, o: 1 };
    var p = this.parts;
    gsap.set(p.worn, { attr: { opacity: 0 } });
    gsap.set(p.arcs, { attr: { opacity: 0 } });
    gsap.set(p.phone, { attr: { opacity: 0 } });
    gsap.set(p.eyesOpen, { attr: { opacity: 1 } });
    gsap.set(p.eyesClosed, { attr: { opacity: 0 } });
    gsap.set(p.mouthSmile, { attr: { opacity: 1 } });
    gsap.set(p.mouthOpen, { attr: { opacity: 0 } });
    gsap.set(p.restShadow, { attr: { opacity: 1 } });
    gsap.set(p.link, { attr: { opacity: 0 } });
    gsap.set(p.glow, { attr: { opacity: 1 } });
    p.notes.forEach(function (n) { gsap.killTweensOf(n); n.setAttribute('opacity', 0); });
    var ui = this.ui;
    gsap.set(ui.phone, { autoAlpha: 0, y: 20, scale: 0.9 });
    gsap.set(ui.chip, { autoAlpha: 0, y: -10 });
    ui.bt.classList.add('is-on'); ui.np.classList.remove('is-on');
    ui.btDevice.className = 'pu-device';
    ui.btState.textContent = 'Tap to connect';
    ui.btLabel.innerHTML = 'Searching for devices<span class="dots"></span>';
    ui.btBattery.classList.remove('is-on');
    ui.npPlay.classList.remove('is-pressed', 'is-playing');
    ui.phone.classList.remove('is-music');
    ui.npProgress.style.width = '0%';
    Object.keys(this.cards).forEach(function (k) { this.cards[k].classList.remove('is-live'); }, this);
    this.setMusic(false);
  };

  HeroScene.prototype.render = function () {
    if (!this.visible) return;
    var p = this.parts, r = this.rig, c = this.cam;
    // camera
    p.cam.setAttribute('transform', 'translate(300 330) scale(' + c.s.toFixed(4) + ') translate(' + (-c.fx).toFixed(2) + ' ' + (-c.fy).toFixed(2) + ')');

    // walk cycle
    var ph = r.walk * Math.PI * 2;
    var liftL = Math.max(0, Math.sin(ph)) * 13 * r.walkAmt;
    var liftR = Math.max(0, -Math.sin(ph)) * 13 * r.walkAmt;
    var walkBob = -Math.abs(Math.sin(ph)) * 4 * r.walkAmt;
    var sway = Math.sin(ph) * 2.2 * r.walkAmt;
    var bob = r.bob + walkBob;

    p.ch.setAttribute('transform', 'translate(' + r.cx.toFixed(2) + ' ' + (GROUND + bob).toFixed(2) + ')');
    p.charShadow.setAttribute('cx', r.cx.toFixed(2));
    p.charShadow.setAttribute('rx', (66 - Math.abs(bob) * 1.5).toFixed(2));
    p.legL.g.setAttribute('transform', 'translate(0 ' + (-liftL - bob).toFixed(2) + ')');
    p.legR.g.setAttribute('transform', 'translate(0 ' + (-liftR - bob).toFixed(2) + ')');
    p.legR.shoe.setAttribute('transform', 'rotate(' + (-r.footTap * 14).toFixed(2) + ' 39 0)');

    var lean = r.lean + sway;
    p.torso.setAttribute('transform', 'rotate(' + lean.toFixed(3) + ' ' + HIP_PIVOT.x + ' ' + HIP_PIVOT.y + ')');
    p.head.setAttribute('transform', 'rotate(' + r.tilt.toFixed(3) + ' ' + NECK.x + ' ' + NECK.y + ') translate(0 ' + r.nod.toFixed(2) + ')');
    p.pupils.setAttribute('transform', 'translate(' + r.look.x.toFixed(2) + ' ' + r.look.y.toFixed(2) + ')');

    // arms via IK (in character space; torso is rotated by `lean`)
    var swing = Math.sin(ph) * 7 * r.walkAmt;
    var handPos = {};
    [['R', -1, p.armR, r.handR, swing], ['L', 1, p.armL, r.handL, -swing]].forEach(function (a) {
      var side = a[1], parts = a[2], target = { x: a[3].x, y: a[3].y + a[4] };
      var sh = rot({ x: SHOULDER.x * side, y: SHOULDER.y }, lean, HIP_PIVOT);
      // targets are in un-bobbed character space; shoulder is bobbed with the body (bob is applied to ch)
      var sol = solveArm(sh, target, side, side < 0 ? r.elbR : r.elbL);
      var a1 = sol.a1 - lean, a2 = sol.a2;
      parts.upper.setAttribute('transform', 'rotate(' + a1.toFixed(3) + ' ' + parts.sx + ' ' + SHOULDER.y + ')');
      parts.fore.setAttribute('transform', 'rotate(' + a2.toFixed(3) + ' ' + parts.sx + ' ' + (SHOULDER.y + L1) + ')');
      var elbow = { x: sh.x + dirDown(sol.a1, L1).x, y: sh.y + dirDown(sol.a1, L1).y };
      var hand = { x: elbow.x + dirDown(sol.a1 + sol.a2, L2).x, y: elbow.y + dirDown(sol.a1 + sol.a2, L2).y };
      handPos[a[0]] = { x: hand.x + r.cx, y: hand.y + GROUND + bob, angle: sol.a1 + sol.a2 };
      if (side === 1) {
        // keep phone upright in the hand
        var hx = parts.sx, hy = SHOULDER.y + L1 + L2;
        p.phone.setAttribute('transform', 'translate(' + hx + ' ' + (hy - 6) + ') rotate(' + (-(a1 + a2 + lean)).toFixed(2) + ' 0 6)');
      }
    });
    this.handWorld = handPos;

    // product headphones
    var h = this.hpState;
    var hx, hy;
    var sc = 'scale(' + (h.s * h.sx).toFixed(4) + ' ' + h.s.toFixed(4) + ')';
    if (h.mode === 'hand') {
      // the hand grips the top of the headband (local -10, -264)
      p.hp.setAttribute('transform', 'translate(' + handPos.R.x.toFixed(2) + ' ' + handPos.R.y.toFixed(2) + ') rotate(' + h.r.toFixed(2) + ') ' + sc + ' translate(10 264)');
    } else {
      hx = h.x; hy = h.y + Math.sin(h.float) * 3 * h.floatAmt;
      p.hp.setAttribute('transform', 'translate(' + hx.toFixed(2) + ' ' + hy.toFixed(2) + ') rotate(' + h.r.toFixed(2) + ') ' + sc);
    }
    p.hp.setAttribute('opacity', h.o.toFixed(3));
  };

  HeroScene.prototype.card = function (name, on, status) {
    var c = this.cards[name];
    if (!c) return;
    c.classList.toggle('is-live', on);
    if (status) c.querySelector('[data-card-status]').textContent = status;
  };

  HeroScene.prototype.chip = function (text) {
    var ui = this.ui;
    if (!text) { gsap.to(ui.chip, { autoAlpha: 0, y: -10, duration: 0.3 }); return; }
    gsap.timeline()
      .to(ui.chip, { autoAlpha: 0, y: -6, duration: 0.15 })
      .add(function () { ui.chipText.textContent = text; })
      .to(ui.chip, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'back.out(2)' });
  };

  HeroScene.prototype.pulseRings = function (pts) {
    var rings = this.parts.rings;
    pts.forEach(function (pt, i) {
      [0, 1].forEach(function (k) {
        var ring = rings[i * 2 + k];
        gsap.fromTo(ring, { attr: { cx: pt.x, cy: pt.y, r: 4, opacity: 0.9 } }, { attr: { r: 30, opacity: 0 }, duration: 1.0, delay: k * 0.4, repeat: 1, ease: 'power1.out' });
      });
    });
  };

  HeroScene.prototype.build = function () {
    var self = this, p = this.parts, r = this.rig, ui = this.ui, cam = this.cam, h = this.hpState;
    if (this.tl) this.tl.kill();
    if (this.floatTween) this.floatTween.kill();
    this.floatTween = gsap.to(h, { float: Math.PI * 2, duration: 3.2, repeat: -1, ease: 'none' });

    var tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    this.tl = tl;

    // 0 — product shot, gentle float
    tl.addLabel('pull', 1.8)
      .to(cam, { s: 1, fx: 300, fy: 330, duration: 2.3, ease: 'power3.inOut' }, 'pull')
      .to(p.glow, { attr: { opacity: 0.55 }, duration: 2 }, 'pull')
      // walk in
      .set(r, { walkAmt: 1 }, 'pull+=0.1')
      .to(r, { cx: CHAR_X, duration: 2.5, ease: 'power1.out' }, 'pull+=0.1')
      .to(r, { walk: 3.5, duration: 2.5, ease: 'power1.out' }, 'pull+=0.1')
      .to(r, { walkAmt: 0, duration: 0.5, ease: 'power1.out' }, 'pull+=2.15')
      .add(function () { self.chip('Wireless Pro'); }, 'pull+=1.4')

      // notice the headphones
      .addLabel('notice', 'pull+=2.55')
      .to(r, { tilt: -7, duration: 0.5 }, 'notice')
      .to(r.look, { x: -3, y: 1.5, duration: 0.3 }, 'notice')

      // reach & grab
      .addLabel('reach', 'notice+=0.45')
      .to(r, { lean: -7, elbR: 1, duration: 0.8 }, 'reach')
      .to(h, { floatAmt: 0, duration: 0.7, ease: 'power1.out' }, 'reach')
      .to(r.handR, { x: HP_REST.x - 10 * HP_REST.s - CHAR_X, y: HP_REST.y - 264 * HP_REST.s - GROUND, duration: 0.85, ease: 'power2.inOut' }, 'reach')
      .add(function () {
        h.mode = 'hand';
        self.floatTween.pause();
        gsap.to(p.restShadow, { attr: { opacity: 0 }, duration: 0.4 });
        gsap.fromTo(p.sparkle, { attr: { opacity: 1, transform: 'translate(' + (HP_REST.x + 30) + ' ' + (HP_REST.y - 110) + ') scale(0.2) rotate(0)' } }, { attr: { opacity: 0, transform: 'translate(' + (HP_REST.x + 30) + ' ' + (HP_REST.y - 110) + ') scale(1.4) rotate(45)' }, duration: 0.6, ease: 'power2.out' });
      }, 'reach+=0.86')
      .to(h, { r: -6, duration: 0.6 }, 'reach+=0.9')
      // lift
      .addLabel('lift', 'reach+=0.95')
      .to(r.handR, { x: -104, y: -262, duration: 0.85, ease: 'power3.out' }, 'lift')
      .to(r, { lean: 0, tilt: 0, duration: 0.8 }, 'lift')
      .to(r.look, { x: -1.5, y: 0, duration: 0.4 }, 'lift')
      .to(h, { r: 4, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 'lift+=0.4')

      // phone out of pocket
      .addLabel('phone', 'lift+=0.6')
      .to(r.handL, { x: 46, y: -198, duration: 0.45, ease: 'power2.in' }, 'phone')
      .to(p.phone, { attr: { opacity: 1 }, duration: 0.15 }, 'phone+=0.45')
      .to(r.handL, { x: 24, y: -268, duration: 0.7, ease: 'power3.out' }, 'phone+=0.5')
      .to(r, { tilt: 5, duration: 0.6 }, 'phone+=0.6')
      .to(r.look, { x: 1.5, y: 2.2, duration: 0.4 }, 'phone+=0.6')
      .add(function () { self.chip('Pairing via Bluetooth'); }, 'phone+=0.8')

      // pairing UI
      .addLabel('pair', 'phone+=1.15')
      .to(ui.phone, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(1.6)' }, 'pair')
      .to(p.phoneGlow, { attr: { opacity: 1 }, duration: 0.3, yoyo: true, repeat: 3 }, 'pair')
      .add(function () { ui.btDevice.classList.add('is-found'); ui.btLabel.textContent = 'Devices nearby'; }, 'pair+=1.0')
      .add(function () {
        ui.btDevice.classList.add('is-tapped'); ui.btState.textContent = 'Connecting…';
        var hw = self.handWorld;
        var a = hw.L, b = { x: hw.R.x + 6, y: hw.R.y + 70 };
        var mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 50;
        p.link.setAttribute('d', 'M ' + a.x + ' ' + (a.y - 10) + ' Q ' + mx + ' ' + my + ' ' + b.x + ' ' + b.y);
        gsap.fromTo(p.link, { attr: { opacity: 0, 'stroke-dashoffset': 0 } }, { attr: { opacity: 1, 'stroke-dashoffset': -90 }, duration: 1.3, ease: 'none' });
        self.pulseRings([{ x: a.x, y: a.y - 10 }, b]);
        gsap.to(p.hpLed, { attr: { fill: '#7fd6ff' }, duration: 0.12, yoyo: true, repeat: 7 });
      }, 'pair+=1.45')
      .add(function () {
        ui.btDevice.classList.add('is-connected'); ui.btState.textContent = 'Connected';
        ui.btLabel.textContent = 'My devices';
        ui.btBattery.classList.add('is-on');
        gsap.to(p.link, { attr: { opacity: 0 }, duration: 0.5 });
        p.rings.forEach(function (rg) { gsap.to(rg, { attr: { opacity: 0 }, duration: 0.3, overwrite: true }); });
        gsap.set(p.hpLed, { attr: { fill: '#58d39a' } });
        self.chip('Connected · Wireless Pro');
        self.card('battery', true, '100% charged');
      }, 'pair+=2.35')

      // put them on
      .addLabel('wear', 'pair+=2.85')
      .to(r.handR, { x: -10, y: -470, duration: 0.85, ease: 'power2.inOut' }, 'wear')
      .to(h, { r: 0, duration: 0.6 }, 'wear')
      .to(r, { tilt: 0, duration: 0.5 }, 'wear')
      .to(r.look, { x: 0, y: -2, duration: 0.4 }, 'wear')
      .to(r.handL, { x: 34, y: -236, duration: 0.7 }, 'wear+=0.1')
      .addLabel('on', 'wear+=0.85')
      .to(h, { o: 0, sx: 0.55, duration: 0.3, ease: 'power2.in' }, 'on')
      .fromTo(p.worn, { attr: { opacity: 0, transform: 'translate(0 -408) scale(1.18 1)' } }, { attr: { opacity: 1, transform: 'translate(0 -392) scale(1 1)' }, duration: 0.45, ease: 'back.out(2.2)' }, 'on+=0.1')
      .to(r.handR, { x: -40, y: -400, duration: 0.45, ease: 'power2.out' }, 'on+=0.15')
      .to(r, { nod: 3, duration: 0.15, yoyo: true, repeat: 1 }, 'on+=0.3')
      .add(function () { self.card('anc', true, 'ANC on'); self.chip('Noise cancelling on'); gsap.to(r.look, { x: 1.5, y: 2.2, duration: 0.4 }); }, 'on+=0.45')

      // tap play
      .addLabel('play', 'on+=0.75')
      .to(r.handL, { x: 22, y: -268, duration: 0.5 }, 'play')
      .to(r, { tilt: 5, duration: 0.5 }, 'play')
      .add(function () { ui.bt.classList.remove('is-on'); ui.np.classList.add('is-on'); }, 'play+=0.1')
      .to(r.handR, { x: 12, y: -276, duration: 0.6, ease: 'power2.inOut' }, 'play+=0.2')
      .to(r, { elbR: 0, duration: 0.6 }, 'play+=0.2')
      .add(function () { ui.npPlay.classList.add('is-pressed'); }, 'play+=0.8')
      .add(function () { ui.npPlay.classList.remove('is-pressed'); self.startMusicScene(); }, 'play+=0.95')

      // vibe
      .addLabel('vibe', 'play+=1.05')
      .to(r.handR, { x: -44, y: -386, duration: 0.7, ease: 'power3.out' }, 'vibe')
      .to(r, { elbR: 1, duration: 0.5 }, 'vibe')
      .to(r.handL, { x: 36, y: -232, duration: 0.8 }, 'vibe')
      .to(r, { tilt: 0, duration: 0.6 }, 'vibe')
      .to(cam, { s: 1.26, fx: 418, fy: 352, duration: 2.6, ease: 'power2.inOut' }, 'vibe+=0.1')
      .to(ui.phone, { autoAlpha: 0, y: 16, scale: 0.92, duration: 0.5, ease: 'power2.in' }, 'vibe+=3.2')
      .add(function () { self.ui.replay.classList.add('is-ready'); }, 'vibe+=3.2');

    // reduced motion: jump to the end
    if (this.reduced) tl.progress(1);
    return tl;
  };

  HeroScene.prototype.startMusicScene = function () {
    var ui = this.ui, p = this.parts;
    this.setMusic(true);
    ui.npPlay.classList.add('is-playing');
    ui.phone.classList.add('is-music');
    gsap.to(p.eyesOpen, { attr: { opacity: 0 }, duration: 0.15 });
    gsap.to(p.eyesClosed, { attr: { opacity: 1 }, duration: 0.15 });
    gsap.to(p.mouthSmile, { attr: { opacity: 0 }, duration: 0.2 });
    gsap.to(p.mouthOpen, { attr: { opacity: 1 }, duration: 0.2 });
    gsap.to(p.arcs, { attr: { opacity: 1 }, duration: 0.4 });
    this.card('hifi', true, 'Now playing');
    this.chip('♫  Now playing · Golden Hour Glow');
    // progress bar of the song (3:24)
    var prog = { t: 0 };
    if (this.progTween) this.progTween.kill();
    this.progTween = gsap.to(prog, {
      t: 204, duration: 204, ease: 'none', onUpdate: function () {
        ui.npProgress.style.width = (prog.t / 204 * 100).toFixed(2) + '%';
        var s = Math.floor(prog.t); ui.npTime.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
      }
    });
  };

  HeroScene.prototype.setMusic = function (on) {
    this.musicOn = on;
    global.dispatchEvent(new CustomEvent('ayesh:music', { detail: { on: on } }));
    if (this.beatTimer) { clearInterval(this.beatTimer); this.beatTimer = null; }
    if (this.unsubBeat) { this.unsubBeat(); this.unsubBeat = null; }
    if (!on) { if (global.AyeshAudio && this.soundOn) global.AyeshAudio.stop(); return; }
    var self = this;
    if (this.soundOn && global.AyeshAudio && global.AyeshAudio.start()) {
      this.unsubBeat = global.AyeshAudio.onBeat(function (b) { self.beat(b); });
    } else {
      var ms = 60000 / (global.AyeshAudio ? global.AyeshAudio.BPM : 90);
      this.beatTimer = setInterval(function () { self.beat(self.beatCount++); }, ms);
    }
  };

  HeroScene.prototype.beat = function (b) {
    if (!this.visible || this.reduced) return;
    var r = this.rig, p = this.parts;
    var dir = b % 2 ? 1 : -1;
    gsap.to(r, { tilt: 4 * dir, duration: 0.33, ease: 'sine.inOut' });
    gsap.fromTo(r, { nod: 0 }, { nod: 4, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' });
    gsap.fromTo(r, { bob: 0 }, { bob: 3, duration: 0.16, yoyo: true, repeat: 1, ease: 'power1.out' });
    gsap.to(r, { lean: 1.6 * dir, duration: 0.6, ease: 'sine.inOut' });
    if (b % 2 === 0) gsap.fromTo(r, { footTap: 0 }, { footTap: 1, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' });
    gsap.fromTo(p.arcs, { attr: { transform: 'translate(0 -382) scale(0.92)' } }, { attr: { transform: 'translate(0 -382) scale(1.08)' }, duration: 0.3, ease: 'power2.out' });
    if (b % 2 === 0) this.spawnNote(b);
    global.dispatchEvent(new CustomEvent('ayesh:beat', { detail: { beat: b } }));
  };

  HeroScene.prototype.spawnNote = function (b) {
    var p = this.parts;
    var n = p.notes[(b / 2) % p.notes.length | 0];
    var side = (b / 2) % 2 ? 1 : -1;
    var x0 = this.rig.cx + 70 * side - 8, y0 = GROUND - 372;
    gsap.killTweensOf(n);
    gsap.fromTo(n, { attr: { x: x0, y: y0 } },
      { attr: { x: x0 + side * (30 + Math.random() * 36), y: y0 - 70 - Math.random() * 30 }, duration: 2.4, ease: 'power1.out' });
    gsap.fromTo(n, { attr: { opacity: 0 } }, { attr: { opacity: 1 }, duration: 0.4, yoyo: true, repeat: 1, repeatDelay: 1.6 });
  };

  HeroScene.prototype.play = function () {
    this.reset();
    this.render();
    this.build();
  };

  HeroScene.prototype.bindUI = function () {
    var self = this, ui = this.ui;
    ui.replay.addEventListener('click', function () { self.play(); });
    ui.soundBtn.addEventListener('click', function () {
      self.soundOn = !self.soundOn;
      ui.soundBtn.setAttribute('aria-pressed', String(self.soundOn));
      ui.soundLabel.textContent = self.soundOn ? 'Sound on' : 'Sound off';
      if (self.soundOn) {
        global.AyeshAudio && global.AyeshAudio.ensure();
        global.dispatchEvent(new CustomEvent('ayesh:hero-sound', { detail: { on: true } }));
      } else if (global.AyeshAudio) {
        global.AyeshAudio.stop();
      }
      if (self.musicOn) self.setMusic(true);
    });
    // other players on the page take over the audio engine
    global.addEventListener('ayesh:eq-demo', function () {
      if (self.soundOn) { self.soundOn = false; ui.soundBtn.setAttribute('aria-pressed', 'false'); ui.soundLabel.textContent = 'Sound off'; if (self.musicOn) self.setMusic(true); }
    });
  };

  HeroScene.prototype.observe = function () {
    var self = this;
    if (!('IntersectionObserver' in global)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        self.visible = e.isIntersecting;
        if (self.tl) { if (e.isIntersecting) self.tl.resume(); else self.tl.pause(); }
        if (!e.isIntersecting && self.soundOn && global.AyeshAudio) global.AyeshAudio.stop();
        if (e.isIntersecting && self.soundOn && self.musicOn) self.setMusic(true);
      });
    }, { threshold: 0.05 }).observe(this.root);
  };

  global.HeroScene = HeroScene;
})(window);
