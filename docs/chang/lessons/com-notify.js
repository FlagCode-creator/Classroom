import { THREE, group, add, mat, box, cyl, D } from '../kit.js';
import { codeBox, jumper } from './board-kit.js';
import { esp, rails, router, phone, flyer, waves, ESP } from './mcu-kit.js';
import { ink } from './show-kit.js';
import { ease } from './chassis-kit.js';
import { ALERT, textOf } from './lab-esp-kit.js';
import { mine, go, fresh, idle, level, joined } from './lab-kit.js';

export const watch = () => ({ t: 0, was: 0, last: -1e9, next: 0, fly: [], msgs: [], sent: 0, opens: 0, skip: 0 });
/** เดินเวลา dt วินาที: ตัดสินว่าจะแจ้งเตือนหรือไม่ */
export function guard(p, st, dt) {
  p.t += dt; const open = st.door === 'open' ? 1 : 0; let send = 0;
  if (open && !p.was) p.opens++;
  if (st.mode === 'level') { p.next -= dt; if (open && p.next <= 0) { send = 1; p.next = 1; } } else if (open && !p.was) { if (p.t - p.last >= st.rest) send = 1; else p.skip++; }
  p.was = open;
  if (send) { p.last = p.t; p.sent++; if (st.fault === 'none') p.fly.push(0); }
  p.fly = p.fly.map(u => u + dt / 1.6).filter(u => { if (u >= 1) { p.msgs.push(p.t); if (p.msgs.length > 40) p.msgs.shift(); } return u < 1; });
  return p;
}
/** ห้องลองโค้ด: ข้อความที่โค้ดของผู้เรียนส่ง เก็บคู่กับเวลาใน text */
const inbox = st => st.box ??= { ...watch(), text: [], due: [] };
function mail(st, dt) {
  if (fresh(st)) st.box = null; go(st, dt); const p = inbox(st); if (!st.playing || !st.sketch) return; p.t += dt;
  const open = st.door === 'open' ? 1 : 0; if (open && !p.was) p.opens++; p.was = open;
  p.fly = p.fly.map(u => u + dt / 1.6).filter(u => { if (u >= 1) { p.msgs.push(p.t); p.text.push(p.due.shift()); if (p.msgs.length > 40) { p.msgs.shift(); p.text.shift(); } } return u < 1; });
}
const CODE = st => ['const int DOOR = 27;', 'bool was = false;', 'unsigned long last = 0;', '', 'void loop() {', '  bool open = digitalRead(DOOR);', ...(st.mode === 'edge' ? [`  if (open && !was && millis() - last > ${st.rest}000) {`, '    notify("ประตูห้องคอมเปิด");', '    last = millis();', '  }', '  was = open;               // จำสถานะไว้เทียบ'] : ['  if (open) {', '    notify("ประตูห้องคอมเปิด");', '    delay(1000);', '  }                         // เปิดค้าง ส่งไม่หยุด', '']), '}', 'void notify(String m) {', '  http.begin("https://api.telegram.org/bot<TOKEN>/sendMessage");', '  http.POST("chat_id=...&text=" + m);', '}'], act = st => st.p.fly.some(u => u < .4) ? [13, 14] : st.door === 'open' ? [5, 6] : [5, 10];
const hh = t => { const s = 32400 + Math.floor(t); return [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); };
const WHY = { token: '<b>Token ผิด</b> เซิร์ฟเวอร์ตอบ 401 ตรวจว่าคัดลอกจาก BotFather ครบทุกตัว', wifi: '<b>Wi-Fi หลุด</b> ระบบเตือนภัยที่ดีต้องมีไฟหรือเสียงในที่เกิดเหตุด้วย อย่าพึ่งเน็ตอย่างเดียว' };

function build(root, st) {
  const { h, cx, Y, pw, net, F, B } = esp(root, { cols: 24, x: -6.2 }); rails(root, h, F);
  // ประตูและเซนเซอร์แม่เหล็ก
  const dr = group(root, { at: [.6, 0, -5.6] }), wood = mat(0xb9773c, 'wood'); for (const x of [-2.5, 2.5]) add(dr, box(.5, 9.6, .8, .04), mat(0x7a4a24, 'wood'), { at: [x, 4.8, 0], part: 'door' }); add(dr, box(5.5, .5, .8, .04), mat(0x7a4a24, 'wood'), { at: [0, 9.6, 0], part: 'door' });
  const lf = group(dr, { at: [-2.2, 0, 0], part: 'door' }); add(lf, box(4.4, 9.2, .32, .04), wood, { at: [2.2, 4.7, 0] }); for (const y of [2.6, 6.8]) add(lf, box(3.2, 3.2, .1, .05), mat(0xc98a4c, 'wood'), { at: [2.2, y, .18] }); const kn = group(lf, { at: [4, 4.7, .3] }); add(kn, cyl(.24, .3), mat(0xe0b54a, 'steel'), { rot: [Math.PI / 2, 0, 0] }); add(kn, new THREE.SphereGeometry(.3, 20, 14), mat(0xe0b54a, 'steel'), { at: [0, 0, .28] });
  add(lf, box(1, .34, .34, .05), mat(0xf6f4ee), { at: [3.6, 9.05, .36], part: 'magnet' }); const rd = group(dr, { at: [1.4, 9.55, .58], part: 'reed' }); add(rd, box(1, .34, .34, .05), mat(0xf6f4ee), { at: [0, 0, 0] }); const lamp = new THREE.MeshBasicMaterial({ color: 0x35e07f, toneMapped: false }); add(rd, new THREE.SphereGeometry(.1, 12, 8), lamp, { at: [.3, 0, .18], hull: false });
  jumper(root, B(5), [2.1, 9.5, -4.9], 0x3aa65a, { lift: 1.4, plug: false }); jumper(root, h(20, 'b-'), [1.9, 9.5, -4.9], 0x23262d, { lift: 1.8, plug: false });
  const R = [6.6, 0, -7], rl = router(root, R), A = [cx + 3.4, Y + .5, 0], RT = [R[0], 4.4, R[2] - 1.4], P = [9, 7.4, .6];
  const scr = phone(root, [9, 0, 1.2], (g, w, H2, p = watch()) => { g.fillStyle = '#dfeaf2'; g.fillRect(0, 0, w, H2); g.fillStyle = '#2a7ab8'; g.fillRect(0, 0, w, 190); ink(g, 'แจ้งเตือนห้องคอม', w / 2, 130, 52, '#fff', 'center', 700); ink(g, '09:41', 40, 60, 28, '#fff'); const m = p.msgs.slice(-6), says = p.text?.slice(-6); m.forEach((t, i) => { const y = 230 + i * 165; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(36, y, w - 110, 138, 26); g.fill(); ink(g, says ? says[i].slice(0, 22) || '(ว่าง)' : 'ประตูห้องคอมเปิด', 66, y + 62, 42, '#b3241c', 'left', 700); ink(g, hh(t), 66, y + 112, 32, '#5b6b7a'); }); if (!m.length) ink(g, 'ยังไม่มีข้อความ', w / 2, 620, 40, '#5b6b7a', 'center'); if (p.msgs.length > 6) { g.fillStyle = '#e0452c'; g.beginPath(); g.arc(w - 60, 230, 48, 0, 7); g.fill(); ink(g, p.msgs.length + '', w - 60, 246, 44, '#fff', 'center', 700); } });
  const bell = group(root, { at: [9, 8.6, .6], part: 'phone' }), bm = mat(0xffb81a, 'gloss'); add(bell, new THREE.SphereGeometry(.55, 24, 14, 0, 7, 0, Math.PI / 2), bm); add(bell, cyl(.55, .5, .72), bm, { at: [0, -.25, 0] }); add(bell, new THREE.SphereGeometry(.16, 14, 10), bm, { at: [0, -.6, 0] });
  const F1 = [0, 1, 2].map(() => [flyer(root, A, RT, 1.4, 5), flyer(root, RT, P, 1.6, 5)]), wa = waves(root, A), wr = waves(root, RT); let a = 0, t = 0, key = '', ring = 0;
  return { pick: id => id === 'door' ? { door: st.door === 'open' ? 'shut' : 'open' } : null, update(dt) { const my = mine(st), p = my ? inbox(st) : st.p, ok = my ? joined(st) : st.fault !== 'wifi'; t += st.playing ? dt : 0; a = ease(a, st.door === 'open' ? 1 : 0, dt, 6); lf.rotation.y = -a * 70 * D; lamp.color.set(st.door === 'open' ? 0xff3a24 : 0x35e07f); const k = p.msgs.length + ',' + (p.msgs.at(-1) || 0) + my; if (k !== key) { if (p.msgs.length) ring = 1; key = k; scr.redraw(p); } ring = Math.max(0, ring - dt * .8); bell.visible = ring > 0; bell.rotation.z = Math.sin(t * 40) * .4 * ring; pw(1); net(ok ? 1 : Math.sin(t * 9) > 0 ? .8 : 0); rl.forEach((f, i) => f(i < 2 ? 1 : ok && Math.sin(t * (7 + i * 3)) > 0 ? 1 : .1)); wa(t, ok ? 1 : .25); wr(t + .3); F1.forEach(([x, y], i) => { const u = p.fly[i] ?? -1; x(u * 2); y(u * 2 - 1, 0x2f8fff); }); } };
}

const N = { door: 'shut', mode: 'edge', rest: 10, fault: 'none' };
export default {
  id: 'notify', title: 'แจ้งเตือนเข้ามือถือ', en: 'Phone alerts',
  view: { from: [2, 15, 29], at: [.3, 4, -2], size: [27, 18] },
  hint: 'แตะประตูเพื่อเปิดหรือปิด',
  state: { ...N, p: watch() }, build,
  lab: { tasks: ALERT, set: { door: 'shut', fault: 'none' }, use: ['door'],
    io: st => ({ board: 'esp', read: (n, m, t) => level(!(n === 27 && st.door === 'open'), m, t), http(q) { if (!/api\.telegram\.org\/bot.+\/sendMessage/.test(q.url)) return 404; const p = inbox(st); p.sent++; p.fly.push(0); p.due.push(textOf(q)); return 200; } }) },
  tick(st, dt) { if (mine(st)) mail(st, dt); else if (st.playing) guard(st.p, st, dt); },
  live: st => mine(st) && !st.sketch ? idle : mine(st) && !joined(st) ? '<b>กำลังต่อ Wi-Fi</b><span>รอก่อนเปิดประตู</span>' : `<b>${st.door === 'open' ? 'ประตูเปิดอยู่' : 'ประตูปิดสนิท'}</b><span>ส่งข้อความแล้ว ${(mine(st) ? inbox(st) : st.p).sent} ครั้ง จากการเปิด ${(mine(st) ? inbox(st) : st.p).opens} ครั้ง</span>`,
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE(st), act(st)) },
  parts: [
    { id: 'reed', key: 1, name: 'สวิตช์แม่เหล็ก', en: 'Reed switch', at: [0, .2, .2], text: 'แม่เหล็กอยู่ใกล้ วงจรต่อ แม่เหล็กห่าง วงจรขาด บอร์ดจึงรู้ว่าประตูเปิด' },
    { id: 'magnet', key: 1, name: 'แม่เหล็ก', en: 'Magnet', at: [3.6, 9, .5], text: 'ติดที่บานประตู ห่างสวิตช์ไม่เกิน 1–2 เซนติเมตรตอนปิด' },
    { id: 'door', key: 1, name: 'ประตู', en: 'Door', at: [-2.5, 6, .4], text: 'แตะเพื่อเปิดหรือปิด' },
    ...ESP.map(p => p.id === 'module' ? { ...p, key: 1, at: [-.5, .5, .4] } : p),
    { id: 'board', name: 'บอร์ดพัฒนา', en: 'Dev board', text: 'ขา 27 อ่านสถานะประตู ใช้ INPUT_PULLUP ในตัว' },
    { id: 'router', key: 1, name: 'เราเตอร์', en: 'Router', at: [1.8, 3.6, -1.5], text: 'ส่งข้อความออกอินเทอร์เน็ตไปที่เซิร์ฟเวอร์แชต' },
    { id: 'phone', key: 1, name: 'มือถือผู้ดูแล', en: 'Phone', at: [1.4, 5.6, .6], text: 'ได้รับข้อความผ่านแอปแชต แม้อยู่คนละจังหวัด' }
  ],
  overview: `<p class="lead">ให้บอร์ดเฝ้าประตู เครื่องร้อน หรือน้ำล้นแทนคน แล้วส่งข้อความหาเราทันที</p>
  <h3>แจ้งเมื่อสถานะเปลี่ยน</h3><p>ถ้าเขียนว่า ประตูเปิดอยู่ให้ส่ง ข้อความจะเข้าทุกวินาทีจนกว่าจะปิด ต้องเทียบกับสถานะก่อนหน้า ส่งเฉพาะตอนเปลี่ยนจากปิดเป็นเปิด</p>
  <h3>พักก่อนส่งซ้ำ</h3><p>คนเข้าออกถี่ ข้อความก็ถี่ ตั้งเวลาพักเพื่อให้ข้อความที่ได้มีความหมาย</p>
  <h3>ใช้บริการใด</h3><p>LINE Notify ปิดบริการแล้วเมื่อ 31 มีนาคม 2568 โค้ดเก่าในอินเทอร์เน็ตจึงใช้ไม่ได้ ทางเลือกฟรีคือบอตของ Telegram สร้างผ่าน BotFather แล้วได้ Token มาใส่ในบอร์ด</p>
  <div class="danger"><b>ระวัง</b> Token คือรหัสผ่านของบอต ห้ามถ่ายรูปหรือวางใน GitHub หลุดแล้วให้สร้างใหม่ทันที และอย่าใช้โครงงานนี้แทนระบบเตือนไฟไหม้มาตรฐาน</div>`,
  steps: [
    { title: 'ประตูปิด', text: 'แม่เหล็กอยู่ใกล้ วงจรต่อ บอร์ดเฝ้าดู', set: { ...N }, focus: 'magnet' },
    { title: 'ประตูเปิด', text: 'สถานะเปลี่ยน บอร์ดส่งข้อความหนึ่งครั้ง', set: { ...N, door: 'open' }, focus: 'reed' },
    { title: 'ผ่านอินเทอร์เน็ต', text: 'เราเตอร์ส่งต่อไปเซิร์ฟเวอร์แชต แล้วเข้ามือถือ', set: { ...N, door: 'open' }, focus: 'router' },
    { title: 'ถ้าเขียนโค้ดผิดวิธี', text: 'ส่งทุกวินาทีที่ประตูเปิด ข้อความท่วม', set: { ...N, door: 'open', mode: 'level' }, focus: 'phone' }
  ],
  controls: [
    { type: 'seg', key: 'door', label: 'ประตู', options: [['shut', 'ปิด'], ['open', 'เปิด']] },
    { type: 'seg', key: 'mode', label: 'วิธีแจ้งเตือน', options: [['edge', 'เมื่อเพิ่งเปิด'], ['level', 'ตลอดที่เปิด']] },
    { type: 'range', key: 'rest', label: 'พักก่อนส่งซ้ำ', min: 0, max: 60, step: 5, fmt: v => +v ? v + ' วินาที' : 'ไม่พัก' },
    { type: 'seg', key: 'fault', label: 'สถานการณ์', options: [['none', 'ปกติ'], ['wifi', 'Wi-Fi หลุด'], ['token', 'Token ผิด']] },
    { type: 'html', live: 'code' },
    { type: 'act', label: 'ข้อความ', options: [['clear', 'ล้างทั้งหมด']], run: st => { st.p = watch(); } }
  ],
  readout: st => { const p = st.p; return { big: [p.msgs.length + ' ข้อความ', 'เข้ามือถือแล้ว'], rows: [['เปิดประตู', p.opens + ' ครั้ง'], ['บอร์ดสั่งส่ง', p.sent + ' ครั้ง'], ['งดส่งเพราะยังพัก', p.skip + ' ครั้ง'], ['เปิดค้าง 1 ชั่วโมงจะได้', st.mode === 'level' ? '3,600 ข้อความ' : '1 ข้อความ']], note: WHY[st.fault] || (st.mode === 'level' ? 'ข้อความท่วมจนคนปิดเสียง แล้วพลาดเรื่องจริง' : 'ลองเปิดปิดเร็ว ๆ เวลาพักจะกันข้อความซ้ำ'), warn: st.fault !== 'none' || st.mode === 'level' }; },
  quiz: [
    { q: 'อยากได้ข้อความเดียวต่อการเปิดหนึ่งครั้ง ต้องตรวจอะไร', c: ['ประตูเปิดอยู่', 'สถานะเปลี่ยนจากปิดเป็นเปิด', 'เวลา', 'อุณหภูมิ'], a: 1, why: 'เทียบกับสถานะรอบก่อน' },
    { q: 'สวิตช์แม่เหล็กทำงานอย่างไร', c: ['แม่เหล็กใกล้แล้ววงจรต่อ', 'วัดแสง', 'ฟังเสียง', 'วัดน้ำหนัก'], a: 0, why: 'แผ่นโลหะสองแผ่นถูกดูดมาแตะกัน' },
    { q: 'โค้ด LINE Notify จากคลิปเก่าใช้ไม่ได้ เพราะอะไร', c: ['บริการปิดแล้ว', 'บอร์ดเก่า', 'สายสั้น', 'ภาษาไทย'], a: 0, why: 'ปิดบริการ 31 มีนาคม 2568' },
    { q: 'Token หลุดใน GitHub ควรทำอะไรทันที', c: ['ลบรูปโปรไฟล์', 'ยกเลิก Token เดิมและสร้างใหม่', 'รอดูก่อน', 'เปลี่ยน Wi-Fi'], a: 1, why: 'ลบไฟล์ไม่พอ คนอื่นอาจคัดลอกไปแล้ว' },
    { q: 'ส่งข้อความทุก 1 วินาทีขณะประตูเปิด 5 นาที จะได้กี่ข้อความ', c: ['5', '60', '300', '3,000'], a: 2, why: '5 × 60 = 300' }
  ]
};
