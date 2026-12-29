// node render.js            -> output/claude-edit.mp4
// node render.js 0,400,900  -> nur diese Frames als Standbilder
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ZP = require('./zeitplan.js');
const out = process.env.AUSGABE || path.join(__dirname, 'output');
const DATEIEN = ['zeitplan.js', 'bild.js', 'ton.js', 'render.js'];

(async () => {
  const quelle = DATEIEN.map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
  const zeilen = quelle.split('\n').filter(z => z.trim()).length;
  const bilder = path.join(out, 'frames'); fs.mkdirSync(bilder, { recursive: true });
  const probe = process.argv[2] && process.argv[2].split(',').map(Number);
  const liste = probe || Array.from({ length: ZP.BEATS * ZP.FPB }, (_, i) => i);
  let next = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: 4 }, async () => {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const p = await b.newPage();
    p.on('pageerror', e => { console.error(e); process.exit(1); });
    await p.goto('file://' + path.join(__dirname, 'index.html'));
    await p.evaluate(([q, z]) => start(q, z), [quelle, zeilen]);
    while (next < liste.length) {
      const f = liste[next++];
      const url = await p.evaluate(f => frame(f), f);
      fs.writeFileSync(path.join(bilder, String(f).padStart(5, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
      if (f % 150 === 0) console.log(f, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    await b.close();
  }));
  if (probe) return;
  execFileSync('node', [path.join(__dirname, 'ton.js'), path.join(out, 'ton.wav'), String(zeilen)], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(ZP.FPS), '-i', path.join(bilder, '%05d.jpg'), '-i', path.join(out, 'ton.wav'),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-maxrate', '9M', '-bufsize', '18M', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart',
    path.join(out, 'claude-edit.mp4')], { stdio: 'inherit' });
})();
