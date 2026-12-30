/* Advish – extra interactions: count-up numbers, liquid glass light,
   gallery parallax + tilt, staggered reveals and wave dividers. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;


  /* ---------- Liquid glass: colour backdrop + pointer light ---------- */
  if (!document.querySelector('.aurora')) {
    var au = document.createElement('div');
    au.className = 'aurora'; au.setAttribute('aria-hidden', 'true');
    au.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
    document.body.insertBefore(au, document.body.firstChild);
  }
  document.querySelectorAll('.care-card, .step, .value, .stat, .panel, .faq details, .booking-panel, .info-row, .cta-band, .doctor-copy blockquote').forEach(function (el) {
    el.classList.add('glass-light');
    if (!finePointer) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--lx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--ly', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- 4. Count-up numbers ---------- */
  var counters = [];
  document.querySelectorAll('.float-card strong, .trust-item strong, .stat strong').forEach(function (el) {
    if (el.children.length) return;
    var m = el.textContent.trim().match(/^(\d+)(.*)$/);
    if (!m) return;
    el.setAttribute('aria-label', el.textContent.trim());
    el.classList.add('count-up');
    counters.push({ el: el, to: parseInt(m[1], 10), rest: m[2] });
  });
  function runCount(c) {
    if (reduce) return;
    var start = null, dur = c.to > 100 ? 1800 : 1200;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      c.el.textContent = Math.round(c.to * e) + c.rest;
      if (p < 1) window.requestAnimationFrame(step);
    }
    c.el.textContent = '0' + c.rest;
    window.requestAnimationFrame(step);
  }
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        counters.forEach(function (c) { if (c.el === e.target) runCount(c); });
        cio.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c.el); });
  }

  /* ---------- 6. Gallery: parallax + 3D tilt ---------- */
  var gallery = document.querySelector('.gallery');
  if (gallery && !reduce) {
    var tiles = Array.prototype.slice.call(gallery.querySelectorAll('button'));
    var speeds = [0.10, 0.18, 0.06, 0.15, 0.22];
    var ticking = false;
    function parallax() {
      ticking = false;
      var vh = window.innerHeight;
      tiles.forEach(function (b, i) {
        var r = b.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var off = (r.top + r.height / 2 - vh / 2) * -(speeds[i % speeds.length]);
        b.style.setProperty('--py', Math.max(-28, Math.min(28, off)).toFixed(1) + 'px');
      });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(parallax); } }, { passive: true });
    window.addEventListener('resize', parallax);
    parallax();
    if (finePointer) tiles.forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        b.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
        b.style.setProperty('--ry', ((x - 0.5) * 11).toFixed(2) + 'deg');
        b.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        b.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--rx', '0deg'); b.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- 7. Staggered reveals ---------- */
  var groups = new Map();
  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    var p = el.parentElement;
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(el);
  });
  groups.forEach(function (list) {
    if (list.length < 2) return;
    list.forEach(function (el, i) {
      el.style.transitionDelay = ((i % 4) * 0.11).toFixed(2) + 's';
      el.addEventListener('transitionend', function done(e) {
        if (e.target !== el || !el.classList.contains('is-visible')) return;
        el.style.transitionDelay = '0s'; el.removeEventListener('transitionend', done);
      });
    });
  });

  /* ---------- 8. Wave dividers with a brain-wave line ---------- */
  var FILL = 'M0 60 V34 C360 0 720 4 900 30 C1080 56 1260 50 1440 22 V60 Z';
  var EEG = 'M0 28.0 L24 25.8 L48 23.7 L72 21.7 L96 19.8 L120 18.0 L144 16.4 L168 14.8 L192 13.3 L216 12.0 L240 10.7 L264 9.5 L288 8.5 L312 7.5 L336 6.6 L360 5.9 L384 2.2 L396 8.9 L408 -9.3 L420 20.4 L432 -1.8 L444 7.0 L456 1.9 L468 3.7 L480 3.6 L504 3.5 L528 3.5 L552 3.6 L576 3.9 L600 4.2 L624 4.7 L648 5.3 L672 6.1 L696 7.0 L720 8.1 L744 9.4 L768 10.9 L792 12.6 L816 14.6 L840 16.8 L864 19.4 L888 22.3 L912 25.7 L936 28.8 L960 31.5 L984 33.8 L1008 35.8 L1020 33.7 L1032 41.5 L1044 24.2 L1056 54.8 L1068 33.3 L1080 42.7 L1092 38.0 L1104 40.3 L1116 40.5 L1140 40.6 L1164 40.4 L1188 39.8 L1212 38.9 L1236 37.8 L1260 36.3 L1284 34.5 L1308 32.4 L1332 30.1 L1356 27.4 L1380 24.5 L1404 21.3 L1428 17.8';
  function waveSvg(withLine) {
    return '<svg viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path class="wave-fill" d="' + FILL + '"/>' +
      (withLine ? '<path class="wave-eeg" d="' + EEG + '"/><path class="wave-eeg pulse" pathLength="100" d="' + EEG + '"/>' : '') + '</svg>';
  }
  var waved = [];
  document.querySelectorAll('main > section.section.bg-white, main > section.section.bg-sage, main > section.section.bg-sand').forEach(function (sec) {
    var top = document.createElement('div');
    top.className = 'wave wave-top'; top.setAttribute('aria-hidden', 'true');
    top.innerHTML = waveSvg(true);
    sec.insertBefore(top, sec.firstChild);
    sec.classList.add('has-wave');
    var next = sec.nextElementSibling;
    var nextPlain = next && next.tagName === 'SECTION' && !/\bbg-(white|sage|sand)\b/.test(next.className);
    if (nextPlain) {
      var bot = document.createElement('div');
      bot.className = 'wave wave-bottom'; bot.setAttribute('aria-hidden', 'true');
      bot.innerHTML = waveSvg(false);
      sec.appendChild(bot);
    }
    waved.push(sec);
  });
  function paintWaves() {
    waved.forEach(function (sec) {
      sec.style.setProperty('--wave-fill', getComputedStyle(sec).backgroundColor);
    });
  }
  paintWaves();
  new MutationObserver(function () { window.requestAnimationFrame(paintWaves); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- 3. WhatsApp tip: show once, briefly ---------- */
  var wa = document.querySelector('.wa-float');
  if (wa && !reduce) {
    setTimeout(function () {
      wa.classList.add('tip-on');
      setTimeout(function () { wa.classList.remove('tip-on'); }, 4200);
    }, 3500);
  }
})();
