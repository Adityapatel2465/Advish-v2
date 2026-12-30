/* Advish v2 — light/dark theme, sunset scroll sky, glass header light.
   Loaded in <head> (not deferred) so the right theme is set before the page paints. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var KEY = 'advish-theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(theme) {
    doc.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0e2a' : '#2b3090');
    var btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.setAttribute('aria-checked', String(theme === 'dark'));
    }
  }
  /* Lighter glass on low-power devices: no backdrop blur or refraction, solid cards.
     Adding ?glass=lite or ?glass=full to the address forces either mode (for testing). */
  function lowPower() {
    var n = navigator, c = n.connection || {};
    if (c.saveData) return true;                                          /* Data Saver is on */
    if (window.matchMedia && window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return true;
    if (n.deviceMemory && n.deviceMemory <= 4) return true;              /* RAM in GB (Chrome/Android) */
    var apple = /iPhone|iPad|iPod|Macintosh/.test(n.userAgent);          /* Safari hides the real core count */
    return !apple && n.hardwareConcurrency > 0 && n.hardwareConcurrency <= 4;
  }
  var force = (location.search.match(/[?&]glass=(lite|full)\b/) || [])[1];
  if (force ? force === 'lite' : lowPower()) doc.classList.add('glass-lite');
  apply(saved() || (mq && mq.matches ? 'dark' : 'light'));
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function (e) { if (!saved()) apply(e.matches ? 'dark' : 'light'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    /* Sunset sky (only visible in dark mode, via CSS) */
    var sky = document.createElement('div');
    sky.className = 'sky';
    sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML = '<span class="sun"></span><span class="stars"></span>';
    document.body.insertBefore(sky, document.body.firstChild);

    var ticking = false;
    function update() {
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      doc.style.setProperty('--p', Math.min(1, Math.max(0, window.scrollY / max)).toFixed(3));
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();

    /* Theme toggle button in the header */
    var inner = document.querySelector('.header-inner');
    if (inner) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-toggle';
      btn.setAttribute('role', 'switch');
      btn.setAttribute('aria-label', 'Dark mode');
      btn.innerHTML = '<span class="tt-stars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
        '<span class="tt-cloud" aria-hidden="true"></span><span class="tt-knob" aria-hidden="true"></span>';
      var knob = btn.querySelector('.tt-knob');
      knob.addEventListener('animationend', function () { btn.classList.remove('go-dark', 'go-light'); });
      var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      btn.addEventListener('click', function () {
        var next = doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(KEY, next); } catch (e) {}
        btn.classList.remove('go-dark', 'go-light');
        void knob.offsetWidth;                                   // restart the stretch animation
        btn.classList.add(next === 'dark' ? 'go-dark' : 'go-light');
        if (still || !document.startViewTransition) { apply(next); return; }
        /* the new theme washes over the page as a circle growing out of the switch */
        var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        var vt = document.startViewTransition(function () { apply(next); });
        vt.ready.then(function () {
          doc.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 700, easing: 'cubic-bezier(.55,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
        }).catch(function () {});
      });
      /* Phones and tablets: the switch sits inside the menu. Desktop: in the header bar. */
      var nav = document.getElementById('main-nav'), row = null;
      if (nav) {
        row = document.createElement('div');
        row.className = 'nav-theme';
        row.innerHTML = '<span class="nav-theme-label" id="nav-theme-label"><i class="fa-solid fa-moon" aria-hidden="true"></i> Dark mode</span>';
        nav.insertBefore(row, nav.querySelector('.nav-mobile-cta'));
      }
      var small = window.matchMedia('(max-width: 960px)');
      function place() {
        if (row && small.matches) { row.appendChild(btn); btn.setAttribute('aria-labelledby', 'nav-theme-label'); }
        else { inner.insertBefore(btn, inner.querySelector('.menu-toggle')); btn.removeAttribute('aria-labelledby'); }
      }
      place();
      if (small.addEventListener) small.addEventListener('change', place); else if (small.addListener) small.addListener(place);
      /* after switching from inside the menu, let the animation play, then close the menu */
      btn.addEventListener('click', function () {
        if (nav && nav.contains(btn)) setTimeout(function () { document.dispatchEvent(new CustomEvent('advish:closemenu')); }, 800);
      });
      apply(doc.getAttribute('data-theme'));

      /* Deep liquid glass: real refraction where the browser supports SVG backdrop filters (Chromium) */
      if (!doc.classList.contains('glass-lite')) setupLiquidGlass();

      /* Soft light that follows the pointer across the glass header */
      if (window.matchMedia && window.matchMedia('(hover: hover)').matches) {
        inner.addEventListener('pointermove', function (e) {
          var r = inner.getBoundingClientRect();
          inner.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          inner.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      }
    }
  });
  /* ---------- Deep liquid glass (Chromium only) ----------
     For each glass element we draw a "lens" displacement map that is neutral in
     the middle and bends the backdrop near the rounded edges, then split the
     colour channels slightly for a prism edge. Other browsers keep plain blur. */
  function setupLiquidGlass() {
    var ua = navigator.userAgent;
    var chromium = /(Chrome|Chromium|Edg)\//.test(ua) && !/Firefox|FxiOS|CriOS/.test(ua);
    if (!chromium || !window.ResizeObserver) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
    doc.setAttribute('data-lg', 'on');

    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    var defs = document.createElementNS(NS, 'defs');
    svg.appendChild(defs);
    document.body.appendChild(svg);

    var targets = [                                   /* strength = how far the edge bends (px), band = how wide the bent edge is */
      { sel: '.header-inner', strength: 70, band: 22, blur: 4, prop: '--lg-hdr' },   /* glass is on its ::before */
      { sel: '.main-nav', strength: 42, band: 18, blur: 6 },
      { sel: '.mobile-bar', strength: 60, band: 20, blur: 3 },
      { sel: '.menu-toggle', strength: 30, band: 14, blur: 1 },
      { sel: '.float-card', strength: 32, band: 12, blur: 4 },
      { sel: '.trust-grid', strength: 38, band: 18, blur: 6 },
      { sel: '.gallery .cap', strength: 18, band: 8, blur: 3 },
      { sel: '.care-card', strength: 34, band: 16, blur: 5 },
      { sel: '.step', strength: 34, band: 16, blur: 5 },
      { sel: '.value', strength: 34, band: 16, blur: 5 },
      { sel: '.stat', strength: 26, band: 12, blur: 4 },
      { sel: '.panel', strength: 40, band: 20, blur: 6 },
      { sel: '.booking-panel', strength: 40, band: 20, blur: 6 },
      { sel: '.faq details', strength: 24, band: 12, blur: 5 },
      { sel: '.info-row', strength: 24, band: 12, blur: 4 },
      { sel: '.cta-band', strength: 44, band: 22, blur: 6 },
      { sel: '.wa-float', strength: 22, band: 14, blur: 2 }
    ];
    var count = 0;

    function lensMap(w, h, radius, band) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var ctx = c.getContext('2d');
      var img = ctx.createImageData(w, h);
      var d = img.data, hw = w / 2, hh = h / 2, r = Math.min(radius, hw, hh);
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var px = x + .5 - hw, py = y + .5 - hh;
          var qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
          var ox = Math.max(qx, 0), oy = Math.max(qy, 0);
          var dist = Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - r;   /* < 0 inside */
          var nx = 0, ny = 0;
          if (qx > 0 && qy > 0) { var l = Math.sqrt(qx * qx + qy * qy) || 1; nx = qx / l; ny = qy / l; }
          else if (qx > qy) { nx = 1; } else { ny = 1; }
          nx *= px < 0 ? -1 : 1; ny *= py < 0 ? -1 : 1;
          var t = Math.min(1, Math.max(0, 1 + dist / band));        /* 1 at the edge → 0 inside the band */
          var m = t * t * (3 - 2 * t);
          var i = (y * w + x) * 4;
          d[i] = 128 - nx * m * 127;
          d[i + 1] = 128 - ny * m * 127;
          d[i + 2] = 128; d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return c.toDataURL();
    }

    function channel(id, map, scale, matrix, name) {
      return '<feDisplacementMap in="SourceGraphic" in2="' + map + '" scale="' + scale + '" xChannelSelector="R" yChannelSelector="G" result="' + id + name + 'd"/>' +
             '<feColorMatrix in="' + id + name + 'd" type="matrix" values="' + matrix + '" result="' + id + name + '"/>';
    }

    function build(el, conf) {
      var rect = el.getBoundingClientRect();
      var w = Math.round(rect.width), h = Math.round(rect.height);
      if (w < 8 || h < 8) return;
      if (el._lgSize === w + 'x' + h) return;
      el._lgSize = w + 'x' + h;
      var cs = getComputedStyle(el);
      var radius = parseFloat(cs.borderTopLeftRadius) || 0;
      if (radius > Math.min(w, h) / 2) radius = Math.min(w, h) / 2;
      var band = Math.min(conf.band || 16, Math.min(w, h) * .3);
      var id = el._lgId || (el._lgId = 'lg' + (++count));
      var old = document.getElementById(id);
      if (old) old.remove();
      var s = conf.strength;
      var f = document.createElementNS(NS, 'filter');
      f.setAttribute('id', id);
      f.setAttribute('x', '0'); f.setAttribute('y', '0');
      f.setAttribute('width', w); f.setAttribute('height', h);
      f.setAttribute('filterUnits', 'userSpaceOnUse');
      f.setAttribute('primitiveUnits', 'userSpaceOnUse');
      f.setAttribute('color-interpolation-filters', 'sRGB');
      f.innerHTML =
        '<feImage href="' + lensMap(w, h, radius, band) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="' + id + 'map"/>' +
        channel(id, id + 'map', s, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 'r') +
        channel(id, id + 'map', s * 1.04, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 'g') +
        channel(id, id + 'map', s * 1.08, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 'b') +
        '<feBlend in="' + id + 'r" in2="' + id + 'g" mode="screen" result="' + id + 'rg"/>' +
        '<feBlend in="' + id + 'rg" in2="' + id + 'b" mode="screen"/>';
      defs.appendChild(f);
      el.style.setProperty(conf.prop || '--lg-self', 'url(#' + id + ') blur(' + conf.blur + 'px) saturate(185%) brightness(1.04)');
    }

    var pending = new Set(), raf = 0;
    var ro = new ResizeObserver(function (entries) {
      entries.forEach(function (e) { pending.add(e.target); });
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        pending.forEach(function (el) { build(el, el._lgConf); });
        pending.clear();
      });
    });
    targets.forEach(function (conf) {
      document.querySelectorAll(conf.sel).forEach(function (el) { el._lgConf = conf; build(el, conf); ro.observe(el); });
    });
  }
})();
