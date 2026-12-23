import { THREE, group, add, mat, box, rbox, cyl, glow, many } from '../kit.js';
import { tile, pal, zone, cells, glide, HUES } from './os-kit.js';
import { screen, ink } from './show-kit.js';
import { even, on } from './engine-kit.js';

/** หมายเลขจริงบน Linux x86-64 */
export const CALL = { write: { n: 1, name: 'แสดงข้อความ', code: 'print("สวัสดี")', arg: ['1 จอ', 'สวัสดี', '18 ไบต์'], ret: 18 }, read: { n: 0, name: 'อ่านคีย์บอร์ด', code: 'input()', arg: ['0 คีย์', 'ที่พัก', '64 ไบต์'], ret: 5 }, open: { n: 2, name: 'เปิดไฟล์', code: 'open("a.txt")', arg: ['a.txt', 'อ่าน', '—'], ret: 3 }, getpid: { n: 39, name: 'ถามเลขโปรเซส', code: 'os.getpid()', arg: ['—', '—', '—'], ret: 1204 }, exit: { n: 60, name: 'จบโปรแกรม', code: 'exit(0)', arg: ['0', '—', '—'], ret: 0 } };
export const STAGE = [['โปรแกรมเรียกฟังก์ชัน', 'app'], ['ไลบรารีใส่หมายเลขในรีจิสเตอร์', 'regs'], ['คำสั่ง syscall เปิดประตู', 'gate'], ['เคอร์เนลเปิดตารางตามหมายเลข', 'table'], ['ตัวจัดการทำงาน', 'handler'], ['ส่งผลกลับที่ rax', 'regs']];
export const stage = u => Math.min(5, Math.floor(u * 6));
/** เขียนข้อมูล total ไบต์ผ่านที่พัก buf ไบต์ ใช้กี่ครั้ง และเสียเวลาข้ามโหมดเท่าใด (ไมโครวินาที; ครั้งละ .2) */
export const batch = (total, buf) => { const n = Math.ceil(total / buf); return { n, us: n * .2 }; };

function build(root, st) {
  zone(root, { at: [-6.6, 0, 0], w: 10.6, d: 10.6, color: 0xcfe4f7, text: 'โหมดผู้ใช้', part: 'user' }); zone(root, { at: [6.4, 0, 0], w: 12.4, d: 10.6, color: 0xffd9bd, text: 'โหมดเคอร์เนล', part: 'kernel', h: .5 });
  const app = pal(root, { at: [-9.6, .16, .4], rot: [0, .5, 0], color: HUES[1], text: 'แอป', part: 'app' }), lib = group(root, { at: [-6.4, .16, -3.4], part: 'lib' }); for (let i = 0; i < 7; i++) add(lib, rbox(.42, 1.7 + i % 3 * .2, 1.2, .05), mat(HUES[i], 'paper'), { at: [-1.5 + i * .5, .95 + i % 3 * .1, 0], rot: [0, 0, i === 6 ? -.16 : 0] }); add(lib, box(4.2, .16, 1.5, .03), mat(0x8a6a4a, 'wood'), { at: [0, .08, 0] }); tile(lib, { at: [0, .3, .8], w: 2.4, h: .5, d: .06, text: 'libc', size: .38 });
  const code = tile(root, { at: [-9.4, 4.3, .4], w: 4.2, h: 1, d: .16, size: .48, part: 'code', color: 0x1b2836, tint: '#ffd58a' });
  const rg = cells(root, 4, { at: [-4.3, .3, 2.2], w: 2.3, h: .82, d: .34, cols: 1, gap: .12, lie: 1, part: 'regs', size: .36 }); rg.g.position.z = .2;
  // ประตูหมุน
  const gt = group(root, { at: [-.6, 0, 0], part: 'gate' }), stone = mat(0x8d7763, 'cast'); for (const z of [-1.5, 1.5]) add(gt, rbox(.9, 3.8, .8, .1), stone, { at: [0, 1.9, z] }); add(gt, rbox(1.1, .7, 4, .1), stone, { at: [0, 4, 0] }); tile(gt, { at: [0, 4, 2.04], w: 1.1, h: .6, d: .06, text: 'syscall', size: .3 }); const door = group(gt, { at: [0, .2, -1.1] }); add(door, box(.16, 3.2, 2.2, .03), mat(0xd8402c, 'gloss'), { at: [0, 1.7, 1.1] }); add(door, cyl(.12, .3), mat(0xe6b545, 'steel'), { at: [-.2, 1.6, 1.9], rot: [0, 0, 1.57] });
  many(root, rbox(.7, .5, .94, .06), mat(0xb9a58e, 'cast'), [...Array(5)].flatMap((_, r) => [-4.7, -3.7, -2.7, 2.7, 3.7, 4.7].map(z => [-.6, .28 + r * .54, z + (r % 2 ? .1 : -.1)])), { part: 'gate' });
  const keys = Object.keys(CALL).sort((a, b) => CALL[a].n - CALL[b].n), tb = cells(root, 5, { at: [3.6, 6.1, -4], w: 4.4, h: .82, cols: 1, gap: .1, part: 'table', size: .42 }), hd = keys.map((k, i) => ({ k, p: pal(root, { at: [6.6 + i * 1.32, .5, -3.2], color: HUES[[2, 0, 3, 4, 5][i]], text: k, k: .78, part: 'handler' }) })), st0 = group(root, { at: [3.6, .5, -4.2], part: 'table' }); add(st0, box(4.8, 1.6, .3, .04), mat(0x8a6a4a, 'wood'), { at: [0, .8, 0] });
  const scr = screen(root, { at: [8.6, 3.6, 2.2], rot: [0, -.25, 0], w: 5.4, h: 3, px: 110, leg: 1.4, part: 'device', draw: (g, w, h, k = 'write', s = 0) => { g.fillStyle = '#10202c'; g.fillRect(0, 0, w, h); ink(g, 'อุปกรณ์และผล', 26, 48, 34, '#ffd58a'); const c = CALL[k]; if (s < 4) return ink(g, 'รอคำสั่ง', w / 2, h / 2 + 30, 48, '#6f8496', 'center'); ink(g, { write: 'สวัสดี', read: 'ได้ตัวอักษร 5 ตัว', open: 'ไฟล์หมายเลข 3', getpid: 'PID 1204', exit: 'ปิดโปรแกรมแล้ว' }[k], w / 2, h / 2 + 40, 62, '#8ff0b0', 'center', 700); } });
  const ball = add(root, new THREE.SphereGeometry(.34, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false }), { hull: false, shadow: false }), gl = glow(0xff9a3a); root.add(gl); ball.raycast = () => {}; let key = '', t = 0, d = 0;
  return { update(dt) { t += st.playing ? dt : 0; const c = CALL[st.call], s = stage(st.u), f = st.u * 6 - s, hi = keys.indexOf(st.call), P = [[-9.6, 3.4, 1], [-6.4, 2.6, -2.2], [-4.3, 1.1, .6], [-.6, 1.8, 0], [3.6, 6.1 - hi * .92, -3.5], [6.6 + hi * 1.32, 2.9, -2.4], [-4.3, 1.1, .6]], W = [[P[0], P[1]], [P[1], P[2]], [P[2], P[3], [1.4, 1.8, 0]], [[1.4, 1.8, 0], P[4]], [P[4], P[5], [7.6, 3.8, 1.8]], [[7.6, 3.8, 1.8], [-.6, 1.8, 0], P[6]]][s], p = on(even(W, 30), Math.min(.999, f * 1.25)); ball.position.set(...p); gl.position.set(...p); gl.scale.setScalar(2.2); const col = s === 5 ? 0x2fae5f : 0xff5a1f; ball.material.color.set(col); gl.material.color.set(col); d += ((s === 2 || s === 5 && f < .7 ? 1 : 0) - d) * Math.min(1, dt * 8); door.rotation.y = -d * 1.5; code.set(c.code); if (key !== st.call + s) { key = st.call + s; const put = s > 0; ['rax', 'rdi', 'rsi', 'rdx'].forEach((n, i) => rg(i, `${n} = ${!put ? '—' : i ? c.arg[i - 1] : s === 5 ? c.ret : c.n}`, !put ? 0xffffff : i ? 0xdcecff : s === 5 ? 0xb8f0c8 : 0xffd08a)); keys.forEach((k, i) => tb(i, `${CALL[k].n}   ${k}`, s >= 3 && s < 5 && k === st.call ? 0xffc48a : 0xffffff)); scr(st.call, s); } hd.forEach((h, i) => { const on = h.k === st.call && s === 4; glide(h.p.g, [6.6 + i * 1.32, .5, on ? -.6 : -3.2], dt); h.p.look(h.k === st.call && s >= 3 ? 1 : 0); h.p.walk(t, on ? 1 : 0); }); app.look(s === 0 || s === 5 ? 1 : 0); } };
}

const N = { call: 'write', u: 0, total: 1000000, buf: 4096 };
export default {
  id: 'syscall', title: 'ซิสเต็มคอล', en: 'System calls',
  view: { from: [-1, 13, 31], at: [.4, 3, -.4], size: [24.6, 14.4] },
  state: { ...N }, build,
  tick(st, dt) { if (st.playing) st.u = (st.u + dt / 11) % 1; },
  live: st => `<b>${CALL[st.call].name}</b><span>${stage(st.u) + 1}. ${STAGE[stage(st.u)][0]}</span>`,
  parts: [
    { id: 'app', key: 1, name: 'โปรแกรม', en: 'Program', at: [0, 2.9, 0], text: 'เรียกฟังก์ชันธรรมดา เช่น print' }, { id: 'lib', key: 1, name: 'ไลบรารี', en: 'C library', at: [0, 1.8, .4], text: 'แปลงคำสั่งง่าย ๆ เป็นซิสเต็มคอลที่ถูกรูปแบบ' },
    { id: 'regs', key: 1, name: 'รีจิสเตอร์', en: 'Registers', at: [-1, .3, 2.6], text: 'rax เก็บหมายเลข ช่องอื่นเก็บข้อมูลประกอบ ผลกลับมาที่ rax' }, { id: 'gate', key: 1, name: 'คำสั่ง syscall', en: 'syscall instruction', at: [0, 4.3, .8], text: 'เปลี่ยนโหมดและกระโดดเข้าเคอร์เนลที่จุดเดียวซึ่งกำหนดไว้แล้ว' },
    { id: 'table', key: 1, name: 'ตารางซิสเต็มคอล', en: 'System call table', at: [-1.6, 0, .2], text: 'หมายเลขชี้ไปยังโค้ดของเคอร์เนล หมายเลขผิดก็ถูกปฏิเสธ' }, { id: 'handler', key: 1, name: 'ตัวจัดการ', en: 'Handlers', at: [0, 2.9, 0], text: 'ตรวจสิทธิ์และตรวจค่าที่ส่งมา แล้วจึงทำงาน' }, { id: 'device', key: 1, name: 'อุปกรณ์และผล', en: 'Device', at: [2, 1, .2], text: 'จอ ไฟล์ หรือข้อมูลที่ขอ' },
    { id: 'code', name: 'โค้ดที่เขียน', en: 'Source line', text: 'บรรทัดเดียว แต่เบื้องหลังเดินหกขั้น' }, { id: 'user', name: 'พื้นที่ผู้ใช้', en: 'User space', text: 'บิตโหมดเป็น 1' }, { id: 'kernel', name: 'พื้นที่เคอร์เนล', en: 'Kernel space', text: 'บิตโหมดเป็น 0' }
  ],
  overview: `<p class="lead">ซิสเต็มคอลคือใบคำร้องที่โปรแกรมยื่นให้เคอร์เนล มีหมายเลขและช่องกรอกชัดเจน</p>
  <h3>ใช้บ่อย</h3><table><tr><th>หมายเลข</th><th>ชื่อ</th><th>ทำอะไร</th></tr><tr><td>0</td><td>read</td><td>อ่าน</td></tr><tr><td>1</td><td>write</td><td>เขียน</td></tr><tr><td>2</td><td>open</td><td>เปิดไฟล์</td></tr><tr><td>39</td><td>getpid</td><td>ถามเลขโปรเซส</td></tr><tr><td>60</td><td>exit</td><td>จบโปรแกรม</td></tr></table><p>หมายเลขของ Linux 64 บิต ระบบอื่นใช้เลขต่างกัน</p>
  <h3>ทำไมต้องมีที่พักข้อมูล</h3><p>ข้ามโหมดหนึ่งครั้งเสียเวลาราว 0.2 ไมโครวินาที เขียน 1,000,000 ไบต์ทีละไบต์ เสีย 200,000 ไมโครวินาที เขียนทีละ 4,096 ไบต์ ใช้ 245 ครั้ง เสียแค่ 49</p>
  <p class="note">ใน Linux พิมพ์ <code>strace ls</code> จะเห็นซิสเต็มคอลทุกครั้งที่คำสั่ง ls เรียก</p>`,
  steps: STAGE.map(([title, focus], i) => ({ title, text: ['print("สวัสดี") ดูเหมือนง่าย', 'ใส่ 1 ที่ rax แปลว่า write', 'บิตโหมดเปลี่ยนจาก 1 เป็น 0', 'ช่องที่ 1 ชี้ไปที่ write', 'ส่งตัวอักษรไปที่จอ', 'rax = 18 แปลว่าเขียนได้ 18 ไบต์ อักษรไทยตัวละ 3 ไบต์'][i], set: { ...N, u: (i + .02) / 6 }, focus })),
  controls: [
    { type: 'seg', key: 'call', label: 'โปรแกรมอยาก', options: Object.entries(CALL).map(([k, c]) => [k, c.name]) }, { type: 'range', key: 'u', label: 'เลื่อนดูทีละขั้น', min: 0, max: .99, step: .01, fmt: v => STAGE[stage(v)][0] },
    { type: 'range', key: 'total', label: 'ข้อมูลที่จะเขียน (คำนวณ)', min: 10000, max: 5000000, step: 10000, fmt: v => (+v).toLocaleString() + ' ไบต์' }, { type: 'seg', key: 'buf', label: 'เขียนครั้งละ', options: [[1, '1 ไบต์'], [512, '512'], [4096, '4,096'], [65536, '65,536']] }
  ],
  readout: st => { const b = batch(+st.total, +st.buf), one = batch(+st.total, 1); return { big: [b.n.toLocaleString() + ' ครั้ง', 'ซิสเต็มคอลที่ต้องเรียก'], rows: [['คิดจาก', `${(+st.total).toLocaleString()} ÷ ${(+st.buf).toLocaleString()}`], ['เวลาข้ามโหมด', b.us >= 1000 ? (b.us / 1000).toFixed(1) + ' ms' : b.us.toFixed(1) + ' µs'], ['ถ้าเขียนทีละไบต์', (one.us / 1000).toFixed(0) + ' ms'], ['หมายเลขที่ใช้', `${CALL[st.call].n} ${st.call}`]], note: +st.buf === 1 ? '<b>ช้ามาก</b> ข้ามโหมดทุกไบต์' : 'ฟังก์ชันมาตรฐานรวมข้อมูลไว้ในที่พักให้อยู่แล้ว', warn: +st.buf === 1 }; },
  quiz: [
    { q: 'ซิสเต็มคอลคืออะไร', c: ['การโทรศัพท์', 'คำขอจากโปรแกรมถึงเคอร์เนล', 'ชื่อไวรัส', 'สายไฟ'], a: 1, why: 'เป็นทางเข้าเคอร์เนลที่ถูกกติกา' }, { q: 'เคอร์เนลรู้ได้อย่างไรว่าขออะไร', c: ['เดา', 'ดูหมายเลขในรีจิสเตอร์', 'ถามผู้ใช้', 'ดูสีจอ'], a: 1, why: 'เช่น 1 คือ write บน Linux 64 บิต' }, { q: 'เขียน 8,192 ไบต์ ครั้งละ 4,096 เรียกกี่ครั้ง', c: ['1', '2', '4', '8192'], a: 1, why: '8,192 ÷ 4,096 = 2' }, { q: 'ทำไมเขียนทีละไบต์จึงช้า', c: ['ดิสก์เล็ก', 'ต้องข้ามโหมดทุกไบต์', 'จอกว้าง', 'แรมหาย'], a: 1, why: 'รวมเป็นก้อนแล้วเขียนครั้งเดียวเร็วกว่า' }, { q: 'ผลของซิสเต็มคอลกลับมาทางไหน', c: ['รีจิสเตอร์ rax', 'ลำโพง', 'อีเมล', 'ปุ่มเปิดเครื่อง'], a: 0, why: 'ค่าติดลบหมายถึงเกิดข้อผิดพลาด' }
  ]
};
