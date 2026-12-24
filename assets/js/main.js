/* Maîtresse Ludivine — seuil, éventails, niveaux, galerie, formulaire vers WhatsApp */
(function () {
  'use strict';
  var WA = '33634503902';
  var SALUT = 'Bonjour Maîtresse Ludivine, je vous écris depuis votre site.';
  var html = document.documentElement, body = document.body;
  var reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var souris = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var lienWa = function (t) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t); };
  var memo = function (store, k, v) { try { if (v === undefined) return window[store].getItem(k); window[store].setItem(k, v); } catch (e) { return null; } };

  $$('[data-wa]').forEach(function (a) { a.href = lienWa(SALUT); a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- teinte ---------- */
  var eventails = [];
  function teinte(t) {
    if (['laque', 'fuchsia', 'cobalt'].indexOf(t) < 0) t = 'laque';
    html.setAttribute('data-teinte', t); memo('localStorage', 'ludivine-teinte', t);
    $$('[data-teinte-choix]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-teinte-choix') === t)); });
    var m = $('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(html).getPropertyValue('--rouge').trim();
    eventails.forEach(function (e) { e.couleurs(); });
  }
  teinte(memo('localStorage', 'ludivine-teinte'));
  $$('[data-teinte-choix]').forEach(function (b) { b.addEventListener('click', function () { teinte(b.getAttribute('data-teinte-choix')); }); });

  /* ---------- éventails ---------- */
  var evUne = null, evNiv = null, entre = false, introFaite = false, nivVu = false, nivActif = 0;
  var une = $('#haut');
  function anime(ev, vers, duree, fin) {
    if (!ev) return;
    if (ev._t) cancelAnimationFrame(ev._t);
    if (reduit) { ev._t = 0; ev.ouvre(vers); if (fin) fin(); return; }
    var de = ev.ouv, t0 = performance.now();
    ev._t = requestAnimationFrame(function pas(t) {
      var p = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - p, 3);
      ev.ouvre(de + (vers - de) * e);
      if (p < 1) ev._t = requestAnimationFrame(pas); else { ev._t = 0; if (fin) fin(); }
    });
  }
  function suitScroll() {
    if (!evUne || !introFaite || evUne._t) return;
    var p = Math.min(1, Math.max(0, scrollY / (une.offsetHeight * .9)));
    evUne.ouvre(.92 - .6 * p);
  }
  function intro() {
    if (!evUne || !entre || introFaite) return;
    introFaite = true;
    anime(evUne, .92, 1500, suitScroll);
  }
  var dentelle = new Image();
  dentelle.decoding = 'async';
  dentelle.onload = function () {
    try {
      evUne = new Eventail($('#ev-une'), dentelle, {
        pivot: function (w, h) { return [w * .5, h * .4]; },
        rayon: function (w, h) { return Math.min(h * .6, w * .5); },
        ombre: .45, dx: .025, dy: -.04
      });
      evNiv = new Eventail($('#ev-niveaux'), dentelle, {
        pivot: function (w, h) { return [w * .5, h * .13]; },
        rayon: function (w, h) { return Math.min(h * .84, w * .48); },
        ombre: .55, dx: .02, dy: -.03
      });
      eventails = [evUne, evNiv];
      html.classList.add('avec-3d');
      intro();
      if ('IntersectionObserver' in window) {
        var o = new IntersectionObserver(function (es) {
          if (es[0].isIntersecting) { nivVu = true; anime(evNiv, OUV[nivActif], 1200); o.disconnect(); }
        }, { threshold: .3 });
        o.observe($('#niveaux'));
      } else { nivVu = true; evNiv.ouvre(OUV[nivActif]); }
    } catch (e) { html.classList.add('sans-3d'); }
  };
  dentelle.onerror = function () { html.classList.add('sans-3d'); };
  dentelle.src = 'assets/img/' + (matchMedia('(max-width: 800px)').matches ? 'dentelle-m.webp' : 'dentelle.webp');

  if (souris) {
    une.addEventListener('pointermove', function (e) {
      if (!evUne) return;
      var r = une.getBoundingClientRect();
      evUne.incline(((e.clientX - r.left) / r.width - .5) * .34, ((e.clientY - r.top) / r.height - .5) * .22);
    });
    une.addEventListener('pointerleave', function () { if (evUne) evUne.incline(0, 0); });
    var nivScene = $('.niveaux__scene');
    nivScene.addEventListener('pointermove', function (e) {
      if (!evNiv) return;
      var r = nivScene.getBoundingClientRect();
      evNiv.incline(((e.clientX - r.left) / r.width - .5) * .4, ((e.clientY - r.top) / r.height - .5) * .26);
    });
    nivScene.addEventListener('pointerleave', function () { if (evNiv) evNiv.incline(0, 0); });
  }

  /* ---------- seuil 18+ ---------- */
  var seuil = $('#seuil');
  function entrer(vite) {
    entre = true;
    body.classList.remove('verrou');
    memo('sessionStorage', 'ludivine-seuil', '1');
    if (vite) seuil.hidden = true;
    else { seuil.classList.add('ouvert'); setTimeout(function () { seuil.hidden = true; }, 720); }
    intro();
  }
  if (memo('sessionStorage', 'ludivine-seuil') === '1') entrer(true);
  else {
    body.classList.add('verrou');
    $('#entrer').addEventListener('click', function () { entrer(false); });
    seuil.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('button, a', seuil), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    $('#entrer').focus();
  }

  /* ---------- niveaux ---------- */
  var OUV = [.26, .5, .74, 1], NOMS = ['Découverte', 'Initiation', 'Éducation', 'Exigence'], NUM = ['I', 'II', 'III', 'IV'];
  var boutons = $$('.niveau');
  function niveau(n) {
    if (n === nivActif) return;
    nivActif = n;
    boutons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === n)); });
    $('#niv-num').textContent = NUM[n]; $('#niv-nom').textContent = NOMS[n];
    if (evNiv && nivVu) anime(evNiv, OUV[n], 750);
  }
  boutons.forEach(function (b, i) {
    b.addEventListener('click', function () { niveau(i); });
    if (souris) b.addEventListener('mouseenter', function () { niveau(i); });
  });
  $('#niv-choisir').addEventListener('click', function () {
    var r = $('input[name="niveau"][value="' + NOMS[nivActif] + '"]');
    if (r) { r.checked = true; majApercu(); }
  });

  /* ---------- en-tête, menu, barre mobile ---------- */
  var tete = $('#tete'), menu = $('#bouton-menu'), flottant = $('.teintes--flottant'), pied = $('.pied');
  var attend = false;
  function auScroll() {
    attend = false;
    var y = scrollY;
    tete.classList.toggle('plein', y > 24 || body.classList.contains('menu-ouvert'));
    flottant.classList.toggle('visible', y > une.offsetHeight * .75 && y + innerHeight < pied.offsetTop + 40);
    suitScroll();
  }
  addEventListener('scroll', function () { if (!attend) { attend = true; requestAnimationFrame(auScroll); } }, { passive: true });
  auScroll();
  function fermeMenu() { menu.setAttribute('aria-expanded', 'false'); body.classList.remove('menu-ouvert'); auScroll(); }
  menu.addEventListener('click', function () {
    var o = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(o)); body.classList.toggle('menu-ouvert', o); auScroll();
  });
  $$('#nav a').forEach(function (a) { a.addEventListener('click', fermeMenu); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('menu-ouvert')) fermeMenu(); });

  if ('IntersectionObserver' in window) {
    var liens = {};
    $$('#nav a').forEach(function (a) { liens[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('#nav a').forEach(function (a) { a.classList.remove('actif'); });
        if (liens[e.target.id]) liens[e.target.id].classList.add('actif');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { obs.observe(s); });

    if (!reduit) {
      html.classList.add('revele-on');
      var rv = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); rv.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      $$('.revele').forEach(function (el) { rv.observe(el); });
    }
  }

  /* ---------- galerie ---------- */
  var vis = $('#visionneuse'), visImg = $('#vis-img'), items = $$('.galerie__item'), cur = 0, retour = null;
  function montre(i) {
    cur = (i + items.length) % items.length;
    var b = items[cur];
    visImg.src = b.getAttribute('data-grand'); visImg.alt = b.querySelector('img').alt;
    $('#vis-leg').textContent = b.getAttribute('data-legende');
    $('#vis-num').textContent = (cur + 1) + ' / ' + items.length;
  }
  function ferme() { vis.hidden = true; body.classList.remove('verrou'); if (retour) retour.focus(); }
  items.forEach(function (b, i) {
    b.addEventListener('click', function () { retour = b; montre(i); vis.hidden = false; body.classList.add('verrou'); $('#vis-fermer').focus(); });
  });
  $('#vis-fermer').addEventListener('click', ferme);
  $('#vis-prec').addEventListener('click', function () { montre(cur - 1); });
  $('#vis-suiv').addEventListener('click', function () { montre(cur + 1); });
  vis.addEventListener('click', function (e) { if (e.target === vis || e.target.tagName === 'FIGURE') ferme(); });
  addEventListener('keydown', function (e) {
    if (vis.hidden) return;
    if (e.key === 'Escape') ferme();
    else if (e.key === 'ArrowLeft') montre(cur - 1);
    else if (e.key === 'ArrowRight') montre(cur + 1);
  });
  var x0 = null;
  vis.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  vis.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) montre(cur + (dx < 0 ? 1 : -1));
  });

  /* ---------- formulaire vers WhatsApp ---------- */
  var f = $('#formulaire'), apercu = $('#apercu'), erreur = $('#form-erreur'), ok = $('#form-ok');
  var val = function (n) { var el = f.elements[n]; return el ? String(el.value || '').trim() : ''; };
  var coches = function (n) { return $$('input[name="' + n + '"]:checked', f).map(function (c) { return c.value; }); };
  function texte() {
    var niv = $('input[name="niveau"]:checked', f), attrait = coches('attrait'), jours = coches('jours');
    var l = [SALUT, '', 'Pseudonyme : ' + (val('pseudo') || '…'), 'Âge : ' + (val('age') ? val('age') + ' ans' : '…')];
    if (niv) l.push('Niveau souhaité : ' + niv.value);
    if (attrait.length) l.push('Ce qui m’attire : ' + attrait.join(', '));
    if (val('limites')) l.push('Mes limites : ' + val('limites'));
    if (jours.length) l.push('Disponibilités : ' + jours.join(', ') + ' (après-midi)');
    if (val('message')) l.push('', val('message'));
    return l.join('\n').slice(0, 3000);
  }
  function majApercu() { apercu.textContent = texte(); }
  f.addEventListener('input', majApercu);
  f.addEventListener('change', majApercu);
  majApercu();
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var manque = [], age = parseInt(val('age'), 10);
    if (!val('pseudo')) manque.push('votre pseudonyme');
    if (!(age >= 18)) manque.push('un âge de 18 ans ou plus');
    if (!f.elements.majeur.checked) manque.push('la confirmation en bas du formulaire');
    if (manque.length) { erreur.textContent = 'Il manque ' + manque.join(', ') + '.'; erreur.hidden = false; ok.hidden = true; return; }
    erreur.hidden = true;
    var url = lienWa(texte());
    $('a', ok).href = url; ok.hidden = false;
    window.open(url, '_blank', 'noopener');
  });

  /* ---------- mentions légales ---------- */
  var dlg = $('#mentions');
  $$('[data-mentions]').forEach(function (b) {
    b.addEventListener('click', function () { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
  });
  $('#mentions-fermer').addEventListener('click', function () { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); });
})();
