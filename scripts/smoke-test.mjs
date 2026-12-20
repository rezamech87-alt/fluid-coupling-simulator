#!/usr/bin/env node
/**
 * Smoke test: formulas + operating model (Node), then the app in headless Chromium:
 * every mode, every scenario, language switch, no page errors; screenshots → ./screenshots.
 *
 *   npm run test:smoke
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createPhysics, rpm2rad } from '../src/sim/physics.js';
import { TN } from '../src/data/fludexData.js';
import { startServer, launchBrowser, ROOT } from './lib/server.mjs';

let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`); if (!cond) fails++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// ───────────── 1. formulas / model ─────────────
console.log('Operating model');
ok(near(rpm2rad(1500), (2 * Math.PI * 1500) / 60, 1e-9), 'ω = 2π·n/60');
const p = createPhysics();
let r = p.readout();
ok(r.slip === 0 && r.eff === null && r.Pin === 0, 'standstill: slip 0, efficiency undefined (no division by zero)');
p.start();
while (p.st.t < 30) p.advance(0.02);
r = p.readout();
ok(near(r.slip, 100 * (r.n1 - r.n2) / r.n1, 1e-9), `slip = 100·(n1−n2)/n1 (${r.slip.toFixed(2)} %)`);
ok(r.slip > 1.5 && r.slip < 3, 'rated load, FG 80 %: slip ≈ 2 % (calibration)');
ok(near(r.Tout, TN, 0.03 * TN), `output torque ≈ T_N (${r.Tout.toFixed(0)} N·m)`);
ok(near(r.Pin, (r.Tin * r.n1) / 9550, 1e-9), 'P = T·n/9550');
ok(near(r.Ploss, r.Pin - r.Pout, 1e-9), 'P_loss = P_in − P_out');
ok(near(r.eff, (100 * r.Pout) / r.Pin, 1e-9) && near(r.eff, r.effIdeal, 0.6), `η = P_out/P_in ≈ n2/n1 (${r.eff.toFixed(2)} %)`);
const s1 = r.slip;
p.st.fillSet = 0.6; p.st.fill = 0.6;
while (p.st.t < 60) p.advance(0.02);
ok(p.readout().slip > s1, 'lower filling → higher slip');
p.st.fillSet = 0.8; p.st.fill = 0.8; p.st.blocked = true; p.st.thermalScale = 6;
while (p.st.t < 100 && !p.st.plugMelted) p.advance(0.02);
ok(p.st.plugMelted && p.readout().temp >= 139, `blocked output without monitoring → fusible plug releases (${p.readout().temp.toFixed(0)} °C)`);

// ───────────── 2. app in the browser ─────────────
console.log('Application');
const outDir = path.join(ROOT, 'screenshots');
await fs.mkdir(outDir, { recursive: true });
const { server, url } = await startServer();
const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
try {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__app, null, { timeout: 60000 });
  const run = (frames) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__app.step(1 / 60); }, frames);
  await page.evaluate(() => document.getElementById('loading')?.remove());
  await page.evaluate(() => window.__app.scenarios.run('C'));
  for (const m of ['external', 'cutaway', 'transparent', 'exploded', 'flow', 'drivetrain']) {
    await page.click(`#modebar button[data-mode="${m}"]`);
    await run(150);
    const st = await page.evaluate(() => ({ mode: window.__app.view.st.mode }));
    ok(st.mode === m, `mode ${m}`);
    await page.screenshot({ path: path.join(outDir, `mode-${m}.png`) });
  }
  for (const s of 'ABCDEFG') {
    await page.click(`.scen-btn[data-s="${s}"]`);
    await run(240);
    const rr = await page.evaluate(() => window.__app.physics.readout());
    ok(Number.isFinite(rr.n1) && Number.isFinite(rr.temp), `scenario ${s}: n1 ${rr.n1.toFixed(0)} rpm, n2 ${rr.n2.toFixed(0)} rpm, ${rr.temp.toFixed(0)} °C`);
  }
  await page.screenshot({ path: path.join(outDir, 'scenario-G.png') });
  await page.click('#langSeg button[data-lang="de"]');
  await run(5);
  ok((await page.textContent('#bStart')).includes('Motor'), 'German UI');
  await page.screenshot({ path: path.join(outDir, 'lang-de.png') });
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
} finally {
  await browser.close();
  await server.close();
}
console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
process.exitCode = fails ? 1 : 0;
