/* Rénov' Lausanne — interactions du site */
(function () {
  'use strict';

  var EMAIL = ['renovlausanne', 'mail.ch'].join(String.fromCharCode(64));
  /* Adresse reconstituée par le script : les robots qui lisent le code HTML ne la voient pas. */
  document.querySelectorAll('a.js-email[data-u]').forEach(function (a) {
    var addr = a.getAttribute('data-u') + String.fromCharCode(64) + a.getAttribute('data-d');
    a.href = 'mai' + 'lto:' + addr;
    a.textContent = addr;
  });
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
    var wide = window.matchMedia('(min-width: 67.5001em)');
    var onWide = function () { if (wide.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
  }

  /* Lien de navigation actif selon la section visible (accueil) */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  if ('IntersectionObserver' in window && links.length && document.getElementById('accueil')) {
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

  /* ---------- Clic sur l'adresse e-mail ----------
     Le lien ouvre la messagerie de l'ordinateur quand il y en a une.
     Sinon (Gmail, Outlook web…), rien ne se passe : on copie donc l'adresse
     et on propose d'autres moyens de la joindre. */
  var toast;
  function hideToast() { if (toast) toast.classList.remove('show'); }
  function showEmailToast(copied) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
      toast.addEventListener('click', function (e) { if (e.target.closest('.close') || e.target.closest('a')) hideToast(); });
    }
    toast.innerHTML =
      '<button class="close" type="button" aria-label="Fermer">×</button>' +
      '<strong>' + (copied ? 'Adresse e-mail copiée : ' : 'Adresse e-mail : ') + EMAIL + '</strong>' +
      'Si votre messagerie ne s’est pas ouverte, collez l’adresse dans votre boîte mail, ou :' +
      '<div class="acts">' +
      '<a class="primary" href="/devis">Remplir le formulaire de devis</a>' +
      '<a href="https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(EMAIL) + '&su=' + encodeURIComponent('Demande de devis') + '" target="_blank" rel="noopener">Écrire avec Gmail</a>' +
      '<a href="https://outlook.live.com/mail/0/deeplink/compose?to=' + encodeURIComponent(EMAIL) + '&subject=' + encodeURIComponent('Demande de devis') + '" target="_blank" rel="noopener">Écrire avec Outlook</a>' +
      '</div>';
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(hideToast, 12000);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a.js-email');
    if (!a) return;
    var done = function (ok) { showEmailToast(ok); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(EMAIL).then(function () { done(true); }, function () { done(false); });
    } else { done(false); }
    // le lien mailto: continue normalement (ouvre la messagerie si elle existe)
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideToast(); });

  /* ---------- Formulaire de devis (page /devis) ---------- */
  var form = document.getElementById('devis');
  if (!form) return;
  var statusEl = document.getElementById('form-status');
  var btn = form.querySelector('button[type="submit"]');
  var boxes = Array.prototype.slice.call(form.querySelectorAll('input[name="travaux[]"]'));

  /* Présélection depuis un bouton « Demander un devis » d'un service : /devis?service=Plomberie */
  try {
    var wanted = new URLSearchParams(window.location.search).get('service');
    if (wanted) boxes.forEach(function (b) { if (b.value === wanted) b.checked = true; });
  } catch (err) { /* navigateur ancien : rien à présélectionner */ }

  function $(id) { return document.getElementById(id); }
  var rules = [
    { focus: boxes[0], err: $('e-travaux'), test: function () { return boxes.some(function (b) { return b.checked; }); }, msg: 'Choisissez au moins un type de travaux.', group: true },
    { el: $('f-msg'), err: $('e-msg'), test: function (v) { return v.trim().length >= 10; }, msg: 'Décrivez votre projet en quelques mots (10 caractères minimum).' },
    { el: $('f-commune'), err: $('e-commune'), test: function (v) { return v.trim().length >= 2; }, msg: 'Indiquez la commune du chantier.' },
    { el: $('f-prenom'), err: $('e-prenom'), test: function (v) { return v.trim().length >= 1; }, msg: 'Indiquez votre prénom.' },
    { el: $('f-nom'), err: $('e-nom'), test: function (v) { return v.trim().length >= 1; }, msg: 'Indiquez votre nom.' },
    { el: $('f-email'), err: $('e-email'), test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, msg: 'Indiquez une adresse e-mail valide, par ex. nom@exemple.ch.' }
  ];
  function check(r) {
    var ok = r.test(r.el ? r.el.value : '');
    if (r.el) r.el.setAttribute('aria-invalid', String(!ok));
    r.err.textContent = ok ? '' : r.msg;
    return ok;
  }
  rules.forEach(function (r) {
    if (r.group) {
      boxes.forEach(function (b) { b.addEventListener('change', function () { if (r.err.textContent) check(r); }); });
      return;
    }
    r.el.addEventListener('blur', function () { if (r.el.value) check(r); });
    r.el.addEventListener('input', function () { if (r.el.getAttribute('aria-invalid') === 'true') check(r); });
  });

  function showError(html) {
    statusEl.className = 'status ko';
    statusEl.innerHTML = html;
    statusEl.hidden = false;
    statusEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    rules.forEach(function (r) { if (!check(r) && !firstBad) firstBad = r.el || r.focus; });
    if (firstBad) {
      firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { firstBad.focus({ preventScroll: true }); }, 300);
      return;
    }
    if (form.querySelector('[name="_honey"]').value) return; // robot

    var data = {
      _subject: 'Demande de devis – ' + $('f-prenom').value.trim() + ' ' + $('f-nom').value.trim() + ' (' + $('f-commune').value.trim() + ')',
      _template: 'table',
      _captcha: 'false',
      _replyto: $('f-email').value.trim()
    };
    data['Type de travaux'] = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; }).join(', ');
    new FormData(form).forEach(function (v, k) { if (k !== 'travaux[]' && k !== '_honey') data[k] = v; });

    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = 'Envoi en cours…';
    statusEl.hidden = true;

    fetch('https://formsubmit.co/ajax/' + EMAIL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok || String(j.success) === 'false') throw new Error(j.message || 'Erreur');
      });
    }).then(function () {
      $('ok-name').textContent = ' ' + $('f-prenom').value.trim();
      form.hidden = true;
      form.style.display = 'none';
      var ok = $('devis-ok');
      ok.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      ok.focus({ preventScroll: true });
    }).catch(function () {
      showError('<strong>L’envoi n’a pas fonctionné.</strong><br>Réessayez dans un instant, ou appelez le <a href="tel:+41766880282">076 688 02 82</a>.');
      btn.disabled = false;
      btn.textContent = label;
    });
  });
})();
