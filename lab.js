// "In the lab": four small interactive sketches. Illustrations, not data.

// ---------- Light: thin-film interference colour of a flake on SiO2/Si ----------
// Normal-incidence reflectance of air / hBN / SiO2 / Si, turned into an sRGB colour.
var Film = (function () {
  function lobe(l, mu, s1, s2) { var t = (l - mu) / (l < mu ? s1 : s2); return Math.exp(-0.5 * t * t); }
  // CIE 1931 colour-matching functions, analytic fit (Wyman, Sloan and Shirley, 2013)
  function cmf(l) {
    return [
      1.056 * lobe(l, 599.8, 37.9, 31.0) + 0.362 * lobe(l, 442.0, 16.0, 26.7) - 0.065 * lobe(l, 501.1, 20.4, 26.2),
      0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1),
      1.217 * lobe(l, 437.0, 11.8, 36.0) + 0.681 * lobe(l, 459.0, 26.0, 13.8)
    ];
  }
  // Add a film (index n, thickness d) on top of a stack with amplitude reflection g = [re, im]
  function addFilm(nAbove, n, d, g, l) {
    var r = (nAbove - n) / (nAbove + n), b = 4 * Math.PI * n * d / l;
    var c = Math.cos(b), s = -Math.sin(b);
    var pr = g[0] * c - g[1] * s, pi = g[0] * s + g[1] * c;       // g * exp(-2i beta)
    var nr = r + pr, ni = pi, dr = 1 + r * pr, di = r * pi, den = dr * dr + di * di;
    return [(nr * dr + ni * di) / den, (ni * dr - nr * di) / den];
  }
  function reflectance(l, flake, oxide) {
    var nSi = 3.2 + 2.9e5 / (l * l), nOx = 1.46, nBN = 2.2;
    var g = [(nOx - nSi) / (nOx + nSi), 0];
    g = addFilm(flake > 0 ? nBN : 1, nOx, oxide, g, l);
    if (flake > 0) g = addFilm(1, nBN, flake, g, l);
    return g[0] * g[0] + g[1] * g[1];
  }
  function colour(flake, oxide) {
    var X = 0, Y = 0, Z = 0, N = 0;
    for (var l = 390; l <= 730; l += 5) {
      var R = reflectance(l, flake, oxide), m = cmf(l);
      X += R * m[0]; Y += R * m[1]; Z += R * m[2]; N += m[1];
    }
    var k = 1.5 / N;                                              // camera exposure
    X *= k; Y *= k; Z *= k;
    var rgb = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
    return 'rgb(' + rgb.map(function (v) {
      v = Math.min(1, Math.max(0, v));
      v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
      return Math.round(v * 255);
    }).join(',') + ')';
  }
  return { colour: colour };
})();
if (typeof module !== 'undefined') module.exports = Film;

if (typeof document !== 'undefined') (function () {
  var NS = 'http://www.w3.org/2000/svg';
  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- 2D materials: build a van der Waals stack ----------
  (function () {
    var g = $('stackG'), say = $('stackSay');
    if (!g) return;
    var MAT = {
      graphite: { name: 'Graphite', fill: '#12103A', t: 12, ink: '#F3F4EC' },
      hbn: { name: 'hBN', fill: '#F3F4EC', t: 10 },
      graphene: { name: 'Graphene', fill: '#2F2C86', t: 3 },
      wte2: { name: 'WTe\u2082', fill: '#E2B24A', t: 5 }
    };
    var MAX = 7, layers = ['graphene', 'hbn', 'wte2', 'hbn', 'graphene', 'hbn', 'graphite'];
    function draw() {
      while (g.firstChild) g.removeChild(g.firstChild);
      var cx = 150, hw = 112, hh = 36, y = 198;
      layers.forEach(function (key) {
        var m = MAT[key], t = m.t;
        y -= t;
        var top = [[cx - hw, y], [cx, y - hh], [cx + hw, y], [cx, y + hh]];
        var left = [[cx - hw, y], [cx, y + hh], [cx, y + hh + t], [cx - hw, y + t]];
        var right = [[cx + hw, y], [cx, y + hh], [cx, y + hh + t], [cx + hw, y + t]];
        [[left, .28], [right, .45]].forEach(function (f) {
          g.appendChild(el('polygon', { points: f[0].join(' '), fill: m.fill, stroke: '#1B1857', 'stroke-width': 1, 'stroke-linejoin': 'round' }));
          g.appendChild(el('polygon', { points: f[0].join(' '), fill: 'rgba(27,24,87,' + f[1] + ')' }));
        });
        g.appendChild(el('polygon', { points: top.join(' '), fill: m.fill, 'fill-opacity': key === 'hbn' ? .88 : 1, stroke: '#1B1857', 'stroke-width': 1, 'stroke-linejoin': 'round' }));
        g.appendChild(el('line', { x1: cx + hw + 4, y1: y + t / 2, x2: cx + hw + 22, y2: y + t / 2, stroke: '#1B1857', 'stroke-width': 1 }));
        g.appendChild(el('text', { x: cx + hw + 28, y: y + t / 2 + 4.5, class: 'fig-label' }, m.name));
        y -= 9;                                                    // van der Waals gap
      });
      say.textContent = layers.length
        ? layers.length + (layers.length === 1 ? ' layer' : ' layers') + ', bottom to top: ' + layers.map(function (k) { return MAT[k].name; }).join(', ') + '.'
        : 'Empty. Pick a material to start a stack.';
      var full = layers.length >= MAX;
      document.querySelectorAll('[data-add]').forEach(function (b) { b.disabled = full; });
      $('stackUndo').disabled = !layers.length;
    }
    document.querySelectorAll('[data-add]').forEach(function (b) {
      b.addEventListener('click', function () { if (layers.length < MAX) { layers.push(b.getAttribute('data-add')); draw(); } });
    });
    $('stackUndo').addEventListener('click', function () { layers.pop(); draw(); });
    draw();
  })();

  // ---------- Light ----------
  (function () {
    var s = $('flake'), out = $('flakeOut');
    if (!s) return;
    function draw() {
      var d = +s.value;
      $('lightSub').setAttribute('fill', Film.colour(0, 285));
      $('lightThick').setAttribute('fill', Film.colour(d, 285));
      $('lightThin').setAttribute('fill', Film.colour(d / 2, 285));
      out.textContent = d + ' nm';
    }
    s.addEventListener('input', draw); draw();
  })();

  // ---------- Electron spectroscopy ----------
  (function () {
    var s = $('qval'), path = $('eelsPath');
    if (!s) return;
    var X0 = 168, X1 = 384, Y0 = 208, H = 165;
    function draw() {
      var q = +s.value, c = .26 + .5 * q * q, w = .035 + .05 * q, a = .5 * (1 - .45 * q), d = '';
      for (var i = 0; i <= 108; i++) {
        var x = i / 108;
        var I = 1.6 * Math.exp(-0.5 * Math.pow((x - .035) / .018, 2)) + a * Math.exp(-0.5 * Math.pow((x - c) / w, 2)) + .05 * Math.exp(-x * 3);
        d += (i ? 'L' : 'M') + (X0 + x * (X1 - X0)).toFixed(1) + ' ' + (Y0 - Math.min(I, 1) * H).toFixed(1);
      }
      path.setAttribute('d', d);
      var px = X0 + c * (X1 - X0);
      $('eelsPeak').setAttribute('x', px);
      $('eelsPeak').setAttribute('y', Y0 - a * H - 12);
      $('eelsRay').setAttribute('x2', 78 + 18 + q * 62);
      $('eelsQ').setAttribute('x', 78 + 22 + q * 62);
    }
    s.addEventListener('input', draw); draw();
  })();

  // ---------- Dilution refrigerator ----------
  (function () {
    var s = $('stage');
    if (!s) return;
    var STAGES = [
      ['50 K plate', '50 K', 'First stage of the pulse-tube cooler. It intercepts most of the heat radiating in from the room.'],
      ['4 K plate', '4 K', 'Second stage of the pulse tube, cold enough to liquefy helium.'],
      ['Still', '0.8 K', 'Helium-3 is pumped out of the mixture here, which keeps it circulating.'],
      ['Cold plate', '0.1 K', 'A thermal checkpoint between the still and the mixing chamber.'],
      ['Mixing chamber', '0.01 K', 'Helium-3 crosses into a helium-4-rich phase and absorbs heat as it goes. The sample sits here, a few hundred times colder than deep space (2.7 K).']
    ];
    var plates = document.querySelectorAll('#fridge [data-stage]');
    function draw() {
      var i = +s.value;
      plates.forEach(function (p) {
        var k = +p.getAttribute('data-stage');
        p.setAttribute('fill', k === i ? '#E2B24A' : (k < i ? '#F3F4EC' : 'rgba(243,244,236,.35)'));
      });
      $('stageName').textContent = STAGES[i][0];
      $('stageTemp').textContent = STAGES[i][1];
      $('stageSay').textContent = STAGES[i][2];
      $('stageOut').textContent = STAGES[i][0];
    }
    plates.forEach(function (p) {
      p.addEventListener('click', function () { s.value = p.getAttribute('data-stage'); draw(); });
    });
    s.addEventListener('input', draw); draw();
  })();
})();
