// Harness Engineering — small page behaviours: theme toggle, contents highlight,
// reading progress, and one shared tooltip for chart marks, glossary terms and
// evidence labels.
(function () {
  'use strict';

  // ---- theme toggle: auto -> light -> dark -> auto
  var root = document.documentElement;
  var btn = document.querySelector('.theme-toggle');
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  if (btn) {
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('book-theme', next); } catch (e) {}
    });
  }

  // ---- reading progress
  var bar = document.querySelector('.progress-bar');
  var article = document.querySelector('.prose');
  function progress() {
    if (!bar || !article) return;
    var r = article.getBoundingClientRect();
    var total = r.height - window.innerHeight * 0.6;
    var done = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    bar.style.width = (done * 100).toFixed(2) + '%';
  }

  // ---- contents highlight
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  var targets = links.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); });
  function spy() {
    if (!links.length) return;
    var y = Math.min(220, window.innerHeight * 0.3);
    var idx = 0;
    for (var i = 0; i < targets.length; i++) {
      if (targets[i] && targets[i].getBoundingClientRect().top - y <= 0) idx = i;
    }
    links.forEach(function (a, i) { a.classList.toggle('active', i === idx); });
    var active = links[idx];
    var toc = document.querySelector('.toc');
    if (active && toc) {
      var ar = active.getBoundingClientRect();
      var tr = toc.getBoundingClientRect();
      if (ar.top < tr.top + 40 || ar.bottom > tr.bottom - 40) toc.scrollTop += ar.top - tr.top - tr.height / 3;
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { progress(); spy(); ticking = false; });
  }, { passive: true });
  progress(); spy();

  // ---- tooltip
  var tip = document.querySelector('.tooltip');
  if (!tip) return;
  var current = null;
  function show(el, x, y) {
    var text = el.getAttribute('data-tip');
    if (!text) return;
    tip.textContent = '';
    // "value | label" puts the value first and strong, per the chart convention
    var parts = text.split(' | ');
    if (parts.length === 2) {
      var v = document.createElement('div'); v.className = 'tip-value'; v.textContent = parts[0];
      var l = document.createElement('div'); l.className = 'tip-label'; l.textContent = parts[1];
      tip.appendChild(v); tip.appendChild(l);
    } else {
      tip.textContent = text;
    }
    tip.hidden = false;
    place(x, y);
    current = el;
  }
  function place(x, y) {
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(window.innerWidth - w - 12, Math.max(12, x + 14));
    var top = y + 16;
    if (top + h > window.innerHeight - 12) top = y - h - 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function hide() { tip.hidden = true; current = null; }
  document.addEventListener('pointerover', function (e) {
    var el = e.target.closest('[data-tip]');
    if (el) show(el, e.clientX, e.clientY);
  });
  document.addEventListener('pointermove', function (e) {
    if (current) place(e.clientX, e.clientY);
  });
  document.addEventListener('pointerout', function (e) {
    var el = e.target.closest('[data-tip]');
    if (el && (!e.relatedTarget || !el.contains(e.relatedTarget))) hide();
  });
  document.addEventListener('focusin', function (e) {
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (el) { var r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.bottom); }
  });
  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', function () { if (current) hide(); }, { passive: true });
})();
