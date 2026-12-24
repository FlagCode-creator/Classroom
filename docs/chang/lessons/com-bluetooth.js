import { THREE, group, add, many, mat, box, clamp } from '../kit.js';
import { codeBox, led, resistor, jumper } from './board-kit.js';
import { esp, dht, rails, phone, waves, ESP } from './mcu-kit.js';
import { screen, ink } from './show-kit.js';
import { ease } from './chassis-kit.js';
import { BLUE } from './lab-esp-kit.js';
import { mine, go, fresh, idle, pinOut } from './lab-kit.js';

/** สัญญาณบลูทูธ (dBm) ที่ระยะ d เมตร กำแพง w ชั้น และช่องความถี่ของครั้งที่ n (เรียงแบบกระโดด) */
export const level = (d, w) => -59 - 25 * Math.log10(Math.max(d, .3)) - w * 9;
export const hop = n => (n * 7 + 3) % 37;
export const STAGE = ['adv', 'scan', 'link', 'talk'];
/** สภาพการเชื่อมต่อ; ช่อง 2.4 GHz ที่ Wi-Fi รบกวนจะต้องส่งซ้ำ */
export function radio(st) {
  const s = level(st.dist, st.wall), ok = s > -92, near = clamp((s + 92) / 25), busy = st.wifi === 'on' ? 9 / 37 : 0, retry = ok ? Math.min(.95, busy + (1 - near) * .35) : 1;
  return { s, ok, retry, linked: ok && st.stage === 'talk', bars: !ok ? 0 : s > -65 ? 4 : s > -75 ? 3 : s > -84 ? 2 : 1 };
}
const CODE = ['#include <BLEDevice.h>', '', 'void setup() {', '  BLEDevice::init("ห้องคอม-1");', '  auto srv = BLEDevice::createServer();', '  auto sv = srv->createService(SV_ID);', '  temp = sv->createCharacteristic(T_ID, NOTIFY);', '  lamp = sv->createCharacteristic(L_ID, WRITE);', '  sv->start();', '  BLEDevice::startAdvertising();   // ประกาศชื่อ', '}', 'void loop() {', '  temp->setValue(readTemp());', '  temp->notify();                  // ส่งค่าใหม่', '  delay(1000);', '}'], act = st => st.stage === 'talk' ? [12, 13] : st.stage === 'link' ? [6, 7] : [9];
const told = (st, c) => { if (st.sketch?.bt && radio(st).linked) { st.heard = ((st.heard || '') + c).slice(-12); st.say = (st.say || '') + c; } };
const NAMES = { adv: 'บอร์ดประกาศชื่อตัวเอง', scan: 'มือถือค้นหา', link: 'กำลังจับคู่', talk: 'เชื่อมต่อแล้ว' };

function build(root, st) {
  const { h, cx, Y, pw, net, F, B } = esp(root, { cols: 30, x: -5.2 }); rails(root, h, F); dht(root, h, 27, B(5)); jumper(root, F(4), h(18, 'a'), 0xf08a24, { lift: 2 }); resistor(root, h(18, 'c'), h(22, 'c')); const L = led(root, h(22, 'd'), h(23, 'd'), 0x2f8bff); jumper(root, h(23, 'a'), h(23, 'f-'), 0x23262d, { lift: .4, plug: false });
  const A = [cx + 3.4, Y + .5, 0], holder = group(root), scr = phone(holder, [0, 0, 0], (g, w, H2, s = { stage: 'adv', bars: 4, temp: 30, led: 'off' }) => { g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, w, H2); g.fillStyle = '#1f5fd0'; g.fillRect(0, 0, w, 200); if (s.lines) { ink(g, s.name || 'ไม่พบอุปกรณ์', w / 2, 135, 54, '#fff', 'center', 700); ink(g, 'บอร์ดส่งมา', 50, 280, 36, '#51607a'); g.fillStyle = '#1b2130'; g.fillRect(36, 305, w - 72, 640); s.lines.forEach((x, i) => ink(g, x.slice(0, 20), 62, 375 + i * 68, 44, '#a8dba0')); ink(g, 'มือถือส่งไป', 50, 1010, 36, '#51607a'); ink(g, s.heard || '-', 50, 1090, 60, '#1f5fd0', 'left', 700); return; } ink(g, 'บลูทูธ', w / 2, 140, 60, '#fff', 'center', 700); if (!s.bars) return ink(g, 'ไม่พบอุปกรณ์', w / 2, 620, 50, '#b3241c', 'center', 700); if (s.stage === 'adv') return ink(g, 'แตะค้นหาอุปกรณ์', w / 2, 620, 46, '#51607a', 'center'); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(36, 250, w - 72, 170, 26); g.fill(); ink(g, 'ห้องคอม-1', 70, 325, 48, '#1b2233', 'left', 700); ink(g, { scan: 'แตะเพื่อเชื่อมต่อ', link: 'กำลังเชื่อมต่อ', talk: 'เชื่อมต่อแล้ว' }[s.stage], 70, 385, 36, s.stage === 'talk' ? '#1f8a4c' : '#51607a'); for (let i = 0; i < 4; i++) { g.fillStyle = i < s.bars ? '#1f5fd0' : '#cfd8e6'; g.fillRect(w - 170 + i * 28, 370 - i * 22, 20, 20 + i * 22); } if (s.stage !== 'talk') return; ink(g, 'อุณหภูมิ', w / 2, 540, 42, '#51607a', 'center'); ink(g, s.temp + ' °C', w / 2, 660, 116, '#c2410c', 'center', 700); g.fillStyle = s.led === 'on' ? '#1f5fd0' : '#c4ccd9'; g.beginPath(); g.roundRect(w / 2 - 130, 800, 260, 130, 65); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2 + (s.led === 'on' ? 65 : -65), 865, 50, 0, 7); g.fill(); ink(g, s.led === 'on' ? 'ไฟเปิด' : 'ไฟปิด', w / 2, 1010, 48, '#1b2233', 'center', 700); });
  // กำแพงอิฐ
  const walls = [0, 1, 2].map(i => { const g = group(root, { at: [1.9 + i * 1.5, 0, -1.4], part: 'wall' }); add(g, box(.7, 5.4, 6, .03), mat(0xd9d2c4, 'paper'), { at: [0, 2.7, 0] }); many(g, box(.76, .5, 1.1, .03), mat(0xb8553a, 'ceramic'), Array.from({ length: 45 }, (_, k) => [0, .4 + (k % 9) * .58, -2.4 + Math.floor(k / 9) * 1.2 + (k % 2) * .25 - .1]), { hull: false }); return g; });
  // จอความถี่ 2.4 GHz: ช่องที่กระโดด
  let n = 0; const hist = [], spec = screen(root, { at: [-3.4, 5.4, -7.6], w: 12, h: 4.4, px: 100, leg: 2.8, part: 'channels', draw: (g, w, hh, s = { wifi: 'on', linked: 0 }) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, hh); ink(g, 'ช่องความถี่ 2.4 GHz (37 ช่องข้อมูล)', 30, 56, 38, '#ffd58a'); const cw = (w - 60) / 37; if (s.wifi === 'on') { g.fillStyle = 'rgba(224,69,44,.28)'; g.fillRect(30 + 11 * cw, 80, 9 * cw, hh - 130); ink(g, 'Wi-Fi', 30 + 15.5 * cw, hh - 14, 32, '#ff9a8a', 'center'); } for (let r = 0; r < 8; r++) { const c = hist[hist.length - 1 - r]; for (let i = 0; i < 37; i++) { g.fillStyle = s.linked && c === i ? s.wifi === 'on' && i >= 11 && i < 20 ? '#ff6a4a' : '#5fc8ff' : 'rgba(255,255,255,.06)'; g.globalAlpha = s.linked && c === i ? 1 - r * .1 : 1; g.fillRect(32 + i * cw, 90 + r * 36, cw - 4, 28); } g.globalAlpha = 1; } } });
  const wa = waves(root, A, 2.2), ph = [0, 0, 0], ball = [0, 1, 2].map(() => { const m = new THREE.MeshBasicMaterial({ color: 0x5fc8ff, toneMapped: false }), o = add(root, new THREE.SphereGeometry(.2, 18, 12), m, { hull: false, shadow: false }); o.raycast = () => {}; return [o, m]; }); let x = 8, rest = 0, t = 0, last = -1, key = '';
  return { pick: id => id === 'phone' ? mine(st) ? told(st, pinOut(st, 4) ? '0' : '1') : st.stage === 'talk' ? { led: st.led === 'on' ? 'off' : 'on' } : { stage: STAGE[STAGE.indexOf(st.stage) + 1] } : null, update(dt) { const q = radio(st), my = mine(st), bt = my && st.sketch?.bt; if (my) q.linked = q.linked && !!bt; t += st.playing ? dt : 0; x = ease(x, 5 + Math.min(st.dist, 60) / 60 * 6, dt, 5); const wx = st.wall ? 1.4 + (st.wall - 1) * 1.2 : 0; holder.position.set(Math.max(x, 4 + wx), 0, 1); ph[0] = holder.position.x - .4; ph[1] = 5; ph[2] = 1; walls.forEach((w, i) => { w.visible = i < st.wall; }); const said = my ? (bt?.out || '').split('\n').slice(-9) : null, k = [st.stage, q.bars, st.temp, st.led, said, my && st.heard, bt?.name].join(); rest -= dt; if (k !== key && (!my || rest <= 0)) { key = k; rest = .12; scr.redraw({ ...st, bars: q.bars, lines: said, name: bt?.name, heard: st.heard }); } n = Math.floor(t * 5); if (n !== last) { last = n; hist.push(hop(n)); if (hist.length > 8) hist.shift(); spec({ wifi: st.wifi, linked: q.linked }); } pw(1); net(q.linked ? 1 : Math.sin(t * 6) > 0 ? .8 : 0); L.set(my ? pinOut(st, 4) : q.linked && st.led === 'on' ? 1 : 0); wa(t, st.stage === 'talk' ? .5 : 1); const ch = hop(n), hit = st.wifi === 'on' && ch >= 11 && ch < 20; ball.forEach(([o, m], i) => { const u = (t * .55 + i / 3) % 1, v = i === 1 ? 1 - u : u, on = q.ok && (q.linked || st.stage === 'link' && i < 2 || st.stage === 'scan' && i === 0); o.visible = on && !(q.retry > .3 && i === 2 && Math.sin(t * 5) > 0); o.position.set(A[0] + (ph[0] - A[0]) * v, A[1] + (ph[1] - A[1]) * v + Math.sin(v * Math.PI) * 1.8, A[2] + (ph[2] - A[2]) * v); m.color.setHex(hit && i === 0 ? 0xff6a4a : i === 1 ? 0xff9a3a : 0x5fc8ff); }); } };
}

const N = { stage: 'talk', dist: 5, wall: 0, wifi: 'on', temp: 31, led: 'off' };
export default {
  id: 'bluetooth', title: 'Bluetooth', en: 'Bluetooth Low Energy',
  view: { from: [2, 16, 28], at: [-.2, 3.2, -1.8], size: [26, 17] },
  hint: 'แตะมือถือเพื่อเชื่อมต่อและสั่งไฟ',
  state: { ...N }, build,
  lab: { tasks: BLUE, set: { stage: 'talk', dist: 5, wall: 0 }, use: [{ type: 'act', label: 'ส่งจากมือถือ', options: [['1', '1'], ['0', '0'], ['b', 'b']], run: told }, 'temp', 'dist'],
    note: 'ห้องลองโค้ดใช้ Bluetooth แบบเดิม (Classic) เพราะโค้ดสั้นกว่า BLE ของจริงใช้ได้กับ ESP32 รุ่นแรกและมือถือ Android เท่านั้น iPhone ต่อแบบนี้ไม่ได้',
    io: st => ({ board: 'esp', linked: () => radio(st).linked, dht: p => p === 27 ? { t: +st.temp, h: 60 } : null, bt() { const s = st.say; st.say = ''; return s; } }) },
  tick(st, dt) { if (fresh(st)) st.say = st.heard = ''; go(st, dt); },
  live: st => { if (mine(st)) return st.sketch ? `<b>ไฟขา 4 ${pinOut(st, 4) ? 'ติด' : 'ดับ'}</b><span>${st.sketch.bt ? radio(st).linked ? 'มือถือต่อกับบอร์ดแล้ว' : 'สัญญาณไปไม่ถึง' : 'ยังไม่ได้เปิดบลูทูธ'}</span>` : idle; const q = radio(st); return `<b>${q.ok ? NAMES[st.stage] : 'สัญญาณไปไม่ถึง'}</b><span>${q.s.toFixed(0)} dBm ที่ระยะ ${st.dist} เมตร</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE, act(st)) },
  parts: [
    ...ESP.map(p => ({ module: { ...p, key: 1, at: [-.5, .5, .4] }, antenna: { ...p, key: 1, at: [1.4, .1, 0], text: 'ใช้ร่วมกันทั้ง Wi-Fi และ Bluetooth ที่ 2.4 GHz' } }[p.id] || p)),
    { id: 'board', name: 'บอร์ดพัฒนา', en: 'Dev board', text: 'ไฟสีน้ำเงินติดค้างเมื่อเชื่อมต่อแล้ว' },
    { id: 'phone', key: 1, name: 'มือถือ', en: 'Phone', at: [1.4, 5.6, .6], text: 'คุยกับบอร์ดตรง ๆ ไม่ต้องมีเราเตอร์และอินเทอร์เน็ต' },
    { id: 'channels', key: 1, name: 'ช่องความถี่', en: 'Frequency hopping', at: [5, 1.4, .2], text: 'เปลี่ยนช่องตลอดเวลา ช่องหนึ่งถูกรบกวนก็ยังไปช่องอื่นได้' },
    { id: 'wall', name: 'กำแพง', en: 'Wall', text: 'อิฐหนึ่งชั้นลดสัญญาณราว 9 dB' },
    { id: 'sensor', key: 1, name: 'เซนเซอร์อุณหภูมิ', en: 'Temperature sensor', at: [0, 2.6, 0], text: 'ค่าใหม่ส่งเข้ามือถือทุกวินาที' },
    { id: 'led', key: 1, name: 'หลอด LED', en: 'LED', at: [0, 1.4, 0], text: 'สั่งเปิดปิดจากมือถือ' },
    { id: 'resistor', name: 'ตัวต้านทาน', en: 'Resistor', text: '220 โอห์ม จำกัดกระแส' }
  ],
  overview: `<p class="lead">Bluetooth ให้มือถือคุยกับบอร์ดโดยตรงในระยะใกล้ อยู่กลางทุ่งไม่มีอินเทอร์เน็ตก็ใช้ได้</p>
  <h3>สี่ขั้นตอน</h3><ol><li>บอร์ดประกาศชื่อซ้ำ ๆ</li><li>มือถือค้นหาและเห็นชื่อ</li><li>จับคู่และตกลงลำดับช่องความถี่</li><li>ส่งค่าและรับคำสั่ง</li></ol>
  <h3>เทียบกับ Wi-Fi</h3><table><thead><tr><th></th><th>BLE</th><th>Wi-Fi</th></tr></thead><tbody><tr><td>ระยะในอาคาร</td><td>10–20 ม.</td><td>20–40 ม.</td></tr><tr><td>กินไฟ</td><td>น้อย</td><td>มาก</td></tr><tr><td>ความเร็ว</td><td>ราว 1 Mbps</td><td>หลายสิบ Mbps</td></tr><tr><td>ใช้เราเตอร์</td><td>ไม่ใช้</td><td>ใช้</td></tr></tbody></table>
  <h3>อ่านค่าสัญญาณ dBm</h3><p>เป็นเลขติดลบ ยิ่งใกล้ศูนย์ยิ่งแรง ระยะเพิ่ม 10 เท่าค่าลดราว 25</p>
  <div class="danger"><b>ระวัง</b> ใครอยู่ใกล้ก็เห็นชื่อและลองเชื่อมต่อได้ งานจริงเช่นกลอนประตูต้องตั้งรหัสจับคู่และเข้ารหัสข้อมูล</div>`,
  steps: [
    { title: 'ประกาศชื่อ', text: 'บอร์ดส่งชื่อออกไปให้ใครก็ได้ที่ฟังอยู่', set: { ...N, stage: 'adv' }, focus: 'antenna' },
    { title: 'ค้นหา', text: 'มือถือเห็นชื่อและความแรงสัญญาณ', set: { ...N, stage: 'scan' }, focus: 'phone' },
    { title: 'จับคู่', text: 'สองฝั่งตกลงลำดับการเปลี่ยนช่อง', set: { ...N, stage: 'link' }, focus: 'channels' },
    { title: 'แลกข้อมูล', text: 'ค่าไปที่มือถือ คำสั่งกลับมาที่บอร์ด', set: { ...N, led: 'on' }, focus: 'led' },
    { title: 'เดินห่างและมีกำแพง', text: 'สัญญาณอ่อน ส่งซ้ำบ่อย จนหลุด', set: { ...N, dist: 25, wall: 2 }, focus: 'phone' }
  ],
  controls: [
    { type: 'seg', key: 'stage', label: 'ขั้นตอน', options: [['adv', 'ประกาศ'], ['scan', 'ค้นหา'], ['link', 'จับคู่'], ['talk', 'ใช้งาน']] },
    { type: 'range', key: 'dist', label: 'ระยะห่าง', min: 1, max: 60, step: 1, fmt: v => v + ' เมตร' },
    { type: 'range', key: 'wall', label: 'กำแพงอิฐ', min: 0, max: 3, step: 1, fmt: v => +v ? v + ' ชั้น' : 'ไม่มี' },
    { type: 'seg', key: 'wifi', label: 'Wi-Fi รบกวน', options: [['on', 'มี'], ['off', 'ไม่มี']] },
    { type: 'seg', key: 'led', label: 'สั่งไฟจากมือถือ', options: [['off', 'ปิด'], ['on', 'เปิด']] },
    { type: 'range', key: 'temp', label: 'อุณหภูมิ', min: 20, max: 42, step: 1, fmt: v => v + ' °C' },
    { type: 'html', live: 'code' }
  ],
  readout: st => { const q = radio(st); return { big: [q.s.toFixed(0) + ' dBm', 'ความแรงสัญญาณ'], rows: [['สถานะ', q.ok ? NAMES[st.stage] : 'ขาดการเชื่อมต่อ'], ['กำแพงหักไป', `${st.wall} × 9 = ${st.wall * 9} dB`], ['ต้องส่งซ้ำ', q.ok ? (q.retry * 100).toFixed(0) + '%' : '—'], ['รับได้ต่ำสุด', '−92 dBm']], note: q.ok ? q.retry > .4 ? 'ส่งซ้ำบ่อย ค่ามาช้าและกินแบตเตอรี่มากขึ้น' : 'แดงบนจอคือช่องที่ชน Wi-Fi ของจริงจะเลิกใช้ช่องนั้นเอง' : '<b>ไกลเกินไป</b> เดินเข้าใกล้หรือลดกำแพง', warn: !q.ok }; },
  quiz: [
    { q: 'Bluetooth ต่างจาก Wi-Fi ในบทก่อนอย่างไร', c: ['ต้องมีเราเตอร์', 'คุยกับมือถือตรง ๆ ไม่ต้องมีเราเตอร์', 'ใช้สาย', 'ไกลกว่า'], a: 1, why: 'เชื่อมต่อระหว่างอุปกรณ์สองตัวโดยตรง' },
    { q: 'สัญญาณใดแรงที่สุด', c: ['−45 dBm', '−60 dBm', '−75 dBm', '−90 dBm'], a: 0, why: 'ใกล้ศูนย์มากที่สุด' },
    { q: 'ทำไมต้องเปลี่ยนช่องความถี่ตลอด', c: ['ประหยัดไฟ', 'หลบช่องที่ถูกรบกวน', 'ให้ไกลขึ้น', 'ให้เสียงดัง'], a: 1, why: 'ช่อง 2.4 GHz ใช้ร่วมกับ Wi-Fi และเตาไมโครเวฟ' },
    { q: 'ขั้นตอนแรกที่ทำให้มือถือเห็นบอร์ดคืออะไร', c: ['ประกาศชื่อ', 'ส่งอุณหภูมิ', 'เปิดไฟ', 'ปิดเครื่อง'], a: 0, why: 'startAdvertising ส่งชื่อออกไปซ้ำ ๆ' },
    { q: 'ระยะเพิ่มจาก 1 เป็น 10 เมตร สัญญาณลดราว 25 dB จาก −59 เหลือเท่าใด', c: ['−34', '−69', '−84', '−590'], a: 2, why: '−59 − 25 = −84' }
  ]
};
