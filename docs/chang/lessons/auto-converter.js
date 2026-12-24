import { THREE, D, add, many, group, mat, box, cyl, poly, slab, ring, lathe, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { around, ease } from './chassis-kit.js';
import { half, vanes, screen, ink } from './show-kit.js';

const CUT = { clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 0, -1), .02)] };   // ตัดใบพัดซีกหน้าออกให้เห็นข้างใน
const H = Math.PI / 2, CP = .87, TR0 = 2.2;
/** อัตราแรงบิด ประสิทธิภาพ และสถานะสเตเตอร์; sr = รอบเทอร์ไบน์ ÷ รอบปั๊ม */
export function torque(st) {
  const tur = st.fault === 'stator' ? st.sr * .8 : +st.sr, lock = st.lock === 'on' && tur > .8 && st.fault === 'none', s = lock ? 1 : Math.min(tur, .97), tr = lock || st.fault === 'stator' ? 1 : s < CP ? mix(TR0, 1, s / CP) : 1;
  return { s, tr, lock, eff: s * tr, held: !lock && s < CP && st.fault === 'none', out: 120 * tr, rpm: st.rpm * s };
}
const FAULTS = { stator: '<b>คลัตช์ทางเดียวลื่น</b> สเตเตอร์ไม่อยู่นิ่ง แรงบิดไม่เพิ่ม ออกตัวอืดมาก แต่วิ่งเร็วคงที่แล้วปกติ' };

function build(root, st) {
  const { steel, forged, brass, black, alu, cut } = metals(), ax = group(root, { rot: [0, 0, -H] }), R0 = 3.2, rt = 1.5;   // แกน y ของ ax ชี้ขวา
  const bowl = (s, r, th) => { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; p.push([R0 + r * Math.cos(a), s * (.16 + r * 1.05 * Math.sin(a))]); } for (let i = 14; i >= 0; i--) { const a = i / 14 * Math.PI; p.push([R0 + (r - th) * Math.cos(a), s * (.16 + (r - th) * 1.05 * Math.sin(a))]); } return p; };
  const pump = group(ax), turb = group(ax), sta = group(ax), eng = group(ax);
  // ปั๊มด้านขวา เทอร์ไบน์ด้านซ้าย
  half(ax, bowl(1, 1.72, .14), ds(0x3f86cf, 'paint'), { part: 'pump', cut: mat(0x9cc4ec, 'cut') }); half(ax, bowl(-1, 1.62, .12), ds(0xd9512f, 'paint'), { part: 'turbine', cut: mat(0xf2a68c, 'cut') });
  const blade = (s, r) => (u, v) => { const a = v * Math.PI, q = mix(r - .14, .52, u); return [R0 + q * Math.cos(a), s * (.2 + q * 1.02 * Math.sin(a)), s * (v - .5) * .5]; };
  vanes(pump, blade(1, 1.72), 28, mat(0x8fbdec, 'steel', { side: 2, ...CUT }), { part: 'pump', hull: false }); vanes(turb, blade(-1, 1.62), 26, mat(0xf0a184, 'steel', { side: 2, ...CUT }), { part: 'turbine', hull: false }); for (const [g, s, p, c] of [[pump, 1, 'pump', 0x2f6fb8], [turb, -1, 'turbine', 0xb5401f]]) add(g, new THREE.TorusGeometry(R0, .5, 14, 72, Math.PI * 2).scale(1, 1, .55), mat(c, 'steel', { side: 2, ...CUT }), { at: [0, s * .34, 0], rot: [H, 0, 0], part: p, hull: false });
  // สเตเตอร์
  add(sta, lathe([[1.05, -.42], [1.35, -.42], [1.35, .42], [1.05, .42]]), mat(0x35a56b, 'steel'), { part: 'stator' }); vanes(sta, (u, v) => [mix(1.33, 1.95, u), mix(-.36, .36, v), (v - .5) ** 2 * 1.3], 18, ds(0x7fd8a6, 'steel'), { part: 'stator' }); add(sta, box(.24, .06, .5), mat(0xffffff), { at: [0, .44, 1.2], hull: false });
  add(ax, ring(1.03, .72, .5), forged, { rot: [H, 0, 0], part: 'oneway' }); many(ax, cyl(.12, .54), steel, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [.95 * Math.cos(a), 0, .95 * Math.sin(a)]; }), { part: 'oneway' }); add(ax, cyl(.7, 3.6), mat(0x8b96a2, 'steel'), { at: [0, 1.9, 0], part: 'tube' });
  // ฝาครอบต่อกับล้อช่วยแรง
  half(ax, [[.5, -3], [3.4, -3], [4.75, -2.3], [5.05, -1.6], [5.05, .1], [4.9, .25], [4.9, -1.5], [4.6, -2.15], [3.3, -2.82], [.5, -2.82]], ds(0x9aa3ae, 'steel'), { part: 'cover', cut: mat(0xd3dae1, 'cut') }); half(ax, [[4.9, .1], [5.05, .1], [5.05, .5], [4.86, .5]], ds(0x9aa3ae, 'steel'), { part: 'cover' }); half(ax, [[.8, 1.75], [1.75, 1.72], [1.75, 1.88], [1, 1.95], [1, 3.5], [.8, 3.5]], ds(0x3f86cf, 'paint'), { part: 'pump', cut: mat(0x9cc4ec, 'cut') });
  half(ax, [[.5, -3.7], [5.6, -3.7], [5.6, -3.2], [4.4, -3.2], [4.2, -3.45], [.5, -3.45]], ds(0x5b636e, 'cast'), { part: 'flywheel' }); many(ax, box(.14, .5, .12), forged, Array.from({ length: 44 }, (_, i) => { const a = Math.PI + (i + .5) / 44 * Math.PI; return [5.66 * Math.cos(a), -3.45, 5.66 * Math.sin(a), 0, -a, 0]; }), { part: 'flywheel' }); add(ax, cyl(.9, 1.8), steel, { at: [0, -4.5, 0], part: 'flywheel' }); for (const x of [-3.7, 3.7]) add(ax, cyl(.16, .8), steel, { at: [x, -3.1, 0], part: 'flywheel' });
  // คลัตช์ล็อกอัป
  const lk = group(ax); half(lk, [[.6, -2.62], [4.35, -2.4], [4.35, -2.26], [.6, -2.45]], ds(0xd3dae1, 'steel'), { part: 'lockup' }); const lining = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: .8, emissive: 0xff6a1a, emissiveIntensity: 0, side: 2 }); half(lk, [[3, -2.68], [4.15, -2.58], [4.15, -2.42], [3, -2.52]], lining, { part: 'lockup' }); many(lk, new THREE.TorusGeometry(.16, .05, 8, 18), mat(0xf0c02e, 'steel'), Array.from({ length: 6 }, (_, i) => { const a = Math.PI + (i + .5) / 6 * Math.PI; return [2.2 * Math.cos(a), -2.35, 2.2 * Math.sin(a), 0, -a, 0]; }), { part: 'lockup' });
  // เพลาเข้าเกียร์
  const sh = group(ax, { part: 'shaft' }); add(sh, cyl(.42, 7.6), mat(0xd9834f, 'steel'), { at: [0, 1.6, 0] }); add(sh, lathe([[.42, -1.95], [1.7, -1.95], [1.75, -1.75], [.9, -1.6], [.42, -1.6]]), mat(0xd9834f, 'steel')); many(sh, box(.07, 1.2, .07), forged, Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return [.43 * Math.cos(a), 4.8, .43 * Math.sin(a), 0, -a, 0]; })); add(sh, box(.04, 5, .1), mat(0xffffff), { at: [0, 3, .42], hull: false });
  // น้ำมันวนในสองห้อง
  const n = 88, oil = dots(ax, n, .1, 0xffc24a);
  const scr = screen(root, { at: [9.2, 1.2, -1], w: 6.6, h: 6.6, px: 110, draw: (g, w, h) => { const t = torque(st), X = s => 80 + s * (w - 130), Y = v => h - 90 - v * (h - 230) / 2.4; g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); ink(g, 'แรงบิดออก ÷ เข้า', 30, 56, 38, '#ffb33a'); ink(g, 'ประสิทธิภาพ', 30, 104, 38, '#58c8ff'); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 130); g.lineTo(80, h - 90); g.lineTo(w - 30, h - 90); g.stroke(); const line = (f, c) => { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 97; i++) g[i ? 'lineTo' : 'moveTo'](X(i / 100), Y(f(i / 100))); g.stroke(); }, tr = s => st.fault === 'stator' || s >= CP ? 1 : mix(TR0, 1, s / CP); line(tr, '#ffb33a'); line(s => s * tr(s) * 2, '#58c8ff'); g.setLineDash([12, 12]); g.strokeStyle = '#8fe0b0'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(t.s), 130); g.lineTo(X(t.s), h - 90); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; for (const v of [t.tr, t.eff * 2]) { g.beginPath(); g.arc(X(t.s), Y(v), 13, 0, 7); g.fill(); } ink(g, 'รอบเทอร์ไบน์ ÷ รอบปั๊ม', w / 2, h - 28, 34, '#cfd8e2', 'center'); ink(g, '0', 80, h - 54, 30, '#9fb4c8', 'center'); ink(g, '1', X(1), h - 54, 30, '#9fb4c8', 'center'); } });
  let p = 0, tb = 0, sa = 0, t = 0, lo = 0, last = '', s = 0;
  return {
    update(dt) {
      const q = torque(st), run = st.playing ? dt * mix(.6, 3.2, st.rpm / 5000) : 0; s = ease(s, q.s, dt, 4); p += run; tb += run * s; sa += run * (q.held ? 0 : s * .8); t += run * (1 - s) * .5 + run * .02; pump.rotation.y = -p; turb.rotation.y = -tb; sh.rotation.y = -tb; sta.rotation.y = -sa; lo = ease(lo, q.lock ? 1 : 0, dt); lk.position.y = -lo * .24; lining.emissiveIntensity = lo * .8;
      oil.set(i => { const u = ((i >> 1) / n * 2 + t * 1.6) % 1, a = u * Math.PI * 2, r = 1.02, y = .1 + 1.05 * r * Math.sin(a) + Math.sign(Math.sin(a)) * .12, R = R0 + r * Math.cos(a); return [i % 2 ? R : -R, y, .08, q.lock ? .5 : 1.1]; });
      const now = [st.sr, st.lock, st.fault].join(); if (now !== last) { last = now; scr(); }
    }
  };
}

const N = { sr: .2, rpm: 2000, lock: 'off', fault: 'none' };
export default {
  id: 'converter', title: 'ทอร์กคอนเวอร์เตอร์', en: 'Torque converter',
  view: { from: [6, 7, 31], at: [2.9, .1, 0], size: [19.6, 13.2], turn: 60 },
  state: { ...N }, build,
  live: st => { const t = torque(st); return `<b>${t.lock ? 'ล็อกอัป ต่อตรง' : `แรงบิดเพิ่ม ${t.tr.toFixed(2)} เท่า`}</b><span>${t.held ? 'สเตเตอร์อยู่นิ่ง ช่วยดันน้ำมัน' : t.lock ? 'ไม่ลื่น ไม่เสียกำลัง' : 'สเตเตอร์หมุนตามน้ำมัน'}</span>`; },
  parts: [
    { id: 'flywheel', key: 1, name: 'แผ่นขับต่อเครื่อง', en: 'Drive plate', at: [-4.6, -3.45, .1], text: 'หมุนไปกับเพลาข้อเหวี่ยง พาฝาครอบทั้งใบหมุน' },
    { id: 'cover', key: 1, name: 'ฝาครอบ', en: 'Cover', at: [-4.9, -1, .1], text: 'เชื่อมติดกับปั๊ม น้ำมันเกียร์เต็มอยู่ข้างใน' },
    { id: 'pump', key: 1, still: 1, name: 'ใบปั๊ม', en: 'Impeller', at: [-4.6, 1, .1], text: 'หมุนตามเครื่อง เหวี่ยงน้ำมันออกขอบนอกไปหาเทอร์ไบน์' },
    { id: 'turbine', key: 1, still: 1, name: 'ใบเทอร์ไบน์', en: 'Turbine', at: [-4.3, -.9, .1], text: 'น้ำมันพุ่งใส่แล้วหมุน ต่อกับเพลาเข้าเกียร์' },
    { id: 'stator', key: 1, still: 1, name: 'สเตเตอร์', en: 'Stator', at: [-1.7, .1, .3], text: 'ใบเล็กตรงกลาง หันทิศน้ำมันที่ไหลกลับให้ช่วยดันปั๊ม แรงบิดจึงเพิ่ม' },
    { id: 'oneway', key: 1, name: 'คลัตช์ทางเดียว', en: 'One-way clutch', at: [-.9, .3, .3], text: 'ล็อกสเตเตอร์ตอนออกตัว ปล่อยหมุนฟรีตอนวิ่งเร็ว' },
    { id: 'tube', name: 'ปลอกยึดสเตเตอร์', en: 'Stator support', text: 'ยึดกับเสื้อเกียร์ ไม่หมุน' },
    { id: 'lockup', key: 1, name: 'คลัตช์ล็อกอัป', en: 'Lock-up clutch', at: [3.4, -2.4, .1], text: 'วิ่งคงที่แล้วกดติดฝาครอบ ต่อเครื่องกับเกียร์โดยตรง ไม่เสียกำลังไปกับการลื่น' },
    { id: 'shaft', key: 1, still: 1, name: 'เพลาเข้าเกียร์', en: 'Turbine shaft', at: [-.4, 4.9, .1], text: 'พากำลังจากเทอร์ไบน์ไปชุดเฟืองสุริยะ' },
    { id: 'screen', key: 1, name: 'กราฟสมรรถนะ', en: 'Performance curve', at: [3.1, 2.4, .2], text: 'เส้นสีส้มคือแรงบิด เส้นสีฟ้าคือประสิทธิภาพ จุดสีขาวคือตอนนี้' }
  ],
  overview: `<p class="lead">ทอร์กคอนเวอร์เตอร์ทำหน้าที่แทนคลัตช์ เครื่องกับเกียร์ต่อกันด้วยน้ำมัน จึงจอดติดไฟแดงได้โดยไม่ดับ และเพิ่มแรงบิดตอนออกตัวได้อีก</p>
  <h3>คิดแบบพัดลมสองตัว</h3><p>เปิดพัดลมตัวหนึ่งเป่าใส่อีกตัว ตัวที่สองจะหมุนตาม ที่นี่เปลี่ยนอากาศเป็นน้ำมัน และเพิ่มสเตเตอร์ให้น้ำมันย้อนกลับมาช่วยดัน</p>
  <table><thead><tr><th>ช่วง</th><th>สเตเตอร์</th><th>ผล</th></tr></thead><tbody><tr><td>ออกตัว</td><td>อยู่นิ่ง</td><td>แรงบิด 2.2 เท่า แต่ลื่นมาก</td></tr><tr><td>เกือบเท่ารอบ</td><td>หมุนฟรี</td><td>ประสิทธิภาพสูง</td></tr><tr><td>วิ่งคงที่</td><td>หมุนตาม</td><td>ล็อกอัปต่อตรง 100%</td></tr></tbody></table>
  <h3>ความร้อน</h3><p>กำลังที่หายไปกลายเป็นความร้อนในน้ำมันเกียร์ จึงต้องมีออยล์คูลเลอร์</p>
  <div class="danger"><b>ความปลอดภัย</b> เหยียบเบรกพร้อมเร่งเครื่องค้าง (stall test) ทำได้ไม่เกิน 5 วินาทีและต้องมีครูคุม น้ำมันเดือดได้ ห้ามมีคนยืนหน้ารถ</div>`,
  steps: [
    { title: 'รถจอด เครื่องหมุน', text: 'ปั๊มเหวี่ยงน้ำมัน เทอร์ไบน์ถูกเบรกไว้', set: { ...N, sr: 0 }, focus: 'pump' },
    { title: 'น้ำมันดันเทอร์ไบน์', text: 'ปล่อยเบรก เทอร์ไบน์เริ่มหมุน', set: { ...N, sr: .2 }, focus: 'turbine' },
    { title: 'สเตเตอร์ช่วยเพิ่มแรง', text: 'หันทิศน้ำมันให้กลับมาดันปั๊ม', set: { ...N, sr: .4 }, focus: 'stator' },
    { title: 'รอบเกือบเท่ากัน', text: 'สเตเตอร์ปล่อยหมุนฟรี ไม่ขวางทางน้ำมัน', set: { ...N, sr: .92 }, focus: 'oneway' },
    { title: 'ล็อกอัป', text: 'แผ่นคลัตช์ติดฝาครอบ ไม่มีการลื่นอีก', set: { ...N, sr: .95, lock: 'on' }, focus: 'lockup' }
  ],
  controls: [
    { type: 'range', key: 'sr', label: 'รอบเทอร์ไบน์เทียบปั๊ม', min: 0, max: .97, step: .01, fmt: v => (v * 100).toFixed(0) + '%' },
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 600, max: 5000, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'seg', key: 'lock', label: 'ล็อกอัป', options: [['off', 'ปล่อย'], ['on', 'สั่งล็อก']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['stator', 'คลัตช์ทางเดียวลื่น']] }
  ],
  readout: st => { const t = torque(st); return { big: [t.tr.toFixed(2) + ' เท่า', 'แรงบิดออกเทียบแรงบิดเข้า'], rows: [['เทอร์ไบน์หมุน', t.rpm.toFixed(0) + ' รอบ/นาที'], ['แรงบิดออก (เข้า 120)', t.out.toFixed(0) + ' N·m'], ['ประสิทธิภาพ', (t.eff * 100).toFixed(0) + '%'], ['สูญเป็นความร้อน', (100 - t.eff * 100).toFixed(0) + '%']], note: FAULTS[st.fault] || (st.lock === 'on' && !t.lock ? 'กล่องยังไม่ยอมล็อก ต้องให้รอบเทอร์ไบน์เกิน 80% ก่อน ไม่อย่างนั้นรถกระตุก' : t.eff < .3 ? 'รถแทบไม่ขยับ กำลังส่วนใหญ่กลายเป็นความร้อน' : 'ค่าในภาพเป็นตัวอย่างของรถทั่วไป'), warn: st.fault !== 'none' || t.eff < .3 }; },
  quiz: [
    { q: 'ชิ้นใดต่อกับเครื่องยนต์', c: ['ใบปั๊ม', 'ใบเทอร์ไบน์', 'สเตเตอร์', 'เพลาเข้าเกียร์'], a: 0, why: 'ปั๊มเชื่อมติดฝาครอบซึ่งขันกับแผ่นขับ' },
    { q: 'ชิ้นใดทำให้แรงบิดเพิ่มขึ้น', c: ['ฝาครอบ', 'สเตเตอร์', 'แผ่นขับ', 'ปะเก็น'], a: 1, why: 'หันทิศน้ำมันให้ย้อนกลับมาช่วยดันปั๊ม' },
    { q: 'เหตุใดรถเกียร์อัตโนมัติจอดติดไฟแดงแล้วไม่ดับ', c: ['น้ำมันลื่นได้', 'ไม่มีเกียร์', 'เครื่องแรงกว่า', 'ใช้มอเตอร์'], a: 0, why: 'ปั๊มหมุนต่อได้แม้เทอร์ไบน์หยุด' },
    { q: 'ล็อกอัปมีไว้เพื่ออะไร', c: ['ลดการลื่น ประหยัดน้ำมัน', 'เพิ่มแรงบิดออกตัว', 'ถอยหลัง', 'เบรกรถ'], a: 0, why: 'ต่อตรง ไม่มีกำลังหายไปกับน้ำมัน' },
    { q: 'แรงบิดเข้า 120 นิวตันเมตร เพิ่ม 2.2 เท่า ได้เท่าใด', c: ['122', '132', '264', '300'], a: 2, why: '120 × 2.2 = 264' }
  ]
};
