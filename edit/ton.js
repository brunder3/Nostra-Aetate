// Der Ton: jede Welle hier gerechnet, kein einziges Sample. node ton.js ziel.wav <zeilenzahl>
const fs = require('fs'), ZP = require('./zeitplan.js');
const SR = 48000, N = Math.round(ZP.BEATS * ZP.SEK * SR), { SEK, rnd, KICKS } = ZP;
const bus = () => [new Float32Array(N), new Float32Array(N)];
const musik = bus(), melodie = bus(), drums = bus(), klick = bus(), hall = bus();
const hz = n => 43.6535 * 2 ** (n / 12); // 0 = F1
const TAU = Math.PI * 2;
let saat = 1; const rausch = () => { saat = (saat * 16807) % 2147483647; return saat / 1073741823.5 - 1; };

// fn(sekunden, 0..1) -> Wert
function setz(b, beat, dauer, laut, fn, { pan = 0, send = 0 } = {}) {
  const i0 = Math.round(beat * SEK * SR), n = Math.round(dauer * SR);
  const l = laut * Math.cos((pan + 1) * Math.PI / 4) * 1.414, r = laut * Math.sin((pan + 1) * Math.PI / 4) * 1.414;
  for (let i = 0; i < n && i0 + i < N; i++) {
    const v = fn(i / SR, i / n) * Math.min(1, (n - i) / 200);
    b[0][i0 + i] += v * l; b[1][i0 + i] += v * r;
    if (send) { hall[0][i0 + i] += v * l * send; hall[1][i0 + i] += v * r * send; }
  }
}

// ---------- Instrumente ----------
function kick(b, g = 1) { let ph = 0; setz(drums, b, 0.34, 0.8 * g, s => { ph += (46 + 190 * Math.exp(-s * 42)) / SR; return Math.tanh(2.4 * Math.sin(TAU * ph) * Math.exp(-s * 9)) + 0.8 * rausch() * Math.exp(-s * 350); }); }
function clap(b, g = 1) { let lp = 0, hp = 0; setz(drums, b, 0.3, 1.05 * g, s => { const x = rausch(); lp += 0.45 * (x - lp); hp += 0.12 * (lp - hp); const e = s < 0.03 ? Math.exp(-(s % 0.01) * 260) : Math.exp(-(s - 0.03) * 19); return (lp - hp) * e * 1.5; }, { send: 0.25 }); }
function hat(b, g = 1, lang = 0.035, pan = 0.2) { let v = 0; setz(drums, b, lang * 4, 0.42 * g, s => { const x = rausch(), y = x - v; v = x; return y * Math.exp(-s / lang); }, { pan }); }
function glocke(b, n, g = 1, oct = 4, pan = 0) { // die Cowbell: zwei verstimmte Rechtecke
  const f = hz(n + oct * 12); let y1 = 0, y2 = 0;
  setz(melodie, b, 0.42, 0.72 * g, s => {
    const q = (Math.tanh(7 * Math.sin(TAU * f * s)) + 0.75 * Math.tanh(7 * Math.sin(TAU * f * 1.4983 * s)));
    y1 += 0.5 * (q - y1); y2 += 0.07 * (y1 - y2);
    return Math.tanh(1.6 * (y1 - y2)) * (0.75 * Math.exp(-s * 9) + 0.5 * Math.exp(-s * 45));
  }, { send: 0.22, pan });
}
function spieluhr(b, n, g = 1, pan = 0) { const f = hz(n + 48); setz(melodie, b, 2.2, 0.2 * g, s => (Math.sin(TAU * f * s) + 0.35 * Math.sin(TAU * f * 3.01 * s) * Math.exp(-s * 5)) * Math.exp(-s * 2.4) * Math.min(1, s * 300), { send: 0.8, pan }); }
function bass(b, dauer, n, ziel = n) { // verzerrter 808 mit Gleiten
  let ph = 0, lp = 0; const d = dauer * SEK;
  setz(musik, b, d, 0.4, (s, k) => {
    ph += hz(n + (ziel - n) * Math.min(1, Math.max(0, k - 0.5) * 3)) / SR;
    const x = Math.tanh(5 * Math.sin(TAU * ph) + 2.2 * Math.sin(TAU * 2 * ph) + 0.9 * Math.sin(TAU * 5 * ph)); lp += 0.3 * (x - lp);
    return lp * Math.min(1, s * 250) * Math.exp(-s * 0.9);
  });
}
function flaeche(b, dauer, noten, g) { // Säge-Akkord
  noten.forEach((n, i) => [-0.07, 0.06].forEach((v, j) => {
    const f = hz(n + 36 + v); let ph = rnd(i * 3 + j), lp = 0;
    setz(musik, b, dauer * SEK, g, (s, k) => { ph = (ph + f / SR) % 1; lp += (0.05 + 0.16 * Math.exp(-s * 3)) * (ph * 2 - 1 - lp); return lp * Math.min(1, s * 40) * (1 - k * 0.5); }, { pan: j ? 0.7 : -0.7, send: 0.3 });
  }));
}
function boom(b, g = 1) { let ph = 0, lp = 0; setz(drums, b, 3, g, s => { ph += (30 + 70 * Math.exp(-s * 5)) / SR; lp += 0.08 * Math.exp(-s * 2) * (rausch() - lp); return Math.tanh(2 * Math.sin(TAU * ph)) * Math.exp(-s * 1.7) + lp * 2.2 * Math.exp(-s * 2.2); }, { send: 0.5 }); }
function taste(b, i, tief = 1) { let v = 0; const f = (1500 + 900 * rnd(i)) * tief; setz(klick, b, 0.05, 0.3, s => { const x = rausch(); v += 0.5 * (x - v); return v * Math.exp(-s * 260) + 0.5 * Math.sin(TAU * f * s) * Math.exp(-s * 180) + 0.6 * Math.sin(TAU * 170 * tief * s) * Math.exp(-s * 90); }, { pan: (rnd(i + 7) - 0.5) * 0.5, send: 0.12 }); }
function puls(b, g = 1) { setz(klick, b, 0.12, 0.2 * g, s => Math.sin(TAU * 880 * s) * Math.exp(-s * 55), { send: 0.5 }); }
function wisch(b, dauer, g = 0.3) { let lp = 0, z = 0; setz(drums, b, dauer * SEK, g, (s, k) => { const x = rausch(); lp += (0.02 + 0.5 * k * k) * (x - lp); z += 0.02 * (lp - z); return (lp - z) * k * k; }, { send: 0.2 }); }

// ---------- Intro ----------
ZP.zeichen(ZP.INTRO).forEach((z, i) => z.c !== ' ' && taste(z.t, i, z.wer === 'du' ? 1 : 0.72));
for (let b = 0; b < 14; b++) puls(b, b < 6 ? 1 : 0.5);
{ let p1 = 0, p2 = 0, lp = 0; setz(musik, 0, 15.5 * SEK, 0.13, (s, k) => { p1 += hz(0) / SR; p2 += hz(0.06) / SR; const x = Math.tanh(2 * Math.sin(TAU * p1)) + Math.tanh(2 * Math.sin(TAU * p2 * 2)) * 0.5; lp += (0.01 + 0.1 * k ** 3) * (x - lp); return lp * Math.min(1, s) * (0.6 + k); }); }
// Das Motiv kommt erst als Spieluhr, im Drop als Cowbell
[[6, 0], [6.75, 3], [7.5, 0], [8, 7], [8.75, 5], [9.5, 3], [10, 1], [11.5, 0], [12, 3], [12.5, 7], [13, 8]].forEach(([b, n], i) => spieluhr(b, n, 1, i % 2 ? 0.4 : -0.4));
for (let b = 12; b < 15.5; b += b < 14 ? 0.5 : b < 15 ? 0.25 : 0.125) clap(b, 0.12 + 0.5 * ((b - 12) / 3.5) ** 2);
{ let ph = 0; setz(musik, 12.5, 3 * SEK, 0.16, (s, k) => { ph += (120 * 2 ** (k * 3.2)) / SR; return Math.tanh(3 * Math.sin(TAU * ph)) * k * k; }, { send: 0.5 }); }
wisch(12, 3.5, 0.55); wisch(15.7, 0.3, 0.5);

// ---------- Drop ----------
boom(16, 0.8); boom(36, 0.6);
KICKS.forEach(k => k < 48 && kick(k));
for (let b = 16; b < 48; b++) {
  if (b === 34) continue;
  if (b % 2 === 1) clap(b);
  hat(b + 0.5, 1.3, 0.07);
  for (let s = 0; s < 4; s++) hat(b + s / 4, s % 2 ? 0.45 : 0.75, 0.022, s % 2 ? -0.35 : 0.3);
  if (b % 4 === 3) for (let s = 0; s < 6; s++) hat(b + 0.5 + s / 12, 0.5 + s * 0.08, 0.02, -0.4 + s * 0.15);
}
const MOTIV = [[0, 0], [0.5, 0], [0.75, 3], [1.25, 0], [1.75, -2], [2, 0], [2.5, 7], [3, 5], [3.5, 3],
  [4, 0], [4.5, 0], [4.75, 3], [5.25, 0], [5.75, 8], [6, 7], [6.5, 3], [7, 1], [7.5, -2]];
for (let r = 16; r < 48; r += 8) MOTIV.forEach(([b, n], i) => {
  if (r + b >= 47) return;
  glocke(r + b, n, 1, 4, i % 2 ? 0.15 : -0.15);
  if (r + b >= 36) glocke(r + b, n, 0.4, 5, i % 2 ? -0.5 : 0.5);
});
const TIEF = [[0, 1.5, 0], [1.75, 0.75, 0], [2.5, 1.5, 0, 3], [4, 1.5, 0], [5.75, 1.2, -4], [7, 1, -2, 1]];
for (let r = 16; r < 48; r += 8) TIEF.forEach(([b, d, n, z]) => bass(r + b, d, n, z));
[[36, [0, 3, 7, 12]], [38, [-4, 0, 3, 8]], [40, [1, 5, 8, 13]], [42, [0, 3, 7, 12]], [44, [-4, 0, 3, 8]], [46, [-2, 1, 5, 10]]].forEach(([b, n]) => flaeche(b, 1.95, n, 0.12));

// Szenen-Geräusche: genau auf den Schnitten
for (let r = 0; r < 7; r++) setz(klick, 20 + r * 0.5, 0.09, 0.3, s => Math.tanh(4 * Math.sin(TAU * hz(48 + [0, 3, 5, 7, 8, 10, 12][r]) * s)) * Math.exp(-s * 40), { send: 0.3 });
wisch(26.9, 1.1, 0.5); [29, 30, 31].forEach(b => wisch(b - 0.35, 0.35, 0.4));
[32, 33, 34].forEach((b, i) => { let h = 0; setz(klick, b, 0.2, 0.3, s => { if (Math.floor(s * SR) % (14 + i * 9) === 0) h = rausch(); return (h * 0.7 + Math.sign(Math.sin(TAU * 110 * s)) * 0.6) * (s < 0.17); }); });
puls(34.75, 1.4);
[0, 4, 7, 12].forEach((n, i) => setz(klick, 35 + i * 0.06, 0.9, 0.16, s => Math.sin(TAU * hz(n + 51) * s) * Math.exp(-s * 6), { send: 0.7, pan: i * 0.3 - 0.45 }));
[36, 38, 40, 42].forEach(b => wisch(b - 0.4, 0.4, 0.4));
wisch(46.5, 1.5, 0.7); for (let b = 47; b < 48; b += 0.125) clap(b, 0.2 + (b - 47) * 0.6);

// ---------- Outro ----------
boom(48, 1);
ZP.zeichen(ZP.OUTRO(process.argv[3] || '000')).forEach((z, i) => z.c !== ' ' && taste(z.t, i, 0.72));
for (let i = 0; i < 24; i++) taste(56 + 1.6 * (i / 24) ** 0.75, i, 0.6);
[[49, 0], [49.75, 3], [50.5, 0], [51, 7], [51.75, 5], [52.5, 3], [53, 1], [54.5, 0], [55.5, -5]].forEach(([b, n], i) => spieluhr(b, n, 1.1, i % 2 ? 0.4 : -0.4));
[50, 51, 52, 53, 54, 55, 58, 59].forEach(b => puls(b, b > 57 ? 1 : 0.5));

// ---------- Mischung ----------
function nachhall(ein) { // Schroeder: Kammfilter + Allpässe
  return ein.map((x, k) => {
    const y = new Float32Array(N);
    [1557, 1617, 1491, 1422, 1277, 1356].forEach(d0 => {
      const d = d0 * 1.6 + k * 37 | 0, buf = new Float32Array(d); let lp = 0;
      for (let i = 0, p = 0; i < N; i++, p = (p + 1) % d) { const o = buf[p]; lp += 0.55 * (o - lp); buf[p] = x[i] + lp * 0.83; y[i] += o / 6; }
    });
    [556, 441].forEach(d => { const buf = new Float32Array(d); for (let i = 0, p = 0; i < N; i++, p = (p + 1) % d) { const o = buf[p], v = y[i] + o * 0.5; buf[p] = v; y[i] = o - v * 0.5; } });
    return y;
  });
}
const nass = nachhall(hall);
const duck = new Float32Array(N).fill(1); // Musik weicht dem Kick
KICKS.forEach(k => { const i0 = Math.round(k * SEK * SR); for (let i = 0; i < 0.22 * SR && i0 + i < N; i++) duck[i0 + i] = Math.min(duck[i0 + i], 0.2 + 0.8 * (i / (0.22 * SR)) ** 1.3); });
const still = i => { // komplette Stille vor den zwei wichtigsten Schlägen
  const b = i / SR / SEK;
  for (const [a, e] of [[15.5, 16], [34.5, 35]]) if (b >= a && b < e) return Math.max(a === 15.5 && b > 15.7 ? 0.6 : 0, Math.exp(-(b - a) * 40));
  return 1;
};
const aus = [new Float32Array(N), new Float32Array(N)];
let spitze = 0;
for (let k = 0; k < 2; k++) {
  let dc = 0;
  for (let i = 0; i < N; i++) {
    const v = (musik[k][i] * duck[i] + melodie[k][i] * (0.5 + 0.5 * duck[i]) + drums[k][i] + nass[k][i] * 0.6) * still(i) + klick[k][i];
    dc += 0.003 * (v - dc);
    aus[k][i] = Math.tanh((v - dc) * 0.95) * Math.min(1, (N - i) / 4000, i / 200 + 0.01);
    spitze = Math.max(spitze, Math.abs(aus[k][i]));
  }
}
const wav = Buffer.alloc(44 + N * 4);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) wav.writeInt16LE(Math.round(aus[k][i] / spitze * 0.57 * 32767), 44 + i * 4 + k * 2);
fs.writeFileSync(process.argv[2] || 'ton.wav', wav);
