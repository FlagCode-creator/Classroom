import { THREE, group, add, mat, tube, curve, glow, gear } from '../kit.js';
import { screen, ink } from './show-kit.js';
import { tile, cells, zone } from './os-kit.js';
import { even, on } from './engine-kit.js';

/* ชุดคำสั่งย่อ: LOAD r,ช่อง · ADD r,ช่อง · SUB r,ช่อง · STORE r,ช่อง · JNZ r,บรรทัด · HALT */
export const PROGRAMS = {
  add: { name: 'บวกเลขสองจำนวน', code: [['LOAD', 0], ['ADD', 1], ['STORE', 2], ['HALT', 0]], data: [7, 5, 0, 0], goal: 'ช่อง 2 = ช่อง 0 + ช่อง 1' },
  mul: { name: 'คูณด้วยการบวกซ้ำ', code: [['LOAD', 2], ['ADD', 0], ['STORE', 2], ['LOAD', 1], ['SUB', 3], ['STORE', 1], ['JNZ', 0], ['HALT', 0]], data: [6, 4, 0, 1], goal: 'ช่อง 2 = 6 × 4' }
};
export const STAGE = ['fetch', 'decode', 'exec', 'write'];
export const reset = k => ({ k, pc: 0, a: 0, ir: null, mem: [...PROGRAMS[k].data], s: 0, u: 0, n: 0, halt: false });
/** ทำงานหนึ่งขั้น: ดึง ถอดรหัส ทำ เก็บผล */
export function step(c) {
  if (c.halt) return c; const P = PROGRAMS[c.k].code;
  if (c.s === 0) { c.ir = P[c.pc]; c.pc++; } else if (c.s === 2) { const [op, x] = c.ir; if (op === 'LOAD') c.a = c.mem[x]; if (op === 'ADD') c.a += c.mem[x]; if (op === 'SUB') c.a -= c.mem[x]; if (op === 'JNZ' && c.a !== 0) c.pc = x; if (op === 'HALT') c.halt = true; } else if (c.s === 3) { if (c.ir[0] === 'STORE') c.mem[c.ir[1]] = c.a; c.n++; }
  c.s = (c.s + 1) % 4; return c;
}
const TH = { LOAD: 'อ่านช่อง', ADD: 'บวกกับช่อง', SUB: 'ลบด้วยช่อง', STORE: 'เก็บลงช่อง', JNZ: 'ถ้าไม่ใช่ 0 ไปบรรทัด', HALT: 'จบ' }, say = i => i ? i[0] === 'HALT' ? 'จบ' : `${TH[i[0]]} ${i[1]}` : '—', NAME = ['ดึงคำสั่ง', 'ถอดรหัส', 'ทำงาน', 'เก็บผล'];

function build(root, st) {
  zone(root, { at: [-5.2, 0, 0], w: 9.4, d: 12.4, color: 0xd6e8f5, text: 'แรม', part: 'ram' }); zone(root, { at: [5.4, 0, 0], w: 10.6, d: 12.4, color: 0xffe2cc, text: 'ซีพียู', part: 'chip' });
  const code = cells(root, 8, { at: [-7.3, .2, -4.4], w: 4.4, h: 1, cols: 1, gap: .12, lie: 1, part: 'program', size: .52 }), data = cells(root, 4, { at: [-2.6, .2, -3.4], w: 3.4, h: 1.5, cols: 1, gap: .25, lie: 1, part: 'data', size: .56 });
  const pc = tile(root, { at: [2.3, .55, -4], w: 3.2, h: 1.7, d: .7, lie: 1, part: 'pc', size: .44 }), ir = tile(root, { at: [7.6, .55, -4], w: 5.2, h: 1.7, d: .7, lie: 1, part: 'ir', size: .46 }), acc = tile(root, { at: [2.3, .55, 2.6], w: 3.2, h: 2, d: .7, lie: 1, part: 'acc', size: .62 });
  // หน่วยควบคุม: เฟืองหมุน; ALU: ทรงตัว V
  const cu = group(root, { at: [8.6, .16, -.8], part: 'control' }), gs = [[0, 0, 1.15, 18, 0xf0a030], [1.72, .75, .72, 11, 0x2f7fe0]].map(([x, z, r, n, c]) => { const g = group(cu, { at: [x - .6, .35, z] }); add(g, gear(r, n, .4, .2), mat(c, 'gloss'), { rot: [Math.PI / 2, 0, 0] }); return [g, 18 / n]; });
  const sh = new THREE.Shape(); [[-2.2, 1.3], [-.55, 1.3], [0, .6], [.55, 1.3], [2.2, 1.3], [1.2, -1.3], [-1.2, -1.3]].forEach(([x, y], i) => sh[i ? 'lineTo' : 'moveTo'](x, y)); const am = mat(0xe0506a, 'gloss').clone(), al = group(root, { at: [8, .2, 3], part: 'alu' }); add(al, new THREE.ExtrudeGeometry(sh, { depth: .7, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }), am, { rot: [-Math.PI / 2, 0, 0] }); am.emissive = new THREE.Color(0xff5a3a); const at = tile(root, { at: [8, 1.02, 3.35], w: 2.2, h: 1, d: .06, lie: 1, part: 'alu', size: .52, color: 0xffffff });
  const lane = (p, c) => { add(root, tube(curve(p, .1), .09, 40), mat(c, 'gloss'), { part: 'bus' }); return even(p.map(([x, y, z]) => [x, y + .25, z]), 40); }, L = { fetch: lane([[-5, .5, -4.4], [-3.6, 1.5, -5.3], [2, 1.5, -5.4], [7, 1, -4.9]], 0xf0803a), decode: lane([[8.6, .9, -3.2], [8.9, 1, -2.2], [8.8, 1, -1.4]], 0xf0a030), exec: lane([[-.9, .6, -1], [1.4, 1.6, -.2], [5, 1.6, .8], [7, 1.1, 1.9]], 0x2f7fe0), res: lane([[6.7, 1, 3.4], [5.4, 1.4, 3.6], [4, 1, 3]], 0x35a56b), write: lane([[.7, .9, 2.4], [-.2, 1.4, 1.8], [-1.2, .6, 0]], 0x35a56b) };
  const ball = add(root, new THREE.SphereGeometry(.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false }), { hull: false, shadow: false }), gl = glow(0xff9a3a), lab = tile(root, { w: 1.6, h: .8, d: .1, text: '', size: .5, color: 0xffffff, part: 'bus' }); root.add(gl); ball.raycast = () => {};
  const scr = screen(root, { at: [0, 5.4, -8.4], w: 15, h: 3.8, px: 90, leg: 3.4, part: 'screen', draw: (g, w, h, c = reset('add')) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); NAME.forEach((n, i) => { const x = 24 + i * (w - 48) / 4, W = (w - 48) / 4 - 14, a = c.s === i && !c.halt; g.fillStyle = a ? '#f0803a' : 'rgba(255,255,255,.09)'; g.beginPath(); g.roundRect(x, 24, W, 90, 16); g.fill(); ink(g, `${i + 1} ${n}`, x + W / 2, 84, 42, a ? '#fff' : '#9fb0c0', 'center', 700); }); ink(g, c.halt ? 'จบโปรแกรม ' + PROGRAMS[c.k].goal : [`อ่านบรรทัด ${c.pc}`, `แปลว่า ${say(c.ir)}`, say(c.ir), c.ir?.[0] === 'STORE' ? `เขียน ${c.a} ลงช่อง ${c.ir[1]}` : 'ไม่มีอะไรต้องเก็บลงแรม'][c.s], w / 2, 200, 56, '#fff', 'center', 700); ink(g, `ทำไปแล้ว ${c.n} คำสั่ง`, w / 2, 290, 40, '#9fd8ff', 'center'); } });
  let key = '', t = 0;
  return { update(dt) { const c = st.c, P = PROGRAMS[c.k], u = c.u, run = st.playing && !c.halt; t += run ? dt : 0; const k = [c.k, c.pc, c.a, c.s, c.n, c.halt, c.mem].join(); if (k !== key) { key = k; scr(c); const cur = c.s ? P.code.indexOf(c.ir) : c.pc; for (let i = 0; i < 8; i++) { code(i, P.code[i] ? `${i} ${P.code[i][0]} ${P.code[i][0] === 'HALT' ? '' : P.code[i][1]}` : '', i === cur && !c.halt ? 0xffc48a : P.code[i] ? 0xffffff : 0xc9d8e2); } for (let i = 0; i < 4; i++) data(i, `[${i}]  ${c.mem[i]}`, c.ir && c.s > 1 && ['LOAD', 'ADD', 'SUB', 'STORE'].includes(c.ir[0]) && c.ir[1] === i ? 0xa8d4ff : 0xffffff); pc.set(`บรรทัดถัดไป\n${c.pc}`, c.s === 0 ? 0xffc48a : 0xffffff); ir.set(`คำสั่งปัจจุบัน\n${c.ir ? c.ir.join(' ') : '—'}`, c.s === 1 ? 0xffc48a : 0xffffff); acc.set(`ค่าในมือ\n${c.a}`, c.s === 2 || c.s === 3 ? 0xb8ecc8 : 0xffffff); at.set({ ADD: '+', SUB: '−', JNZ: '≠ 0?' }[c.ir?.[0]] || 'ALU'); } gs.forEach(([g, r], i) => { g.rotation.y = (i ? -r : 1) * t * (c.s === 1 ? 4 : .6); }); const op = c.ir?.[0], [way, txt, uu] = c.halt ? [] : c.s === 0 ? [L.fetch, P.code[c.pc]?.[0], u] : c.s === 1 ? [L.decode, op, u] : c.s === 2 ? ['LOAD', 'ADD', 'SUB'].includes(op) ? u < .6 ? [L.exec, c.mem[c.ir[1]], u / .6] : [L.res, op === 'LOAD' ? c.mem[c.ir[1]] : op === 'ADD' ? c.a + c.mem[c.ir[1]] : c.a - c.mem[c.ir[1]], (u - .6) / .4] : [] : op === 'STORE' ? [L.write, c.a, u] : []; ball.visible = gl.visible = lab.g.visible = !!way; if (way) { const p = on(way, Math.min(uu, .999)); ball.position.set(...p); gl.position.set(...p); gl.scale.setScalar(1.9); lab.g.position.set(p[0], p[1] + .8, p[2]); lab.set(txt + ''); } am.emissiveIntensity = c.s === 2 && !c.halt ? .5 : 0; } };
}
const N = { k: 'add', speed: 1 };
const at = (k, n) => { const c = reset(k); for (let i = 0; i < n; i++) step(c); return c; };
export default {
  id: 'cpu', title: 'ซีพียูทำงานอย่างไร', en: 'How a CPU works',
  view: { from: [2, 21, 23], at: [.3, 1.6, -1.6], size: [22, 18.4] },
  state: { ...N, jump: -1, c: reset('add') }, build,
  tick(st, dt) { if (st.jump >= 0) { st.c = at(st.k, st.jump); st.jump = -1; } if (st.c.k !== st.k) st.c = reset(st.k); if (!st.playing || st.c.halt) return; st.c.u += dt * st.speed / 1.5; while (st.c.u >= 1 && !st.c.halt) { st.c.u -= 1; step(st.c); } },
  live: st => `<b>${st.c.halt ? 'จบโปรแกรม' : NAME[st.c.s]}</b><span>${st.c.halt ? PROGRAMS[st.k].goal + ` = ${st.c.mem[2]}` : say(st.c.ir)}</span>`,
  parts: [
    { id: 'program', key: 1, name: 'โปรแกรมในแรม', en: 'Program', at: [-2.2, .4, 1.2], text: 'คำสั่งเรียงเป็นบรรทัด แต่ละบรรทัดทำเรื่องเดียวง่าย ๆ' },
    { id: 'data', key: 1, name: 'ข้อมูลในแรม', en: 'Data', at: [1.2, .4, 4.8], text: 'ช่องมีเลขที่ คำสั่งอ้างถึงช่องด้วยเลขนั้น' },
    { id: 'pc', key: 1, name: 'ตัวชี้บรรทัด', en: 'Program counter', at: [-.8, .3, .4], text: 'จำว่าต้องอ่านบรรทัดไหนต่อ เพิ่มทีละหนึ่ง หรือกระโดดเมื่อเจอคำสั่ง JNZ' },
    { id: 'ir', key: 1, name: 'คำสั่งปัจจุบัน', en: 'Instruction register', at: [2, .3, .4], text: 'คำสั่งที่เพิ่งดึงมา รอถอดรหัส' },
    { id: 'control', key: 1, name: 'หน่วยควบคุม', en: 'Control unit', at: [1.6, .8, .6], text: 'อ่านคำสั่งแล้วสั่งส่วนอื่นให้ทำงานตามลำดับ' },
    { id: 'alu', key: 1, name: 'หน่วยคำนวณ (ALU)', short: 'ALU', en: 'Arithmetic logic unit', at: [1.4, .8, -.2], text: 'บวก ลบ และเปรียบเทียบ' },
    { id: 'acc', key: 1, name: 'รีจิสเตอร์', en: 'Register', at: [-1.1, -.6, .4], text: 'ที่พักค่าในซีพียู เร็วที่สุดในเครื่อง' },
    { id: 'bus', name: 'เส้นทางข้อมูล', en: 'Bus', text: 'พาคำสั่งและตัวเลขไปมา' },
    { id: 'screen', name: 'จอบอกขั้นตอน', en: 'Stage display', text: 'สี่ขั้นวนซ้ำไม่หยุด' },
    { id: 'ram', name: 'แรม', en: 'Memory', text: 'เก็บทั้งโปรแกรมและข้อมูล' }, { id: 'chip', name: 'ซีพียู', en: 'CPU', text: 'ทำตามคำสั่งทีละบรรทัด ไม่คิดเอง' }
  ],
  overview: `<p class="lead">ซีพียูทำเรื่องง่ายมากทีละเรื่อง แต่ทำได้หลายพันล้านครั้งต่อวินาที</p>
  <h3>สี่ขั้นตอนวนซ้ำ</h3><ol><li><b>ดึง</b> อ่านคำสั่งบรรทัดถัดไปจากแรม</li><li><b>ถอดรหัส</b> แปลว่าต้องทำอะไร</li><li><b>ทำงาน</b> คำนวณหรืออ่านข้อมูล</li><li><b>เก็บผล</b> เขียนค่ากลับลงแรม</li></ol>
  <h3>ความถี่ GHz คืออะไร</h3><p>3.6 GHz คือสัญญาณนาฬิกา 3,600 ล้านครั้งต่อวินาที หนึ่งครั้งใช้เวลา 1 ÷ 3.6 ≈ 0.28 นาโนวินาที แสงเดินทางได้แค่ 8 เซนติเมตร</p>
  <h3>คูณโดยไม่มีคำสั่งคูณ</h3><p>โปรแกรมที่สองคำนวณ 6 × 4 ด้วยการบวก 6 ซ้ำ 4 รอบ ใช้ JNZ กระโดดกลับไปบรรทัดแรกจนตัวนับเป็น 0</p>
  <p class="note">ซีพียูจริงทำหลายคำสั่งเหลื่อมกันเหมือนสายพานในโรงงาน เรียกว่าไปป์ไลน์</p>`,
  steps: [
    { title: 'ดึงคำสั่ง', text: 'อ่านบรรทัด 0 มาไว้ในซีพียู', set: { ...N, jump: 0 }, focus: 'program' },
    { title: 'ถอดรหัส', text: 'LOAD 0 แปลว่าอ่านช่อง 0', set: { ...N, jump: 1 }, focus: 'control' },
    { title: 'ทำงาน', text: 'ค่า 7 เข้ามาอยู่ในรีจิสเตอร์', set: { ...N, jump: 2 }, focus: 'acc' },
    { title: 'บวก', text: '7 + 5 ที่ ALU', set: { ...N, jump: 6 }, focus: 'alu' },
    { title: 'เก็บผล', text: 'เขียน 12 ลงช่อง 2', set: { ...N, jump: 11 }, focus: 'data' }
  ],
  leaveSteps: { jump: 0 },
  controls: [
    { type: 'seg', key: 'k', label: 'โปรแกรม', options: [['add', 'บวก'], ['mul', 'คูณด้วยการบวกซ้ำ']] },
    { type: 'range', key: 'speed', label: 'ความเร็วในภาพ', min: 1, max: 12, step: 1, fmt: v => v + ' เท่า' },
    { type: 'act', label: 'เดินเครื่อง', options: [['step', 'ทีละขั้น'], ['reset', 'เริ่มใหม่']], run: (st, k) => { if (k === 'reset') st.c = reset(st.k); else { step(st.c); st.c.u = 0; } } },
    { type: 'act', label: 'เปลี่ยนตัวเลขในช่อง 0 และ 1', options: [['rnd', 'สุ่มเลขใหม่']], run: st => { const c = reset(st.k); c.mem[0] = 2 + Math.floor(Math.random() * 8); c.mem[1] = 2 + Math.floor(Math.random() * 7); st.c = c; } }
  ],
  readout: st => { const c = st.c; return { big: [c.mem[2] + '', 'ผลลัพธ์ในช่อง 2'], rows: [['คำสั่งปัจจุบัน', c.ir ? c.ir.join(' ') : '—'], ['ค่าในรีจิสเตอร์', c.a + ''], ['ทำไปแล้ว', c.n + ' คำสั่ง'], ['เวลาจริงที่ 3.6 GHz', (c.n * 4 / 3.6).toFixed(1) + ' นาโนวินาที']], note: c.halt ? PROGRAMS[st.k].goal : 'คิดที่ 4 จังหวะนาฬิกาต่อคำสั่ง', warn: false }; },
  quiz: [
    { q: 'ลำดับใดถูกต้อง', c: ['ถอดรหัส ดึง เก็บ ทำ', 'ดึง ถอดรหัส ทำ เก็บผล', 'ทำ ดึง เก็บ ถอดรหัส', 'เก็บ ทำ ดึง ถอดรหัส'], a: 1, why: 'ต้องได้คำสั่งมาก่อน จึงแปลและทำได้' },
    { q: 'ส่วนใดทำหน้าที่บวกลบ', c: ['ALU', 'แรม', 'ตัวชี้บรรทัด', 'SSD'], a: 0, why: 'หน่วยคำนวณและตรรกะ' },
    { q: 'LOAD 0 ตามด้วย ADD 1 แล้ว STORE 2 ถ้าช่อง 0 = 9 ช่อง 1 = 4 ช่อง 2 จะเป็นเท่าใด', c: ['5', '9', '13', '36'], a: 2, why: '9 + 4 = 13' },
    { q: 'นาฬิกา 2 GHz หนึ่งจังหวะนานเท่าใด', c: ['0.5 นาโนวินาที', '2 นาโนวินาที', '2 วินาที', '0.5 วินาที'], a: 0, why: '1 ÷ 2,000,000,000 วินาที' },
    { q: 'คำสั่ง JNZ มีไว้ทำอะไร', c: ['ปิดเครื่อง', 'กระโดดกลับไปทำซ้ำถ้าค่ายังไม่เป็น 0', 'คูณ', 'ลบแรม'], a: 1, why: 'ใช้สร้างการวนซ้ำ' }
  ]
};
