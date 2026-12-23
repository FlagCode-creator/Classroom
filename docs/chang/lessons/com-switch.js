import { group, add, mat, rbox, cyl, glow } from '../kit.js';
import { tile, core, pal, cells, gantt, glide, HUES } from './os-kit.js';
import { screen } from './show-kit.js';

export const PH = [['A ทำงาน', 3], ['เก็บค่าของ A', 1.4], ['โหลดค่าของ B', 1.4], ['B ทำงาน', 3], ['เก็บค่าของ B', 1.4], ['โหลดค่าของ A', 1.4]];
/** สัดส่วนเวลาที่หมดไปกับการสลับ (%): ทำงานรอบละ q ms สลับครั้งละ s µs */
export const overhead = (q, s) => s / (q * 1000 + s) * 100;
export const fresh = () => ({ i: 0, t: 0, reg: { PC: 100, R1: 5, SP: 900 }, A: { PC: 100, R1: 5, SP: 900 }, B: { PC: 700, R1: 40, SP: 500 } });
/** เดินหนึ่งช่วงเวลา: A บวกทีละ 1, B บวกทีละ 10; ค่าในรีจิสเตอร์ต้องไม่ปนกัน */
export function run(c, dt) { c.t += dt; const [, T] = PH[c.i]; if (c.i % 3 === 0) { c.acc = (c.acc || 0) + dt; while (c.acc > .5) { c.acc -= .5; c.reg.PC += 4; c.reg.R1 += c.i ? 10 : 1; } } if (c.t < T) return c; c.t = 0; const k = c.i < 3 ? 'A' : 'B', o = k === 'A' ? 'B' : 'A'; if (c.i % 3 === 1) c[k] = { ...c.reg }; if (c.i % 3 === 2) c.reg = { ...c[o] }; c.i = (c.i + 1) % 6; return c; }

function build(root, st) {
  core(root, { at: [0, 0, .4], w: 5.4, text: 'CPU' }); const rg = cells(root, 3, { at: [0, .66, -1.1], w: 3.3, h: .95, d: .34, cols: 1, gap: .2, lie: 1, size: .5, part: 'regs' }), steel = mat(0xc3cad1, 'steel');
  const side = (s, k, c) => { const x = s * 9, desk = group(root, { at: [x, 0, .6], part: 'pcb' + k }); add(desk, rbox(5, .26, 5.6, .06), mat(0x8a6a4a, 'wood'), { at: [0, 1.3, 0] }); for (const a of [-2.2, 2.2]) for (const b of [-2.5, 2.5]) add(desk, cyl(.12, 1.2), steel, { at: [a, .6, b] }); tile(desk, { at: [0, 1.5, 0], w: 4, h: 5, d: .1, lie: 1, color: c, part: 'pcb' + k }); tile(desk, { at: [0, 1.6, -2.05], w: 3.6, h: .7, d: .08, lie: 1, text: `บัตรของ ${k}`, size: .44 }); const v = cells(desk, 3, { at: [0, 1.56, -1.1], w: 3.3, h: .85, d: .16, cols: 1, gap: .16, lie: 1, size: .46 }); const p = pal(root, { at: [x, 0, -4.2], rot: [0, -s * .5, 0], color: HUES[s < 0 ? 0 : 1], text: k, part: 'proc' + k, k: 1.15 }); return { v, p, x }; }; const A = side(-1, 'A', 0xffd9bd), B = side(1, 'B', 0xcfe2fb);
  const tb = [0, 1, 2].map(i => tile(root, { w: 2, h: .7, d: .2, size: .4, lie: 1, part: 'copy' })); const gl = glow(0xffb040); root.add(gl);
  const scr = screen(root, { at: [0, 6.7, -6], w: 15, h: 3.9, px: 84, leg: 4.4, part: 'screen', draw: (g, w, h, H = [[], [], []], now = 0) => gantt(g, w, h, 'ใครใช้ซีพียู', [['A', '#f0803a', H[0]], ['สลับ', '#8a94a0', H[1]], ['B', '#2f7fe0', H[2]]], now, 24) }); let H = [[], [], []], T = 0, li = -1, acc = 1, t = 0;
  return { update(dt) { const c = st.c, r = st.playing ? dt : 0; t += r; T += r; acc += dt; if (T > 24) { T = 0; H = [[], [], []]; li = -1; } const lane = c.i % 3 ? 1 : c.i ? 2 : 0; if (lane !== li) { H[lane].push([T, T]); li = lane; } H[lane].at(-1)[1] = T; if (acc > .12) { acc = 0; scr(H, T); } const K = ['PC', 'R1', 'SP'], who = c.i % 3 === 0; K.forEach((k, j) => { rg(j, `${k} = ${c.reg[k]}`, !who ? 0xe7e9ec : c.i ? 0xbcd8fb : 0xffcfa8); A.v(j, `${k} = ${c.A[k]}`, 0xffffff); B.v(j, `${k} = ${c.B[k]}`, 0xffffff); }); const f = Math.min(1, c.t / PH[c.i][1] * 1.15), e = f * f * (3 - 2 * f), sv = c.i % 3 === 1, ld = c.i % 3 === 2, X = c.i < 3 ? (sv ? A.x : B.x) : sv ? B.x : A.x; tb.forEach((q, j) => { q.g.visible = sv || ld; const z = -1.1 + j * 1.15, a = [0, 1.1, z], b = [X, 2, .6 + z * .9], [m, n] = sv ? [a, b] : [b, a], u = Math.max(0, Math.min(1, e * 1.3 - j * .15)); q.g.position.set(m[0] + (n[0] - m[0]) * u, m[1] + (n[1] - m[1]) * u + Math.sin(u * Math.PI) * 2.2, m[2] + (n[2] - m[2]) * u); q.set(`${K[j]}`, 0xffe08a); }); gl.visible = sv || ld; gl.position.set(0, 1.6, .4); gl.scale.setScalar(5); const on = [c.i === 0, c.i === 3]; [A, B].forEach((o, i) => { glide(o.p.g, on[i] ? [i ? 3.5 : -3.5, 0, -3] : [o.x, 0, -4.2], dt, 4); o.p.look(on[i] ? 1 : 0); o.p.walk(t, on[i] ? 1 : 0); }); } };
}

export default {
  id: 'switch', title: 'สลับงาน', en: 'Context switch',
  view: { from: [0, 17, 27], at: [0, 2.6, -.8], size: [25, 16] },
  state: { q: 10, s: 5, c: fresh(), jump: '' }, build,
  tick(st, dt) { if (st.jump) { const n = +st.jump; st.c = fresh(); while (st.c.i !== n) run(st.c, .1); st.jump = ''; } if (st.playing) run(st.c, dt); },
  live: st => `<b>${PH[st.c.i][0]}</b><span>PC = ${st.c.reg.PC} R1 = ${st.c.reg.R1}</span>`,
  parts: [
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [-2.6, .4, 2.4], text: 'มีรีจิสเตอร์ชุดเดียว ใช้ร่วมกันทุกโปรเซส' }, { id: 'regs', key: 1, name: 'รีจิสเตอร์', en: 'Registers', at: [1.4, .3, 2.2], text: 'PC คือบรรทัดถัดไป R1 คือค่าที่คำนวณ SP คือยอดสแตก' }, { id: 'pcbA', key: 1, name: 'บัตรของ A', en: 'PCB of A', at: [-1.6, 1.6, 2.2], text: 'เก็บค่ารีจิสเตอร์ขณะ A พัก' }, { id: 'pcbB', key: 1, name: 'บัตรของ B', en: 'PCB of B', at: [1.6, 1.6, 2.2], text: 'แยกจาก A ค่าจึงไม่ปนกัน' }, { id: 'procA', key: 1, name: 'โปรเซส A', en: 'Process A', at: [0, 2.9, 0], text: 'บวก R1 ทีละ 1' }, { id: 'procB', key: 1, name: 'โปรเซส B', en: 'Process B', at: [0, 2.9, 0], text: 'บวก R1 ทีละ 10' }, { id: 'copy', name: 'ค่าที่กำลังย้าย', en: 'Saved values', text: 'เคอร์เนลเป็นผู้ย้าย' }, { id: 'screen', key: 1, name: 'แถบเวลา', en: 'Timeline', at: [7, .8, .2], text: 'ช่วงเทาคือเวลาที่ไม่มีใครได้งาน' }
  ],
  overview: `<p class="lead">คอร์เดียวทำได้ทีละงาน แต่สลับเร็วจนเราเห็นเหมือนทำพร้อมกัน</p>
  <h3>ลำดับการสลับ</h3><ol><li>นาฬิกาขัดจังหวะ</li><li>เก็บค่ารีจิสเตอร์ของ A ลงบัตร</li><li>เลือกงานถัดไป</li><li>โหลดค่าของ B</li><li>B ทำต่อจากบรรทัดที่ค้าง</li></ol>
  <h3>คำนวณเวลาที่เสีย</h3><p>เวลาสลับ ÷ (เวลาทำงาน + เวลาสลับ) × 100</p><p>ทำงานรอบละ 10 ms สลับ 5 µs: 5 ÷ 10,005 × 100 = 0.05%</p><p>ทำงานรอบละ 0.1 ms: 5 ÷ 105 × 100 = 4.8% มากขึ้นเกือบ 100 เท่า</p>
  <h3>ต้นทุนที่มองไม่เห็น</h3><p>แคชเต็มไปด้วยข้อมูลของ A พอ B มาต้องเริ่มอ่านจากแรมใหม่ ช่วงแรกจึงช้า</p>`,
  steps: [
    { title: 'A ทำงาน', text: 'R1 เพิ่มทีละ 1', set: { jump: '0' }, focus: 'procA' }, { title: 'เก็บค่าของ A', text: 'ถ้าไม่เก็บ B จะเขียนทับ', set: { jump: '1' }, focus: 'pcbA' }, { title: 'โหลดค่าของ B', text: 'PC เปลี่ยนเป็น 700 จึงไปทำโค้ดของ B', set: { jump: '2' }, focus: 'pcbB' }, { title: 'B ทำงาน', text: 'R1 เพิ่มทีละ 10', set: { jump: '3' }, focus: 'procB' }, { title: 'กลับมาที่ A', text: 'ค่า R1 ของ A ต่อจากเดิมพอดี', set: { jump: '5' }, focus: 'regs' }
  ],
  controls: [{ type: 'range', key: 'q', label: 'ทำงานรอบละ (คำนวณ)', min: .1, max: 100, step: .1, fmt: v => (+v).toFixed(1) + ' ms' }, { type: 'range', key: 's', label: 'เวลาสลับหนึ่งครั้ง (คำนวณ)', min: 1, max: 50, step: 1, fmt: v => v + ' µs' }],
  readout: st => { const p = overhead(+st.q, +st.s), n = 1e6 / (st.q * 1000 + +st.s); return { big: [p.toFixed(p < 1 ? 2 : 1) + '%', 'เวลาซีพียูที่เสียไปกับการสลับ'], rows: [['คิดจาก', `${st.s} ÷ (${(st.q * 1000).toFixed(0)} + ${st.s})`], ['สลับต่อวินาที', Math.round(n).toLocaleString() + ' ครั้ง'], ['เหลือทำงานจริง', (100 - p).toFixed(1) + '%'], ['ตอนนี้', PH[st.c.i][0]]], note: p > 5 ? '<b>สลับถี่เกินไป</b> เสียเวลาเปล่ามาก' : +st.q > 50 ? 'รอบยาวเกินไป ผู้ใช้รู้สึกว่าเครื่องหน่วง' : 'ภาพช้ากว่าจริงหลายแสนเท่า', warn: p > 5 }; },
  quiz: [
    { q: 'ก่อนสลับงานต้องทำอะไร', c: ['ปิดจอ', 'เก็บค่ารีจิสเตอร์ของงานเดิม', 'ลบไฟล์', 'ดับพัดลม'], a: 1, why: 'จะได้กลับมาทำต่อถูกบรรทัด' }, { q: 'PC ในรีจิสเตอร์หมายถึงอะไร', c: ['คอมพิวเตอร์ส่วนตัว', 'ที่อยู่ของคำสั่งถัดไป', 'จำนวนคอร์', 'อุณหภูมิ'], a: 1, why: 'Program Counter' }, { q: 'สลับ 10 µs ทำงานรอบละ 1 ms เสียเวลาประมาณเท่าใด', c: ['0.1%', '1%', '10%', '50%'], a: 1, why: '10 ÷ 1,010 ≈ 1%' }, { q: 'ทำรอบให้สั้นลงมาก ๆ มีผลอย่างไร', c: ['เสียเวลาสลับมากขึ้น', 'เครื่องเร็วขึ้นเสมอ', 'แรมเพิ่ม', 'ไม่มีผล'], a: 0, why: 'สัดส่วนเวลาสลับสูงขึ้น' }, { q: 'ค่าของโปรเซสที่พักอยู่เก็บไว้ที่ใด', c: ['PCB', 'จอภาพ', 'พัดลม', 'เมาส์'], a: 0, why: 'บัตรประจำตัวในแรมของเคอร์เนล' }
  ]
};
