/* ==========================================================================
   Ayesh — vector art kit
   Generates the product artwork as SVG markup so it can be recoloured
   (colourways), animated (hero scene) and reused by the promo film.
   ========================================================================== */
(function (global) {
  'use strict';

  var FINISHES = {
    sandstone: {
      name: 'Sandstone',
      shell: ['#f1e6dc', '#d6c2b2', '#a38c7c'],
      cushion: ['#e2d1c3', '#bca591', '#8a7363'],
      fabric: ['#7a6558', '#4f3f36'],
      band: ['#eee2d6', '#cdb8a7', '#a28b7a'],
      metal: ['#fbe0cb', '#e0a985', '#ad6a44', '#f3c8a8'],
      logo: '#7c6253'
    },
    midnight: {
      name: 'Midnight',
      shell: ['#5b5350', '#2d2826', '#151211'],
      cushion: ['#4a4240', '#2a2523', '#141110'],
      fabric: ['#2a2422', '#0f0c0b'],
      band: ['#5c5451', '#34302e', '#1a1716'],
      metal: ['#fbe0cb', '#e0a985', '#ad6a44', '#f3c8a8'],
      logo: '#e5b89a'
    },
    rose: {
      name: 'Rosé',
      shell: ['#fbe4dc', '#e7b7a7', '#b9786a'],
      cushion: ['#f3d3c8', '#d9a898', '#a8705f'],
      fabric: ['#8a5a4e', '#5a362d'],
      band: ['#f8dfd6', '#e2b2a3', '#b77a6c'],
      metal: ['#fff1d6', '#e9c27a', '#b48431', '#f6dca0'],
      logo: '#8f5546'
    }
  };

  var uidCounter = 0;
  function uid(prefix) { uidCounter += 1; return (prefix || 'a') + '-' + uidCounter + '-' + Math.random().toString(36).slice(2, 6); }

  function lin(id, stops, x1, y1, x2, y2) {
    var s = stops.map(function (c, i) {
      var off = stops.length === 1 ? 0 : i / (stops.length - 1);
      return '<stop offset="' + off + '" stop-color="' + c + '"/>';
    }).join('');
    return '<linearGradient id="' + id + '" x1="' + (x1 || 0) + '" y1="' + (y1 || 0) + '" x2="' + (x2 === undefined ? 1 : x2) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' + s + '</linearGradient>';
  }
  function rad(id, stops, cx, cy, r) {
    var s = stops.map(function (c, i) {
      var off = i / (stops.length - 1);
      return '<stop offset="' + off + '" stop-color="' + c + '"/>';
    }).join('');
    return '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + s + '</radialGradient>';
  }

  /**
   * 3/4 hero view of the headphones.
   * Local coordinates: origin = resting contact point (bottom centre),
   * drawing spans roughly x -125..125, y -270..0.
   */
  function headphones34(opts) {
    opts = opts || {};
    var f = FINISHES[opts.finish || 'sandstone'];
    var id = uid('hp');
    var g = {
      shell: id + '-sh', shellL: id + '-shl', cush: id + '-cu', fab: id + '-fa', band: id + '-ba',
      metal: id + '-me', metalV: id + '-mv', face: id + '-fc', blur: id + '-bl', sheen: id + '-sn'
    };
    var defs = '<defs>' +
      rad(g.shell, [f.shell[0], f.shell[1], f.shell[2]], 0.35, 0.3, 0.85) +
      rad(g.shellL, [f.shell[1], f.shell[2]], 0.3, 0.3, 0.9) +
      rad(g.cush, [f.cushion[0], f.cushion[1], f.cushion[2]], 0.45, 0.35, 0.8) +
      rad(g.fab, [f.fabric[0], f.fabric[1]], 0.45, 0.4, 0.7) +
      lin(g.band, [f.band[0], f.band[1], f.band[2]], 0, 0, 0.2, 1) +
      lin(g.metal, [f.metal[0], f.metal[1], f.metal[2], f.metal[3], f.metal[1]], 0, 0, 1, 1) +
      lin(g.metalV, [f.metal[3], f.metal[1], f.metal[2]], 0, 0, 0, 1) +
      lin(g.face, [f.shell[0], f.shell[1]], 0.2, 0, 0.8, 1) +
      lin(g.sheen, ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'], 0, 0, 1, 1) +
      '<filter id="' + g.blur + '" x="-50%" y="-200%" width="200%" height="500%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="6"/></filter>' +
      '</defs>';

    var shadow = opts.shadow === false ? '' :
      '<ellipse class="hp-shadow" cx="-4" cy="-2" rx="112" ry="9" fill="rgba(70,38,22,0.32)" filter="url(#' + g.blur + ')"/>';

    // far (left) cup — we see the cushion side
    var leftCup =
      '<g class="hp-cup-l" transform="rotate(8 -80 -84)">' +
        '<ellipse cx="-92" cy="-84" rx="36" ry="63" fill="url(#' + g.shellL + ')"/>' +
        '<ellipse cx="-78" cy="-84" rx="33" ry="60" fill="url(#' + g.cush + ')"/>' +
        '<ellipse cx="-74" cy="-84" rx="19" ry="39" fill="url(#' + g.fab + ')"/>' +
        '<path d="M -98 -128 Q -108 -84 -96 -36" stroke="rgba(255,255,255,0.35)" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M -66 -136 Q -50 -84 -66 -32" stroke="rgba(0,0,0,0.12)" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '</g>';

    var band =
      '<path d="M -92 -168 C -104 -292, 84 -302, 74 -178" stroke="url(#' + g.band + ')" stroke-width="24" fill="none" stroke-linecap="round"/>' +
      '<path d="M -80 -166 C -88 -274, 66 -284, 62 -178" stroke="' + f.cushion[2] + '" stroke-opacity="0.55" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<path d="M -98 -186 C -104 -290, 76 -304, 78 -200" stroke="url(#' + g.sheen + ')" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.8"/>';

    var sliders =
      '<path d="M -93 -176 L -86 -138" stroke="url(#' + g.metalV + ')" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M -95 -172 L -89 -142" stroke="rgba(255,255,255,0.6)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M 74 -184 L 68 -146" stroke="url(#' + g.metalV + ')" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M 71 -180 L 66 -150" stroke="rgba(255,255,255,0.6)" stroke-width="2" stroke-linecap="round"/>';

    // near (right) cup — outer face with logo
    var rightCup =
      '<g class="hp-cup-r" transform="rotate(-12 62 -78)">' +
        '<ellipse cx="38" cy="-80" rx="44" ry="71" fill="url(#' + g.cush + ')"/>' +
        '<ellipse cx="36" cy="-80" rx="30" ry="58" fill="rgba(0,0,0,0.08)"/>' +
        '<ellipse cx="62" cy="-78" rx="57" ry="73" fill="url(#' + g.shell + ')"/>' +
        '<ellipse cx="62" cy="-78" rx="48" ry="63" fill="none" stroke="url(#' + g.metal + ')" stroke-width="6.5"/>' +
        '<ellipse cx="62" cy="-78" rx="44" ry="59" fill="url(#' + g.face + ')"/>' +
        '<ellipse cx="54" cy="-98" rx="30" ry="34" fill="url(#' + g.sheen + ')" opacity="0.35"/>' +
        '<circle class="hp-led" cx="62" cy="-34" r="2.6" fill="' + f.metal[1] + '"/>' +
        '<path d="M 14 -130 Q 4 -78 16 -26" stroke="rgba(255,255,255,0.45)" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '</g>';

    var inner = defs + shadow + leftCup + sliders + band + rightCup;
    if (opts.wrap === false) return inner;
    var vb = opts.viewBox || '-135 -285 270 300';
    return '<svg class="hp-art ' + (opts.className || '') + '" viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  /**
   * Front ("worn") view, local origin = centre of wearer's head.
   * Designed for a head of rx 33 / ry 39.
   */
  function headphonesFront(opts) {
    opts = opts || {};
    var f = FINISHES[opts.finish || 'sandstone'];
    var id = uid('hf');
    var defs = '<defs>' +
      lin(id + '-ba', [f.band[0], f.band[1], f.band[2]], 0, 0, 0, 1) +
      lin(id + '-sh', [f.shell[0], f.shell[1], f.shell[2]], 0, 0, 1, 0) +
      lin(id + '-shr', [f.shell[2], f.shell[1], f.shell[0]], 0, 0, 1, 0) +
      lin(id + '-me', [f.metal[3], f.metal[1], f.metal[2]], 0, 0, 0, 1) +
      lin(id + '-cu', [f.cushion[1], f.cushion[2]], 0, 0, 1, 0) +
      '</defs>';
    function cup(side) {
      var s = side; // -1 left, 1 right
      var sh = s < 0 ? id + '-sh' : id + '-shr';
      return '<g class="hf-cup">' +
        '<ellipse cx="' + (36 * s) + '" cy="10" rx="7" ry="21" fill="url(#' + id + '-cu)"/>' +
        '<ellipse cx="' + (44 * s) + '" cy="10" rx="11" ry="23" fill="url(#' + sh + ')"/>' +
        '<ellipse cx="' + (52 * s) + '" cy="10" rx="4.5" ry="19" fill="url(#' + id + '-me)"/>' +
        '<ellipse cx="' + (53.5 * s) + '" cy="10" rx="2" ry="15" fill="' + f.shell[0] + '" opacity="0.9"/>' +
        '<circle class="hp-led" cx="' + (48 * s) + '" cy="26" r="1.4" fill="' + f.metal[1] + '"/>' +
      '</g>';
    }
    var inner = defs +
      '<path d="M -42 -4 C -48 -78, 48 -78, 42 -4" stroke="url(#' + id + '-ba)" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M -37 -6 C -41 -66, 41 -66, 37 -6" stroke="' + f.cushion[2] + '" stroke-opacity="0.6" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M -36 -48 C -22 -66, 22 -66, 36 -48" stroke="rgba(255,255,255,0.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M -43 -8 L -44 4" stroke="url(#' + id + '-me)" stroke-width="5.5" stroke-linecap="round"/>' +
      '<path d="M 43 -8 L 44 4" stroke="url(#' + id + '-me)" stroke-width="5.5" stroke-linecap="round"/>' +
      cup(-1) + cup(1);
    if (opts.wrap === false) return inner;
    return '<svg class="hf-art" viewBox="-70 -80 140 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + inner + '</svg>';
  }

  /** Smooth river-stone pedestal (hero / film). Local origin top-centre. */
  function rock(opts) {
    opts = opts || {};
    var id = uid('rk');
    var shape = 'M -152 210 C -158 136, -144 70, -114 32 C -86 0, -42 -11, 4 -10 C 58 -8, 102 6, 126 38 C 148 70, 154 138, 152 210 Z';
    return '<defs>' +
      rad(id + '-g', ['#a39083', '#7a675b', '#4a3c33', '#2e241e'], 0.36, 0.08, 0.95) +
      lin(id + '-t', ['rgba(246,226,210,0.55)', 'rgba(246,226,210,0)'], 0, 0, 0, 1) +
      '<filter id="' + id + '-n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.16  0 0 0 0 0.12  0 0 0 0 0.09  0 0 0 0.9 -0.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>' +
      '<filter id="' + id + '-b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '</defs>' +
      '<g class="rock">' +
        '<path d="' + shape + '" fill="url(#' + id + '-g)"/>' +
        '<path d="' + shape + '" fill="#000" filter="url(#' + id + '-n)" opacity="0.55"/>' +
        '<ellipse cx="-6" cy="8" rx="108" ry="18" fill="url(#' + id + '-t)" filter="url(#' + id + '-b)"/>' +
        '<path d="M -104 30 C -76 6, -34 -3, 6 -3 C 54 -2, 92 10, 116 36" stroke="rgba(255,236,222,0.5)" stroke-width="2.2" fill="none" stroke-linecap="round" filter="url(#' + id + '-b)"/>' +
        '<path d="M 128 46 C 146 80, 150 130, 150 190" stroke="rgba(255,214,186,0.28)" stroke-width="4" fill="none" stroke-linecap="round" filter="url(#' + id + '-b)"/>' +
        '<path d="M -70 64 C -52 58, -30 62, -18 72 M 40 92 C 62 84, 84 90, 98 104" stroke="rgba(20,14,10,0.25)" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '</g>';
  }

  global.AyeshArt = {
    FINISHES: FINISHES,
    headphones34: headphones34,
    headphonesFront: headphonesFront,
    rock: rock,
    uid: uid
  };
})(window);
