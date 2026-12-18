// Builds light preview images for invitations.html (3 frames per design).
// Runs in GitHub Actions whenever invitations.json changes. Only designs whose
// demo URL is new or changed are re-captured; old previews are removed.
import { chromium } from 'playwright';
import fs from 'fs';
import sharp from 'sharp';
const GEN = 3;                               // bump to re-capture every design

const OUT = 'inv-previews';
const slug = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const demo = u => u + (u.includes('?') ? '&' : '?') + 'demo&autoplay&mute';
const SHOTS = [3000, 6000, 9000, 12000, 15000, 18000];   // ms after load; best 3 are kept
const KEEP = 3;

fs.mkdirSync(OUT, { recursive: true });
const data = JSON.parse(fs.readFileSync('invitations.json', 'utf8'));
let idx = {}; try { idx = JSON.parse(fs.readFileSync(`${OUT}/index.json`, 'utf8')); } catch (e) {}
const want = data.designs.filter(d => d && d.name && d.url && !d.hidden);
const force = process.env.FORCE === '1';

const browser = await chromium.launch();
const next = {};
for (const d of want) {
  const s = slug(d.name);
  if (!force && idx[s] && idx[s].url === d.url && idx[s].gen === GEN && fs.existsSync(`${OUT}/${s}-1.jpg`)) { next[s] = idx[s]; continue; }
  const ctx = await browser.newContext({ viewport: { width: 375, height: 750 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  try {
    await pg.goto(demo(d.url), { waitUntil: 'load', timeout: 45000 });
    let t0 = 0; const shots = [];
    for (const t of SHOTS) {
      await pg.waitForTimeout(t - t0); t0 = t;
      const buf = await pg.screenshot({ type: 'jpeg', quality: 72 });
      const st = await sharp(buf).stats();          // entropy = how much is on screen (blank intro/fade ≈ low)
      shots.push({ t, buf, score: st.entropy });
    }
    // drop near-duplicates of an already-picked frame, then keep the richest frames
    const picked = [];
    for (const f of [...shots].sort((a, b) => b.score - a.score)) {
      if (picked.length >= KEEP) break;
      const near = picked.some(p => Math.abs(p.score - f.score) < 0.02 || (Math.abs(p.t - f.t) <= 3000 && Math.abs(p.score - f.score) < 0.08));
      if (!near) picked.push(f);
    }
    const best = picked[0];
    const rest = picked.slice(1).sort((a, b) => a.t - b.t);
    const order = [best, ...rest];
    for (let f of fs.readdirSync(OUT)) if (f.startsWith(s + '-') && /^\d+\.jpg$/.test(f.slice(s.length + 1))) fs.unlinkSync(`${OUT}/${f}`);
    order.forEach((f, k) => fs.writeFileSync(`${OUT}/${s}-${k + 1}.jpg`, f.buf));
    const n = order.length;
    next[s] = { url: d.url, n, gen: GEN, v: Date.now().toString(36) };
    console.log('picked', s, order.map(f => `${f.t / 1000}s=${f.score.toFixed(2)}`).join(' '), '| all', shots.map(f => f.score.toFixed(2)).join(' '));
    console.log('captured', s);
  } catch (e) { console.log('FAILED', s, e.message); if (idx[s]) next[s] = idx[s]; }
  await ctx.close();
}
await browser.close();
for (const f of fs.readdirSync(OUT)) {               // clean previews of removed designs
  const m = f.match(/^(.*)-\d+\.jpg$/); if (m && !next[m[1]]) fs.unlinkSync(`${OUT}/${f}`);
}
fs.writeFileSync(`${OUT}/index.json`, JSON.stringify(next, null, 1));
console.log('previews:', Object.keys(next).length);
