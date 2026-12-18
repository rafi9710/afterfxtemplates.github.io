// Builds light preview images for invitations.html (3 frames per design).
// Runs in GitHub Actions whenever invitations.json changes. Only designs whose
// demo URL is new or changed are re-captured; old previews are removed.
import { chromium } from 'playwright';
import fs from 'fs';

const OUT = 'inv-previews';
const slug = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const demo = u => u + (u.includes('?') ? '&' : '?') + 'demo&autoplay&mute';
const SHOTS = [4500, 9500, 14500];           // ms after load — same auto-run the old live previews showed

fs.mkdirSync(OUT, { recursive: true });
const data = JSON.parse(fs.readFileSync('invitations.json', 'utf8'));
let idx = {}; try { idx = JSON.parse(fs.readFileSync(`${OUT}/index.json`, 'utf8')); } catch (e) {}
const want = data.designs.filter(d => d && d.name && d.url && !d.hidden);
const force = process.env.FORCE === '1';

const browser = await chromium.launch();
const next = {};
for (const d of want) {
  const s = slug(d.name);
  if (!force && idx[s] && idx[s].url === d.url && fs.existsSync(`${OUT}/${s}-1.jpg`)) { next[s] = idx[s]; continue; }
  const ctx = await browser.newContext({ viewport: { width: 375, height: 750 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  try {
    await pg.goto(demo(d.url), { waitUntil: 'load', timeout: 45000 });
    let t0 = 0, n = 0;
    for (const t of SHOTS) {
      await pg.waitForTimeout(t - t0); t0 = t;
      await pg.screenshot({ path: `${OUT}/${s}-${++n}.jpg`, type: 'jpeg', quality: 72 });
    }
    next[s] = { url: d.url, n, v: Date.now().toString(36) };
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
