/* strom-macher · Loxone-Referenzaktion: das Haus zum Selberschalten
   Zeichnet das Haus aus dem Werbevideo auf ein <canvas id="haus"> und verbindet es mit den Schaltern.
   Keine Cookies, keine Bibliothek, keine Daten. Ohne JavaScript zeigt die Seite ein festes Bild. */
(function () {
"use strict";
const cv = document.getElementById("haus");
if (!cv || !cv.getContext) return;

/* ---------- 1. Farben und Zeichenhilfen ---------- */
const FARBE = { ground: "#83D7FA", main: "#FAE27E", second: "#0E1116", accent: "#D85846", leaf: "#96DB97", paper: "#FFFFFF", glow: "#FFF6CF", wall: "#F4F1E9", wood: "#B88A5C", stone: "#C9CDD0", tief: "#0B5E8E" };
const W = { L: { x: -.8, y: -.6 }, col: v => v[0] === "#" ? v : FARBE[v] };
const rgb = {}, teile = h => rgb[h] || (rgb[h] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
const FX = { TAU: Math.PI * 2,
  mixHex(a, b, k) { const A = teile(a), B = teile(b); k = Math.max(0, Math.min(1, k)); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); },
  rng(s) { let a = s * 7919 + 17 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  curve(c, p, zu) { const n = p.length, q = i => zu ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; c.moveTo(p[0][0], p[0][1]);
    for (let i = 0; i < (zu ? n : n - 1); i++) { const [a, b, d, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } } };
W.on = (M, h) => W.mix(h, M.tint, M.k);
W.air = { sway: () => 0 };
W.mix = (a, b, k) => FX.mixHex(W.col(a), W.col(b), k);
W.tone = h => ({ base: W.col(h), light: W.mix(h, 'glow', .4), shade: W.mix(h, 'second', .17), deep: W.mix(h, 'second', .42) });
W.R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
W.RR = (c, col, x, y, w, h, r) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
W.poly = p => { const s = new Path2D(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
W.P = (c, col, p) => { c.fillStyle = col; c.fill(W.poly(p)); };
W.O = (c, col, x, y, rx, ry = rx) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, FX.TAU); c.fill(); };
W.S = (c, col, w, p, cap = 'round') => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
W.edge = (p, r = 10) => { const s = new Path2D(), n = p.length; s.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2);
  p.forEach(([x, y, q], i) => s.arcTo(x, y, p[(i + 1) % n][0], p[(i + 1) % n][1], q ?? r)); s.closePath(); return s; };
W.soft = p => { const s = new Path2D(); FX.curve(s, p, true); return s; };
W.flat = (c, path, h, k = 24) => {
  const t = W.tone(h), off = (d, col) => { const o = new Path2D(); o.rect(-4e3, -4e3, 8e3, 8e3); o.addPath(path, new DOMMatrix().translate(W.L.x * d, W.L.y * d)); c.fillStyle = col; c.fill(o, 'evenodd'); };
  c.fillStyle = t.base; c.fill(path); c.save(); c.clip(path); off(k, t.shade); off(-k / 5, t.light); c.restore();
};

/* ---------- 2. Die Dinge im Bild ---------- */
// Baum: Stamm, Äste, Krone in drei Tönen; x, y ist der Fuß
W.baum = (c, x, y, h, M, t, n, blatt = 'leaf') => {
  const r = FX.rng(n), sw = W.air.sway(x, y - h, t, { hz: .45, n }) * h * .07, holz = W.tone(W.on(M, W.mix('wood', 'second', .3))), B = W.on(M, W.mix(blatt, 'second', .16)), T = W.tone(B);
  W.P(c, holz.base, [[x - h * .032, y], [x - h * .018 + sw * .5, y - h * .6], [x + h * .018 + sw * .5, y - h * .6], [x + h * .034, y]]);
  W.P(c, holz.deep, [[x + h * .006, y], [x + h * .004 + sw * .5, y - h * .6], [x + h * .018 + sw * .5, y - h * .6], [x + h * .034, y]]);
  W.S(c, holz.base, h * .018, [[x + sw * .3, y - h * .38], [x + h * .14 + sw * .8, y - h * .58]]); W.S(c, holz.base, h * .016, [[x + sw * .3, y - h * .42], [x - h * .15 + sw * .8, y - h * .62]]);
  const K = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * FX.TAU, q = i % 3 ? .2 : .08; return [x + sw + Math.cos(a) * h * q * 1.05, y - h * .7 + Math.sin(a) * h * q * 1.1, h * (.13 + r() * .05)]; });
  for (const [x0, y0, q] of K) W.O(c, T.shade, x0, y0, q);
  for (const [x0, y0, q] of K) W.O(c, T.base, x0 - h * .02, y0 - h * .024, q * .86);
  K.forEach(([x0, y0, q], i) => { if (x0 < x + sw + h * .08) W.O(c, W.mix(B, 'glow', M.k > 0 ? .1 : .3), x0 - h * .035, y0 - h * .05, q * .42); });
};
// Hecke von x0 bis x1, Fuß auf y
W.hecke = (c, x0, x1, y, h, col, t, n) => {
  const T = W.tone(col), r = FX.rng(n), m = Math.max(2, Math.round((x1 - x0) / (h * .62)));
  const B = Array.from({ length: m + 1 }, (_, i) => [x0 + (x1 - x0) * i / m, h * (.46 + r() * .18), y - h * (.36 + r() * .16)]);
  W.R(c, T.base, x0, y - h * .4, x1 - x0, h * .4);
  B.forEach(([x, q, b], i) => W.O(c, T.base, x + W.air.sway(x, b, t, { hz: .9, n: n + i }) * h * .05, b, q));
  B.forEach(([x, q, b], i) => { const s = W.air.sway(x, b, t, { hz: .9, n: n + i }) * h * .05; W.O(c, W.mix(col, 'glow', .14), x + s - q * .2, b - q * .22, q * .6); });
};
// Fenster mit Zimmer, Rahmen und Außenjalousie; x, y ist die linke obere Ecke
// s: { M, lit 0..1, jal 0..1, art }
W.fenster = (c, x, y, w, h, s) => {
  const M = s.M, lit = s.lit, b = s.jal, on = q => W.on(M, q), { R, P, O, S, RR } = W;
  const rahmen = on(W.mix('second', 'ground', .18)), dunkel = W.mix(W.mix('ground', 'second', .48), M.tint, M.k * .8), T = q => W.mix(dunkel, q, lit);
  R(c, W.tone(on('wall')).shade, x - 7, y - 7, w + 14, h + 10);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  R(c, dunkel, x, y, w, h);
  if (lit < .5) { P(c, W.mix(dunkel, M.low, .3), [[x + w * .08, y + h], [x + w * .42, y], [x + w * .66, y], [x + w * .32, y + h]]); }
  if (lit > .02) {
    const X = q => x + w * q, Y = q => y + h * q, wand = W.mix('main', 'glow', .3), tief = W.mix('main', 'wood', .62), holz = W.mix('wood', 'second', .2);
    R(c, T(wand), x, y, w, h); R(c, T(W.mix('main', 'wood', .42)), x, Y(.84), w, h * .16);
    if (s.art === 'wohn') {
      R(c, T(tief), X(.08), Y(.2), w * .2, h * .24); R(c, T('paper'), X(.095), Y(.225), w * .17, h * .19); P(c, T(W.mix('leaf', 'second', .2)), [[X(.1), Y(.41)], [X(.16), Y(.29)], [X(.21), Y(.35)], [X(.26), Y(.41)]]);
      RR(c, T(W.mix('leaf', 'second', .42)), X(.36), Y(.56), w * .5, h * .26, 7); RR(c, T(W.mix('leaf', 'second', .28)), X(.33), Y(.66), w * .56, h * .18, 7); R(c, T(W.mix('leaf', 'second', .5)), X(.61), Y(.66), 2, h * .1); RR(c, T('accent'), X(.68), Y(.57), w * .09, h * .11, 4);
      R(c, T(holz), X(.36), Y(.84), 5, h * .05); R(c, T(holz), X(.84), Y(.84), 5, h * .05);
      S(c, T(holz), 2.5, [[X(.6), y], [X(.6), Y(.22)]]); P(c, T(holz), [[X(.52), Y(.32)], [X(.56), Y(.21)], [X(.64), Y(.21)], [X(.68), Y(.32)]]); P(c, T('paper'), [[X(.53), Y(.32)], [X(.67), Y(.32)], [X(.66), Y(.345)], [X(.54), Y(.345)]]);
      P(c, T('wood'), [[X(.1), Y(.74)], [X(.22), Y(.74)], [X(.2), Y(.88)], [X(.12), Y(.88)]]); for (const [u, v] of [[.06, .56], [.12, .5], [.18, .5], [.25, .58]]) S(c, T(W.mix('leaf', 'second', .36)), 7, [[X(.16), Y(.74)], [X(u), Y(v)]]);
    } else if (s.art === 'schlaf') {
      R(c, T(holz), X(.16), Y(.5), w * .66, h * .3); RR(c, T('paper'), X(.2), Y(.62), w * .26, h * .16, 5); RR(c, T('paper'), X(.52), Y(.62), w * .26, h * .16, 5); RR(c, T(W.mix('ground', 'second', .2)), X(.14), Y(.75), w * .7, h * .25, 5);
      S(c, T(holz), 2, [[X(.9), y], [X(.9), Y(.3)]]); O(c, T('paper'), X(.9), Y(.36), h * .09); R(c, T(tief), X(.3), Y(.14), w * .36, h * .2); R(c, T(W.mix('ground', 'paper', .3)), X(.32), Y(.17), w * .32, h * .14);
    } else if (s.art === 'kueche') {
      R(c, T(W.mix('ground', 'second', .2)), x, y, w, h * .3); for (const q of [.33, .66]) R(c, T(W.mix('ground', 'second', .4)), X(q), y, 2.5, h * .3); R(c, T(tief), x, Y(.72), w, h * .28); R(c, T(holz), x, Y(.68), w, h * .06);
      S(c, T('second'), 4, [[X(.64), Y(.68)], [X(.64), Y(.48)], [X(.76), Y(.46)], [X(.77), Y(.53)]]); RR(c, T('accent'), X(.18), Y(.56), w * .15, h * .12, 3); S(c, T(W.mix('leaf', 'second', .3)), 4, [[X(.42), Y(.68)], [X(.4), Y(.52)]]); S(c, T(W.mix('leaf', 'second', .3)), 4, [[X(.42), Y(.68)], [X(.47), Y(.54)]]);
    } else if (s.art === 'kind') {
      R(c, T(holz), X(.1), Y(.56), w * .8, 4); ['accent', 'ground', 'leaf', 'paper', 'accent'].forEach((q, i) => R(c, T(W.mix(q, 'second', .12)), X(.16 + i * .08), Y(.56) - h * (.18 + i % 2 * .05), w * .06, h * (.18 + i % 2 * .05)));
      O(c, T(W.mix('ground', 'second', .2)), X(.74), Y(.44), h * .1); S(c, T(holz), 2, [[X(.48), y], [X(.48), Y(.12)]]); P(c, T('paper'), [[X(.36), Y(.2)], [X(.42), Y(.1)], [X(.54), Y(.1)], [X(.6), Y(.2)]]); RR(c, T('wood'), X(.14), Y(.74), w * .44, h * .26, 4); O(c, T('accent'), X(.76), Y(.88), h * .09);
    } else { O(c, T(W.mix('ground', 'paper', .35)), X(.5), Y(.46), h * .27); S(c, T('paper'), 3, [[X(.36), Y(.52)], [X(.52), Y(.3)]]); R(c, T(tief), X(.16), Y(.84), w * .68, h * .16); }
  }
  c.restore();
  W.RR(c, rahmen, x - 3, y - 3, w + 6, 6, 1); R(c, rahmen, x - 3, y + h - 4, w + 6, 7); R(c, rahmen, x - 3, y, 6, h); R(c, rahmen, x + w - 3, y, 6, h);
  if (w > 130) { R(c, rahmen, x + w * .5 - 3, y, 6, h); } else if (w > 90) R(c, rahmen, x + w * .5 - 2, y, 4, h);
  if (b > .01) {   // Jalousie hängt außen, vor dem Rahmen
    const hh = h * b, L = W.tone(on(W.mix('stone', 'second', .06))), n = Math.ceil(hh / 9);
    c.save(); c.beginPath(); c.rect(x - 1, y - 2, w + 2, hh + 2); c.clip();
    R(c, L.base, x - 1, y - 2, w + 2, hh + 2);
    for (let i = 0; i <= n; i++) { const v = y + hh - i * 9; R(c, L.shade, x - 1, v - 3, w + 2, 2); R(c, lit > .5 ? W.mix(L.deep, 'main', lit * .85) : L.deep, x - 1, v - 1, w + 2, 1.6); }
    c.restore(); R(c, L.light, x - 2, y + hh - 5, w + 4, 6);
  }
  R(c, W.tone(rahmen).light, x - 7, y - 14, w + 14, 9);
  R(c, W.tone(on('wall')).deep, x - 8, y + h + 9, w + 16, 4); R(c, W.on(M, 'stone'), x - 11, y + h + 2, w + 22, 7);
};
// Haus: Fußlinie y 0, 940 breit, 620 hoch
// s: { M, t, licht: {wohn, tuer, kueche, schlaf, bad, kind, port}, jal: {…}, dreh, warm, alarm }
W.haus = (c, s) => {
  const M = s.M, on = h => W.on(M, h), { R, P, O, S, RR } = W, L = s.licht, J = s.jal;
  const wand = on('wall'), wT = W.tone(wand), stahl = on(W.mix('second', 'ground', .18)), sT = W.tone(stahl), holz = on('wood'), hT = W.tone(holz);
  // Licht, das nach draußen fällt
  const pool = (k, x0, x1, len, sp, auf) => { if (k > .01) P(c, W.mix(auf, 'main', .62 * k), [[x0, 2], [x1, 2], [x1 + sp, len], [x0 - sp, len]]); };
  pool(L.wohn * (1 - J.wohn), -350, -105, 58, 22, M.stone); pool(L.tuer, -70, 36, 78, 16, M.stone); pool(L.port, 214, 452, 46, 12, M.street);
  // Wärmepumpe links
  R(c, sT.deep, -462, -8, 14, 8); R(c, sT.deep, -412, -8, 14, 8);
  W.flat(c, W.edge([[-470, -92], [-394, -92], [-394, -8], [-470, -8]], 6), on(W.mix('stone', 'paper', .4)), 10);
  O(c, sT.base, -438, -50, 29); O(c, W.tone(on('stone')).shade, -438, -50, 25);
  c.save(); c.translate(-438, -50); c.rotate(s.dreh || 0); for (let i = 0; i < 4; i++) { c.rotate(FX.TAU / 4); P(c, sT.base, [[0, 0], [7, -22], [-6, -23]]); } c.restore(); O(c, sT.base, -438, -50, 6);
  for (let i = 0; i < 4; i++) S(c, sT.base, 1.6, [[-438 - 27, -66 + i * 11], [-438 + 27, -66 + i * 11]]);
  O(c, s.warm > .5 ? W.col('accent') : W.mix(stahl, 'accent', .2 + s.warm * .8), -402, -80, 4);
  // Carport: Rückwand, Lampe, Wallbox
  const pw = W.mix(hT.deep, 'main', .34 * L.port), pT = W.tone(pw);
  R(c, pw, 195, -206, 268, 206); for (let x = 205; x < 463; x += 19) R(c, pT.shade, x, -206, 3, 206); R(c, pT.deep, 195, -206, 268, 22);
  P(c, W.mix(pw, 'main', .5 * L.port), [[304, -184], [352, -184], [404, -96], [252, -96]]); RR(c, L.port > .1 ? W.mix(stahl, 'glow', L.port) : stahl, 304, -190, 48, 8, 3);
  W.flat(c, W.edge([[212, -138], [238, -138], [238, -98], [212, -98]], 5), on('paper'), 5); R(c, W.mix(stahl, 'leaf', .9), 218, -106, 14, 3);
  R(c, hT.base, 452, -208, 13, 208); R(c, hT.light, 452, -208, 4, 208); R(c, hT.deep, 199, -208, 8, 208);
  // Fassade
  R(c, wand, -385, -425, 580, 425);
  { const r = FX.rng(3); for (let i = 0; i < 34; i++) { const x = -375 + r() * 550, y = -385 + r() * 360; R(c, W.mix(wand, wT.shade, .45), x, y, 8 + r() * 16, 2.5); } }
  R(c, wT.light, -385, -398, 5, 384); R(c, wT.shade, 180, -398, 15, 398); R(c, W.mix(wT.shade, wT.base, .3), -385, -222, 580, 4);
  // Lärchenschalung
  R(c, holz, -84, -425, 126, 425); { const r = FX.rng(8); for (let x = -84; x < 42; x += 14) { if (r() > .6) R(c, W.mix(holz, hT.light, .5), x, -425, 14, 425); R(c, hT.shade, x, -425, 2.5, 425); } }
  R(c, hT.light, -84, -398, 3, 398); R(c, wT.shade, 42, -398, 8, 384);
  P(c, wT.shade, [[-385, -425], [195, -425], [195, -396], [-366, -396]]); P(c, hT.deep, [[-84, -425], [42, -425], [42, -396], [-84, -396]]);
  R(c, W.mix(wT.deep, stahl, .4), -385, -14, 301, 14); R(c, W.mix(wT.deep, stahl, .4), 42, -14, 153, 14);
  // Fenster
  const F = (k, x, y, w, h) => W.fenster(c, x, y, w, h, { M, lit: L[k] || 0, jal: J[k] || 0, art: k });
  F('schlaf', -345, -378, 160, 116); F('bad', -60, -378, 78, 78); F('kind', 66, -378, 104, 116); F('wohn', -350, -190, 245, 182); F('kueche', 70, -178, 98, 96);
  // Tür, Vordach, Lampe, Gegensprechanlage
  P(c, W.mix(holz, 'main', .55 * L.tuer), [[-40, -184], [0, -184], [36, -60], [-78, -60]]);
  R(c, sT.deep, -64, -176, 92, 176); W.flat(c, W.edge([[-58, -170], [22, -170], [22, 0], [-58, 0]], 2), on(W.mix('second', 'ground', .34)), 8);
  R(c, W.mix(on(W.mix('ground', 'second', .5)), 'main', L.tuer), 2, -156, 10, 128); R(c, W.tone(on('stone')).light, -48, -108, 5, 54); for (const y of [-128, -86, -44]) R(c, sT.base, -56, y, 50, 2.5);
  R(c, hT.deep, -84, -194, 126, 9); R(c, sT.base, -98, -208, 154, 14); R(c, sT.light, -98, -208, 154, 4); RR(c, L.tuer > .1 ? W.mix(stahl, 'glow', L.tuer) : sT.light, -32, -194, 24, 7, 3);
  RR(c, sT.deep, 30, -118, 10, 26, 2); O(c, W.col(s.alarm > .1 ? 'leaf' : 'ground'), 35, -112, 2.6);
  W.flat(c, W.edge([[-80, -5], [44, -5], [50, 8], [-86, 8]], 2), W.tone(M.stone).light, 4);
  // Fallrohr, Kamin, Dach
  R(c, W.tone(on('stone')).shade, 172, -424, 8, 410); R(c, W.tone(on('stone')).light, 172, -424, 3, 410);
  const rk = on(W.mix('second', 'stone', .36)), rT = W.tone(rk);
  W.flat(c, W.poly([[64, -646], [108, -646], [108, -560], [64, -560]]), on(W.mix('wood', 'accent', .4)), 9); R(c, sT.base, 58, -654, 56, 9);
  P(c, rk, [[-372, -604], [182, -604], [220, -430], [-410, -430]]);
  for (let i = 1; i < 11; i++) { const q = i / 11, y = -604 + 174 * q; R(c, W.mix(rT.base, rT.deep, .5), -372 - 38 * q, y, 554 + 76 * q, 2.5); }
  P(c, rT.light, [[-372, -604], [-366, -604], [-403, -430], [-410, -430]]); R(c, rT.light, -376, -610, 562, 9); R(c, rT.deep, -376, -602, 562, 3);
  // PV-Module, vollschwarz
  const Q = (u, v) => [-372 - 38 * v + (554 + 76 * v) * u, -604 + 174 * v], pv = W.mix(W.mix('second', 'ground', .1), M.tint, M.k * .5);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) { const u0 = .07 + i * .116, v0 = .1 + j * .41, u1 = u0 + .11, v1 = v0 + .385;
    P(c, pv, [Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1)]); const g = .03 + (i + j) % 3 * .012; P(c, W.mix(pv, M.sky, .2), [Q(u0 + g, v0), Q(u0 + g + .03, v0), Q(u0 + g, v1), Q(u0 + g - .03, v1)]);
    for (const q of [.25, .5, .75]) S(c, W.mix(pv, 'ground', .16), 1.2, [Q(u0 + .11 * q, v0), Q(u0 + .11 * q, v1)], 'butt'); S(c, W.mix(pv, 'stone', .3), 1.8, [Q(u0, v0), Q(u1, v0)], 'butt'); }
  R(c, W.tone(on('stone')).shade, -414, -434, 638, 11); R(c, W.tone(on('stone')).light, -414, -434, 638, 4);
  // Carportdach
  R(c, sT.base, 185, -232, 293, 26); R(c, sT.light, 185, -232, 293, 5); for (let x = 196; x < 470; x += 13) P(c, W.mix(M.near, 'leaf', .2), [[x - 7, -232], [x + (x % 3) - 1, -232 - 8 - x * 7 % 6], [x + 7, -232]]);
  // Alarm: Linie rund ums Haus, von der Tür in beide Richtungen
  if (s.alarm > 0) { c.save(); c.strokeStyle = W.col('leaf'); c.lineWidth = 11; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const p of [[[-20, 16], [-398, 16], [-398, -424], [-428, -438], [-386, -622], [-95, -622]], [[-20, 16], [478, 16], [478, -246], [210, -246], [208, -424], [236, -438], [196, -622], [-95, -622]]]) {
      let len = 0; p.forEach((q, i) => { if (i) len += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); }); c.setLineDash([len * Math.min(1, s.alarm), 1e5]); c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
    c.restore(); }
};
// Wegleuchten, k 0 bis 1 ist ihr Licht; gezeichnet um 540, 1540
W.leuchten = (c, M, k) => {
  for (const [x, y, q] of [[630, 1434, .8], [418, 1536, 1.1], [676, 1536, 1.1]]) { const X = x - 540, Y = y - 1540, st = W.tone(W.on(M, W.mix('second', 'ground', .2)));
    if (k > .01) { W.O(c, W.mix(M.lawn, 'main', .3 * k), X, Y, 62 * q, 17 * q); W.O(c, W.mix(M.lawn, 'main', .55 * k), X, Y, 36 * q, 10 * q); }
    W.R(c, st.base, X - 6 * q, Y - 54 * q, 12 * q, 54 * q); W.R(c, st.light, X - 6 * q, Y - 54 * q, 3 * q, 54 * q); W.R(c, W.mix(st.light, 'glow', k), X - 6 * q, Y - 48 * q, 12 * q, 13 * q); W.R(c, st.deep, X - 9 * q, Y - 58 * q, 18 * q, 6 * q); }
};
// Auto von vorne, 182 x 136, Räder auf y 68
W.autoVorne = (c, col, M) => {
  const { R, P, O, RR } = W, lack = W.on(M, col), T = W.tone(lack), du = W.on(M, W.mix('second', 'ground', .14)), gl = W.mix(W.mix('ground', 'second', .6), M.tint, M.k * .5);
  O(c, W.tone(M.street).deep, 0, 68, 96, 8); RR(c, du, -80, 34, 30, 34, 5); RR(c, du, 50, 34, 30, 34, 5);
  W.flat(c, W.edge([[-60, -14], [-44, -62], [44, -62], [60, -14]], 12), lack, 10);
  c.fillStyle = gl; const ws = W.edge([[-53, -16], [-39, -54], [39, -54], [53, -16]], 7); c.fill(ws); P(c, W.mix(gl, M.low, .35), [[-30, -16], [-12, -54], [4, -54], [-14, -16]]);
  W.flat(c, W.edge([[-76, -20], [76, -20], [88, 6], [88, 46], [80, 54], [-80, 54], [-88, 46], [-88, 6]], 12), lack, 12);
  P(c, T.light, [[-70, -14], [70, -14], [78, -4], [-78, -4]]); RR(c, lack, -84, -28, 18, 11, 4); RR(c, lack, 66, -28, 18, 11, 4);
  RR(c, W.on(M, W.mix('paper', 'ground', .2)), -80, 6, 36, 9, 4); RR(c, W.on(M, W.mix('paper', 'ground', .2)), 44, 6, 36, 9, 4); R(c, T.shade, -44, 9, 88, 3);
  RR(c, du, -60, 30, 120, 15, 5); R(c, W.on(M, 'paper'), -20, 24, 40, 11); R(c, W.on(M, 'ground'), -20, 24, 5, 11);
};
const M = { sky: W.mix('tief', 'second', .46), low: W.mix('tief', 'ground', .3), far: W.mix('tief', 'second', .6), near: W.mix(W.mix('leaf', 'tief', .5), 'second', .68), lawn: W.mix(W.mix('leaf', 'tief', .42), 'second', .46), lawn2: W.mix(W.mix('leaf', 'tief', .42), 'second', .53), stone: W.mix(W.mix('stone', 'tief', .4), 'second', .4), street: W.mix(W.mix('stone', 'tief', .4), 'second', .66), tint: W.mix('tief', 'second', .44), k: .5, stars: 1 };
// Himmel, Hügel, Garten, Weg, Einfahrt: von L bis R, das Haus steht auf y 1390
W.garten = (c, L, R0, y0, y1) => {
  const { R, P, O, S } = W, b = R0 - L;
  R(c, M.sky, L, y0, b, y1 - y0);
  const welle = (y, h, col, n, schritt = 150) => { const r = FX.rng(n), p = [[L - 300, y1], [L - 300, y]]; for (let x = L - 160; x <= R0 + 160; x += schritt) p.push([x, y - h / 2 + r() * h]); p.push([R0 + 300, y], [R0 + 300, y1]); c.fillStyle = col; c.fill(W.soft(p)); };
  welle(1010, 54, W.mix(M.sky, M.low, .26), 11); welle(1120, 54, W.mix(M.sky, M.low, .5), 12); welle(1214, 50, W.mix(M.sky, M.low, .78), 13);
  { const r = FX.rng(21), n = Math.round(b / 26); for (let i = 0; i < n; i++) O(c, W.mix(M.sky, "glow", .75), L + r() * b, y0 + r() * (980 - y0), 1.6 + r() * 2.2); }
  O(c, W.mix(M.sky, "glow", .92), 962, 762, 42); O(c, M.sky, 944, 749, 39);
  welle(1168, 62, M.far, 5, 190);
  for (const [x, y, q] of [[-250, 1244, 1.1], [-560, 1256, .9], [28, 1262, 1], [1040, 1236, 1.1], [1000, 1262, .8], [1330, 1246, 1], [1420, 1258, .8], [1780, 1244, 1.1]]) { const d = W.mix(M.far, "second", .4); R(c, W.mix(M.far, "second", .22), x - 26 * q, y - 34 * q, 52 * q, 70 * q); P(c, d, [[x - 33 * q, y - 34 * q], [x, y - 62 * q], [x + 33 * q, y - 34 * q]]); R(c, W.mix(W.col("main"), M.far, .15), x - 8 * q, y - 20 * q, 13 * q, 13 * q); }
  welle(1282, 40, M.near, 9, 170);
  R(c, M.lawn, L, 1326, b, y1 - 1326); for (let i = Math.floor((L - 540) / 220) - 1; i < (R0 - 540) / 96 + 1; i++) P(c, M.lawn2, [[540 + i * 96, 1326], [540 + i * 96 + 48, 1326], [540 + (i * 96 + 48) * 2.3, 1614], [540 + i * 96 * 2.3, 1614]]);
  W.hecke(c, L - 40, 176, 1392, 62, M.near, 0, 31); W.hecke(c, 1016, R0 + 40, 1392, 78, M.near, 0, 37);
  for (const [x, h, n] of [[92, 560, 4], [-330, 470, 6], [-760, 600, 8], [1300, 540, 5], [1690, 450, 7], [-1180, 480, 3], [2080, 580, 2]]) if (x > L - 300 && x < R0 + 300) W.baum(c, x, 1396, h, M, 0, n);
  const st = W.tone(M.stone), str = W.tone(M.street);
  P(c, M.stone, [[176, 1388], [474, 1388], [452, 1454], [128, 1454]]); P(c, st.shade, [[128, 1454], [452, 1454], [452, 1464], [128, 1464]]); for (const q of [.25, .5, .75]) S(c, st.shade, 2, [[176 + 298 * q, 1388], [128 + 324 * q, 1454]], "butt"); S(c, st.shade, 2, [[154, 1418], [463, 1418]], "butt");
  P(c, M.stone, [[478, 1390], [604, 1390], [668, 1614], [420, 1614]]); for (const y of [1426, 1470, 1526]) { const q = (y - 1390) / 224; S(c, st.shade, 3, [[478 - 58 * q, y], [604 + 64 * q, y]], "butt"); } P(c, st.light, [[478, 1390], [484, 1390], [430, 1614], [420, 1614]]);
  P(c, M.street, [[757, 1390], [1014, 1390], [1100, 1614], [742, 1614]]); for (const y of [1432, 1500]) { const q = (y - 1390) / 224; S(c, str.shade, 3, [[757 - 15 * q, y], [1014 + 86 * q, y]], "butt"); }
  R(c, st.light, L, 1592, b, 10); R(c, st.deep, L, 1602, b, 8); R(c, M.street, L, 1610, b, y1 - 1610);
};

/* ---------- 3. Zustand: jeder Kanal läuft von seinem Wert zum Ziel ---------- */
const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ZIMMER = ["wohn", "tuer", "kueche", "schlaf", "kind", "bad", "port", "weg"], JAL = ["wohn", "schlaf", "kind", "kueche", "bad"];
const K = {}, neu = (n, v) => { K[n] = { a: v, z: v, t: 0, d: 1 }; };
ZIMMER.forEach(z => neu("l_" + z, z === "wohn" ? 1 : 0)); JAL.forEach(z => neu("j_" + z, 0)); neu("warm", 1); neu("alarm", 0);
const jetzt = () => performance.now(), weich = x => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
const wert = (n, t) => { const k = K[n], x = Math.max(0, Math.min(1, (t - k.t) / k.d)); return k.a + (k.z - k.a) * weich(x); };
const ziel = (n, v, warte, dauer) => { const t = jetzt(); K[n] = { a: wert(n, t), z: v, t: ruhig ? t - 1e4 : t + warte, d: dauer }; };
const licht = (an, schritt = 90) => ZIMMER.forEach((z, i) => ziel("l_" + z, an ? 1 : 0, i * schritt, 170));
const jalousien = zu => JAL.forEach((z, i) => ziel("j_" + z, zu ? 1 : 0, i * 80, 700));

/* ---------- 4. Zeichnen ---------- */
const c = cv.getContext("2d"), hinten = document.createElement("canvas");
let s = 1, vx = 0, dreh = 0, letzte = 0, sichtbar = true, laeuft = false, bisW = 0;
const Y0 = 700, Y1 = 1640;
function groesse() {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return;
  cv.width = hinten.width = Math.round(w * d); cv.height = hinten.height = Math.round(h * d);
  s = cv.height / (Y1 - Y0); vx = cv.width / s / 2 - 560; bisW = w;
  const g = hinten.getContext("2d"); g.setTransform(s, 0, 0, s, vx * s, -Y0 * s); W.garten(g, -vx - 4, cv.width / s - vx + 4, Y0 - 4, Y1 + 4);
  male(jetzt());
}
function male(t) {
  const v = n => wert(n, t), warm = v("warm"); dreh += Math.min(60, t - letzte) / 1000 * 9 * warm; letzte = t;
  const l = {}, j = {}; ZIMMER.forEach(z => { l[z] = v("l_" + z); }); JAL.forEach(z => { j[z] = v("j_" + z); });
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(hinten, 0, 0); c.setTransform(s, 0, 0, s, vx * s, -Y0 * s);
  c.save(); c.translate(560, 1390); W.haus(c, { M, t, licht: l, jal: j, dreh, warm, alarm: v("alarm") }); c.restore();
  c.save(); c.translate(892, 1322); W.autoVorne(c, W.mix("ground", "second", .1), M); c.restore();
  c.save(); c.translate(540, 1540); W.leuchten(c, M, l.weg); c.restore();
}
const inBewegung = t => Object.keys(K).some(n => t < K[n].t + K[n].d + 40);
function bild(t0) {
  const t = jetzt();
  if (!sichtbar) { laeuft = false; return; }
  if (inBewegung(t) || t - letzte > 40) male(t);
  if (inBewegung(t) || (K.warm.z > 0 && !ruhig)) requestAnimationFrame(bild); else { male(t); laeuft = false; }
}
const los = () => { if (!laeuft && sichtbar) { laeuft = true; requestAnimationFrame(bild); } };

/* ---------- 5. Schalter ---------- */
const AN = { licht: false, jalousien: false, heizung: true, alarm: false };
const WORT = { licht: ["aus", "an"], jalousien: ["offen", "zu"], heizung: ["niedrig", "an"], alarm: ["aus", "an"] };
const SATZ = { licht: ["Licht aus, im ganzen Haus.", "Licht an, Zimmer für Zimmer."], jalousien: ["Jalousien offen.", "Jalousien zu, alle auf einmal."], heizung: ["Heizung abgesenkt.", "Heizung läuft wieder."], alarm: ["Alarm aus.", "Alarm an. Das Haus passt auf."] };
const knopf = n => document.querySelector('[data-schalter="' + n + '"]'), gehen = document.querySelector("[data-gehen]"), sagt = document.querySelector(".haus-status");
function zeige() {
  Object.keys(AN).forEach(n => { const b = knopf(n); if (!b) return; b.setAttribute("aria-pressed", AN[n]); b.querySelector("b").textContent = WORT[n][+AN[n]]; });
  const weg = !AN.licht && AN.jalousien && !AN.heizung && AN.alarm; if (gehen) { gehen.textContent = weg ? "Ich bin wieder da" : "Ich gehe jetzt"; gehen.dataset.gehen = weg ? "heim" : "weg"; }
}
function stelle(n, an, warte = 0) {
  AN[n] = an;
  if (n === "licht") licht(an); else if (n === "jalousien") setTimeout(() => { jalousien(an); los(); }, ruhig ? 0 : warte);
  else if (n === "heizung") ziel("warm", an ? 1 : 0, warte, 900); else ziel("alarm", an ? 1 : 0, warte, an ? 1000 : 300);
}
Object.keys(AN).forEach(n => { const b = knopf(n); if (b) b.addEventListener("click", () => { stoppe(); stelle(n, !AN[n]); zeige(); if (sagt) sagt.textContent = SATZ[n][+AN[n]]; los(); }); });
if (gehen) gehen.addEventListener("click", () => { stoppe(); const weg = gehen.dataset.gehen !== "heim";
  stelle("licht", !weg); stelle("jalousien", weg, 450); stelle("heizung", !weg, 900); stelle("alarm", weg, weg ? 1300 : 0); zeige();
  if (sagt) sagt.textContent = weg ? "Ein Tipp: Licht aus, Jalousien zu, Heizung runter, Alarm an." : "Willkommen daheim: Alarm aus, Jalousien auf, Licht an, Heizung an."; los(); });

/* ---------- 6. Start: das Licht geht von selbst an, wie im Video ---------- */
let start = 0; const stoppe = () => clearTimeout(start);
groesse(); zeige();
start = setTimeout(() => { AN.licht = true; licht(true, 420); zeige(); los(); }, ruhig ? 0 : 900); los();
if ("ResizeObserver" in window) new ResizeObserver(() => { if (Math.abs(cv.clientWidth - bisW) > 1) groesse(); }).observe(cv); else window.addEventListener("resize", groesse);
if ("IntersectionObserver" in window) new IntersectionObserver(e => { sichtbar = e[0].isIntersecting; los(); }).observe(cv);
cv.parentElement.classList.add("bereit");
})();
