/* strom-macher · Landing Pages (Meta-Werbung) – gemeinsames Skript
   Das Formular sendet direkt an die Supabase-Funktion „anfrage“:
   Spam-Prüfung → Lead im Vertrieb der Monteur-App → Mail ans Büro + Bestätigung an den Kunden. */
(function () {
  "use strict";

  var ANFRAGE_URL = "https://wwqzqsaykptvwgrjwsxn.supabase.co/functions/v1/anfrage";
  var TEL = "+43 664 11 09 721";
  var shownAt = Date.now();
  var params = new URLSearchParams(window.location.search);

  /* ---------- 0. Messung ohne Cookies ----------
     Zählt Schritte im Formular, damit wir sehen, wo Besucher aussteigen.
     Gespeichert wird nur: Ereignis, Seite, Formular, Schritt und die Kampagne aus der Anzeige.
     Keine Cookies, kein Speicher im Browser, keine IP, keine Formular-Inhalte. */
  var VIEW_ID = Math.random().toString(36).slice(2, 10); // nur für diesen Seitenaufruf
  function track(ev, extra) {
    try {
      var d = { track: ev, view: VIEW_ID, seite: location.pathname.slice(0, 60),
                kampagne_ad: (params.get("utm_campaign") || "").slice(0, 40),
                video: (params.get("utm_content") || "").slice(0, 40),
                quelle: params.get("fbclid") ? "meta" : (params.get("utm_source") || "").slice(0, 20) };
      if (extra) for (var k in extra) d[k] = String(extra[k]).slice(0, 40);
      var body = JSON.stringify(d);
      if (navigator.sendBeacon) navigator.sendBeacon(ANFRAGE_URL, new Blob([body], { type: "text/plain" }));
      else fetch(ANFRAGE_URL, { method: "POST", body: body, keepalive: true });
    } catch (e) { /* Messung darf nie stören */ }
  }
  track("seite");
  document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
    a.addEventListener("click", function () { track("telefon"); });
  });


  /* ---------- 7. Einwilligung + Meta-Pixel ----------
     Das Meta-Pixel (Facebook-Zähler) lädt nur, wenn der Besucher zustimmt.
     Gespeichert wird nur die Auswahl selbst (technisch notwendig). */
  var PIXEL_ID = "764013846797094";
  var CONSENT_KEY = "sm_lp_marketing"; // "ja" oder "nein"
  function getConsent() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function setConsent(val) { try { localStorage.setItem(CONSENT_KEY, val); } catch (e) {} }
  function loadPixel() {
    if (window.fbq) return;
    /* Standard-Code von Meta */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }
  var bar = null;
  function hideBar() { if (bar) { bar.hidden = true; } }
  function showBar() {
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "consent-bar";
      bar.setAttribute("role", "dialog");
      bar.setAttribute("aria-label", "Einwilligung");
      bar.innerHTML =
        '<div class="consent-inner">' +
          '<p>Dürfen wir messen, ob Sie über unsere Werbung auf Facebook oder Instagram gekommen sind? ' +
          'Dafür nutzen wir mit Ihrer Zustimmung das Meta-Pixel. ' +
          '<a href="https://www.strom-macher.at/datenschutz.html#meta-pixel" target="_blank" rel="noopener">Mehr dazu</a></p>' +
          '<div class="consent-actions">' +
            '<button type="button" class="btn btn-light btn-sm" data-consent="nein">Ablehnen</button>' +
            '<button type="button" class="btn btn-light btn-sm" data-consent="ja">Zustimmen</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(bar);
      bar.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-consent]");
        if (!b) return;
        var val = b.getAttribute("data-consent");
        var before = getConsent();
        setConsent(val);
        track("einwilligung", { grund: val });
        hideBar();
        if (val === "ja") loadPixel();
        else if (before === "ja" && window.fbq) location.reload(); // Pixel war schon geladen: neu laden, damit es weg ist
      });
    }
    bar.hidden = false;
  }
  var consent = getConsent();
  if (consent === "ja") loadPixel();
  else if (!consent) showBar();
  document.querySelectorAll("[data-cookie-settings]").forEach(function (b) {
    b.addEventListener("click", function () { showBar(); });
  });

  /* ---------- 1. Ort aus ?ort= einsetzen (passend zur Anzeige) ---------- */
  var ort = (params.get("ort") || "").trim();
  var ortOk = /^[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß .\-]{1,39}$/.test(ort);
  if (ortOk) {
    ort = ort.charAt(0).toUpperCase() + ort.slice(1);
    document.querySelectorAll("[data-ort-phrase]").forEach(function (el) {
      el.textContent = "in " + ort + " und Umgebung";
    });
    document.querySelectorAll("[data-ort-label]").forEach(function (el) {
      el.textContent = ort + " und Umgebung";
    });
    if (document.body.hasAttribute("data-ort-title")) {
      document.title = document.body.getAttribute("data-ort-title").replace("{ort}", ort);
    }
  }

  /* ---------- 2. Herkunft merken (Meta: fbclid, utm_*) ---------- */
  function herkunft() {
    var keep = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "ort"];
    var out = [];
    keep.forEach(function (k) {
      var v = params.get(k);
      if (v) out.push(k + "=" + v.slice(0, k === "fbclid" ? 24 : 80));
    });
    return out.join("&").slice(0, 400);
  }

  /* ---------- 3. Schritt-für-Schritt-Formular(e) ---------- */
  // Eine Seite kann mehrere Formulare haben (z. B. Referenz oben, Elektrik unten).
  var forms = Array.prototype.slice.call(document.querySelectorAll(".lead-form"));

  function initWizard(formEl) {
    var steps = Array.prototype.slice.call(formEl.querySelectorAll(".fstep"));
    var controls = formEl.querySelector(".wizard-controls");
    if (steps.length < 2 || !controls) return null;

    formEl.classList.add("js-wizard");
    formEl.noValidate = true;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var backBtn = controls.querySelector(".btn-back");
    var nextBtn = controls.querySelector(".btn-next");
    var wpText = formEl.querySelector(".wp-text");
    var bar = formEl.querySelector(".wizard-bar i");
    var cur = 0;
    var busy = false;

    var formName = formEl.getAttribute("data-kampagne") || "";
    var seenSteps = {};
    function render(focus) {
      if (!seenSteps[cur]) { seenSteps[cur] = 1; if (cur > 0) track("schritt", { formular: formName, schritt: cur + 1 }); }
      steps.forEach(function (s, i) {
        s.classList.toggle("active", i === cur);
        s.classList.remove("enter", "leave");
      });
      var last = cur === steps.length - 1;
      nextBtn.style.display = last ? "none" : "";
      backBtn.disabled = cur === 0;
      if (wpText) wpText.textContent = "Schritt " + (cur + 1) + " von " + steps.length;
      if (bar) bar.style.transform = "scaleX(" + ((cur + 1) / steps.length) + ")";
      if (focus) {
        var el = steps[cur].querySelector("input:not([type=hidden]):not([type=radio]), select, textarea") ||
                 steps[cur].querySelector("input[type=radio]");
        if (el) el.focus({ preventScroll: true });
      }
    }

    function go(to, focus) {
      if (busy || to === cur || to < 0 || to >= steps.length) return;
      if (reduced) { cur = to; render(focus); return; }
      busy = true;
      steps[cur].classList.add("leave");
      setTimeout(function () {
        cur = to;
        render(focus);
        steps[cur].classList.add("enter");
        busy = false;
      }, 170);
    }

    function next() { if (stepValid(steps[cur])) go(cur + 1, true); }

    nextBtn.addEventListener("click", next);
    backBtn.addEventListener("click", function () { go(cur - 1, true); });

    formEl.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      var t = ev.target;
      if (t.tagName === "TEXTAREA" || t.type === "submit" || t.type === "checkbox") return;
      if (cur < steps.length - 1) { ev.preventDefault(); next(); }
    });

    // Auswahl-Kacheln: ein Tipp genügt, dann automatisch weiter
    formEl.querySelectorAll(".fstep .choice input[type=radio]").forEach(function (r) {
      r.addEventListener("change", function () {
        var step = r.closest(".fstep");
        if (step && step.querySelectorAll("input:not([type=radio]), select, textarea").length === 0 && cur < steps.length - 1) {
          setTimeout(next, 220);
        }
      });
    });

    render(false);

    return {
      showInvalid: function () {
        for (var i = 0; i < steps.length; i++) {
          if (!stepValid(steps[i], true)) {
            if (i !== cur) go(i, true);
            setTimeout(function () { stepValid(steps[i]); }, 260);
            return;
          }
        }
      }
    };
  }

  // Prüft einen Schritt; data-oneof="telefon email" verlangt mindestens eines der Felder
  function stepValid(stepEl, silent) {
    var oneofAttr = stepEl.getAttribute("data-oneof");
    if (oneofAttr) {
      oneofAttr.split(" ").forEach(function (n) {
        var f = stepEl.querySelector('[name="' + n + '"]');
        if (f) f.setCustomValidity("");
      });
    }
    var fields = stepEl.querySelectorAll("input, select, textarea");
    for (var i = 0; i < fields.length; i++) {
      if (!fields[i].checkValidity()) {
        if (!silent) fields[i].reportValidity();
        return false;
      }
    }
    var oneof = stepEl.getAttribute("data-oneof");
    if (oneof) {
      var names = oneof.split(" ");
      var any = names.some(function (n) {
        var f = stepEl.querySelector('[name="' + n + '"]');
        return f && f.value.trim();
      });
      if (!any) {
        var first = stepEl.querySelector('[name="' + names[0] + '"]');
        if (first && !silent) {
          first.setCustomValidity("Bitte Telefonnummer oder E-Mail-Adresse angeben.");
          first.reportValidity();
          first.setCustomValidity("");
        }
        return false;
      }
    }
    return true;
  }

  function allValid(form) {
    var steps = form.querySelectorAll(".fstep");
    for (var i = 0; i < steps.length; i++) if (!stepValid(steps[i], true)) return false;
    return true;
  }

  /* ---------- 4. Senden → App, dann Danke-Seite ---------- */
  function v(form, name) {
    var el = form.querySelector('[name="' + name + '"]:checked') || form.querySelector('[name="' + name + '"]:not([type=radio])');
    return el ? String(el.value || "").trim() : "";
  }
  /* Zusatzfragen (z. B. Speicher-Aktion): jede Gruppe mit data-info="Bezeichnung"
     wird als eigene Zeile vor die Nachricht gestellt, damit sie in der App und in der Büro-Mail steht. */
  /* Wunschwochen-Ampel: Farben kommen aus den echten Wunschterminen (Server zählt),
     "ausgebucht" setzt das Team von Hand. Ohne Antwort bleiben die Wochen neutral. */
  var WK_TXT = ["frei", "Interesse", "großes Interesse", "ausgebucht"];
  document.querySelectorAll("[data-wochen]").forEach(function (box) {
    var k = box.getAttribute("data-wochen");
    fetch(ANFRAGE_URL + "?wochen=" + encodeURIComponent(k), { method: "GET" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.wochen) return;
        box.querySelectorAll(".wk[data-kw]").forEach(function (l) {
          var st = d.wochen[l.getAttribute("data-kw")];
          if (typeof st !== "number") st = 0;
          l.classList.add("s" + st);
          var t = l.querySelector(".wk-txt"); if (t) t.textContent = WK_TXT[st] || "";
          if (st === 3) { var i = l.querySelector("input"); if (i) { i.disabled = true; i.checked = false; } }
        });
        var lg = box.querySelector(".wk-legend"); if (lg) lg.classList.add("on");
      })
      .catch(function () {});
  });

  function infoText(form) {
    var lines = [];
    form.querySelectorAll("[data-info]").forEach(function (g) {
      var vals = Array.prototype.map.call(g.querySelectorAll("input:checked"), function (i) { return i.value; });
      if (vals.length) lines.push(g.getAttribute("data-info") + ": " + vals.join(", "));
    });
    var msg = v(form, "nachricht");
    if (!lines.length) return msg;
    return lines.join("\n") + (msg ? "\n\n" + msg : "");
  }
  function setStatus(form, msg, isError) {
    var el = form.querySelector(".form-status");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("error", !!isError);
  }

  forms.forEach(function (form) {
    var wizard = initWizard(form);
    var started = false;
    function onStart() { if (!started) { started = true; track("begonnen", { formular: form.getAttribute("data-kampagne") || "" }); } }
    form.addEventListener("change", onStart);
    form.addEventListener("input", onStart);
    if (!window.fetch) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var fname = form.getAttribute("data-kampagne") || "";
      if (!allValid(form)) { track("unvollstaendig", { formular: fname }); if (wizard) wizard.showInvalid(); else form.reportValidity(); return; }
      track("absenden", { formular: fname });

      var btn = form.querySelector('button[type="submit"]');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Wird gesendet …";
      setStatus(form, "", false);

      var data = {
        kampagne: form.getAttribute("data-kampagne") || "",
        name: v(form, "name"), telefon: v(form, "telefon"), email: v(form, "email"), plzort: v(form, "plzort"),
        leistung: v(form, "leistung"), nachricht: infoText(form),
        eigentuemer: v(form, "eigentuemer"), dachart: v(form, "dachart"), verbrauch: v(form, "verbrauch"),
        ort_anzeige: ortOk ? ort : "", herkunft: herkunft(),
        firma: v(form, "hp_kz"), t: Date.now() - shownAt
      };

      fetch(ANFRAGE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (j) {
            if (!res.ok || !j.ok) { var e = new Error(j.msg || "Status " + res.status); e.userMsg = j.msg; throw e; }
          });
        })
        .then(function () {
          track("gesendet", { formular: fname });
          var ziel = form.getAttribute("data-danke") || "danke/";
          if (window.fbq) {
            window.fbq("track", "Lead", { content_name: fname });
            setTimeout(function () { window.location.href = ziel; }, 400);
          } else {
            window.location.href = ziel;
          }
        })
        .catch(function (err) {
          track("fehler", { formular: fname, grund: (err && err.message) || "" });
          btn.disabled = false;
          btn.textContent = label;
          setStatus(form, err.userMsg || ("Das hat leider nicht geklappt. Bitte versuchen Sie es noch einmal oder rufen Sie an: " + TEL), true);
        });
    });
  });

  /* ---------- 5. Leiste unten am Handy: nach dem Hero zeigen, bei jedem Formular ausblenden ---------- */
  var sticky = document.querySelector(".sticky-cta");
  var hero = document.querySelector(".hero");
  var formSections = forms.map(function (f) { return f.closest("section"); }).filter(Boolean);
  if (sticky && hero && formSections.length && "IntersectionObserver" in window) {
    var heroVisible = true, formsVisible = 0;
    var update = function () {
      var show = !heroVisible && formsVisible === 0;
      sticky.classList.toggle("visible", show);
      sticky.inert = !show;
    };
    sticky.inert = true;
    new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting; update(); }, { threshold: 0.1 }).observe(hero);
    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.__vis = en.isIntersecting; });
      formsVisible = formSections.filter(function (s) { return s.__vis; }).length;
      update();
    }, { threshold: 0.15 });
    formSections.forEach(function (s) { fio.observe(s); });
  }

  /* ---------- 6. Einblenden beim Scrollen (respektiert „Bewegung reduzieren“) ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }
})();
