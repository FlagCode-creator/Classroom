import { group, add, mat, box, rbox, glow } from '../kit.js';
import { tile, pal, cells, HUES } from './os-kit.js';
import { screen, bars } from './show-kit.js';

export const REF = { mix: { name: 'ทั่วไป', r: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3] }, belady: { name: 'กรอบเพิ่มแต่พลาดมากขึ้น', r: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] }, loop: { name: 'วนซ้ำ', r: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4] } };
export const ALG = { fifo: 'เข้าก่อนออกก่อน', lru: 'ไม่ได้ใช้นานสุด', opt: 'ดีที่สุดในทางทฤษฎี' };
/** จำลองทุกจังหวะ: คืน [{ f: กรอบ, hit, slot, out }] */
export function play(r, n, alg) {
  const f = Array(n).fill(null), born = Array(n).fill(0), used = Array(n).fill(0), log = [];
  r.forEach((p, t) => { let s = f.indexOf(p), out = null; const hit = s >= 0; if (!hit) { s = f.indexOf(null); if (s < 0) { const next = q => { const k = r.indexOf(q, t + 1); return k < 0 ? 1e9 : k; }, sc = f.map((q, i) => alg === 'fifo' ? born[i] : alg === 'lru' ? used[i] : -next(q)); s = sc.indexOf(Math.min(...sc)); out = f[s]; } f[s] = p; born[s] = t; } used[s] = t; log.push({ f: [...f], hit, slot: s, out, born: [...born], used: [...used] }); });
  return log;
}
export const faults = (r, n, alg) => play(r, n, alg).filter(l => !l.hit).length;

function build(root, st) {
  const steel = mat(0xc3cad1, 'steel'), wood = mat(0x8a6a4a, 'wood'), C = [0xb0b7bf, HUES[0], HUES[1], HUES[2], HUES[3], HUES[4], HUES[5], HUES[6]];
  // รางลำดับหน้าที่ขอ และตารางย้อนหลัง
  const rl = group(root, { at: [-2.4, 0, 0], part: 'ref' }); add(rl, box(17.4, .24, 1.7, .04), wood, { at: [0, 6.2, -2] }); for (const x of [-8.4, 8.4]) add(rl, box(.24, 6.2, .24), steel, { at: [x, 3.1, -2.5] }); const rf = cells(root, 12, { at: [-2.4, 7, -1.9], w: 1.24, h: 1.24, d: .5, gap: .18, part: 'ref', size: .72 });
  add(root, box(17.4, 5.7, .2, .05), mat(0x2b3a4a, 'plastic'), { at: [-2.4, 3.2, -2.3], part: 'history' }); const hs = [0, 1, 2, 3].map(j => cells(root, 12, { at: [-2.4, 5.2 - j * 1.3, -2.05], w: 1.24, h: 1.06, d: .2, gap: .18, part: 'history', size: .5 }));
  // กรอบจริงวางหน้าเวที
  const fr = [0, 1, 2, 3].map(i => { const g = group(root, { at: [-7.4 + i * 3.2, 0, 3], part: 'frame' }); add(g, rbox(2.6, .4, 2.4, .08), mat(0x14503c, 'gloss'), { at: [0, .2, 0] }); for (const x of [-1.1, 1.1]) add(g, box(.12, .6, 2), steel, { at: [x, .6, 0] }); tile(g, { at: [0, .2, 1.24], w: 1.8, h: .36, d: .05, text: 'กรอบ ' + (i + 1), size: .28 }); const c = tile(g, { at: [0, 1, 0], w: 1.9, h: 1.9, d: .8, lie: 1, size: .9, part: 'frame' }), a = tile(g, { at: [0, 2.3, -.9], w: 2.6, h: .7, d: .08, size: .32, part: 'age' }); return { g, c, a }; });
  const dk = group(root, { at: [8.6, 0, 2.6], part: 'disk' }); add(dk, rbox(3.8, .7, 3, .12), mat(0x3a4656, 'brushed'), { at: [0, .35, 0] }); tile(dk, { at: [0, .74, 0], w: 2.6, h: 1.4, d: .06, lie: 1, text: 'SSD', size: .7 }); const out = tile(root, { w: 1.7, h: 1.7, d: .7, lie: 1, size: .8, part: 'victim' }), inn = tile(root, { w: 1.7, h: 1.7, d: .7, lie: 1, size: .8, part: 'incoming' }), k1 = pal(root, { at: [5.4, 0, 3.6], color: HUES[3], text: 'ระบบ', k: .85, part: 'kernel' });
  const scr = screen(root, { at: [10.2, 6, -1.6], rot: [0, -.25, 0], w: 6.6, h: 4.6, px: 104, leg: 3.4, part: 'screen', draw: (g, w, h, s = st) => bars(g, w, h, 'จำนวนครั้งที่พลาด', Object.entries(ALG).map(([k, n]) => { const v = faults(REF[s.ref].r, +s.n, k); return [n, v / 12, k === s.alg ? '#ffb05a' : '#6fa8d8', v + ' ครั้ง']; })) }), gl = glow(0xff4a1f); root.add(gl); let key = '', t = 0;
  return { update(dt) { t += st.playing ? dt : 0; const r = REF[st.ref].r, n = +st.n, L = play(r, n, st.alg), i = Math.min(11, Math.floor(st.t)), u = st.t >= 12 ? 1 : st.t - i, l = L[i], k = [st.ref, n, st.alg, i, u > .45].join(); if (k !== key) { key = k; scr(st); r.forEach((p, j) => rf(j, p, j === i ? 0xffc48a : j < i ? 0xd5dade : 0xffffff)); hs.forEach((h, j) => { h.g.visible = j < n; for (let q = 0; q < 12; q++) { const v = q <= i ? L[q].f[j] : null, nw = q <= i && !L[q].hit && L[q].slot === j; h(q, v ?? '', q > i ? 0x3c4d5e : nw ? 0xff9a6a : 0xe8edf1); } }); fr.forEach((f, j) => { f.g.visible = j < n; if (j >= n) return; const pre = i ? L[i - 1].f[j] : null, now = u > .45 || l.hit || l.slot !== j ? l.f[j] : null, v = now ?? (u > .45 ? pre : null); f.c.g.visible = v !== null; f.c.set(v ?? '', l.slot === j && l.hit ? 0xb8f0c8 : C[(v ?? 0) % 8], v ? '#1b2233' : '#1b2233'); f.a.g.visible = v !== null; f.a.set(st.alg === 'fifo' ? `เข้ามาแล้ว ${i - l.born[j]}` : st.alg === 'lru' ? `ใช้ล่าสุด ${i - l.used[j]} ก่อน` : (() => { const z = r.indexOf(v, i + 1); return z < 0 ? 'ไม่ใช้อีกเลย' : `จะใช้อีกใน ${z - i}`; })(), 0xffffff); }); } const fx = -7.4 + l.slot * 3.2, mv = (o, a, b, f) => { const e = Math.max(0, Math.min(1, f)); o.g.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(e * Math.PI) * 2.4, a[2] + (b[2] - a[2]) * e); }; out.g.visible = !l.hit && l.out !== null && u < .5; inn.g.visible = !l.hit && u < .46; if (out.g.visible) { mv(out, [fx, 1, 3], [8.6, 1.4, 2.6], u / .42); out.set(l.out, C[l.out % 8]); } if (inn.g.visible) { mv(inn, [8.6, 1.4, 1.6], [fx, 1.1, 3], (u - .08) / .36); inn.set(r[i], C[r[i] % 8]); } gl.visible = !l.hit && u < .8; gl.position.set(fx, 1.6, 3); gl.scale.setScalar(3.4); k1.walk(t, l.hit ? 0 : 1); k1.look(l.hit ? 0 : 1); } };
}

const N = { ref: 'mix', alg: 'fifo', n: 3, t: 0 };
export default {
  id: 'replace', title: 'เลือกหน้าที่จะสลับออก', en: 'Page replacement',
  view: { from: [-1, 13, 29], at: [.8, 3.6, 0], size: [27, 15.6] },
  state: { ...N, t: 4 }, build,
  tick(st, dt) { if (st.playing) { st.t = +st.t + dt / 2.2; if (st.t > 13.4) st.t = 0; } },
  live: st => { const r = REF[st.ref].r, i = Math.min(11, Math.floor(st.t)), l = play(r, +st.n, st.alg)[i]; return `<b>ขอหน้า ${r[i]} ${l.hit ? 'พบ' : 'ไม่พบ'}</b><span>${l.hit ? 'ไม่ต้องอ่านดิสก์' : l.out === null ? 'มีกรอบว่าง' : `สลับหน้า ${l.out} ออก`}</span>`; },
  parts: [
    { id: 'ref', key: 1, name: 'ลำดับหน้าที่ขอ', en: 'Reference string', at: [-8, 7, -1.6], text: 'โปรแกรมขอหน้าตามลำดับนี้' }, { id: 'frame', key: 1, name: 'กรอบในแรม', en: 'Frames', at: [-1.2, .5, 1], text: 'มีจำกัด เต็มแล้วต้องเลือกหน้าออก' }, { id: 'age', key: 1, name: 'ข้อมูลที่ใช้ตัดสิน', short: 'ข้อมูลตัดสิน', en: 'Bookkeeping', at: [1.2, 0, .1], text: 'แต่ละวิธีดูตัวเลขคนละตัว' }, { id: 'history', key: 1, name: 'ตารางย้อนหลัง', en: 'History', at: [-8.4, -1, .1], text: 'หนึ่งคอลัมน์คือหนึ่งจังหวะ สีส้มคือเพิ่งโหลดเข้า' }, { id: 'disk', key: 1, name: 'SSD', en: 'Disk', at: [1.6, .7, 1], text: 'ทุกครั้งที่พลาดต้องมาที่นี่' }, { id: 'victim', name: 'หน้าที่ถูกสลับออก', en: 'Victim page', text: 'ถ้าถูกแก้ไขต้องเขียนกลับก่อน' }, { id: 'incoming', name: 'หน้าที่โหลดเข้า', en: 'Incoming page', text: 'อ่านจากดิสก์' }, { id: 'kernel', name: 'เคอร์เนล', en: 'Kernel', text: 'ผู้เลือก' }, { id: 'screen', key: 1, name: 'เทียบสามวิธี', en: 'Comparison', at: [3, 1.6, .2], text: 'น้อยกว่าดีกว่า' }
  ],
  overview: `<p class="lead">ชั้นหนังสือเต็ม ต้องเอาเล่มหนึ่งออก เลือกผิดก็ต้องเดินไปหยิบกลับมาใหม่</p>
  <h3>สามวิธี</h3><table><tr><th>วิธี</th><th>เอาใครออก</th></tr><tr><td>FIFO</td><td>เข้ามาก่อนสุด</td></tr><tr><td>LRU</td><td>ไม่ได้ใช้นานสุด</td></tr><tr><td>OPT</td><td>จะไม่ใช้ไปอีกนานสุด</td></tr></table><p>OPT ต้องรู้อนาคต ใช้จริงไม่ได้ มีไว้เป็นเส้นเปรียบเทียบ</p>
  <h3>ผลของชุดทั่วไป 3 กรอบ</h3><p>FIFO พลาด ${faults(REF.mix.r, 3, 'fifo')} LRU พลาด ${faults(REF.mix.r, 3, 'lru')} OPT พลาด ${faults(REF.mix.r, 3, 'opt')} จาก 12 ครั้ง</p>
  <h3>เรื่องแปลกของ FIFO</h3><p>ลำดับ 1 2 3 4 1 2 5 1 2 3 4 5 ใช้ 3 กรอบพลาด 9 ใช้ 4 กรอบกลับพลาด 10 เรียกว่า Belady's anomaly LRU ไม่เกิดแบบนี้</p>
  <p class="note">ระบบจริงใช้วิธีใกล้เคียง LRU เพราะจดเวลาใช้ทุกครั้งแพงเกินไป</p>`,
  steps: [
    { title: 'กรอบยังว่าง', text: 'สามครั้งแรกพลาดแน่นอน', set: { ...N }, focus: 'frame' }, { title: 'ต้องเลือกหน้าออก', text: 'FIFO เอา 7 ออก เพราะมาก่อน', set: { ...N, t: 3 }, focus: 'victim' }, { title: 'FIFO พลาดซ้ำ', text: 'เอา 0 ออก แล้วต้องโหลดกลับทันที', set: { ...N, t: 5 }, focus: 'history' }, { title: 'LRU', text: '0 เพิ่งใช้ จึงไม่ถูกเลือก', set: { ...N, alg: 'lru', t: 5 }, focus: 'age' }, { title: 'กรอบมากขึ้นแต่แย่ลง', text: 'FIFO 4 กรอบพลาด 10 ครั้ง', set: { ref: 'belady', alg: 'fifo', n: 4, t: 0 }, focus: 'screen' }
  ],
  controls: [{ type: 'seg', key: 'alg', label: 'วิธีเลือก', options: [['fifo', 'FIFO'], ['lru', 'LRU'], ['opt', 'OPT']] }, { type: 'seg', key: 'ref', label: 'ลำดับที่ขอ', options: Object.entries(REF).map(([k, r]) => [k, r.name]) }, { type: 'range', key: 'n', label: 'จำนวนกรอบ', min: 2, max: 4, step: 1, fmt: v => v + ' กรอบ' }, { type: 'range', key: 't', label: 'เลื่อนทีละจังหวะ', min: 0, max: 12, step: .1, fmt: v => 'ครั้งที่ ' + (Math.min(11, Math.floor(v)) + 1) }],
  readout: st => { const r = REF[st.ref].r, f = faults(r, +st.n, st.alg), o = faults(r, +st.n, 'opt'); return { big: [f + ' ครั้ง', 'พลาดจากทั้งหมด 12'], rows: [['อัตราพบ', ((12 - f) / 12 * 100).toFixed(0) + '%'], ['ดีที่สุดที่เป็นไปได้', o + ' ครั้ง'], [`ถ้ามี ${+st.n < 4 ? +st.n + 1 : 3} กรอบ`, faults(r, +st.n < 4 ? +st.n + 1 : 3, st.alg) + ' ครั้ง'], ['วิธี', ALG[st.alg]]], note: st.alg === 'opt' ? 'ต้องรู้อนาคต ใช้เทียบเท่านั้น' : st.ref === 'loop' && f === 12 ? '<b>พลาดทุกครั้ง</b> วนซ้ำยาวกว่าจำนวนกรอบพอดี' : `มากกว่าดีที่สุด ${f - o} ครั้ง`, warn: f === 12 }; },
  quiz: [
    { q: 'LRU เลือกหน้าใดออก', c: ['เข้ามาก่อนสุด', 'ไม่ได้ใช้นานสุด', 'เลขมากสุด', 'สุ่ม'], a: 1, why: 'Least Recently Used' }, { q: '3 กรอบมี 1 2 3 (เข้าตามลำดับ) ใช้ 1 อีกครั้ง แล้วขอ 4 LRU เอาอะไรออก', c: ['1', '2', '3', '4'], a: 1, why: '2 ไม่ได้ใช้นานสุด' }, { q: 'จากข้อก่อน FIFO เอาอะไรออก', c: ['1', '2', '3', '4'], a: 0, why: '1 เข้ามาก่อน แม้เพิ่งใช้' }, { q: 'ทำไม OPT ใช้จริงไม่ได้', c: ['ช้า', 'ต้องรู้อนาคต', 'ใช้ไฟมาก', 'ผิดกฎหมาย'], a: 1, why: 'ใช้เป็นเกณฑ์เปรียบเทียบ' }, { q: 'ขอ 20 ครั้ง พลาด 5 อัตราพบเท่าใด', c: ['25%', '50%', '75%', '80%'], a: 2, why: '15 ÷ 20' }
  ]
};
