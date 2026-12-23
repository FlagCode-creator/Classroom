/* จัดคิวซีพียู: ตัวคำนวณตารางเวลา และฉากสายพานคิวที่สามบทใช้ร่วมกัน */
import { group, add, many, mat, box, cyl, rbox } from '../kit.js';
import { tile, core, pal, gantt, glide, HUES, css } from './os-kit.js';
import { screen } from './show-kit.js';

/** jobs = [[มาถึง, เวลาทำงาน], …]; alg: fcfs | sjf | srtf | rr; q = ช่วงเวลาต่อรอบ */
export function plan(jobs, alg = 'fcfs', q = 2) {
  const n = jobs.length, left = jobs.map(j => j[1]), seg = [], Q = [], log = [], end = Array(n).fill(0), first = Array(n).fill(-1), seen = Array(n).fill(false); let t = 0, done = 0;
  const come = (T, not = -1) => jobs.map((j, i) => i).filter(i => !seen[i] && jobs[i][0] <= T && i !== not).sort((a, b) => jobs[a][0] - jobs[b][0]).forEach(i => { seen[i] = true; Q.push(i); });
  while (done < n) {
    come(t); if (!Q.length) { t = Math.min(...jobs.filter((_, i) => !seen[i]).map(j => j[0])); continue; }
    if (alg === 'sjf' || alg === 'srtf') Q.sort((a, b) => left[a] - left[b] || jobs[a][0] - jobs[b][0] || a - b);
    const i = Q.shift(); if (first[i] < 0) first[i] = t; let r = left[i]; if (alg === 'rr') r = Math.min(r, q); if (alg === 'srtf') { const nx = jobs.filter((_, k) => !seen[k]).map(j => j[0]); if (nx.length) r = Math.min(r, Math.max(1e-9, Math.min(...nx) - t)); }
    log.push([t, i, [...Q]]); const p = seg.at(-1); if (alg !== 'rr' && p && p[0] === i && p[2] === t) p[2] = t + r; else seg.push([i, t, t + r]); t += r; left[i] -= r; come(t); if (left[i] > 1e-9) Q.push(i); else { end[i] = t; done++; }
  }
  const tat = jobs.map((j, i) => end[i] - j[0]), wait = tat.map((v, i) => v - jobs[i][1]), resp = jobs.map((j, i) => first[i] - j[0]), avg = a => a.reduce((x, y) => x + y, 0) / n;
  return { seg, log, end, tat, wait, resp, total: t, avgWait: avg(wait), avgTat: avg(tat), avgResp: avg(resp), swaps: seg.length - 1 };
}
/** สภาพคิว ณ เวลา t: ใครได้ซีพียู ใครรออยู่ (เรียงตามคิว) ใครเสร็จแล้ว และเหลืองานเท่าใด */
export function at(jobs, P, t) {
  const cur = P.seg.find(s => t >= s[1] && t < s[2])?.[0] ?? -1, left = jobs.map((j, i) => j[1] - P.seg.filter(s => s[0] === i).reduce((a, s) => a + Math.max(0, Math.min(t, s[2]) - s[1]), 0)), L = P.log.filter(l => l[0] <= t + 1e-9).at(-1), Q = L ? L[2].filter(i => i !== cur && left[i] > 1e-9) : [];
  jobs.forEach((j, i) => { if (j[0] <= t && left[i] > 1e-9 && i !== cur && !Q.includes(i)) Q.push(i); });
  return { cur, left, Q, done: jobs.map((_, i) => i).filter(i => left[i] <= 1e-9), late: jobs.map((_, i) => i).filter(i => jobs[i][0] > t) };
}
export const NAMES = ['A', 'B', 'C', 'D', 'E'];
/** ฉาก: ประตูเข้า สายพานคิว ซีพียู ประตูออก; lanes = [{ get(st) → แผน, z, name }] */
export function stage(root, st, { jobs, lanes, scr }) {
  const steel = mat(0xc3cad1, 'steel'), dark = mat(0x2b2f37, 'plastic'), n = jobs(st).length;
  const L = lanes.map((l, k) => {
    const g = group(root, { at: [0, 0, l.z] }), bl = group(g, { part: k ? 'queue2' : 'queue' }); add(bl, rbox(12.6, .5, 2.6, .14), dark, { at: [-2.6, .3, 0] }); add(bl, box(12, .08, 2.2), mat(0x59636f, 'rubber'), { at: [-2.6, .58, 0], hull: false }); many(bl, box(.1, .03, 2), mat(0x8d98a5, 'rubber'), Array.from({ length: 12 }, (_, i) => [-8.2 + i, .63, 0]), { hull: false }); for (const x of [-8.7, 3.5]) add(bl, cyl(.34, 2.5), steel, { at: [x, .36, 0], rot: [1.571, 0, 0] });
    const c = core(g, { at: [6.4, 0, 0], w: 2.6, part: k ? 'cpu2' : 'cpu' }), out = group(g, { at: [11, 0, 0], part: k ? 'out2' : 'out' }); add(out, rbox(3.4, .3, 3, .1), mat(0x35a56b, 'gloss'), { at: [0, .15, 0] }); tile(out, { at: [0, .16, 1.54], w: 1.8, h: .42, d: .05, text: 'เสร็จ', size: .32 }); if (l.name) tile(g, { at: [-2.6, .3, 1.36], w: 5.4, h: .46, d: .06, text: l.name, size: .36 });
    const ps = Array.from({ length: n }, (_, i) => { const p = pal(g, { at: [-13, 0, 0], color: HUES[i], text: NAMES[i], k: .74, part: k ? 'job2' : 'job' }), b = tile(p.g, { at: [0, 3.9, 0], w: 1.7, h: .8, d: .12, size: .56, part: k ? 'left2' : 'left' }); return { p, b }; }); return { ps, c, l };
  });
  const redraw = screen(root, { part: 'screen', px: 84, ...scr, draw: (g, w, h, now = 0) => { const J = jobs(st), P = lanes[st.lane || 0].get(st); gantt(g, w, h, lanes[st.lane || 0].title?.(st) || 'ตารางเวลาซีพียู (วินาที)', J.filter(j => j[0] < 900).map((j, i) => [NAMES[i] + ' ' + j[1], css(HUES[i]), P.seg.filter(s => s[0] === i).map(s => [s[1], Math.min(s[2], now)]).filter(s => s[1] > s[0])]), now, Math.max(...lanes.map(l => l.get(st).total))); } }); let t = 0, a = 1;
  return { update(dt) { t += st.playing ? dt : 0; a += dt; if (a > .1) { a = 0; redraw(st.t); } for (const { ps, c, l } of L) { const J = jobs(st), P = l.get(st), S = at(J, P, st.t); c.heat(S.cur < 0 ? 0 : .7 + .3 * Math.sin(t * 7)); ps.forEach(({ p, b }, i) => { const q = S.Q.indexOf(i), to = i === S.cur ? [6.4, .64, 0] : q >= 0 ? [2.6 - q * 2.2, .62, 0] : S.done.includes(i) ? [11 + (S.done.indexOf(i) % 3 - 1) * 1.05, .3, S.done.indexOf(i) > 2 ? .7 : -.5] : [-11.2 - J[i][0] * .02, 0, -.2 * i]; const mv = Math.abs(p.g.position.x - to[0]) > .1; glide(p.g, to, dt, 6); p.g.visible = !S.late.includes(i); p.g.rotation.y = q >= 0 || S.late.includes(i) ? .5 : 0; p.walk(t + i, mv || i === S.cur ? 1 : 0); p.look(i === S.cur || mv ? 1 : 0); b.g.visible = S.left[i] > .01; b.set(S.left[i] > .99 || S.left[i] < .01 ? Math.ceil(S.left[i] - .001) + ' วิ' : '1 วิ', i === S.cur ? 0xffe08a : 0xffffff); }); } } };
}
/** เดินเวลาแล้ววนใหม่เมื่อจบ */
export const clock = (st, dt, end) => { if (st.playing) { st.t += dt * (st.sp || 1.6); if (st.t > end + 2.5) st.t = 0; } };
