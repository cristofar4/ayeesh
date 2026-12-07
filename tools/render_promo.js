#!/usr/bin/env node
/*
 * Renders promo/index.html into a vertical 1080x1920 MP4.
 *
 * The composition is deterministic: window.renderAt(t) draws the exact frame
 * for time t, so every frame is captured in order and piped into ffmpeg.
 *
 *   python3 -m http.server 8765 --bind 127.0.0.1   (from the repo root)
 *   node tools/render_promo.js [baseUrl]
 *
 * Needs: playwright (with Chromium), ffmpeg with libx264, and
 * promo/build/mix.wav from tools/build_promo_audio.py.
 */
const { chromium } = require('playwright');
const { spawn, spawnSync, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASE = process.argv[2] || 'http://127.0.0.1:8765';
const MIX = path.join(ROOT, 'promo/build/mix.wav');
const MASTER = path.join(ROOT, 'promo/build/master.wav');
const OUT = path.join(ROOT, 'assets/media/ayesh-promo.mp4');
const POSTER = path.join(ROOT, 'assets/media/promo-poster.jpg');
const PREVIEW_AUDIO = path.join(ROOT, 'promo/audio.m4a');
const POSTER_AT = 28.8;

function ff(args) { execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error'].concat(args), { stdio: 'inherit' }); }

function master() {
  // Two-pass loudness normalisation to -14 LUFS / -1 dBTP (social platforms' target).
  const err = spawnSync('ffmpeg', ['-hide_banner', '-i', MIX, '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const m = JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1));
  const af = 'loudnorm=I=-14:TP=-1.0:LRA=11:measured_I=' + m.input_i + ':measured_TP=' + m.input_tp +
    ':measured_LRA=' + m.input_lra + ':measured_thresh=' + m.input_thresh + ':offset=' + m.target_offset + ':linear=true,aresample=48000';
  ff(['-i', MIX, '-af', af, '-ar', '48000', MASTER]);
  ff(['-i', MASTER, '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', PREVIEW_AUDIO]);
}

(async () => {
  if (!fs.existsSync(MIX)) throw new Error('Missing ' + MIX + ': run tools/build_promo_audio.py first');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  console.log('Mastering audio…');
  master();

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('pageerror:', e.message));
  await page.goto(BASE + '/promo/index.html?render=1');
  await page.waitForFunction(() => window.promoReady === true, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const { duration, fps } = await page.evaluate(() => window.PROMO);
  const frames = Math.round(duration * fps);
  console.log('Rendering ' + frames + ' frames at ' + fps + ' fps…');

  const enc = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-i', MASTER,
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-r', String(fps), '-g', String(fps * 2),
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => enc.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exited ' + c))));

  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    await page.evaluate(t => window.renderAt(t), i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!enc.stdin.write(buf)) await new Promise(r => enc.stdin.once('drain', r));
    if (i % 60 === 0) process.stdout.write('  frame ' + i + '/' + frames + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + 's)\n');
  }
  enc.stdin.end();

  await page.evaluate(t => window.renderAt(t), POSTER_AT);
  await page.screenshot({ path: POSTER, type: 'jpeg', quality: 86 });
  await browser.close();
  await done;
  console.log('Wrote ' + path.relative(ROOT, OUT) + ', ' + path.relative(ROOT, POSTER) + ', ' + path.relative(ROOT, PREVIEW_AUDIO));
})().catch(e => { console.error(e); process.exit(1); });
