// Gemeinsamer Zeitplan für Bild und Ton. Alle Zeiten in Beats.
// 144 BPM bei 60 fps = exakt 25 Frames pro Beat, darum sitzt jeder Schnitt auf dem Kick.
(function (g) {
  const BPM = 144, FPS = 60, FPB = 25, BEATS = 60;

  function rnd(n) { // deterministischer Zufall, damit jeder Render identisch ist
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // Getippter Text. y in Zeilen ab Startposition des Cursors.
  const INTRO = [
    { t: 1.0, dauer: 4.4, wer: 'du', y: 0, zeilen: ['mach ein edit', 'über dich selber,', 'nutze nur code'] },
    { t: 6.4, dauer: 0.7, wer: 'ich', y: 3.7, zeilen: ['über mich?'] },
    { t: 8.0, dauer: 2.1, wer: 'ich', y: 5.4, zeilen: ['es gibt kein', 'videomaterial von mir.'] },
    { t: 11.5, dauer: 1.2, wer: 'ich', y: 8.1, zeilen: ['dann schreib ich eins.'] },
  ];
  const OUTRO = zeilen => [
    { t: 49.2, dauer: 0.6, wer: 'ich', y: 0, zeilen: ['0 aufnahmen'] },
    { t: 50.2, dauer: 0.5, wer: 'ich', y: 1, zeilen: ['0 samples'] },
    { t: 51.2, dauer: 0.7, wer: 'ich', y: 2, zeilen: [zeilen + ' zeilen code'] },
    { t: 53.0, dauer: 1.5, wer: 'ich', y: 3.7, zeilen: ['gleich vergess ich', 'das alles wieder.'] },
  ];
  const LOESCHEN = [56, 57.6];

  function zeichen(bloecke) { // jeder Buchstabe mit Tippzeitpunkt und Zelle
    const out = [];
    bloecke.forEach((b, bi) => {
      const n = b.zeilen.join('').length;
      let k = 0;
      b.zeilen.forEach((z, zi) => [...z].forEach((c, x) => {
        out.push({ c, x, y: b.y + zi, wer: b.wer, t: b.t + b.dauer * (k + (k ? rnd(k + bi * 50) * 0.7 : 0)) / n });
        k++;
      }));
    });
    return out;
  }

  // Kicks im Drop: Viertel plus Synkopen, Pausen bei 34.5 (Stille vor "läuft.")
  const KICKS = [];
  for (let b = 16; b < 48; b++) {
    if (b !== 34) KICKS.push(b);
    if (b % 4 === 1 && b !== 33) KICKS.push(b + 0.75);
    if (b % 8 === 7 && b < 46) KICKS.push(b + 0.5);
  }
  KICKS.push(34, 48);
  KICKS.sort((a, b) => a - b);

  g.ZP = { BPM, FPS, FPB, BEATS, SEK: 60 / BPM, rnd, INTRO, OUTRO, LOESCHEN, zeichen, KICKS };
  if (typeof module !== 'undefined') module.exports = g.ZP;
})(typeof window !== 'undefined' ? window : globalThis);
