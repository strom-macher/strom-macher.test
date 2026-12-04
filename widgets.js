/* strom-macher: kompakte Handy-Ansicht – Sparten als Pillen, Referenzen als Ordner.
   Beide öffnen ein Blatt (dialog) mit den Inhalten, die auf dem Computer direkt auf der Seite stehen. */
(function () {
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sheet = document.createElement('dialog');
  sheet.className = 'sheet';
  sheet.setAttribute('aria-labelledby', 'sheet-title');
  sheet.innerHTML = '<div class="sheet-in"><button class="sheet-x" type="button" aria-label="Schließen">✕</button><div class="sheet-body"></div></div>';
  document.body.appendChild(sheet);
  var body = sheet.querySelector('.sheet-body');
  var lastBtn = null;

  function open(btn, html) {
    lastBtn = btn;
    body.innerHTML = html;
    body.scrollTop = 0;
    var r = btn.getBoundingClientRect();
    sheet.style.setProperty('--ox', (r.left + r.width / 2) + 'px');
    sheet.style.setProperty('--oy', (r.top + r.height / 2) + 'px');
    if (typeof sheet.showModal === 'function') { sheet.showModal(); } else { sheet.setAttribute('open', ''); }
    document.documentElement.classList.add('sheet-lock');
    requestAnimationFrame(function () { sheet.classList.add('in'); });
  }
  function close() {
    sheet.classList.remove('in');
    setTimeout(function () {
      if (sheet.open) { if (typeof sheet.close === 'function') { sheet.close(); } else { sheet.removeAttribute('open'); } }
      document.documentElement.classList.remove('sheet-lock');
      if (lastBtn) { lastBtn.focus({ preventScroll: true }); }
    }, RM ? 0 : 220);
  }
  sheet.querySelector('.sheet-x').addEventListener('click', close);
  sheet.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) { close(); } });

  // Sparten
  var services = document.querySelectorAll('#leistungen .service');
  document.querySelectorAll('.pick .pill').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var src = services[+btn.dataset.i];
      if (!src) { return; }
      var media = src.querySelector('.media picture');
      var copy = src.querySelector('.service-copy').cloneNode(true);
      var h = copy.querySelector('h3');
      if (h) { h.id = 'sheet-title'; }
      var img = media ? media.cloneNode(true) : null;
      if (img) { var i = img.querySelector('img'); i.loading = 'eager'; }
      open(btn, '<div class="sheet-media">' + (img ? img.outerHTML : '') + '</div><div class="sheet-copy">' + copy.innerHTML +
        '<a class="btn btn-primary sheet-cta" href="#kontakt">Anfrage stellen</a></div>');
      var cta = body.querySelector('.sheet-cta');
      cta.addEventListener('click', function () { close(); });
    });
  });

  // Referenz-Ordner
  document.querySelectorAll('.folders .folder').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = document.getElementById(btn.dataset.p);
      if (!panel) { return; }
      var label = btn.querySelector('.fl').textContent;
      var items = Array.prototype.map.call(panel.querySelectorAll('.card'), function (card) {
        var pic = card.querySelector('picture').cloneNode(true);
        var i = pic.querySelector('img'); i.loading = 'eager'; i.classList.remove('zoomable'); i.removeAttribute('tabindex'); i.removeAttribute('role');
        var cap = card.querySelector('.card-kicker');
        return '<figure class="sheet-fig">' + pic.outerHTML + (cap ? '<figcaption class="' + cap.className + '">' + cap.textContent + '</figcaption>' : '') + '</figure>';
      });
      open(btn, '<p class="sheet-kicker">Referenzen</p><h3 id="sheet-title" class="sheet-h">' + label + '</h3><div class="sheet-figs">' + items.join('') + '</div>');
    });
  });

  // Kleiner Tipp-Finger, sobald Pillen bzw. Ordner zum ersten Mal ins Bild kommen
  if (!('IntersectionObserver' in window)) { return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) { return; }
      io.unobserve(en.target);
      var target = en.target.querySelector('.pill, .folder');
      if (!target || getComputedStyle(en.target).display === 'none') { return; }
      var f = document.createElement('span');
      f.className = 'tapcue';
      f.setAttribute('aria-hidden', 'true');
      f.innerHTML = '<svg viewBox="0 0 40 48" width="34" height="41"><circle class="tc-ring" cx="15" cy="9" r="8"/><path d="M15 9v18l-4-4c-1.6-1.6-4.2.6-2.8 2.5l8 11.5c1.3 1.8 3.4 3 5.6 3H28c3.9 0 7-3.1 7-7v-10c0-1.4-1.1-2.5-2.5-2.5S30 21.6 30 23v-2.5c0-1.4-1.1-2.5-2.5-2.5S25 19.1 25 20.5V19c0-1.4-1.1-2.5-2.5-2.5S20 17.6 20 19V9c0-1.4-1.1-2.5-2.5-2.5S15 7.6 15 9z"/></svg>';
      target.appendChild(f);
      setTimeout(function () { f.remove(); }, RM ? 2500 : 3600);
    });
  }, { threshold: .8 });
  document.querySelectorAll('.pick, .folders').forEach(function (el) { io.observe(el); });
})();
