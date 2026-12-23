import { group, add, mat, box, rbox, tube, curve, dots, clamp } from '../kit.js';
import { build as computer } from './com-parts.js';
import { screen, ink } from './show-kit.js';
import { even, on } from './engine-kit.js';
import { ease } from './chassis-kit.js';

/** ความเร็วต่อเลน PCIe (GB/s) ตามรุ่น และความเร็วของช่องอื่น */
export const LANE = { 3: .985, 4: 1.97, 5: 3.94 };
export const PORT = { pcie16: { name: 'PCIe x16', use: 'การ์ดจอ', lanes: 16, hi: 'gpu' }, m2: { name: 'M.2 (PCIe x4)', use: 'SSD', lanes: 4, hi: 'ssd' }, sata: { name: 'SATA', use: 'SSD หรือฮาร์ดดิสก์รุ่นเก่า', gb: .55, hi: 'sata' }, dimm: { name: 'ช่องแรม DDR4 คู่', use: 'แรม', gb: 51.2, hi: 'ram' }, usb: { name: 'USB 3.2 Gen 1', use: 'แฟลชไดรฟ์ เมาส์ คีย์บอร์ด', gb: .45, hi: 'io' } };
export function speed(st) { const p = PORT[st.port], top = p.gb || p.lanes * LANE[st.gen], dev = p.gb ? p.gb : Math.min(p.lanes, +st.card) * LANE[Math.min(st.gen, st.devgen)]; return { p, gb: dev, top, lanes: p.gb ? 0 : Math.min(p.lanes, +st.card), secs: st.file / dev, loss: dev < top - .01 }; }
const T = s => s < 1 ? (s * 1000).toFixed(0) + ' มิลลิวินาที' : s < 120 ? s.toFixed(1) + ' วินาที' : (s / 60).toFixed(1) + ' นาที';

function build(root, st) {
  const sim = { explode: 0, load: 10, fault: 'none', flow: null, playing: true, own: 1 }, pc = computer(root, sim), q = group(root, { at: [0, 0, 0] }); for (const o of [pc.cs, pc.mon, pc.cable, pc.G.psu, pc.G.fan, pc.G.cooler]) o.traverse(m => { m.visible = false; });
  for (const x of [-3.4, 1.5]) { add(root, box(.3, 7.6, .3, .04), mat(0x39414d, 'powder'), { at: [x, 3.9, -2], part: 'stand' }); add(root, rbox(.6, .3, 4, .1), mat(0x39414d, 'powder'), { at: [x, .15, -1.2], part: 'stand' }); }
  // เลนข้อมูลวาดลอยเหนือเมนบอร์ด: จำนวนเส้นคือจำนวนเลน
  const cpu = [-1.3, 6.8, -1.1], S = { pcie16: [[-.4, 4.3, -1.1], [.2, 5.3, -.9]], m2: [[.2, 3.55, -1.1], [.9, 5, -.9]], sata: [[1.9, 2.9, -1], [1.05, 3.55, -.9], [.8, 5, -.9]], dimm: [[.7, 6.8, -.9], [-.1, 6.8, -.8]], usb: [[-3.3, 6.3, -.9], [-2.4, 6.6, -.8]] }, z = -.55, lines = {};
  for (const k in S) { const n = k === 'dimm' ? 12 : PORT[k].lanes || 1, g = group(q, { part: 'lanes' }), a = S[k], off = i => (i - (n - 1) / 2) * (n > 4 ? .085 : .16); lines[k] = { g, w: Array.from({ length: n }, (_, i) => { const o = off(i), v = k === 'dimm' || k === 'usb'; const p = [...a.map(([x, y]) => [x + (v ? 0 : o), y + (v ? o : 0), z]), [cpu[0] + (v ? k === 'usb' ? -.5 : .5 : o * .7), cpu[1] + (v ? o : -.5), z]], m = mat(0xf0a030, 'gloss').clone(); add(g, tube(curve(p, .2), .03, 40), m, { hull: false }); return { path: even(p, 30), m }; }) }; }
  const bits = dots(root, 220, .085, 0xff4a1f); add(root, box(.7, .9, .7, .05), mat(0xd8402c, 'plastic'), { at: [2.1, 2.9, -1.1], part: 'sata' }); add(root, tube(curve([[2.3, 2.9, -.8], [3.2, 2.4, 0], [4.2, 1, .8]]), .12, 40), mat(0xd8402c, 'rubber'), { part: 'sata' }); const dr = group(root, { at: [4.9, .4, 1], part: 'sata' }); add(dr, rbox(3, .5, 2.1, .1), mat(0x8b96a2, 'brushed'));
  add(root, box(.5, .4, .5, .04), mat(0x2a6fd0, 'plastic'), { at: [-4.2, 6.2, -1.2], part: 'io' }); add(root, rbox(1.7, .5, .7, .1), mat(0x23272f, 'gloss'), { at: [-5.2, 6.2, -1.2], part: 'io' });
  // จอเทียบความเร็วและแถบคัดลอกไฟล์
  let prog = 0; const scr = screen(root, { at: [8.6, 5.4, -1.6], rot: [0, -.24, 0], w: 9.4, h: 7.2, px: 100, leg: 1.6, part: 'screen', draw: (g, w, h, s = st, u = 0) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, 'ความเร็วของแต่ละช่อง (GB/s)', 30, 56, 40, '#ffd58a'); Object.entries(PORT).forEach(([k, p], i) => { const v = p.gb || p.lanes * LANE[s.gen], y = 86 + i * 82, on = k === s.port, x = Math.log10(v / .2) / Math.log10(80 / .2) * (w - 60); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(30, y + 40, w - 60, 28); g.fillStyle = on ? '#ff8a3a' : '#3f7fb0'; g.fillRect(30, y + 40, x, 28); ink(g, p.name, 30, y + 28, 32, on ? '#fff' : '#9fb0c0'); ink(g, v < 1 ? v.toFixed(2) : v.toFixed(1), w - 30, y + 28, 34, on ? '#fff' : '#9fb0c0', 'right', 700); }); const r = speed(s); ink(g, `คัดลอกไฟล์ ${s.file} GB ใช้ ${T(r.secs)}`, 30, h - 120, 40, '#fff'); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(30, h - 90, w - 60, 46); g.fillStyle = '#35b06a'; g.fillRect(30, h - 90, (w - 60) * u, 46); } });
  let t = 0, f = 0, e = 0;
  return { update(dt) { const r = speed(st), run = st.playing ? dt : 0; t += run; e = ease(e, st.pull, dt, 6); pc.update(dt); for (const o of [pc.G.gpu, pc.G.ssd, pc.G.ram]) o.position.z = o.z0; const id = { gpu: 'gpu', ssd: 'ssd', ram: 'ram' }[r.p.hi]; if (id) pc.G[id].position.z += e / 100 * 3.4; prog = (prog + run / clamp(1.2 + Math.log10(1 + r.secs) * 3, .8, 12)) % 1; if (f++ % 4 === 0) scr(st, prog); const act = lines[st.port], used = r.lanes || act.w.length; for (const k in lines) lines[k].g.visible = k === st.port; act.w.forEach((w, i) => w.m.color.setHex(i < used ? 0xffc04a : 0x6a7480)); const per = Math.floor(220 / used), n = Math.max(1, Math.min(per, 14)), v = .12 + Math.log10(1 + r.gb / used * 4) * .7, live = e < 5; bits.set(i => { const l = i % used, k = Math.floor(i / used); return live && k < n ? [...on(act.w[l].path, (k / n + t * v + l * .13) % 1), 1] : [0, 0, 0, 0]; }); } };
}

const N = { port: 'pcie16', gen: 4, devgen: 4, card: 16, file: 20, pull: 0 };
export default {
  id: 'bus', title: 'บัสและช่องเสียบ', en: 'Buses and slots',
  view: { from: [6, 8, 26], at: [3.6, 5, -.6], size: [19.6, 11.6] },
  state: { ...N }, build,
  live: st => { const r = speed(st); return `<b>${r.p.name} ${r.gb.toFixed(r.gb < 1 ? 2 : 1)} GB/s</b><span>ใช้กับ ${r.p.use}</span>`; },
  parts: [
    { id: 'gpu', key: 1, name: 'การ์ดจอในช่อง x16', short: 'ช่อง PCIe x16', en: 'PCIe x16', at: [1.6, .2, 1], text: '16 เลน ช่องยาวที่สุดบนเมนบอร์ด' },
    { id: 'ssd', key: 1, name: 'SSD ในช่อง M.2', short: 'ช่อง M.2', en: 'M.2 slot', at: [-.9, -.2, .1], text: '4 เลน ไม่ต้องใช้สาย' },
    { id: 'ram', key: 1, name: 'แรมในช่อง DIMM', short: 'ช่องแรม', en: 'DIMM slots', at: [.8, 1.2, .3], text: 'กว้าง 64 บิตต่อช่อง ใส่คู่ถูกช่องได้สองเท่า' },
    { id: 'sata', key: 1, name: 'ช่อง SATA', en: 'SATA port', at: [2.3, 3.2, -.7], text: 'ใช้สายแบน เร็วไม่เกิน 0.55 GB/s' },
    { id: 'io', key: 1, name: 'ช่อง USB', en: 'USB port', at: [-5, 6.5, -.8], text: 'เสียบถอดขณะเครื่องเปิดได้' },
    { id: 'lanes', key: 1, name: 'เลนข้อมูล', en: 'Lanes', at: [-.3, 5.3, -.5], text: 'หนึ่งเลนคือสายรับและส่งอย่างละคู่ เหมือนช่องจราจร' },
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [-.4, .5, .15], text: 'ช่องที่เร็วที่สุดต่อเข้าซีพียูตรง ช่องอื่นผ่านชิปเซต' },
    { id: 'mb', key: 1, name: 'ชิปเซตบนเมนบอร์ด', short: 'ชิปเซต', en: 'Chipset', at: [2.1, -1.9, .4], text: 'รวม SATA USB และเครือข่าย ก่อนส่งต่อซีพียู' },
    { id: 'screen', name: 'จอเทียบความเร็ว', en: 'Speed chart', text: 'แกนเป็นแบบทวีคูณ แท่งยาวขึ้นนิดเดียวต่างกันหลายเท่า' }, { id: 'stand', name: 'ขาตั้ง', en: 'Stand', text: 'ถอดเคสออกเพื่อให้เห็นเมนบอร์ด' }
  ],
  overview: `<p class="lead">บัสคือถนนระหว่างชิ้นส่วน ช่องเสียบแต่ละแบบมีจำนวนเลนและความเร็วไม่เท่ากัน เสียบผิดช่อง อุปกรณ์เร็วก็ทำงานช้า</p>
  <h3>คำนวณความเร็ว PCIe</h3><p>ความเร็ว = จำนวนเลน × ความเร็วต่อเลน</p><table><thead><tr><th>รุ่น</th><th>ต่อเลน</th><th>x4</th><th>x16</th></tr></thead><tbody><tr><td>3.0</td><td>0.985</td><td>3.9</td><td>15.8</td></tr><tr><td>4.0</td><td>1.97</td><td>7.9</td><td>31.5</td></tr><tr><td>5.0</td><td>3.94</td><td>15.8</td><td>63.0</td></tr></tbody></table><p>หน่วย GB/s แต่ละรุ่นเร็วขึ้นสองเท่า</p>
  <h3>ใช้ตัวที่ช้ากว่าเสมอ</h3><p>การ์ดรุ่น 5.0 ในช่อง 3.0 วิ่งได้แค่ 3.0 ใช้งานได้ ไม่เสียหาย</p>
  <h3>ระวังหน่วย</h3><p>ผู้ขายบอกเป็น Gb/s (กิกะบิต) หาร 8 จึงได้ GB/s (กิกะไบต์) SATA 6 Gb/s ใช้ได้จริง 0.55 GB/s</p>
  <p class="note">ปิดเครื่องและถอดปลั๊กก่อนเสียบการ์ดหรือแรมทุกครั้ง USB เท่านั้นที่เสียบขณะเปิดเครื่องได้</p>`,
  steps: [
    { title: 'ช่องการ์ดจอ x16', text: '16 เลน วิ่งพร้อมกัน', set: { ...N }, focus: 'gpu' },
    { title: 'ช่อง M.2', text: '4 เลน พอสำหรับ SSD', set: { ...N, port: 'm2' }, focus: 'ssd' },
    { title: 'ช่องแรม', text: 'เร็วที่สุดบนเมนบอร์ด', set: { ...N, port: 'dimm' }, focus: 'ram' },
    { title: 'SATA', text: 'ช้ากว่า M.2 ราว 14 เท่า', set: { ...N, port: 'sata' }, focus: 'sata' },
    { title: 'การ์ด x4 ในช่อง x16', text: 'เสียบได้ แต่ใช้แค่ 4 เลน', set: { ...N, card: 4 }, focus: 'lanes' }
  ],
  controls: [
    { type: 'seg', key: 'port', label: 'ช่อง', options: [['pcie16', 'x16'], ['m2', 'M.2'], ['dimm', 'แรม'], ['sata', 'SATA'], ['usb', 'USB']] },
    { type: 'seg', key: 'gen', label: 'รุ่น PCIe ของเมนบอร์ด', options: [[3, '3.0'], [4, '4.0'], [5, '5.0']] },
    { type: 'seg', key: 'devgen', label: 'รุ่น PCIe ของอุปกรณ์', options: [[3, '3.0'], [4, '4.0'], [5, '5.0']] },
    { type: 'seg', key: 'card', label: 'เลนของอุปกรณ์', options: [[1, 'x1'], [4, 'x4'], [8, 'x8'], [16, 'x16']] },
    { type: 'range', key: 'file', label: 'ขนาดไฟล์ที่คัดลอก', min: 1, max: 100, step: 1, fmt: v => v + ' GB' },
    { type: 'range', key: 'pull', label: 'ดึงอุปกรณ์ออกจากช่อง', min: 0, max: 100, step: 5, fmt: v => v + '%' }
  ],
  readout: st => { const r = speed(st); return { big: [r.gb.toFixed(r.gb < 1 ? 2 : 1) + ' GB/s', r.p.name], rows: [r.lanes ? ['คิดจาก', `${r.lanes} เลน × ${LANE[Math.min(st.gen, st.devgen)]}`] : ['คิดจาก', 'ความเร็วใช้งานจริง'], ['ช่องนี้รับได้สูงสุด', r.top.toFixed(r.top < 1 ? 2 : 1) + ' GB/s'], [`คัดลอก ${st.file} GB`, T(r.secs)], ['ต่อเข้ากับ', ['pcie16', 'm2', 'dimm'].includes(st.port) ? 'ซีพียูโดยตรง' : 'ชิปเซต']], note: r.loss ? 'อุปกรณ์กับช่องไม่เท่ากัน ใช้ความเร็วของฝั่งที่ต่ำกว่า' : 'ความเร็วจริงขึ้นกับอุปกรณ์ปลายทางด้วย', warn: r.loss }; },
  quiz: [
    { q: 'PCIe 4.0 x4 มีความเร็วรวมประมาณเท่าใด (เลนละ 1.97 GB/s)', c: ['2 GB/s', '4 GB/s', '7.9 GB/s', '31.5 GB/s'], a: 2, why: '4 × 1.97 = 7.88' },
    { q: 'การ์ด PCIe 5.0 ใส่ในเมนบอร์ด 3.0 จะเป็นอย่างไร', c: ['เสียหาย', 'ทำงานที่ความเร็ว 3.0', 'ทำงานที่ 5.0', 'เสียบไม่ลง'], a: 1, why: 'รองรับย้อนหลัง ใช้รุ่นที่ต่ำกว่า' },
    { q: '6 Gb/s เท่ากับกี่ GB/s ก่อนหักส่วนเกิน', c: ['0.75', '6', '48', '60'], a: 0, why: '6 ÷ 8 = 0.75' },
    { q: 'คัดลอกไฟล์ 11 GB ผ่าน SATA (0.55 GB/s) ใช้เวลาเท่าใด', c: ['2 วินาที', '6 วินาที', '20 วินาที', '60 วินาที'], a: 2, why: '11 ÷ 0.55 = 20' },
    { q: 'ช่องใดเสียบถอดขณะเปิดเครื่องได้', c: ['ช่องแรม', 'PCIe x16', 'M.2', 'USB'], a: 3, why: 'USB ออกแบบให้เสียบขณะมีไฟได้' }
  ]
};
