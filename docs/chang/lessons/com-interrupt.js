import { THREE, group, add, many, mat, box, cyl, rbox, glow } from '../kit.js';
import { tile, core, pal, zone, glide, HUES } from './os-kit.js';
import { screen, ink } from './show-kit.js';
import { even, on } from './engine-kit.js';

export const DEV = { key: { name: 'คีย์บอร์ด', pr: 2, ms: 1.2 }, disk: { name: 'ดิสก์อ่านเสร็จ', pr: 1, ms: 1.8 }, clock: { name: 'นาฬิการะบบ', pr: 0, ms: .8 } };
/** เวลาซีพียูที่เสียไปต่อวินาที (%): ถามเอง = ถามบ่อยแค่ไหน, ขัดจังหวะ = มีเหตุการณ์กี่ครั้ง; ครั้งละ us ไมโครวินาที */
export const waste = (perSec, us) => Math.min(100, perSec * us / 1e4);
export const fresh = () => ({ work: 0, q: [], cur: null, stack: [], u: 0, phase: 'run', log: [], done: 0 });
/** เดินซีพียู: งานหลัก → พักงาน (save) → ทำตัวจัดการ (serve) → คืนงาน (load) */
export function tick(c, dt, nest) {
  const top = () => c.q.length ? c.q.reduce((a, b) => DEV[b].pr < DEV[a].pr ? b : a) : null;
  if (c.phase === 'run') { c.work += dt; if (top()) { c.phase = 'save'; c.u = 0; } return c; }
  c.u += dt; const T = { save: .7, serve: c.cur ? DEV[c.cur].ms : 1, load: .7 }[c.phase];
  if (c.phase === 'serve' && nest && top() && DEV[top()].pr < DEV[c.cur].pr) { c.stack.push([c.cur, c.u]); c.cur = null; c.phase = 'save'; c.u = 0; return c; }
  if (c.u < T) return c; c.u = 0;
  if (c.phase === 'save') { c.cur = top(); c.q.splice(c.q.indexOf(c.cur), 1); c.phase = 'serve'; } else if (c.phase === 'serve') { c.done++; c.cur = null; c.phase = top() ? 'save' : 'load'; if (c.stack.length && !(top() && DEV[top()].pr < DEV[c.stack.at(-1)[0]].pr)) { const [d, u] = c.stack.pop(); c.cur = d; c.phase = 'serve'; c.u = u; } } else c.phase = 'run';
  return c;
}
const SAY = { run: 'ทำงานหลัก', save: 'จดงานที่ค้างไว้', serve: 'ทำงานด่วน', load: 'หยิบงานเดิมกลับมา' };

function build(root, st) {
  zone(root, { at: [-8.6, 0, 0], w: 6.4, d: 11, color: 0xd6e8f5, text: 'อุปกรณ์', part: 'devices' }); zone(root, { at: [4.6, 0, 0], w: 16, d: 11, color: 0xffe2cc, text: 'ซีพียูและเคอร์เนล', part: 'kernel' });
  const cp = core(root, { at: [2.6, .16, -.6], w: 3.6, part: 'cpu', text: 'CPU' }), main = pal(root, { at: [2.6, .85, -.6], color: HUES[1], text: 'งานหลัก', part: 'main' });
  // อุปกรณ์สามชนิด
  const kb = group(root, { at: [-8.6, .2, 2.4], part: 'key' }); add(kb, rbox(4.6, .36, 2, .12), mat(0x2b2f37, 'plastic'), { at: [0, .2, 0] }); const caps = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) caps.push(add(kb, rbox(.4, .2, .44, .06), mat(r === 1 && i === 4 ? 0xf0803a : 0xf1ede4, 'plastic'), { at: [-1.9 + i * .475, .46, -.55 + r * .55] }));
  const dk = group(root, { at: [-8.6, .2, -.8], part: 'disk' }); add(dk, rbox(3.6, .5, 2.2, .1), mat(0x8b96a2, 'cast'), { at: [0, .28, 0] }); const pl = add(dk, cyl(.95, .08), mat(0xe2e7ec, 'steel'), { at: [-.5, .6, 0] }); add(pl, box(.1, .02, .4), mat(0x5b6673), { at: [.6, .05, 0], hull: false }); add(dk, box(1.4, .08, .2, .03), mat(0xc3cad1, 'steel'), { at: [.6, .7, .4], rot: [0, .4, 0] });
  const ck = group(root, { at: [-8.6, .2, -3.8], part: 'clock' }); add(ck, cyl(1.15, .4), mat(0xe0b54a, 'steel'), { at: [0, 1.3, 0], rot: [Math.PI / 2, 0, 0] }); add(ck, cyl(1, .06), mat(0xfffaf3), { at: [0, 1.3, .2], rot: [Math.PI / 2, 0, 0] }); const hand = group(ck, { at: [0, 1.3, .26] }); add(hand, box(.09, .8, .04), mat(0xd8402c), { at: [0, .35, 0], hull: false }); many(ck, box(.06, .16, .04), mat(0x23272f), Array.from({ length: 12 }, (_, i) => [.84 * Math.sin(i * .5236), 1.3 + .84 * Math.cos(i * .5236), .24, 0, 0, -i * .5236]), { hull: false }); add(ck, box(1.6, .3, .8, .06), mat(0x39414d), { at: [0, .15, 0] });
  // ตัวรวมสัญญาณ สมุดจด และตัวจัดการ
  const pic = tile(root, { at: [-3, .75, -.6], w: 2, h: 2.4, d: 1.1, lie: 1, text: 'ตัวรวม\nสัญญาณ', size: .42, part: 'pic', color: 0xd9c2f0 }), stk = [0, 1, 2].map(i => tile(root, { at: [7.4, .4 + i * .46, 2.8], w: 3.4, h: 1.7, d: .36, lie: 1, part: 'stack', size: .4 })), hd = Object.keys(DEV).map((k, i) => ({ k, p: pal(root, { at: [10.2, .2, -3.4 + i * 2.4], rot: [0, -.5, 0], color: [HUES[0], HUES[2], HUES[3]][i], text: ['คีย์', 'ดิสก์', 'เวลา'][i], part: 'handler', k: .86 }) }));
  const wire = { key: [[-6.2, .7, 2.4], [-4.8, .9, 1.4], [-4, .9, 0]], disk: [[-6.6, .7, -.8], [-4.1, .9, -.7]], clock: [[-7.2, 1.4, -3.6], [-5, 1, -2.4], [-4, .9, -1.3]], cpu: [[-2, 1.1, -.6], [-.6, 1.3, -.6], [.6, 1, -.6]] }, lamp = {}; for (const k in wire) { const w = even(wire[k], 30); many(root, new THREE.SphereGeometry(.09, 10, 8), mat(0x8b96a2, 'steel'), Array.from({ length: 12 }, (_, i) => on(w, i / 11.01)), { hull: false, part: 'line' }); const m = new THREE.MeshBasicMaterial({ color: 0xff3a1a, toneMapped: false }), b = add(root, new THREE.SphereGeometry(.24, 20, 14), m, { hull: false, shadow: false }), g = glow(0xff6a2a); root.add(g); lamp[k] = { w, b, g, u: 1 }; }
  const scr = screen(root, { at: [1.6, 6.6, -6.4], w: 17, h: 3.8, px: 80, leg: 4.6, part: 'screen', draw: (g, w, h, s = st, H = []) => { const c = s.c; g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, c.phase === 'serve' && c.cur ? `ทำงานด่วน: ${DEV[c.cur].name}` : SAY[c.phase], 28, 60, 50, c.phase === 'run' ? '#8fc4ff' : '#ffb07a', 'left', 700); ink(g, `จัดการแล้ว ${c.done} ครั้ง`, w - 28, 60, 40, '#9fb0c0', 'right'); const C = { run: '#2f7fe0', save: '#8a94a0', load: '#8a94a0', key: '#f0803a', disk: '#35a56b', clock: '#c45ad0' }; for (let i = 0; i < H.length; i++) { g.fillStyle = C[H[i]]; g.fillRect(28 + i * (w - 56) / 160, 100, (w - 56) / 160 + 1, 90); } [['งานหลัก', C.run], ['จดและคืนงาน', C.save], ['คีย์บอร์ด', C.key], ['ดิสก์', C.disk], ['นาฬิกา', C.clock]].forEach(([n, k], i) => { const x = 28 + i * 258; g.fillStyle = k; g.fillRect(x, 228, 34, 34); ink(g, n, x + 44, 258, 34, '#dbe4ec'); }); } });
  let H = [], t = 0, a = 0, seen = 0, kp = 0;
  return { pick: id => DEV[id] ? { fire: id } : null, update(dt) { const c = st.c, run = st.playing ? dt : 0; t += run; a += run; if (c.log.length < seen) seen = 0; for (; seen < c.log.length; seen++) { lamp[c.log[seen]].u = 0; if (c.log[seen] === 'key') kp = 1; } if (a > .09) { a = 0; H.push(c.phase === 'serve' ? c.cur || 'save' : c.phase); if (H.length > 160) H.shift(); scr(st, H); } if (!H.length) scr(st, H); for (const k in lamp) { const l = lamp[k]; l.u += run * 1.6; if (k !== 'cpu' && l.u >= 1 && l.u - run * 1.6 < 1) lamp.cpu.u = 0; const v = l.u < 1; l.b.visible = l.g.visible = v; if (v) { const p = on(l.w, l.u); l.b.position.set(...p); l.g.position.set(...p); l.g.scale.setScalar(1.8); } } const busy = c.phase !== 'run'; glide(main.g, busy ? [6, .2, -3.4] : [2.6, .85, -.6], dt); main.look(busy ? 0 : 1); main.walk(t, busy ? 0 : .6); hd.forEach((h, i) => { const on = c.phase === 'serve' && c.cur === h.k; glide(h.p.g, on ? [2.6, .85, -.6] : [10.2, .2, -3.4 + i * 2.4], dt, 9); h.p.look(on ? 1 : 0); h.p.walk(t, on ? 1 : 0); }); const S = busy ? ['งานหลัก\nบรรทัด ' + Math.floor(c.work * 40), ...c.stack.map(([d]) => DEV[d].name + '\nค้างไว้')] : []; stk.forEach((s, i) => { s.g.visible = i < S.length; if (S[i]) s.set(S[i], i ? 0xffd9c0 : 0xcfe2fb); }); cp.heat(.4 + .3 * Math.sin(t * 6)); pic.set('ตัวรวม\nสัญญาณ', c.q.length ? 0xffa07a : 0xd9c2f0); pl.rotation.y = t * 6; hand.rotation.z = -t * 1.05; kp = Math.max(0, kp - dt * 3); caps[13].position.y = .46 - Math.sin(kp * Math.PI) * .12; } };
}

const N = { auto: 'on', nest: 'yes', polls: 1000, us: 2 };
export default {
  id: 'interrupt', title: 'อินเทอร์รัปต์', en: 'Interrupts',
  view: { from: [3, 15, 28], at: [.6, 2.9, -.9], size: [25, 17] },
  hint: 'แตะคีย์บอร์ด ดิสก์ หรือนาฬิกา เพื่อขัดจังหวะ',
  state: { ...N, c: fresh(), fire: '', next: 1.5, i: 0 }, build,
  tick(st, dt) { const c = st.c, hit = k => { if (c.q.length < 6) { c.q.push(k); c.log.push(k); if (c.log.length > 400) c.log = []; } }; if (st.fire) { hit(st.fire); st.fire = ''; } if (!st.playing) return; st.next -= dt; if (st.auto === 'on' && st.next <= 0) { st.next = 3.2 + st.i % 3; hit(['key', 'disk', 'clock'][st.i++ % 3]); } tick(c, dt, st.nest === 'yes'); },
  live: st => `<b>${st.c.phase === 'serve' && st.c.cur ? DEV[st.c.cur].name : SAY[st.c.phase]}</b><span>รออยู่ ${st.c.q.length} เรื่อง จัดการแล้ว ${st.c.done}</span>`,
  parts: [
    { id: 'key', key: 1, name: 'คีย์บอร์ด', en: 'Keyboard', at: [-1.4, .6, .4], text: 'กดหนึ่งครั้งส่งสัญญาณหนึ่งครั้ง' }, { id: 'disk', key: 1, name: 'ดิสก์', en: 'Disk', at: [-1.4, .7, 0], text: 'อ่านเสร็จแล้วบอก ซีพียูไม่ต้องยืนรอ' }, { id: 'clock', key: 1, name: 'นาฬิการะบบ', en: 'Timer', at: [-.6, 1.8, .3], text: 'ขัดจังหวะสม่ำเสมอ ทำให้ระบบสลับโปรแกรมได้' },
    { id: 'pic', key: 1, name: 'ตัวรวมสัญญาณ', en: 'Interrupt controller', at: [-.4, .6, .5], text: 'รับสัญญาณจากทุกอุปกรณ์ แล้วส่งเรื่องสำคัญกว่าก่อน' },
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [-1.4, .6, 1.5], text: 'ทำทีละเรื่อง ตรวจสัญญาณหลังจบแต่ละคำสั่ง' }, { id: 'main', key: 1, name: 'งานหลัก', en: 'Running program', at: [0, 2.9, 0], text: 'หลบออกชั่วคราว แล้วกลับมาทำต่อจากจุดเดิม' },
    { id: 'handler', key: 1, name: 'ตัวจัดการ', en: 'Interrupt handlers', at: [.3, 2.9, 0], text: 'โค้ดสั้น ๆ ของเคอร์เนล แยกตามอุปกรณ์ ต้องทำให้เร็วที่สุด' }, { id: 'stack', name: 'สมุดจดงานค้าง', en: 'Stack', text: 'จดว่าทำถึงบรรทัดไหน ค่าในรีจิสเตอร์เท่าใด' },
    { id: 'line', name: 'สายสัญญาณ', en: 'IRQ lines', text: 'จุดสีแดงคือสัญญาณขัดจังหวะ' }, { id: 'screen', key: 1, name: 'แถบเวลา', en: 'CPU timeline', at: [7.6, 1, .2], text: 'สีน้ำเงินคืองานหลัก สีอื่นคืองานด่วน' }, { id: 'devices', name: 'โซนอุปกรณ์', en: 'Devices', text: 'ช้ากว่าซีพียูมาก' }, { id: 'kernel', name: 'โซนซีพียู', en: 'CPU side', text: 'ที่ทำงานของโปรแกรมและเคอร์เนล' }
  ],
  overview: `<p class="lead">เหมือนมีคนกดกริ่งขณะอ่านหนังสือ คั่นหน้าไว้ ไปเปิดประตู แล้วกลับมาอ่านต่อหน้าเดิม</p>
  <h3>สี่จังหวะ</h3><ol><li>อุปกรณ์ส่งสัญญาณ</li><li>ซีพียูจดงานที่ค้าง</li><li>ทำโค้ดของอุปกรณ์นั้น</li><li>หยิบงานเดิมมาทำต่อ</li></ol>
  <h3>ทำไมไม่ถามเอง</h3><p>ถ้าซีพียูวนถามคีย์บอร์ด 10,000 ครั้งต่อวินาที ครั้งละ 2 ไมโครวินาที เสียเวลา 20,000 ไมโครวินาที หรือ 2% ทั้งที่คนพิมพ์แค่ 5 ครั้งต่อวินาที</p><p>ใช้อินเทอร์รัปต์ 5 ครั้ง ครั้งละ 2 ไมโครวินาที เสียแค่ 0.001%</p>
  <h3>เรื่องด่วนกว่ามาก่อน</h3><p>นาฬิการะบบสำคัญสุด จึงแทรกตัวจัดการของคีย์บอร์ดได้</p>
  <p class="note">ใน Arduino ใช้ attachInterrupt() ทำแบบเดียวกันกับปุ่มกดได้</p>`,
  steps: [
    { title: 'ทำงานหลักอยู่', text: 'ซีพียูทำโปรแกรมของผู้ใช้', set: { ...N, auto: 'off' }, focus: 'main' },
    { title: 'กดคีย์บอร์ด', text: 'สัญญาณวิ่งเข้าตัวรวมสัญญาณ', set: { ...N, auto: 'off', fire: 'key' }, focus: 'key' },
    { title: 'จดแล้วไปทำงานด่วน', text: 'งานหลักถูกพักไว้ในสมุดจด', set: { ...N, auto: 'off', fire: 'disk' }, focus: 'stack' },
    { title: 'แทรกซ้อน', text: 'นาฬิกาสำคัญกว่า แทรกตัวจัดการอื่นได้', set: { ...N, auto: 'on', fire: 'clock' }, focus: 'handler' }
  ],
  controls: [
    { type: 'act', label: 'ขัดจังหวะ', options: [['key', 'กดคีย์'], ['disk', 'ดิสก์อ่านเสร็จ'], ['clock', 'นาฬิกา'], ['all', 'พร้อมกันหมด']], run: (st, k) => { for (const d of k === 'all' ? ['key', 'disk', 'clock'] : [k]) if (st.c.q.length < 6) { st.c.q.push(d); st.c.log.push(d); } } },
    { type: 'seg', key: 'auto', label: 'เกิดเองเป็นระยะ', options: [['on', 'เปิด'], ['off', 'ปิด']] }, { type: 'seg', key: 'nest', label: 'ให้เรื่องด่วนกว่าแทรก', options: [['yes', 'ได้'], ['no', 'ไม่ได้']] },
    { type: 'range', key: 'polls', label: 'ถ้าใช้วิธีถามเอง ถามวินาทีละ', min: 100, max: 100000, step: 100, fmt: v => (+v).toLocaleString() + ' ครั้ง' }, { type: 'range', key: 'us', label: 'ใช้เวลาครั้งละ', min: 1, max: 10, step: 1, fmt: v => v + ' µs' }
  ],
  readout: st => { const p = waste(st.polls, st.us), i = waste(5, st.us); return { big: [p.toFixed(p < 1 ? 2 : 1) + '%', 'เวลาซีพียูที่เสียไปกับการถามเอง'], rows: [['คิดจาก', `${(+st.polls).toLocaleString()} × ${st.us} ÷ 1,000,000`], ['อินเทอร์รัปต์ 5 ครั้ง/วินาที', i.toFixed(4) + '%'], ['ต่างกัน', Math.round(p / i).toLocaleString() + ' เท่า'], ['สถานะตอนนี้', SAY[st.c.phase]]], note: p >= 100 ? 'ซีพียูทำอย่างอื่นไม่ได้เลย' : 'ภาพช้ากว่าจริงราวล้านเท่า', warn: p > 20 }; },
  quiz: [
    { q: 'อินเทอร์รัปต์คืออะไร', c: ['การปิดเครื่อง', 'สัญญาณขอให้ซีพียูหยุดมาทำเรื่องด่วนก่อน', 'ไวรัส', 'หน่วยความจำ'], a: 1, why: 'ทำเสร็จแล้วกลับไปงานเดิม' }, { q: 'ก่อนไปทำเรื่องด่วน ซีพียูต้องทำอะไร', c: ['ลบงานเดิม', 'จดสถานะงานเดิมไว้', 'ปิดจอ', 'รีเซ็ต'], a: 1, why: 'จะได้กลับมาทำต่อจุดเดิม' }, { q: 'ถาม 50,000 ครั้งต่อวินาที ครั้งละ 4 µs เสียเวลากี่เปอร์เซ็นต์', c: ['2%', '5%', '20%', '40%'], a: 2, why: '200,000 ÷ 1,000,000 = 20%' }, { q: 'ทำไมตัวจัดการต้องสั้น', c: ['ระหว่างนั้นงานอื่นต้องรอ', 'พิมพ์ง่าย', 'ประหยัดกระดาษ', 'ให้เสียงเบา'], a: 0, why: 'ค้างนานเครื่องจะกระตุก' }, { q: 'อุปกรณ์ใดทำให้ระบบสลับโปรแกรมได้สม่ำเสมอ', c: ['ลำโพง', 'นาฬิการะบบ', 'เมาส์', 'กล้อง'], a: 1, why: 'ขัดจังหวะเป็นคาบเพื่อให้เคอร์เนลเลือกงานถัดไป' }
  ]
};
