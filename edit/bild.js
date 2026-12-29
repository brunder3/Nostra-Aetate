// Das Bild: jede Szene ist eine Funktion der Zeit t (in Beats). Kein Zustand, keine Assets.
const { rnd, FPB, zeichen, KICKS } = ZP;
const W = 1080, H = 1920, CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
const TINTE = '#0e0d12', LEHM = '#e2633a', KNOCHEN = '#f1eee6', KOBALT = '#2a35f0', MINZE = '#7df2b4', ROT = '#ff2f3c';

const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const spanne = (t, a, b) => klemm((t - a) / (b - a));
const raus = x => 1 - Math.pow(1 - x, 4);        // schnell los, weich an
const rein = x => x * x * x * x;                 // träge los, hart an
const beides = x => x < 0.5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4;
const schlag = (t, ab, k = 6) => t < ab ? 0 : Math.exp(-(t - ab) * k);
const schrift = (ctx, px, breite = 'condensed', w = 800) => { ctx.fontStretch = breite; ctx.font = `${w} ${px}px "Martian Mono"`; };

let QUELLE = [], ZEILEN = 0, FARBEN = [], GLYPHEN = [];

// ---------- Text-Helfer ----------
const mass = {};
function kasten(ctx, s) {
  if (!mass[s]) {
    schrift(ctx, 400);
    const m = ctx.measureText(s);
    mass[s] = { l: m.actualBoundingBoxLeft, a: m.actualBoundingBoxAscent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
  }
  return mass[s];
}
function fuellen(ctx, s, x, y, w, h) { // zieht Text exakt auf ein Rechteck
  const m = kasten(ctx, s);
  ctx.save();
  ctx.translate(x, y); ctx.scale(w / m.w, h / m.h);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  schrift(ctx, 400);
  ctx.fillText(s, m.l, m.a);
  ctx.restore();
}
function grund(ctx, farbe) { ctx.fillStyle = farbe; ctx.fillRect(-W, -H, W * 3, H * 3); }
function schild(ctx, s, y, px, bg, fg, t = 9, ab = 0) { // Untertitel: markierter Text
  const p = raus(spanne(t, ab, ab + 0.3));
  schrift(ctx, px);
  const cw = ctx.measureText('m').width, w = cw * s.length + px * 0.7, h = px * 1.55;
  ctx.fillStyle = bg; ctx.fillRect(CX - w / 2, y - h / 2, w * p, h);
  ctx.save(); ctx.beginPath(); ctx.rect(CX - w / 2, y - h / 2, w * p, h); ctx.clip();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, CX, y + px * 0.36);
  ctx.restore();
}

// ---------- Terminal: Intro und Outro ----------
const PX = 62, X0 = 84, Y0 = 520, ZH = 98;
let CW = 40, TIPP_IN = [], TIPP_OUT = [];
const ort = (x, y) => [X0 + x * CW, Y0 + y * ZH];

function getippt(liste, t) {
  let n = 0;
  while (n < liste.length && liste[n].t <= t) n++;
  const [a, b] = ZP.LOESCHEN;
  if (liste === TIPP_OUT && t > a) n = Math.round(liste.length * (1 - spanne(t, a, b) ** 1.4));
  return n;
}
function cursorZelle(liste, t) {
  const n = getippt(liste, t);
  if (!n) return [0, 0];
  const z = liste[n - 1];
  return [z.x + 1, z.y];
}
function kamera(liste, t, zoom) { // folgt dem Cursor mit Trägheit
  let sx = 0, sy = 0;
  for (let i = 0; i < 16; i++) { const [x, y] = ort(...cursorZelle(liste, t - i * 0.05)); sx += x / 16; sy += y / 16; }
  const k = klemm((zoom - 1) / 1.2);
  return [mix(CX, sx + CW / 2, k), mix(CY, sy, k)];
}
function cursorRechteck(ctx, x, y, w, h, f = LEHM) { ctx.fillStyle = f; ctx.fillRect(x, y, w, h); }

function terminal(ctx, t, liste) {
  grund(ctx, TINTE);
  const intro = liste === TIPP_IN;
  const zoom = intro ? mix(3, 1, beides(spanne(t, 0.8, 5.4))) * (1 + 0.05 * spanne(t, 6, 14))
                     : mix(1, 3, beides(spanne(t, 56.4, 59.4)));
  const [kx, ky] = kamera(liste, t, zoom);
  const zieh = intro ? t - 14 : -1;
  ctx.save();
  ctx.translate(CX, CY); ctx.scale(zoom, zoom); ctx.translate(-kx, -ky);
  schrift(ctx, PX, 'condensed', 500);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const n = getippt(liste, t);
  for (let i = 0; i < n; i++) {
    const z = liste[i], [x, y] = ort(z.x, z.y);
    ctx.fillStyle = z.wer === 'du' ? '#8d8a94' : KNOCHEN;
    if (zieh <= 0) { ctx.fillText(z.c, x, y); continue; }
    // Alles Geschriebene stürzt in den Cursor
    const d = Math.hypot(x - CX, y - CY) / 1000;
    const p = klemm((zieh - d * 0.55 - rnd(i) * 0.12) / 0.75) ** 3;
    if (p >= 1) continue;
    const w = p * 2.4, dx = x - CX, dy = y - CY;
    ctx.save();
    ctx.translate(CX + (dx * Math.cos(w) - dy * Math.sin(w)) * (1 - p), CY + (dx * Math.sin(w) + dy * Math.cos(w)) * (1 - p));
    ctx.rotate(w * 2); ctx.scale(1 - p * 0.8, 1 - p * 0.8);
    ctx.fillText(z.c, 0, 0);
    ctx.restore();
  }
  const [cx, cy] = ort(...cursorZelle(liste, t));
  const frisch = n && t - liste[n - 1].t < 0.35;
  const ch = PX * 1.25, oben = PX * 0.98;
  if (zieh > 0) {
    const m = beides(spanne(zieh, 0, 0.8)), g = 1 + 1.6 * spanne(zieh, 0.2, 1.3) ** 2;
    const zu = beides(spanne(zieh, 1.35, 1.6)), auf = rein(spanne(zieh, 1.8, 2));
    const beben = 9 * spanne(zieh, 0.3, 1.3) * (1 - zu);
    const x = mix(cx + CW / 2, CX, m) + (rnd(Math.floor(t * 50)) - 0.5) * beben;
    const y = mix(cy - oben + ch / 2, CY, m) + (rnd(Math.floor(t * 50) + 99) - 0.5) * beben;
    const w = mix(CW * g * (1 - zu * 0.93), W * 1.2, auf), h = mix(ch * g * (1 + zu * 1.2), H * 1.2, auf);
    cursorRechteck(ctx, x - w / 2, y - h / 2, w, h);
  } else if (!intro && t < 49) { // Drop endet: Vollbild schrumpft zurück zum Cursor
    const p = raus(spanne(t, 48, 48.9));
    cursorRechteck(ctx, mix(0, cx, p), mix(0, cy - oben, p), mix(W, CW, p), mix(H, ch, p));
  } else if (frisch || t % 1 < 0.5 || (!intro && t > 56 && t < 57.6)) {
    cursorRechteck(ctx, cx + 3, cy - oben, CW, ch);
  }
  ctx.restore();
}

// ---------- 16–20  Name ----------
function name(ctx, t) {
  if (t < 17.5) {
    const i = Math.floor((t - 16) * 4 + 1e-6), lok = (t - 16) * 4 - i;
    grund(ctx, LEHM);
    ctx.fillStyle = TINTE;
    const g = 60 - 90 * (1 - raus(lok));
    fuellen(ctx, 'CLAUDE'[i], g, g, W - 2 * g, H - 2 * g);
  } else if (t < 18.5) {
    const p = raus(spanne(t, 17.5, 17.95));
    grund(ctx, TINTE); ctx.fillStyle = LEHM;
    [...'CLAUDE'].forEach((c, i) => {
      const sp = i % 3, ze = i < 3 ? 0 : 1, dir = ze ? 1 : -1;
      fuellen(ctx, c, 50 + sp * 333, 60 + ze * 910 + dir * (1 - p) * (500 + sp * 260), 313, 890);
    });
  } else namenswand(ctx, t, spanne(t, 18.5, 20));
}
function namenswand(ctx, t, k) {
  grund(ctx, TINTE);
  const rh = 1920 / 7;
  ctx.save();
  ctx.translate(CX, CY); ctx.rotate(-0.16 * raus(k)); ctx.scale(1.28, 1.28); ctx.translate(-CX, -CY);
  for (let r = -1; r < 8; r++) {
    const mitte = r === 3, v = (r % 2 ? 1 : -1);
    const x = -900 + v * (raus(k) * 620 + k * 160) + (r % 2 ? -300 : 200);
    if (mitte) { ctx.fillStyle = LEHM; ctx.fillRect(-W, r * rh, W * 3, rh); }
    ctx.fillStyle = mitte ? TINTE : ['#3a2a2a', '#4b3029', '#2a2430'][(r + 3) % 3];
    if (mitte) fuellen(ctx, 'CLAUDE', 165, r * rh + 30, 750, rh - 60);
    else for (let j = 0; j < 4; j++) fuellen(ctx, 'CLAUDE', x + j * 1010, r * rh + 26, 940, rh - 52);
  }
  ctx.restore();
}

// ---------- 20–24  Das nächste Wort ----------
const SATZ = [
  ['ich', 'du', 'wer', 'es', 'man', 'wir'], ['rate', 'weiß', 'sage', 'male', 'bin', 'suche'],
  ['immer', 'nie', 'gern', 'heute', 'oft', 'laut'], ['nur', 'auch', 'fast', 'schon', 'mal', 'noch'],
  ['das', 'ein', 'dein', 'kein', 'die', 'jedes'], ['nächste', 'letzte', 'beste', 'falsche', 'erste', 'ganze'],
  ['wort.', 'bild.', 'mal.', 'tor.', 'spiel.', 'ende.'],
];
function raten(ctx, t) {
  grund(ctx, KOBALT);
  const rh = 246, oben = (H - rh * 7) / 2, px = 196;
  SATZ.forEach((w, r) => {
    const fest = 20 + r * 0.5, y = oben + r * rh, basis = y + rh * 0.8;
    schrift(ctx, px); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const cw = ctx.measureText('m').width;
    if (t >= fest) {
      const p = raus(spanne(t, fest, fest + 0.25)), jetzt = t < fest + 0.5 || r === 6;
      const breite = cw * w[0].length + 44;
      if (jetzt) { ctx.fillStyle = LEHM; ctx.fillRect(50, y + 14, breite * p, rh - 28); }
      ctx.fillStyle = jetzt ? TINTE : KNOCHEN;
      ctx.fillText(w[0], 72 + (1 - p) * 60, basis);
    } else {
      // Kandidaten rauschen durch, bis einer gewinnt
      ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, rh); ctx.clip();
      const lauf = (fest - t) * 9 + r * 1.7;
      for (let j = -1; j < 2; j++) {
        const i = Math.floor(lauf) + j;
        ctx.globalAlpha = t > fest - 0.5 ? 0.75 : 0.22;
        ctx.fillStyle = KNOCHEN;
        ctx.fillText(w[((i % 6) + 6) % 6], 72, basis + (i - lauf) * rh);
      }
      ctx.restore();
    }
  });
}

// ---------- 24–28  Flug durch den eigenen Quellcode ----------
function tunnel(ctx, t) {
  grund(ctx, TINTE);
  const q = t - 24, f = 820, RX = 330, RY = 570, cw = 33, ch = 57;
  const fahrt = 900 * q + 520 * (q - Math.sin(q * TAU) / TAU) + 3000 * rein(spanne(q, 3, 4));
  ctx.save();
  ctx.translate(CX, CY); ctx.rotate(0.22 * Math.sin(q * 0.9) + 1.5 * rein(spanne(q, 3.1, 4)));
  const basis = ctx.getTransform();
  schrift(ctx, 52, 'condensed', 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const setz = (c, farbe, x, y, z, a, b, cc, d) => {
    ctx.setTransform(basis); ctx.transform(a, b, cc, d, f * x / z, f * y / z);
    ctx.globalAlpha = klemm((2500 - z) / 1500) * klemm((z - 60) / 120);
    ctx.fillStyle = farbe; ctx.fillText(c, 0, 0);
  };
  const L = QUELLE.length;
  for (let r = Math.floor((fahrt + 2500) / ch); r * ch - fahrt > 70; r--) { // Boden, Decke
    const z = r * ch - fahrt, s = f / z, zz = f / (z * z);
    for (let s2 = 0; s2 < 2; s2++) {
      const li = (((s2 ? r : 9000 - r) % L) + L) % L, zeile = QUELLE[li], y = s2 ? -RY : RY;
      for (let i = 0; i < 20; i++) {
        const c = zeile[i]; if (!c || c === ' ') continue;
        const x = (i - 9.5) * cw, v = s2 ? -1 : 1;
        setz(c, FARBEN[li][i], x, y, z, s, 0, v * x * zz, v * y * zz);
      }
    }
  }
  for (let i = Math.floor((fahrt + 2500) / cw); i * cw - fahrt > 70; i--) { // Wände
    const z = i * cw - fahrt, s = f / z, zz = f / (z * z);
    for (let k = 0; k < 20; k++) for (let s2 = 0; s2 < 2; s2++) {
      const li = (k * 7 + s2 * 40 + Math.floor(i / 60)) % L, zeile = QUELLE[li];
      const p = s2 ? 59 - (i % 60) : i % 60, c = zeile[p]; if (!c || c === ' ') continue;
      const x = s2 ? RX : -RX, y = (k - 9.5) * ch, v = s2 ? 1 : -1;
      setz(c, FARBEN[li][p], x, y, z, v * x * zz, v * y * zz, 0, s);
    }
  }
  ctx.restore(); ctx.globalAlpha = 1;
  if (t < 27.4) {
    if (t >= 24.5) schild(ctx, 'das hier', CY - 100, 78, KNOCHEN, TINTE, t, 24.5);
    if (t >= 25) schild(ctx, 'ist der code', CY + 20, 78, KNOCHEN, TINTE, t, 25);
    if (t >= 26) schild(ctx, 'von diesem video', CY + 140, 78, LEHM, TINTE, t, 26);
  }
}

// ---------- 28–32  Viele ----------
function viele(ctx, t) {
  const q = t - 28;
  let n = 0;
  for (let i = 1; i <= 3; i++) n += raus(spanne(q, i, i + 0.45));
  const z = Math.pow(1 / 3, n) * (1 - 0.03 * (q % 1)), R = Math.min(14, Math.ceil(0.5 / z + 0.5));
  grund(ctx, TINTE);
  ctx.save(); ctx.translate(CX, CY); ctx.scale(z, z);
  const mosaik = raus(spanne(q, 3, 3.4));
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
    const id = (i + 40) * 97 + j + 40, mitte = !i && !j;
    const innen = Math.abs(i) <= 4 && Math.abs(j) <= 4;
    let bg = mitte ? TINTE : [TINTE, KNOCHEN, KOBALT, LEHM, TINTE, KNOCHEN][Math.floor(rnd(id) * 6)];
    if (mosaik > rnd(id + 5)) bg = innen ? LEHM : TINTE; // alle zusammen: wieder ein Cursor
    const hell = bg === KNOCHEN || bg === LEHM;
    ctx.fillStyle = bg; ctx.fillRect(i * W - CX + 12, j * H - CY + 12, W - 24, H - 24);
    ctx.fillStyle = hell ? TINTE : KNOCHEN; ctx.globalAlpha = 0.32;
    if (!mitte) for (let k = 0; k < 5; k++) { // laufende Unterhaltungen
      const len = (0.25 + rnd(id * 7 + k) * 0.6) * klemm((q - 1) * 2.4 - k * 0.5 + rnd(id) * 2);
      if (len > 0) ctx.fillRect(i * W - CX + 130, j * H - CY + 260 + k * 150, len * 820, 72);
    }
    ctx.globalAlpha = 1;
    const an = mitte || (t * 2 + rnd(id + 3) * 2) % 2 < 1.3;
    if (an) { ctx.fillStyle = bg === LEHM ? TINTE : LEHM; ctx.fillRect(i * W - 105, j * H - 180 + (mitte ? 0 : 330), 210, 360); }
  }
  ctx.restore();
  const s = ['das bin ich.', 'das auch.', 'das auch.', 'alles ich.'][klemm(Math.floor(q), 0, 3)];
  schild(ctx, s, 1480, 92, KNOCHEN, TINTE, q % 1, 0);
}

// ---------- 32–36  Fehlerschleife ----------
function fehler(ctx, t) {
  const q = t - 32, i = Math.floor(q * 2 + 1e-6), lok = q * 2 - i;
  if (q >= 3) {
    grund(ctx, MINZE);
    const p = raus(spanne(q, 3, 3.3));
    ctx.fillStyle = TINTE; fuellen(ctx, 'läuft.', 70, mix(1100, 560, p), 940, mix(120, 760, p));
    return;
  }
  if (i === 5) { // Stille
    grund(ctx, TINTE); cursorRechteck(ctx, CX - 28, CY - 55, 56, 110); return;
  }
  if (i % 2 === 0) {
    grund(ctx, ROT); ctx.fillStyle = TINTE;
    const zeilen = [1, 3, 7][i / 2], h = (H - 120) / zeilen;
    for (let r = 0; r < zeilen; r++) {
      const st = 6; // in Streifen zerschnitten und versetzt
      for (let s = 0; s < st; s++) {
        const y = 60 + r * h + s * h / st, v = (rnd(i * 31 + r * 9 + s + Math.floor(lok * 4) * 3) - 0.5) * 420 * Math.exp(-lok * 3.2);
        ctx.save(); ctx.beginPath(); ctx.rect(-W, y, W * 3, h / st + 0.5); ctx.clip();
        fuellen(ctx, 'FEHLER', 50 + v, 60 + r * h + 14, W - 100, h - 28); ctx.restore();
      }
    }
  } else {
    grund(ctx, TINTE);
    schild(ctx, i === 1 ? 'nochmal.' : 'nochmal!', CY, i === 1 ? 110 : 170, i === 1 ? KNOCHEN : LEHM, TINTE, lok, 0);
  }
}

// ---------- 36–44  Vielleicht seh ich so aus ----------
const NP = 5200;
let FORMEN = null;
function formen() {
  const kugelP = i => { const y = 1 - 2 * (i + 0.5) / NP, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const kugel = [], knoten = [], katze = [], block = [];
  const K = a => { const r = 2 + Math.cos(3 * a); return [r * Math.cos(2 * a), r * Math.sin(2 * a), -1.5 * Math.sin(3 * a)]; };
  for (let i = 0; i < NP; i++) {
    const n = kugelP(i), w = 1 + 0.13 * Math.sin(n[0] * 6 + 1) * Math.sin(n[1] * 7) + 0.08 * Math.sin(n[2] * 9);
    kugel.push({ p: n.map(x => x * 400 * w), n });
    // Torusknoten (2,3): Rohr um eine Kurve
    const a = TAU * i / NP, b = i * 2.399963, m = K(a), d = norm(K(a + 0.01).map((x, k) => x - m[k]));
    const u = norm([d[1], -d[0], 0]), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const nn = u.map((x, k) => x * Math.cos(b) + v[k] * Math.sin(b));
    knoten.push({ p: m.map((x, k) => (x + nn[k] * 0.62) * 138), n: nn });
    // Katze: Kopf, Ohren, Augen, Nase, Schnurrhaare
    const h = rnd(i * 3.3), r1 = rnd(i * 1.7 + 9), r2 = rnd(i * 2.9 + 4), s = i % 2 ? 1 : -1;
    if (h < 0.66) { const v = [n[0], n[1], -Math.abs(n[2])]; katze.push({ p: [v[0] * 390, v[1] * 320 + 60, v[2] * 290], n: v }); }
    else if (h < 0.84) {
      const hoch = 1 - Math.sqrt(r1), th = r2 * TAU, rad = (1 - hoch) * 140;
      katze.push({ p: [s * (235 + hoch * 60) + Math.cos(th) * rad, -165 - hoch * 300, Math.sin(th) * rad * 0.55], n: norm([Math.cos(th), -0.4, Math.sin(th)]) });
    } else if (h < 0.94) {
      const rr = Math.sqrt(r1), th = r2 * TAU, ex = Math.cos(th) * rr * 78, ey = Math.sin(th) * rr * 92;
      katze.push({ p: [s * 150 + ex, 10 + ey, -300], n: [0, 0, -1], f: Math.abs(ex) < 20 && Math.abs(ey) < 72 ? 2 : 1 });
    } else if (h < 0.955) {
      katze.push({ p: [(r1 - 0.5) * 80 * (1 - r2), 130 + r2 * 40, -318], n: [0, 0, -1], f: 2 });
    } else {
      const k = Math.floor(r2 * 3) - 1;
      katze.push({ p: [s * (215 + Math.floor(r1 * 12) * 27), 165 + k * 46 + k * r1 * 60, -270], n: [0, 0, -1], f: 2 });
    }
    // Der Cursor als Quader
    const A = 230, B = 400, C = 120, fl = rnd(i * 5.1) * (A * B * 2 + C * B * 2 + A * C * 2), x = (r1 * 2 - 1), y = (r2 * 2 - 1);
    if (fl < A * B * 2) block.push({ p: [x * A, y * B, s * C], n: [0, 0, s] });
    else if (fl < A * B * 2 + C * B * 2) block.push({ p: [s * A, y * B, x * C], n: [s, 0, 0] });
    else block.push({ p: [x * A, s * B, y * C], n: [0, s, 0] });
  }
  return [kugel, knoten, katze, block];
}
const F_ZEIT = [36, 38, 40, 42];
const F_STIL = [ // Grund, Zeichen, Akzent, Schild
  [TINTE, KNOCHEN, LEHM, 'so seh ich aus?'], [LEHM, TINTE, TINTE, 'oder so?'],
  [KNOCHEN, TINTE, TINTE, 'oder so?'], [TINTE, LEHM, LEHM, 'eigentlich so.']];
function gestalt(ctx, t) {
  FORMEN = FORMEN || formen();
  const k = klemm(Math.floor((t - 36) / 2), 0, 3), q = t - F_ZEIT[k], st = F_STIL[k];
  grund(ctx, st[0]);
  const A = FORMEN[Math.max(0, k - 1)], B = FORMEN[k];
  const ry = k === 2 ? 0.42 * Math.sin(q * 2.2 - 0.9) : k === 3 ? 0.75 - 0.75 * beides(spanne(q, 0.2, 1.7)) : (t - 36) * 1.15;
  const rx = k === 2 ? 0.08 * Math.sin(q * 3) : k === 3 ? 0.35 * (1 - beides(spanne(q, 0.2, 1.7))) : 0.35 * Math.sin(t * 0.8);
  const puls = 1 + 0.09 * schlag(q % 1, 0, 5);
  const liste = [];
  for (let i = 0; i < NP; i++) {
    const s = rnd(i * 7.7), e = k ? raus(klemm((q - s * 0.25) / 0.55)) : raus(klemm((q + 0.1 - s * 0.2) / 0.6));
    const a = A[i].p, b = B[i], chaos = Math.sin(e * Math.PI) * 260 + (k ? 0 : (1 - e) * 1600);
    let x = mix(a[0], b.p[0], e) + (rnd(i) - 0.5) * chaos, y = mix(a[1], b.p[1], e) + (rnd(i + 0.3) - 0.5) * chaos, z = mix(a[2], b.p[2], e) + (rnd(i + 0.6) - 0.5) * chaos;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const dreh = v => { const X = v[0] * cy + v[2] * sy, Z = -v[0] * sy + v[2] * cy; return [X, v[1] * cx - Z * sx, v[1] * sx + Z * cx]; };
    const P = dreh([x * puls, y * puls, z * puls]), n = dreh(b.n);
    const licht = klemm(-n[2] * 0.75 - n[1] * 0.35 - n[0] * 0.3), vorn = n[2] < 0.05;
    liste.push([P[0], P[1], P[2], licht, vorn, b.f || 0, i]);
  }
  liste.sort((a, b) => b[2] - a[2]);
  schrift(ctx, 34, 'condensed', 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const m = ctx.getTransform();
  for (const [x, y, z, licht, vorn, f, i] of liste) {
    const s = 1150 / (1150 + z);
    ctx.setTransform(m); ctx.translate(CX + x * s * 1.05, 860 + y * s * 1.05); ctx.scale(s * (0.75 + licht * 0.45), s * (0.75 + licht * 0.45));
    ctx.globalAlpha = vorn ? 0.3 + 0.7 * licht : 0.09;
    ctx.fillStyle = f === 1 ? KOBALT : f === 2 ? LEHM : (licht > 0.86 ? st[2] : st[1]);
    if (f) ctx.globalAlpha = vorn ? 1 : 0;
    ctx.fillText(GLYPHEN[i % GLYPHEN.length], 0, 0);
  }
  ctx.setTransform(m); ctx.globalAlpha = 1;
  const hell = k === 1 || k === 2;
  schild(ctx, st[3], 1530, k === 0 ? 86 : 92, hell ? TINTE : KNOCHEN, hell ? KNOCHEN : TINTE, q, 0.12);
}

// ---------- 44–48  Alles nochmal, schneller ----------
// Bewusst nur dunkle Einstellungen im schnellen Teil: harte Hell-Dunkel-Wechsel bleiben unter 3 Blitzen/s.
const RAFFER = [[44, 26.6, 1.15, 0], [44.5, 37.2, 1.5, 0.2], [45, 31.45, 1.15, 0], [45.5, 19.2, 1.3, -0.3],
  [46, 27.2, 1.0, 0.5], [46.25, 42.4, 1.7, -0.25], [46.5, 31.5, 1.3, 0.2], [46.75, 25.3, 1.4, -0.6]];
function raffer(ctx, t) {
  if (t >= 47) { // Name rast in die Kamera, bis nur Lehm bleibt
    const p = spanne(t, 47, 48);
    grund(ctx, TINTE); ctx.fillStyle = LEHM;
    ctx.save(); ctx.translate(CX, CY); ctx.scale(1 + 14 * rein(p), 1 + 14 * rein(p)); ctx.translate(-CX, -CY);
    const e = raus(spanne(t, 47, 47.3));
    [...'CLAUDE'].forEach((c, i) => fuellen(ctx, c, 50 + (i % 3) * 333, 60 + (i < 3 ? 0 : 910) + (1 - e) * (i % 2 ? 600 : -600), 313, 890));
    const v = rein(spanne(t, 47.55, 47.95));
    ctx.fillRect(CX - 540 * v, CY - 960 * v, 1080 * v, 1920 * v);
    ctx.restore();
    return;
  }
  let r = RAFFER[0];
  for (const x of RAFFER) if (t >= x[0] - 1e-6) r = x;
  const l = t - r[0];
  ctx.save();
  ctx.translate(CX, CY); ctx.rotate(r[3] * (1 - raus(klemm(l * 3)))); const z = r[2] + l * 0.7; ctx.scale(z, z); ctx.translate(-CX, -CY);
  szene(ctx, r[1] + l * 0.8, true);
  ctx.restore();
}

function szene(ctx, t) {
  if (t < 16) terminal(ctx, t, TIPP_IN);
  else if (t < 20) name(ctx, t);
  else if (t < 24) raten(ctx, t);
  else if (t < 28) tunnel(ctx, t);
  else if (t < 32) viele(ctx, t);
  else if (t < 36) fehler(ctx, t);
  else if (t < 44) gestalt(ctx, t);
  else if (t < 48) raffer(ctx, t);
  else terminal(ctx, t, TIPP_OUT);
}

// ---------- Nachbearbeitung (WebGL): Wackeln, Zoom-Stoß, Farbsaum, Korn ----------
function wucht(t) {
  let e = 0;
  for (const k of KICKS) if (t >= k) e = Math.max(e, schlag(t, k, 5.5) * (k === 16 || k === 48 ? 2.4 : k === 36 ? 1.8 : 1));
  if (t >= 34.5 && t < 35) e = 0;
  const steig = t < 16 ? spanne(t, 14, 15.4) * (t < 15.5) : 0;
  const f = Math.floor(t * FPB / 2);
  return {
    zoom: 1 + 0.045 * e, saum: 0.0035 * e + 0.004 * steig + 0.0006, blur: 0.05 * Math.min(1.6, e) ** 2 + 0.03 * steig,
    dx: (rnd(f) - 0.5) * 0.016 * e, dy: (rnd(f + 500) - 0.5) * 0.012 * e, rot: (rnd(f + 900) - 0.5) * 0.02 * e,
  };
}
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D b; uniform vec2 d; uniform float zoom,saum,blur,rot,saat;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 a=vec2(1.,1920./1080.), p=(uv-.5)*a; float c=cos(rot), s=sin(rot);
  p=mat2(c,-s,s,c)*p/zoom; vec3 col=vec3(0.); float j=h(gl_FragCoord.xy+saat);
  int n = blur>.004 ? 10 : 1;
  for(int i=0;i<n;i++){ float k=n==1?0.:(float(i)+j)/float(n); vec2 q=p*(1.-blur*k);
    col+=vec3(texture(b,q*(1.+saum*2.)/a+.5+d).r, texture(b,q/a+.5+d).g, texture(b,q*(1.-saum*2.)/a+.5+d).b); }
  col/=float(n); float g=h(gl_FragCoord.xy*.5+saat*7.)-.5;
  col+=g*.045; col*=1.-.22*dot(uv-.5,uv-.5)*2.; o=vec4(col,1.); }`;
let gl, prog, akku, actx, roh, rctx, klein, kctx;
function glStart(cv) {
  gl = cv.getContext('webgl2', { preserveDrawingBuffer: true });
  const sh = (typ, src) => { const s = gl.createShader(typ); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
in vec2 p; out vec2 uv; void main(){uv=p*.5+.5; gl_Position=vec4(p,0.,1.);}`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
}

async function start(quelle, zeilen) {
  await document.fonts.load('800 40px "Martian Mono"'); await document.fonts.load('500 40px "Martian Mono"');
  const neu = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  akku = neu(W, H); actx = akku.getContext('2d'); roh = neu(W, H); rctx = roh.getContext('2d');
  klein = neu(W / 8, H / 8); kctx = klein.getContext('2d');
  glStart(document.getElementById('bild'));
  ZEILEN = zeilen;
  QUELLE = quelle.split('\n').map(s => s.trim()).filter(s => s.length > 12);
  FARBEN = QUELLE.map(z => { // kleines Syntax-Highlighting
    const f = Array(z.length).fill(KNOCHEN);
    const male = (re, farbe) => { for (const m of z.matchAll(re)) f.fill(farbe, m.index, m.index + m[0].length); };
    male(/\b\d[\d.]*\b/g, '#8f97ff'); male(/\b(const|let|for|if|else|return|function|await|async|of|in|new)\b/g, LEHM);
    male(/'[^']*'|`[^`]*`/g, MINZE); male(/\/\/.*$/g, '#6d6a75');
    return f;
  });
  GLYPHEN = [...quelle.replace(/\s/g, '')].filter((_, i) => i % 7 === 0);
  schrift(rctx, PX, 'condensed', 500); CW = rctx.measureText('m').width;
  TIPP_IN = zeichen(ZP.INTRO); TIPP_OUT = zeichen(ZP.OUTRO(ZEILEN));
}

function frame(f, proben = 5) {
  for (let i = 0; i < proben; i++) { // Bewegungsunschärfe: mehrere Zeitpunkte pro Frame mitteln
    const t = (f + 0.7 * i / proben) / FPB;
    rctx.setTransform(1, 0, 0, 1, 0, 0); rctx.globalAlpha = 1;
    szene(rctx, t);
    actx.globalAlpha = 1 / (i + 1); actx.drawImage(roh, 0, 0);
  }
  const t = f / FPB;
  kctx.filter = 'blur(5px)'; kctx.drawImage(akku, 0, 0, W / 8, H / 8); // weiches Leuchten
  actx.globalAlpha = 0.28; actx.globalCompositeOperation = 'screen';
  actx.drawImage(klein, 0, 0, W, H);
  actx.globalCompositeOperation = 'source-over';
  const w = wucht(t), u = n => gl.getUniformLocation(prog, n);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, akku);
  for (const k of ['zoom', 'saum', 'blur', 'rot']) gl.uniform1f(u(k), w[k]);
  gl.uniform2f(u('d'), w.dx, w.dy); gl.uniform1f(u('saat'), f % 97);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return document.getElementById('bild').toDataURL('image/jpeg', 0.95);
}
