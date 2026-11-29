/* Rénov' Lausanne — interactions du site */
(function () {
  'use strict';

  var header = document.getElementById('header');
  var nav = document.getElementById('nav');
  var toggle = document.querySelector('.menu-toggle');

  /* Ombre de l'en-tête au défilement */
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menu mobile */
  function setMenu(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    var path = toggle.querySelector('path');
    if (path) path.setAttribute('d', open ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16');
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 1080) setMenu(false); });
  }

  /* Lien de navigation actif selon la section visible */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  if ('IntersectionObserver' in window && links.length) {
    var map = {};
    links.forEach(function (a) { var id = a.hash && a.hash.slice(1); if (id) map[id] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.classList.remove('active'); a.removeAttribute('aria-current'); });
          map[en.target.id].classList.add('active');
          map[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* Année du pied de page */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Formulaire de devis */
  var form = document.getElementById('devis');
  if (!form) return;
  var select = document.getElementById('f-type');
  var statusEl = document.getElementById('form-status');
  var btn = form.querySelector('button[type="submit"]');

  /* Les boutons « Demander un devis » des services présélectionnent le type de travaux */
  document.querySelectorAll('[data-service]').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = a.getAttribute('data-service');
      for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].text === v) { select.selectedIndex = i; break; }
      }
      setTimeout(function () { document.getElementById('f-nom').focus({ preventScroll: true }); }, 450);
    });
  });

  var rules = [
    { el: document.getElementById('f-nom'), err: document.getElementById('e-nom'), test: function (v) { return v.trim().length >= 2; }, msg: 'Merci d’indiquer votre nom.' },
    { el: document.getElementById('f-email'), err: document.getElementById('e-email'), test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, msg: 'Merci d’indiquer une adresse e-mail valide.' },
    { el: document.getElementById('f-msg'), err: document.getElementById('e-msg'), test: function (v) { return v.trim().length >= 10; }, msg: 'Décrivez votre projet en quelques mots (10 caractères minimum).' }
  ];
  function check(r) {
    var ok = r.test(r.el.value);
    r.el.setAttribute('aria-invalid', String(!ok));
    r.err.textContent = ok ? '' : r.msg;
    return ok;
  }
  rules.forEach(function (r) {
    r.el.addEventListener('blur', function () { if (r.el.value) check(r); });
    r.el.addEventListener('input', function () { if (r.el.getAttribute('aria-invalid') === 'true') check(r); });
  });

  function showStatus(kind, html) {
    statusEl.className = 'status ' + kind;
    statusEl.innerHTML = html;
    statusEl.hidden = false;
    statusEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    rules.forEach(function (r) { if (!check(r) && !firstBad) firstBad = r.el; });
    if (firstBad) { firstBad.focus(); return; }
    if (form.querySelector('[name="_honey"]').value) return; // robot

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    data._replyto = data['E-mail'];
    data._captcha = 'false';

    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = 'Envoi en cours…';
    statusEl.hidden = true;

    fetch('https://formsubmit.co/ajax/renovlausanne@mail.ch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok || String(j.success) === 'false') throw new Error(j.message || 'Erreur');
      });
    }).then(function () {
      form.reset();
      rules.forEach(function (r) { r.el.removeAttribute('aria-invalid'); });
      showStatus('ok', '<strong>Merci, votre demande a bien été envoyée !</strong><br>Je vous recontacte rapidement pour organiser une visite.');
    }).catch(function () {
      showStatus('ko', '<strong>L’envoi n’a pas fonctionné.</strong><br>Appelez le <a href="tel:+41766880282">076 688 02 82</a> ou écrivez à <a href="mailto:renovlausanne@mail.ch">renovlausanne@mail.ch</a>.');
    }).then(function () {
      btn.disabled = false;
      btn.textContent = label;
    });
  });
})();
