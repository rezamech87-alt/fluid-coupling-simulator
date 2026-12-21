#!/usr/bin/env node
/**
 * Smoke test: formulas + operating model (Node), then the app in headless Chromium:
 * every mode, every scenario, the types FAD/FVD/FND, language switch, no page errors; screenshots → ./screenshots.
 *
 *   npm run test:smoke
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createPhysics, compareStartups, torqueAtSlip, rpm2rad } from '../src/sim/physics.js';
import { TN, COUPLING_TYPES, TYPE_IDS } from '../src/data/fludexData.js';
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
p.st.fillSet = 0.7; p.st.fill = 0.7;
while (p.st.t < 60) p.advance(0.02);
ok(p.readout().slip > s1, 'lower filling → higher slip');
p.st.fillSet = 0.8; p.st.fill = 0.8; p.st.blocked = true; p.st.thermalScale = 6;
while (p.st.t < 100 && !p.st.plugMelted) p.advance(0.02);
ok(p.st.plugMelted && p.readout().temp >= 139, `blocked output without monitoring → fusible plug releases (${p.readout().temp.toFixed(0)} °C)`);

console.log('Coupling types');
for (const [fg, ref] of [[0.75, 0.78], [0.7, 0.57], [0.65, 0.46], [0.6, 0.31], [0.55, 0.19]]) {
  const f = torqueAtSlip(1480, 1, fg) / torqueAtSlip(1480, 1, 0.8);
  ok(near(f, ref, 0.07), `stall torque at FG ${Math.round(fg * 100)} %: ${f.toFixed(2)} of FG 80 % (catalogue p. 13/8: ${ref})`);
}
const starts = compareStartups({ loadPct: 85, J2: 45, fill: 0.8, nSet: 1480 });
ok(starts.FAD.tEnd < starts.FVD.tEnd && starts.FVD.tEnd < starts.FND.tEnd, `run-up time FAD < FVD < FND (${TYPE_IDS.map((id) => starts[id].tEnd?.toFixed(0)).join(' / ')} s)`);
for (const id of TYPE_IDS) {
  const q = createPhysics(id), delay = COUPLING_TYPES[id].sim.delayShare > 0;
  Object.assign(q.st, { blocked: true, monitoring: false });
  ok(near(q.readout().fill + q.readout().fillDelay, 0.8, 1e-9), `${id}: working chamber + delay chamber = filling`);
  q.start();
  while (q.st.t < 3) q.advance(0.02);
  const early = q.readout().Tout;
  while (q.st.t < 25) q.advance(0.02);
  const late = q.readout().Tout;
  const start = Number(COUPLING_TYPES[id].startFactor);
  if (delay) ok(late > 1.2 * early, `${id}: torque rises although the output is blocked (${(early / TN).toFixed(2)} → ${(late / TN).toFixed(2)} × T_N)`);
  else ok(near(late, early, 0.08 * early), `${id}: constant starting torque (${(early / TN).toFixed(2)} × T_N)`);
  ok(early / TN > start - 0.4 && early / TN < start + 0.4, `${id}: starting torque near the catalogue factor ${start}`);
  const b = createPhysics(id);
  Object.assign(b.st, { loadPct: 85, J2: 45 });
  b.start();
  let stall = 0;
  while (b.st.t < 60) { b.advance(0.02); stall = Math.max(stall, b.st.stallTime); }
  ok(stall < 4 && !b.st.tripped && b.readout().n2 > 1400, `${id}: normal start gives no stall alarm`);
  const u = createPhysics(id);
  u.start();
  while (u.st.t < 90) u.advance(0.02);
  ok(near(u.readout().slip, 2.0, 0.3) && u.readout().fillDelay < 0.005, `${id}: rated load, delay chamber empty, slip ${u.readout().slip.toFixed(2)} %`);
}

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
  // all frames are computed; only the first and the last two are drawn, which keeps the test short without a GPU
  const run = (frames) => page.evaluate((n) => {
    const { stage, step } = window.__app, draw = stage.render;
    for (let i = 0; i < n; i++) { stage.render = i === 0 || i >= n - 2 ? draw : () => {}; step(1 / 60); }
    stage.render = draw;
  }, frames);
  await page.evaluate(() => window.__app.stage.renderer.setAnimationLoop(null));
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
  for (const id of ['FVD', 'FND', 'FAD']) {
    await page.click(`#typePlate [data-type="${id}"]`);
    await page.click('.scen-btn[data-s="B"]');
    await run(180);
    const st = await page.evaluate(() => {
      const { physics, coupling, ui } = window.__app;
      ui.select('housing');
      const card = !document.getElementById('infoCard').hidden;
      ui.select(null);
      return { type: physics.st.type, model: coupling.type.id, delay: !document.getElementById('mDelay').hidden, card, r: physics.readout() };
    });
    ok(st.type === id && st.model === id && st.card && st.delay === (id !== 'FAD'), `type ${id}: model, physics, part details; ${(st.r.fillDelay * 100).toFixed(0)} % in the delay chamber`);
    await page.screenshot({ path: path.join(outDir, `type-${id}.png`) });
  }
  for (const c of await page.$$eval('#chartSel option', (o) => o.map((e) => e.value))) {
    await page.selectOption('#chartSel', c);
    await run(3);
    ok(await page.evaluate(() => { const v = document.getElementById('chart'); return v.getContext('2d').getImageData(0, 0, v.width, v.height).data.some((x) => x); }), `chart ${c}`);
  }
  await page.click('#btnPanel');
  ok(await page.isVisible('#panel'), 'settings open');
  await page.keyboard.press('Escape');
  ok(await page.isHidden('#panel'), 'settings close with Esc');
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
