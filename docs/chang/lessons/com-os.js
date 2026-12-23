import { THREE, group, add, many, mat, box, cyl, rbox, glow } from '../kit.js';
import { tile, core, HUES, css } from './os-kit.js';
import { screen, ink } from './show-kit.js';
import { even, on } from './engine-kit.js';

const APP = { doc: { name: 'พิมพ์เอกสาร', act: 'บันทึกไฟล์', mgr: 'file', hw: 'disk' }, music: { name: 'ฟังเพลง', act: 'ส่งเสียง', mgr: 'dev', hw: 'sound' }, web: { name: 'เปิดเว็บ', act: 'ขอข้อมูล', mgr: 'net', hw: 'lan' }, game: { name: 'เกม', act: 'ขอหน่วยความจำ', mgr: 'mem', hw: 'ram' }, calc: { name: 'คำนวณ', act: 'ขอเวลาซีพียู', mgr: 'proc', hw: 'cpu' } };
const MGR = { proc: 'จัดคิวงาน', mem: 'จัดหน่วยความจำ', file: 'จัดไฟล์', dev: 'คุมอุปกรณ์', net: 'เครือข่าย' }, HW = { cpu: 'ซีพียู', ram: 'แรม', disk: 'SSD', sound: 'ลำโพง', lan: 'การ์ดเครือข่าย' };
/** จำนวนชุดคำสั่งคุมอุปกรณ์ที่ต้องเขียน: ไม่มีระบบ = ทุกโปรแกรมเขียนเองทุกอุปกรณ์ */
export const drivers = (apps, devs, os) => os === 'yes' ? apps + devs : apps * devs;
export const route = k => [APP[k].mgr, APP[k].hw];

function build(root, st) {
  const X = i => (i - 2) * 3.7, AK = Object.keys(APP), MK = Object.keys(MGR), HK = Object.keys(HW), slabOf = (y, w, d, c, part, t) => { const g = group(root, { part }); add(g, rbox(w, .5, d, .16), mat(c, 'gloss'), { at: [0, y, 0] }); tile(g, { at: [0, y, d / 2 + .06], w: 7, h: .46, d: .06, text: t, size: .36, color: 0xffffff }); return g; };
  slabOf(.25, 20, 7.4, 0x9fb6c8, 'hardware', 'ฮาร์ดแวร์'); const ks = group(root), kp = slabOf(4.25, 20, 6.6, 0xf0a060, 'kernel', 'เคอร์เนลของระบบปฏิบัติการ'); ks.add(kp); slabOf(8.25, 20, 5.8, 0xb7dcc0, 'apps', 'โปรแกรม');
  for (const x of [-9.6, 9.6]) for (const z of [-2.4, 2.4]) add(root, cyl(.16, 8), mat(0xc3cad1, 'steel'), { at: [x, 4.2, z], part: 'frame' });
  // โปรแกรม: หน้าต่างลอยเหนือชั้นบน
  const ap = AK.map((k, i) => { const g = group(root, { at: [X(i), 8.5, 0], part: 'app-' + k }), p = screen(g, { at: [0, 1.75, 0], w: 3, h: 2.2, px: 120, part: 'app-' + k, frame: HUES[i], draw: (c, w, h, s = 0) => { c.fillStyle = '#fffaf3'; c.fillRect(0, 0, w, h); c.fillStyle = css(HUES[i]); c.fillRect(0, 0, w, 58); ink(c, APP[k].name, 16, 42, 34, '#fff', 'left', 700); c.fillStyle = '#d8dfe8'; if (k === 'doc') for (let j = 0; j < 5; j++) c.fillRect(24, 84 + j * 32, w - 50 - j % 3 * 60, 14); else if (k === 'music') for (let j = 0; j < 12; j++) { c.fillStyle = css(HUES[i]); const v = 20 + (j * 37 % 90); c.fillRect(24 + j * 26, 236 - v, 18, v); } else if (k === 'web') { c.fillRect(24, 76, w - 48, 26); c.fillStyle = '#9fc4ec'; c.fillRect(24, 116, 130, 110); c.fillStyle = '#d8dfe8'; for (let j = 0; j < 4; j++) c.fillRect(170, 120 + j * 28, 150, 14); } else if (k === 'game') { c.fillStyle = '#9fd8f5'; c.fillRect(0, 58, w, h); c.fillStyle = '#5aa05a'; c.fillRect(0, 210, w, 60); c.fillStyle = '#e0503a'; c.fillRect(110, 160, 50, 50); c.fillStyle = '#f7c21e'; c.beginPath(); c.arc(270, 110, 26, 0, 7); c.fill(); } else { ink(c, '12 × 34 =', 24, 130, 42, '#1b2233'); ink(c, '408', 24, 200, 60, '#c2410c', 'left', 700); } if (s) { c.strokeStyle = '#ff5a1f'; c.lineWidth = 14; c.strokeRect(6, 6, w - 12, h - 12); } } }); return p; });
  const mg = MK.map((k, i) => { const t = tile(ks, { at: [X(i), 5.25, 0], w: 3.2, h: 1.4, d: 2.6, text: MGR[k], size: .44, color: 0xffffff, part: 'm-' + k }); return t; });
  // อุปกรณ์จริงชั้นล่าง
  core(root, { at: [X(0), .5, 0], w: 2, part: 'cpu', text: 'CPU' }); const G = i => group(root, { at: [X(i), .5, 0], part: HK[i] }), chip = mat(0x1a1c21, 'plastic'), gold = mat(0xe6b545, 'steel'), pcb = mat(0x14503c, 'gloss');
  { const g = G(1); for (const z of [-.7, 0, .7]) { add(g, box(3, 1.2, .1, .02), pcb, { at: [0, .75, z] }); many(g, box(.45, .6, .1, .02), chip, [-1.1, -.55, 0, .55, 1.1].map(x => [x, .85, z + .1])); many(g, box(.08, .18, .12), gold, Array.from({ length: 26 }, (_, j) => [-1.35 + j * .108, .2, z]), { hull: false }); } }
  { const g = G(2); add(g, rbox(3, .5, 2.1, .1), mat(0x3a4656, 'brushed'), { at: [0, .27, 0] }); tile(g, { at: [0, .55, 0], w: 2.2, h: 1.3, d: .06, lie: 1, text: 'SSD', size: .7 }); }
  const cone = (() => { const g = G(3); add(g, rbox(1.9, 2.5, 1.5, .14), mat(0x2b2f37, 'plastic'), { at: [0, 1.27, 0] }); const c = add(g, cyl(.66, .2, .4), mat(0xf0803a, 'rubber'), { at: [0, .95, .78], rot: [Math.PI / 2, 0, 0] }); add(g, cyl(.32, .14), mat(0xc3cad1, 'steel'), { at: [0, 2, .76], rot: [Math.PI / 2, 0, 0] }); return c; })();
  { const g = G(4); add(g, box(2.6, 1.7, .12, .02), pcb, { at: [0, .95, 0] }); add(g, box(.8, .7, .16, .02), chip, { at: [.4, 1, .12] }); add(g, box(.9, .9, .9, .04), mat(0xc3cad1, 'steel'), { at: [-1, .95, .4] }); add(g, box(.6, .5, .1), chip, { at: [-1, .92, .87], hull: false }); many(g, box(.08, .2, .12), gold, Array.from({ length: 14 }, (_, j) => [-.3 + j * .11, .14, 0]), { hull: false }); }
  // สายตรงจากทุกโปรแกรมไปทุกอุปกรณ์ เมื่อไม่มีระบบปฏิบัติการ
  const web = group(root, { part: 'mess' }); AK.forEach((_, i) => HK.forEach((_, j) => { const a = new THREE.Vector3(X(i), 8, 1.2), b = new THREE.Vector3(X(j), 2.4, 1.2), o = add(web, cyl(.05, a.distanceTo(b)), mat(HUES[i], 'gloss'), { at: a.clone().lerp(b, .5).toArray(), hull: false, shadow: false }); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }));
  const ball = add(root, new THREE.SphereGeometry(.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false }), { hull: false, shadow: false }), gl = glow(0xff9a3a), lab = tile(root, { w: 3.6, h: .8, d: .1, size: .42, part: 'ask' }); root.add(gl); ball.raycast = () => {}; let key = '', t = 0;
  return { pick: id => id.startsWith('app-') ? { app: id.slice(4), u: 0 } : null, update(dt) { t += st.playing ? dt : 0; const yes = st.os === 'yes', [m, h] = route(st.app), i = AK.indexOf(st.app), j = MK.indexOf(m), k = HK.indexOf(h); ks.visible = yes; web.visible = !yes; if (key !== st.app + yes) { key = st.app + yes; ap.forEach((d, n) => d(n === i ? 1 : 0)); mg.forEach((d, n) => d.set(MGR[MK[n]], n === j ? 0xffc48a : 0xffffff)); } const P = yes ? [[X(i), 8.6, 2.2], [X(i), 6.6, 2.6], [X(j), 6, 1.9], [X(j), 3.6, 2.6], [X(k), 2.6, 1.9]] : [[X(i), 8.6, 2.2], [X(k), 2.6, 1.9]], w = even(P, 60), u = st.u, v = u < .5 ? u * 2 : 2 - u * 2, p = on(w, Math.min(v, .999)); ball.position.set(...p); gl.position.set(...p); gl.scale.setScalar(2); const c = u < .5 ? 0xff5a1f : 0x2fae5f; ball.material.color.set(c); gl.material.color.set(c); lab.g.position.set(p[0], p[1] + .8, p[2] + .3); lab.set(u < .5 ? APP[st.app].act : 'เสร็จแล้ว', 0xffffff); cone.scale.y = 1 + (st.app === 'music' ? Math.sin(t * 30) * .18 : 0); } };
}

const N = { app: 'doc', os: 'yes', apps: 5, devs: 5 };
export default {
  id: 'os', title: 'ระบบปฏิบัติการคืออะไร', en: 'What an operating system does',
  view: { from: [5, 12, 33], at: [0, 5.8, 0], size: [23.5, 15.4] },
  hint: 'แตะโปรแกรมชั้นบนเพื่อดูเส้นทางคำขอ',
  state: { ...N, u: 0 }, build,
  tick(st, dt) { if (st.playing) st.u = (st.u + dt / 4.5) % 1; },
  live: st => `<b>${APP[st.app].name} ${APP[st.app].act}</b><span>${st.os === 'yes' ? `ผ่านส่วน${MGR[APP[st.app].mgr]} ไปที่${HW[APP[st.app].hw]}` : 'ไม่มีระบบ โปรแกรมต้องคุมอุปกรณ์เอง'}</span>`,
  parts: [
    { id: 'app-doc', key: 1, name: 'โปรแกรม', en: 'Applications', at: [-1, 2.6, .2], text: 'รู้แค่ว่าอยากได้อะไร ไม่ต้องรู้ว่าอุปกรณ์ทำงานอย่างไร' },
    { id: 'kernel', key: 1, name: 'เคอร์เนล', en: 'Kernel', at: [9.4, 4.4, 2.6], text: 'หัวใจของระบบปฏิบัติการ คุมทุกอุปกรณ์แทนโปรแกรม' },
    { id: 'm-proc', key: 1, name: 'ส่วนจัดคิวงาน', en: 'Process manager', at: [-1.2, .4, 1.3], text: 'แบ่งเวลาซีพียูให้ทุกโปรแกรม' },
    { id: 'm-mem', name: 'ส่วนจัดหน่วยความจำ', en: 'Memory manager', text: 'แบ่งแรมและกันไม่ให้โปรแกรมอ่านของกัน' }, { id: 'm-file', name: 'ส่วนจัดไฟล์', en: 'File system', text: 'จำว่าไฟล์อยู่ตรงไหนในดิสก์' }, { id: 'm-dev', name: 'ส่วนคุมอุปกรณ์', en: 'Device drivers', text: 'ไดรเวอร์แปลคำสั่งกลางให้อุปกรณ์แต่ละรุ่น' }, { id: 'm-net', name: 'ส่วนเครือข่าย', en: 'Network stack', text: 'รับส่งข้อมูลกับเครื่องอื่น' },
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [-1, .4, 1], text: 'มีไม่กี่คอร์ แต่โปรแกรมมีเป็นร้อย' }, { id: 'ram', key: 1, name: 'แรม', en: 'RAM', at: [0, 1.2, .8], text: 'ต้องแบ่งกันใช้' }, { id: 'disk', key: 1, name: 'SSD', en: 'Storage', at: [.9, .5, 1], text: 'เก็บไฟล์ของทุกโปรแกรม' }, { id: 'sound', key: 1, name: 'ลำโพง', en: 'Speaker', at: [.8, 2, .8], text: 'หลายโปรแกรมส่งเสียงพร้อมกันได้ เพราะระบบผสมให้' }, { id: 'lan', key: 1, name: 'การ์ดเครือข่าย', en: 'Network card', at: [1.2, 1.4, .1], text: 'รับส่งแพ็กเก็ตผ่านสายหรือ Wi-Fi' },
    { id: 'ask', name: 'คำขอ', en: 'Request', text: 'สีส้มคือขอ สีเขียวคือได้คำตอบ' }, { id: 'hardware', name: 'ชั้นฮาร์ดแวร์', en: 'Hardware layer', text: 'ของที่จับต้องได้' }, { id: 'apps', name: 'ชั้นโปรแกรม', en: 'Application layer', text: 'สิ่งที่ผู้ใช้เห็น' }
  ],
  overview: `<p class="lead">ระบบปฏิบัติการคือผู้จัดการกลาง โปรแกรมขอ ระบบหาให้ แล้วดูแลไม่ให้แย่งกัน</p>
  <h3>ทำงานห้าอย่าง</h3><ul><li>แบ่งเวลาซีพียู</li><li>แบ่งแรม</li><li>จัดไฟล์</li><li>คุมอุปกรณ์ผ่านไดรเวอร์</li><li>รับส่งข้อมูลเครือข่าย</li></ul>
  <h3>ถ้าไม่มีล่ะ</h3><p>5 โปรแกรมกับ 5 อุปกรณ์ ทุกโปรแกรมต้องเขียนชุดคุมอุปกรณ์เอง รวม 5 × 5 = 25 ชุด มีระบบกลางเหลือ 5 + 5 = 10 ชุด เพิ่มเป็นอย่างละ 100 จะต่างกัน 10,000 กับ 200</p>
  <h3>ตัวอย่าง</h3><p>Windows, Linux, macOS, Android และ iOS เว็บเซิร์ฟเวอร์ส่วนใหญ่ใช้ Linux มือถือ Android ก็ใช้เคอร์เนลของ Linux</p>`,
  steps: [
    { title: 'โปรแกรมขอ', text: 'กดบันทึกเอกสาร โปรแกรมส่งคำขอลงไป', set: { ...N, u: 0 }, focus: 'app-doc' },
    { title: 'เคอร์เนลรับเรื่อง', text: 'ส่วนจัดไฟล์หาที่ว่างในดิสก์', set: { ...N, u: .2 }, focus: 'm-file' },
    { title: 'อุปกรณ์ทำงาน', text: 'SSD เขียนข้อมูล', set: { ...N, u: .45 }, focus: 'disk' },
    { title: 'หลายโปรแกรมพร้อมกัน', text: 'แต่ละคำขอไปคนละส่วน', set: { ...N, app: 'music', u: 0 }, focus: 'sound' },
    { title: 'ถ้าไม่มีระบบปฏิบัติการ', text: 'ทุกโปรแกรมต้องต่อกับทุกอุปกรณ์เอง', set: { ...N, os: 'no' }, focus: 'app-doc' }
  ],
  controls: [
    { type: 'seg', key: 'app', label: 'โปรแกรมที่ใช้', options: AKs() },
    { type: 'seg', key: 'os', label: 'ระบบปฏิบัติการ', options: [['yes', 'มี'], ['no', 'ไม่มี']] },
    { type: 'range', key: 'apps', label: 'จำนวนโปรแกรม (คำนวณ)', min: 1, max: 100, step: 1, fmt: v => v + ' ตัว' },
    { type: 'range', key: 'devs', label: 'จำนวนอุปกรณ์ (คำนวณ)', min: 1, max: 100, step: 1, fmt: v => v + ' ชนิด' }
  ],
  readout: st => { const a = drivers(+st.apps, +st.devs, 'no'), b = drivers(+st.apps, +st.devs, 'yes'); return { big: [(st.os === 'yes' ? b : a).toLocaleString() + ' ชุด', 'โค้ดที่ต้องเขียนเพื่อคุมอุปกรณ์'], rows: [['ไม่มีระบบ', `${st.apps} × ${st.devs} = ${a.toLocaleString()}`], ['มีระบบ', `${st.apps} + ${st.devs} = ${b.toLocaleString()}`], ['ลดลง', a > b ? ((1 - b / a) * 100).toFixed(0) + '%' : '0%']], note: 'เปลี่ยนเครื่องพิมพ์ใหม่ แก้แค่ไดรเวอร์ตัวเดียว โปรแกรมทุกตัวใช้ได้ทันที', warn: false }; },
  quiz: [
    { q: 'หน้าที่หลักของระบบปฏิบัติการคืออะไร', c: ['ทำให้จอสวย', 'จัดการฮาร์ดแวร์และแบ่งให้โปรแกรมใช้', 'พิมพ์เอกสาร', 'เพิ่มแรม'], a: 1, why: 'เป็นตัวกลางระหว่างโปรแกรมกับอุปกรณ์' },
    { q: 'ไดรเวอร์คืออะไร', c: ['โปรแกรมที่แปลคำสั่งให้อุปกรณ์แต่ละรุ่น', 'คนขับรถ', 'สายไฟ', 'ไวรัส'], a: 0, why: 'ระบบใช้คำสั่งกลาง ไดรเวอร์แปลงให้ตรงรุ่น' },
    { q: '8 โปรแกรม 6 อุปกรณ์ ไม่มีระบบกลาง ต้องเขียนกี่ชุด', c: ['14', '48', '64', '86'], a: 1, why: '8 × 6 = 48' },
    { q: 'ข้อใดไม่ใช่ระบบปฏิบัติการ', c: ['Linux', 'Android', 'Microsoft Word', 'Windows'], a: 2, why: 'Word เป็นโปรแกรมที่ทำงานบนระบบ' },
    { q: 'ส่วนใดของระบบที่จำว่าไฟล์อยู่ตรงไหน', c: ['ส่วนจัดคิวงาน', 'ส่วนจัดไฟล์', 'ส่วนเครือข่าย', 'ส่วนจัดหน่วยความจำ'], a: 1, why: 'เรียกว่าระบบไฟล์' }
  ]
};
function AKs() { return Object.entries(APP).map(([k, a]) => [k, a.name]); }
