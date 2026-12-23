// Open every link in docs/links.js once and report the ones that no longer work.  Run: node build/check_links.mjs [--titles]
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const site = new URL('../docs/', import.meta.url);
const window = {};
vm.runInNewContext(readFileSync(new URL('links.js', site), 'utf8'), { window });

const jobs = new Map();
const add = (where, [name, by, url]) => { if (!jobs.has(url)) jobs.set(url, { url, name, by, where }); };
for (const [code, units] of Object.entries(window.LINKS)) for (const [u, list] of Object.entries(units)) list.forEach((l) => add(`${code} หน่วย ${u}`, l));
for (const [group, list] of window.SITES) list.forEach((l) => add(group, l));

const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36', 'Accept-Language': 'th,en' };
async function check({ url }) {
  if (!url.startsWith('http')) {                       // a lesson in ห้องช่าง 3 มิติ
    const [, trade, id] = url.match(/^chang\/(\w+)\/#([\w-]+)$/) || [];
    return trade && existsSync(new URL(`chang/lessons/${trade}-${id}.js`, site)) ? 'ok' : 'ไม่มีบทนี้';
  }
  const id = url.match(/youtube\.com\/watch\?v=([\w-]+)/)?.[1];
  // oEmbed answers 404 for removed videos and 401/403 for private ones; the watch page always answers 200.
  const target = id ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}` : url;
  try {
    const r = await fetch(target, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!r.ok) return `HTTP ${r.status}`;
    if (!id) return 'ok';
    const v = await r.json();
    return `ok ${v.title} | ${v.author_name}`;
  } catch (e) { return e.cause?.code || e.name; }
}

const queue = [...jobs.values()];
let bad = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let j; (j = queue.shift());) {
    const r = await check(j);
    if (!r.startsWith('ok')) { bad++; console.log(`เสีย  ${r}  ${j.where}  ${j.name}  ${j.url}`); }
    else if (process.argv.includes('--titles') && r.length > 2) console.log(`${j.where} | ${j.name} (${j.by}) => ${r.slice(3)}`);
  }
}));
console.log(`ตรวจ ${jobs.size} ลิงก์ ใช้ไม่ได้ ${bad}`);
process.exitCode = bad ? 1 : 0;
