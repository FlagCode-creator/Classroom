import { THREE, add, many, group, mat, box, cyl, rbox, tube, curve, dots, glow, paint, rnd, mix } from '../kit.js';
import { PITCH, H, TOP, FACE, label, breadboard, jumper, resistor, led, chip, tiny, dotLed, codeBox } from './board-kit.js';
import { esp, dht, router, phone, COL0 } from './mcu-kit.js';
import { even, on } from './engine-kit.js';
import { WEB } from './lab-esp-kit.js';
import { mine, go, fresh, idle, pinOut, joined } from './lab-kit.js';

const DEAD = -85;
/** ความแรงสัญญาณในอาคารโดยประมาณ (dBm) ที่ระยะ d เมตร */
export const rssi = d => -40 - 30 * Math.log10(Math.max(d, 1));
/** สภาพการเชื่อมต่อ: ต่อได้ไหม และกี่ขีด */
export function link(st) {
  const s = rssi(st.dist), ok = st.fault === 'none' && s > DEAD;
  return { s, ok, bars: ok ? s > -60 ? 4 : s > -70 ? 3 : s > -79 ? 2 : 1 : 0, why: st.fault !== 'none' ? st.fault : s > DEAD ? '' : 'far' };
}
/** เดินคำสั่งจากมือถือ: ครึ่งแรกส่งไป ครึ่งหลังตอบกลับ */
export function step(st, dt) {
  if (mine(st)) return surf(st, dt);
  if (!link(st).ok) { st.trip = 0; return; }
  if (st.trip === 0 && st.want !== st.led) st.trip = 1e-3;
  if (st.trip > 0) { st.trip += dt / 2.4; if (st.trip >= .5) st.led = st.want; if (st.trip >= 1) st.trip = 0; }
}
/** ห้องลองโค้ด: มือถือเปิดหน้า st.path คำขอถึงบอร์ดครึ่งทาง (due) แล้วรอ server.send ตอบ (back) */
function surf(st, dt) {
  if (fresh(st)) Object.assign(st, { trip: 0, due: null, back: null, got: null, path: '' });
  go(st, dt); if (!st.trip) return;
  if (st.trip < .5) { st.trip = Math.min(.5, st.trip + dt / 1.4); if (st.trip === .5) { if (st.sketch?.web && joined(st, link(st).ok)) { st.due = st.path; st.late = 0; } else fail(st); } }
  else if (st.back) { st.trip += dt / 1.4; if (st.trip >= 1) { st.got = st.back; st.back = null; st.trip = 0; } }
  else if ((st.late += dt) > 4) fail(st);
}
const fail = st => { st.got = { code: -1 }; st.trip = 0; st.due = null; };
const visit = (st, path) => { if (!st.sketch || st.trip) return; st.path = path; st.back = st.got = null; st.trip = 1e-3; };
/** หน้าเว็บบนมือถือ: [หัวข้อ, คำอธิบาย, สี] */
const page = (st, up) => !st.sketch ? ['ยังไม่ได้รันโค้ด', 'กดรันโค้ดก่อน', '#51607a'] : st.trip ? ['กำลังโหลด', 'รอบอร์ดตอบ', '#51607a'] : !st.got ? ['พร้อมเปิดหน้าเว็บ', up ? 'เลือกหน้าที่จะเปิด' : 'บอร์ดกำลังต่อ Wi-Fi', '#51607a'] : st.got.code === 404 ? ['404', 'บอร์ดไม่มีหน้านี้', '#b3241c'] : st.got.code > 0 ? [st.got.body.slice(0, 14) || '(ว่าง)', 'บอร์ดตอบ ' + st.got.code, '#1f6fe0'] : ['เปิดหน้านี้ไม่ได้', up ? 'บอร์ดไม่ตอบ' : 'บอร์ดยังไม่ได้ต่อ Wi-Fi', '#b3241c'];
const WHY = {
  pass: '<b>รหัสผ่าน Wi-Fi ผิด</b> บอร์ดวนพยายามเชื่อมต่อไม่จบ ตรวจชื่อและรหัสให้ตรงทุกตัวอักษร ตัวพิมพ์เล็กใหญ่ถือว่าต่างกัน',
  band: '<b>เราเตอร์ปล่อยเฉพาะ 5 GHz</b> ESP32 รุ่นทั่วไปรับได้แค่ 2.4 GHz จึงมองไม่เห็นชื่อ Wi-Fi ให้เปิดคลื่น 2.4 GHz ที่เราเตอร์หรือที่มือถือ',
  far: '<b>อยู่ไกลเกินไป</b> สัญญาณอ่อนกว่าที่บอร์ดรับได้ ย้ายเข้าใกล้เราเตอร์ หรือเพิ่มตัวกระจายสัญญาณ'
};

function build(root, st) {
  const { h, cx, Y, pw, net, F, B } = esp(root);
  // LED ที่ขา 4 และเซนเซอร์อุณหภูมิที่ขา 27
  const sig = jumper(root, F(4), h(20, 'a'), 0xf08a24, { lift: 2.2 });
  resistor(root, h(20, 'c'), h(24, 'c')); const L = led(root, h(24, 'd'), h(25, 'd'), 0x2f8bff), back = jumper(root, h(25, 'a'), h(25, 'f-'), 0x23262d, { lift: .4, plug: false }), gnd = jumper(root, F(1), h(COL0 + 1, 'f-'), 0x23262d, { lift: .4, plug: false }); jumper(root, F(0), h(COL0, 'f+'), 0xd8402c, { lift: .4, plug: false });
  dht(root, h, 28, B(5));

  // เราเตอร์
  const RX = 4.6, RZ = -7, rl = router(root, [RX, 0, RZ]);

  // มือถือบนแท่น
  const scr = phone(root, [8.4, 0, 1], (g, w, hh, s = { led: 'off', want: 'off', temp: 30, bars: 4, ok: true }) => {
    const c = (t, y, z, f = '#1b2233', b = 600) => { g.fillStyle = f; g.font = `${b} ${z}px "IBM Plex Sans Thai", sans-serif`; g.fillText(t, w / 2, y); }, on = s.led === 'on';
    g.textAlign = 'center'; g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, w, hh); g.fillStyle = '#c2410c'; g.fillRect(0, 0, w, 210); for (let i = 0; i < 4; i++) { g.fillStyle = i < s.bars ? '#fff' : 'rgba(255,255,255,.35)'; g.fillRect(530 + i * 20, 62 - i * 11, 14, 14 + i * 11); }
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '600 30px sans-serif'; g.fillText('09:41', 44, 72); g.textAlign = 'center'; c('ห้องเรียนอัจฉริยะ', 160, 52, '#fff', 700); g.fillStyle = '#e4e9f1'; g.fillRect(40, 240, w - 80, 66); c('http://192.168.1.50' + (s.path || ''), 284, 32, '#51607a');
    if (s.page) { c(s.page[0], 620, s.page[0].length > 9 ? 62 : 96, s.page[2], 700); c(s.page[1], 710, 40, '#51607a'); return; }
    if (!s.ok) { c('เปิดหน้านี้ไม่ได้', 620, 58, '#b3241c', 700); c('บอร์ดยังไม่ได้ต่อ Wi-Fi', 700, 38, '#51607a'); return; }
    g.fillStyle = on ? '#1f6fe0' : '#c4ccd9'; g.beginPath(); g.arc(w / 2, 540, 150, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, 540, 122, 0, 7); g.fill(); g.strokeStyle = on ? '#1f6fe0' : '#8a96a9'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.arc(w / 2, 545, 56, -.9, Math.PI + .9); g.moveTo(w / 2, 470); g.lineTo(w / 2, 540); g.stroke();
    c(s.want !== s.led ? 'กำลังส่งคำสั่ง' : on ? 'ไฟเปิดอยู่' : 'ไฟปิดอยู่', 770, 54, on ? '#1f6fe0' : '#51607a', 700); g.fillStyle = '#fff'; g.fillRect(50, 850, w - 100, 260); g.strokeStyle = '#d5dce7'; g.lineWidth = 4; g.strokeRect(50, 850, w - 100, 260); c('อุณหภูมิห้อง', 916, 38, '#51607a'); c(s.temp + ' °C', 1040, 104, s.temp > 33 ? '#c2410c' : '#1b2233', 700);
  });

  // คลื่น Wi-Fi และข้อความที่วิ่งไปมา
  const src = [[cx + 3.4, Y + .3, 0], [RX, 4.4, RZ - 1.5], [8.4, 7.2, .2]], waves = src.flatMap((p, k) => [0, 1, 2].map(i => { const m = new THREE.MeshBasicMaterial({ color: 0x2f7fe0, transparent: true, depthWrite: false, toneMapped: false }), o = add(root, new THREE.TorusGeometry(1, .025, 8, 48), m, { at: p, rot: [-.65, 0, 0], hull: false, shadow: false }); o.raycast = () => {}; return { o, m, i, k }; }));
  const arc = (a, b, u) => Array.from({ length: 21 }, (_, i) => { const t = i / 20; return [mix(a[0], b[0], t), mix(a[1], b[1], t) + Math.sin(t * Math.PI) * u, mix(a[2], b[2], t)]; }), way = even([...arc(src[2], src[1], 1.2), ...arc(src[1], src[0], 1.6)], 100), ball = add(root, new THREE.SphereGeometry(.24, 20, 14), new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false }), { hull: false, shadow: false }), halo = glow(0xff9a3a), trail = dots(root, 7, .12, 0xff9a3a); root.add(halo); ball.raycast = () => {};
  const up = p => [p[0], p[1] + .35, p[2]], cur = even([...sig.path, up(h(20, 'c')), up(h(24, 'c')), h(24, 'd'), [h(24, 'd')[0], TOP + 1.2, h(24, 'd')[2]], [h(25, 'd')[0], TOP + 1.2, h(25, 'd')[2]], h(25, 'd'), ...back.path, h(COL0 + 1, 'f-'), ...[...gnd.path].reverse()], 120), flow = dots(root, 36, .12, 0xffd23f);
  let t = 0, key = '';
  return {
    pick: id => id === 'phone' ? mine(st) ? visit(st, pinOut(st, 4) ? '/off' : '/on') : { want: st.want === 'on' ? 'off' : 'on' } : null,
    update(dt) {
      const my = mine(st), K = link(st); if (my) K.ok = joined(st, K.ok); const pg = my ? page(st, K.ok) : null, lit = my ? pinOut(st, 4) : st.led === 'on' && K.ok, k = [st.led, st.want, st.temp, K.bars, K.ok, pg, my && st.path].join(); if (st.playing) t += dt;
      if (k !== key) { key = k; scr.redraw({ ...st, ...K, path: my ? st.path : '', page: pg }); }
      L.set(+lit); pw(1); net(K.ok ? 1 : Math.sin(t * 9) > 0 ? .8 : 0); rl.forEach((f, i) => f(i < 2 ? 1 : K.ok && Math.sin(t * (7 + i * 3)) > 0 ? 1 : .1));
      for (const { o, m, i, k: n } of waves) { const q = (i / 3 + t * .45) % 1; o.scale.setScalar(.3 + q * 1.7); m.opacity = (1 - q) * (n === 1 || K.ok ? .75 : n === 0 ? .25 : .1); }
      const q = st.trip, p = q > 0 ? on(way, Math.min(q < .5 ? q * 2 : 2 - q * 2, .999)) : null, c = q < .5 ? 0xff7a1a : 0x2fae5f; ball.visible = halo.visible = !!p; if (p) { ball.position.set(...p); halo.position.set(...p); halo.scale.setScalar(1.7); ball.material.color.set(c); halo.material.color.set(c); trail.mesh.material.color.set(c); }
      trail.set(i => { const s = q < .5 ? q * 2 - i * .022 : 2 - q * 2 + i * .022; return p && s > 0 && s < 1 ? [...on(way, s), 1 - i / 8] : [0, 0, 0, 0]; });
      flow.set(i => [...on(cur, i / 36 + t * .16), lit ? 1 : 0]);
    }
  };
}

const CODE = ['#include <WiFi.h>', '#include <WebServer.h>', 'WebServer server(80);', '', 'void setup() {', '  pinMode(4, OUTPUT);', '  WiFi.begin("ชื่อ Wi-Fi", "รหัสผ่าน");', '  while (WiFi.status() != WL_CONNECTED)', '    delay(500);               // รอจนต่อได้', '  server.on("/on", [] {       // มีคนเปิดหน้านี้', '    digitalWrite(4, HIGH);', '    server.send(200, "text/plain", "ON"); });', '  server.on("/off", [] {', '    digitalWrite(4, LOW);', '    server.send(200, "text/plain", "OFF"); });', '  server.begin();', '}', 'void loop() { server.handleClient(); }'];
/** บรรทัดที่กำลังทำงาน */
export const active = st => !link(st).ok ? [7, 8] : st.trip >= .4 && st.trip < .75 ? st.want === 'on' ? [9, 10, 11] : [12, 13, 14] : [17];
const code = st => codeBox('โค้ดในบอร์ด', CODE, active(st));

export default {
  id: 'esp32', title: 'ESP32 สั่งไฟผ่าน Wi-Fi', en: 'ESP32 web-controlled LED',
  view: { from: [3.5, 19, 27], at: [-.5, 2, -1.6], size: [24.6, 15] },
  hint: 'แตะมือถือบนโมเดลเพื่อเปิดปิดไฟ',
  state: { want: 'off', led: 'off', trip: 0, dist: 5, temp: 30, fault: 'none' },
  build,
  lab: { tasks: WEB, set: { fault: 'none', trip: 0 }, use: [{ type: 'act', label: 'มือถือเปิดหน้า', options: [['/on', '/on'], ['/off', '/off'], ['/temp', '/temp']], run: visit }, 'temp', 'dist'],
    io: st => ({ board: 'esp', wifi: () => link(st).ok, rssi: () => link(st).s, dht: p => p === 27 ? { t: +st.temp, h: 60 } : null, request() { const p = st.due; st.due = null; return p; }, reply(r) { st.back = r; } }) },
  tick(st, dt) { if (st.playing) step(st, dt); },
  live: st => { if (mine(st)) return st.sketch ? `<b>ไฟขา 4 ${pinOut(st, 4) ? 'ติด' : 'ดับ'}</b><span>${joined(st, link(st).ok) ? st.trip ? 'มือถือกำลังเปิดหน้าเว็บ' : 'ต่อ Wi-Fi แล้ว' : st.sketch.wifi ? 'กำลังต่อ Wi-Fi' : 'ยังไม่ได้สั่งต่อ Wi-Fi'}</span>` : idle; const K = link(st); return `<b>${K.ok ? `ไฟ${st.led === 'on' ? 'เปิด' : 'ปิด'}อยู่` : 'ยังไม่ได้ต่อ Wi-Fi'}</b><span>${!K.ok ? 'กำลังพยายามเชื่อมต่อ' : st.trip > 0 ? st.trip < .5 ? 'มือถือส่งคำสั่งไปบอร์ด' : 'บอร์ดตอบกลับมือถือ' : `สัญญาณ ${Math.round(K.s)} dBm`}</span>`; },
  live_: { code },
  parts: [
    { id: 'module', key: 1, name: 'โมดูล ESP32', en: 'ESP32 module', at: [-.6, .5, .3], text: 'ใต้ฝาโลหะมีซีพียู 2 คอร์ หน่วยความจำ Wi-Fi และ Bluetooth ฝากันสัญญาณรบกวน' },
    { id: 'antenna', key: 1, name: 'เสาอากาศบนแผ่นวงจร', short: 'เสาอากาศ', en: 'PCB antenna', at: [1.6, .05, -.6], text: 'ลายทองแดงซิกแซ็กทำหน้าที่เสาอากาศ ห้ามเอาโลหะหรือสายไฟวางทับ สัญญาณจะอ่อนลง' },
    { id: 'usb', key: 1, name: 'ช่อง USB', en: 'USB port', at: [-.6, .5, 0], text: 'จ่ายไฟและลงโปรแกรม ใช้สายที่ส่งข้อมูลได้ สายชาร์จอย่างเดียวลงโปรแกรมไม่ได้' },
    { id: 'buttons', key: 1, name: 'ปุ่ม EN และ BOOT', en: 'EN and BOOT', at: [0, .3, -.95], text: 'EN คือรีเซ็ต บางบอร์ดต้องกด BOOT ค้างไว้ตอนเริ่มอัปโหลด' },
    { id: 'serial', name: 'ชิป USB', en: 'USB-serial chip', text: 'แปลงข้อมูล USB ให้โมดูลเข้าใจ คอมพิวเตอร์อาจต้องลงไดรเวอร์ของชิปนี้' },
    { id: 'reg', name: 'ตัวลดไฟ 3.3 โวลต์', en: 'Voltage regulator', text: 'ลดไฟ 5 โวลต์จาก USB เหลือ 3.3 โวลต์ให้โมดูล' },
    { id: 'board', name: 'บอร์ดพัฒนา', en: 'Development board', text: 'ต่อขาของโมดูลออกมาให้เสียบโฟโต้บอร์ดได้ ลำดับขาของแต่ละรุ่นไม่เหมือนกัน ให้ดูที่ตัวพิมพ์บนบอร์ด' },
    { id: 'breadboard', name: 'โฟโต้บอร์ด', en: 'Breadboard', text: 'ต่อวงจรโดยไม่ต้องบัดกรี' },
    { id: 'resistor', name: 'ตัวต้านทาน 220 Ω', en: 'Resistor', text: 'จำกัดกระแสให้ LED และขาของบอร์ดปลอดภัย' },
    { id: 'led', key: 1, name: 'หลอด LED ที่ขา 4', short: 'หลอด LED', en: 'LED on GPIO 4', at: [0, 1.5, 0], text: 'แทนหลอดไฟในบ้าน ของจริงใช้รีเลย์คั่นและให้ผู้รู้ไฟฟ้าดูแล' },
    { id: 'sensor', key: 1, name: 'เซนเซอร์อุณหภูมิ', en: 'DHT22 sensor', at: [0, 2.3, .4], text: 'วัดอุณหภูมิและความชื้น ส่งค่าเข้าขา 27 แล้วแสดงบนหน้าเว็บ' },
    { id: 'router', key: 1, name: 'เราเตอร์ Wi-Fi', en: 'Wi-Fi router', at: [1.6, .95, .6], text: 'แจกหมายเลข IP ให้ทุกเครื่องในวง และส่งต่อข้อความระหว่างกัน' },
    { id: 'phone', key: 1, name: 'มือถือ', en: 'Smartphone', at: [1.2, 5.6, .6], text: 'เปิดหน้าเว็บที่เก็บอยู่ในบอร์ด แตะโมเดลเพื่อสั่งเปิดปิดไฟ' },
    { id: 'wires', name: 'สายจัมเปอร์', en: 'Jumper wires', text: 'สีแดงคือ 3.3 โวลต์ ดำคือ GND ส้มและเขียวคือสัญญาณ' }
  ],
  overview: `<p class="lead">ESP32 คล้าย Arduino แต่มี Wi-Fi และ Bluetooth ในตัว จึงสั่งงานและส่งข้อมูลผ่านเครือข่ายได้</p>
  <p>ในบทนี้บอร์ดทำตัวเป็น<b>เว็บเซิร์ฟเวอร์</b>ขนาดจิ๋ว มือถือเปิดหน้าเว็บจากบอร์ด กดปุ่มบนจอ แล้วไฟติด นี่คือหลักของบ้านอัจฉริยะและ IoT</p>
  <h3>เทียบกับ Arduino UNO</h3><table><thead><tr><th></th><th>UNO</th><th>ESP32</th></tr></thead><tbody><tr><td>ความเร็ว</td><td>16 MHz</td><td>240 MHz สองคอร์</td></tr><tr><td>Wi-Fi, Bluetooth</td><td>ไม่มี</td><td>มี</td></tr><tr><td>แรงดันที่ขา</td><td>5 โวลต์</td><td>3.3 โวลต์</td></tr><tr><td>อ่านแอนะล็อก</td><td>0–1023</td><td>0–4095</td></tr><tr><td>เหมาะกับ</td><td>เริ่มเรียน งานทั่วไป</td><td>งานที่ต้องต่อเน็ต</td></tr></tbody></table>
  <div class="danger"><b>ระวัง</b> ขาของ ESP32 รับได้ไม่เกิน 3.3 โวลต์ ต่อสัญญาณ 5 โวลต์เข้าตรง ๆ บอร์ดเสียได้ และห้ามนักเรียนต่อไฟบ้าน 220 โวลต์เอง</div>
  <p class="note">โค้ดในบทนี้ย่อไว้ให้เห็นโครง ขนาดของมือถือและเราเตอร์ในโมเดลย่อลงให้ดูพร้อมกันได้</p>`,
  steps: [
    { title: 'บอร์ดต่อ Wi-Fi', text: 'WiFi.begin ส่งชื่อและรหัสผ่านไปที่เราเตอร์ เมื่อต่อได้ เราเตอร์แจกหมายเลข IP เช่น 192.168.1.50', set: { want: 'off', led: 'off', trip: 0, dist: 5, fault: 'none' }, focus: 'antenna' },
    { title: 'มือถือส่งคำสั่ง', text: 'กดปุ่มบนหน้าเว็บ มือถือขอเปิดที่อยู่ /on ลูกบอลสีส้มคือข้อความที่วิ่งผ่านเราเตอร์ไปหาบอร์ด', set: { want: 'on', led: 'off', trip: 0, dist: 5, fault: 'none' }, focus: 'phone' },
    { title: 'บอร์ดสั่งไฟและตอบกลับ', text: 'บอร์ดเจอคำสั่ง /on จึงสั่งขา 4 เป็น HIGH ไฟติด แล้วตอบรหัส 200 แปลว่าสำเร็จ เป็นลูกบอลสีเขียว', set: { want: 'on', led: 'off', trip: .42, dist: 5, fault: 'none' }, focus: 'led' },
    { title: 'ส่งค่าเซนเซอร์กลับ', text: 'บอร์ดอ่านอุณหภูมิจากเซนเซอร์ แล้วใส่ลงในหน้าเว็บ มือถือจึงเห็นค่าจากอีกห้องได้', set: { want: 'on', led: 'on', trip: 0, temp: 34, dist: 5, fault: 'none' }, focus: 'sensor' }
  ],
  controls: [
    { type: 'seg', key: 'want', label: 'ปุ่มบนหน้าเว็บ', options: [['on', 'เปิดไฟ'], ['off', 'ปิดไฟ']] },
    { type: 'range', key: 'dist', label: 'ระยะห่างจากเราเตอร์', min: 1, max: 40, step: 1, fmt: v => v + ' เมตร' },
    { type: 'range', key: 'temp', label: 'อุณหภูมิห้อง', min: 15, max: 45, step: 1, fmt: v => v + '°C' },
    { type: 'seg', key: 'fault', label: 'จำลองปัญหา', options: [['none', 'ปกติ'], ['pass', 'รหัสผ่านผิด'], ['band', 'มีแค่ 5 GHz']] },
    { type: 'html', live: 'code' }
  ],
  readout: st => {
    const K = link(st);
    return {
      big: [K.why === 'pass' || K.why === 'band' ? '—' : Math.round(K.s) + ' dBm', K.ok ? 'ความแรงสัญญาณ Wi-Fi' : 'ต่อ Wi-Fi ไม่ได้'],
      rows: [['คุณภาพ', ['ใช้ไม่ได้', 'อ่อนมาก', 'พอใช้', 'ดี', 'ดีมาก'][K.bars]], ['ที่อยู่ของบอร์ด', K.ok ? '192.168.1.50' : 'ยังไม่มี'], ['คำสั่งล่าสุด', '/' + st.want], ['กระแสผ่าน LED', st.led === 'on' && K.ok ? 'ราว 1–2 มิลลิแอมป์' : '0 มิลลิแอมป์']],
      note: WHY[K.why] || 'ค่า dBm ติดลบ ยิ่งใกล้ศูนย์ยิ่งแรง เช่น −50 แรงกว่า −80 ค่าในบทนี้ประมาณจากระยะในอาคารทั่วไป',
      warn: !K.ok
    };
  },
  quiz: [
    { q: 'ESP32 ต่างจาก Arduino UNO ชัดที่สุดตรงไหน', c: ['มี Wi-Fi และ Bluetooth ในตัว', 'ใช้ไฟ 220 โวลต์', 'ไม่ต้องเขียนโปรแกรม', 'ไม่มีขาต่อวงจร'], a: 0, why: 'จึงเหมาะกับงานที่ต้องต่อเครือข่าย' },
    { q: 'ขาของ ESP32 รับสัญญาณได้สูงสุดกี่โวลต์', c: ['1.5', '3.3', '5', '12'], a: 1, why: 'เกิน 3.3 โวลต์ขาอาจเสีย ต้องใช้วงจรแปลงระดับแรงดัน' },
    { q: 'สัญญาณใดแรงที่สุด', c: ['−85 dBm', '−70 dBm', '−60 dBm', '−45 dBm'], a: 3, why: 'ค่าใกล้ศูนย์ที่สุดคือแรงที่สุด' },
    { q: 'บอร์ดหาชื่อ Wi-Fi ไม่เจอ แต่มือถือเจอ สาเหตุที่น่าจะเป็นคืออะไร', c: ['LED กลับขั้ว', 'เราเตอร์ปล่อยเฉพาะ 5 GHz', 'ตัวต้านทานผิดค่า', 'จอมือถือเล็ก'], a: 1, why: 'ESP32 รุ่นทั่วไปรับได้เฉพาะ 2.4 GHz' },
    { q: 'รหัสตอบกลับ 200 หมายความว่าอะไร', c: ['ไม่พบหน้า', 'รหัสผ่านผิด', 'ทำสำเร็จ', 'บอร์ดร้อน'], a: 2, why: '200 คือสำเร็จ ส่วน 404 คือไม่พบหน้า' }
  ]
};
