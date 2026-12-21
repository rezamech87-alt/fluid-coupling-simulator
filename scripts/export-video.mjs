#!/usr/bin/env node
/**
 * Deterministic cinematic video export (local, no cloud services).
 * Playwright drives the app frame-by-frame with a fixed time step (window.__capture), screenshots
 * every frame and pipes JPEGs into FFmpeg (ffmpeg-static) → MP4 (H.264, yuv420p).
 *
 *   npm run export:video                                   # 1920×1080, 30 fps, 82 s, no UI
 *   npm run export:video -- --preset 4k --fps 60           # 3840×2160 (rendered at 2× device scale)
 *   npm run export:video -- --preset portrait --ui         # 1080×1920 with HUD/captions overlay
 *   npm run export:video -- --duration 60 --lang de --hw   # shorter cut, German captions, VideoToolbox
 *   npm run export:video -- --type FVD                     # coupling type: FAD (default), FVD or FND
 *   npm run export:video -- --seconds 5                    # render only the first 5 s (quick test)
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { startServer, launchBrowser, gpuInfo, ROOT } from './lib/server.mjs';

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : def; };
const flag = (name) => argv.includes(`--${name}`);

const PRESETS = {
  fhd: { width: 1920, height: 1080, scale: 1 },
  '4k': { width: 1920, height: 1080, scale: 2 }, // 3840×2160 output, UI laid out at 1080p
  portrait: { width: 1080, height: 1920, scale: 1 },
};
const presetName = opt('preset', 'fhd');
const preset = PRESETS[presetName];
if (!preset) { console.error(`Unknown preset "${presetName}" (fhd | 4k | portrait)`); process.exit(1); }
const fps = Number(opt('fps', 30));
const duration = Number(opt('duration', 82));
const maxSeconds = Number(opt('seconds', Infinity));
const withUi = flag('ui');
const lang = opt('lang', 'en');
const type = opt('type', 'FAD').toUpperCase();
if (!['FAD', 'FVD', 'FND'].includes(type)) { console.error(`Unknown type "${type}" (FAD | FVD | FND)`); process.exit(1); }
const hw = flag('hw');
const outW = preset.width * preset.scale, outH = preset.height * preset.scale;
const out = path.resolve(ROOT, opt('out', `exports/fluid-coupling-${type}-${presetName}-${fps}fps${withUi ? '-ui' : ''}-${lang}.mp4`));

await fs.mkdir(path.dirname(out), { recursive: true });
console.log(`Export ${outW}×${outH} @ ${fps} fps, ${duration} s, UI ${withUi ? 'on' : 'off'}, lang ${lang} → ${path.relative(ROOT, out)}`);

const { server, url } = await startServer();
const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: preset.width, height: preset.height }, deviceScaleFactor: preset.scale });
page.on('pageerror', (e) => console.error('[page]', e));

const encoder = hw
  ? ['-c:v', 'h264_videotoolbox', '-b:v', outW > 2000 ? '45M' : '16M', '-profile:v', 'high']
  : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high'];
const ff = spawn(ffmpegPath,
  ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-vf', `scale=${outW}:${outH}:flags=lanczos`, ...encoder, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const ffDone = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))));
const write = (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res)));

try {
  await page.goto(`${url}?capture&lang=${lang}&type=${type}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__captureReady, null, { timeout: 60000 });
  console.log(`GPU: ${await gpuInfo(page)}`);
  await page.evaluate((o) => window.__capture.setup(o), { ui: withUi, duration, lang });

  const t0 = Date.now();
  let n = 0;
  for (;;) {
    const r = await page.evaluate((f) => window.__capture.frame(f), fps);
    const jpg = await page.screenshot({ type: 'jpeg', quality: 92, animations: 'disabled', caret: 'hide' });
    await write(jpg);
    n++;
    if (n % fps === 0) {
      const el = (Date.now() - t0) / 1000;
      process.stdout.write(`\r  frame ${n}  t=${r.t.toFixed(1)} s / ${duration} s  (${(n / el).toFixed(1)} frames/s)   `);
    }
    if (r.done || r.t >= maxSeconds) break;
  }
  ff.stdin.end();
  await ffDone;
  const st = await fs.stat(out);
  console.log(`\nWrote ${out}  (${n} frames, ${(n / fps).toFixed(1)} s, ${(st.size / 1e6).toFixed(1)} MB)`);
} catch (e) {
  console.error(e);
  ff.stdin.destroy();
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
