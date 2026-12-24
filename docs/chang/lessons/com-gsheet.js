import { THREE, group, add, mat, box, cyl, rbox, clamp } from '../kit.js';
import { codeBox } from './board-kit.js';
import { esp, dht, rails, router, flyer, waves, ESP } from './mcu-kit.js';
import { screen, ink } from './show-kit.js';
import { SHEET, answer, okay } from './lab-esp-kit.js';
import { mine, go, fresh, idle, joined } from './lab-kit.js';

export const HOLD = 20;
export const log = () => ({ rows: [], wait: [], next: 0, fly: -1, lost: 0, t: 0, sent: 0 });
const temp = (t, off) => +(off + 3 * Math.sin(t / 220) + .6 * Math.sin(t / 31)).toFixed(1);
/** เดินเวลา dt วินาที: วัด เก็บคิว ส่งทีละแถว; เน็ตหลุดแล้วคิวเต็มจะทิ้งแถวเก่าสุด */
export function tick(p, st, dt) {
  p.t += dt; p.next -= dt;
  if (p.next <= 0) { p.next += +st.every; p.wait.push([p.t, temp(p.t, st.room)]); const cap = st.buffer === 'yes' ? HOLD : 1; while (p.wait.length > cap) { p.wait.shift(); p.lost++; } }
  if (p.fly >= 0) { p.fly += dt / (st.every * .8); if (st.fault !== 'none') p.fly = -1; else if (p.fly >= 1) { p.rows.push(p.wait.shift()); if (p.rows.length > 60) p.rows.shift(); p.sent++; p.fly = -1; } }
  if (p.fly < 0 && p.wait.length && st.fault === 'none') p.fly = 0;
  if (st.buffer === 'yes' && p.wait.length > 2 && st.fault === 'none') { p.rows.push(p.wait.shift()); p.sent++; }
  return p;
}
/** ห้องลองโค้ด: แถวที่โค้ดของผู้เรียนส่งมา บินเข้าชีตทีละแถว */
const book = st => st.book ??= log(), num = (q, k) => { const m = new RegExp(k + '=([^&]*)').exec(q.body); return m ? parseFloat(m[1]) : null; };
function ride(st, dt) {
  if (fresh(st)) st.book = log(); go(st, dt, 5); const p = book(st); if (!st.playing) return;
  if (p.fly >= 0) p.fly += dt / 1.1; if (p.fly < 0 && p.wait.length) p.fly = 0;
  while (p.wait.length && (p.fly >= 1 || p.wait.length > 3)) { p.rows.push(p.wait.shift()); if (p.rows.length > 60) p.rows.shift(); p.sent++; p.fly = p.wait.length ? 0 : -1; }
}
const cell = v => v == null ? '' : Number.isNaN(v) ? 'nan' : v.toFixed(1);
export const perDay = s => 86400 / s;
const hhmm = t => { const m = 480 + t / 60; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}:${String(Math.floor(t) % 60).padStart(2, '0')}`; };
const CODE = st => ['#include <WiFi.h>', '#include <HTTPClient.h>', '#include <DHT.h>', 'DHT dht(27, DHT22);', 'const char* URL = "https://script.google.com/.../exec";', '', 'void loop() {', '  float t = dht.readTemperature();', '  if (isnan(t)) return;            // อ่านไม่ได้ ไม่ส่ง', '  HTTPClient http;', '  http.begin(URL);', '  http.POST("temp=" + String(t));', '  http.end();', `  delay(${st.every}000);`, '}'], act = st => st.p.fly < 0 ? [13] : st.p.fly < .15 ? [7, 8] : [9, 10, 11];
const GS = ['function doPost(e) {', '  const sh = SpreadsheetApp.getActiveSheet();', '  sh.appendRow([new Date(), e.parameter.temp]);', '  return ContentService.createTextOutput("OK");', '}'];
const WHY = { wifi: '<b>Wi-Fi หลุด</b> ถ้าไม่มีคิวในบอร์ด ค่าที่วัดช่วงนี้หายหมด', url: '<b>เผยแพร่สคริปต์ผิดสิทธิ์</b> ต้องตั้งผู้มีสิทธิ์เข้าถึงเป็นทุกคน ไม่เช่นนั้นบอร์ดได้หน้าล็อกอินกลับมาแทน' };

function build(root, st) {
  const { h, cx, Y, pw, net, F, B } = esp(root); rails(root, h, F); dht(root, h, 26, B(5));
  const RP = [3.4, 0, -6.6], rl = router(root, RP), A = [cx + 3.4, Y + .5, 0], R = [RP[0], 4.4, RP[2] - 1.4];
  // เซิร์ฟเวอร์ของ Google และชีต
  const sv = group(root, { at: [9.6, 0, -6.8], part: 'server' }); add(sv, rbox(3, 6.6, 2.8, .18), mat(0x2c3440, 'powder'), { at: [0, 3.3, 0] }); const lamps = []; for (let i = 0; i < 6; i++) { add(sv, box(2.6, .78, .1, .03), mat(0x434e5d, 'powder'), { at: [0, .9 + i * .96, 1.42] }); add(sv, box(1.3, .08, .04), mat(0x1b2028), { at: [-.35, .9 + i * .96, 1.49], hull: false }); lamps.push(add(sv, cyl(.08, .05), new THREE.MeshBasicMaterial({ color: 0x35e07f, toneMapped: false }), { at: [.95, .9 + i * .96, 1.49], rot: [Math.PI / 2, 0, 0], hull: false })); }
  const table = screen(root, { at: [8.4, 3.6, .4], rot: [-.12, -.22, 0], w: 8.2, h: 6, px: 120, leg: .7, part: 'sheet', draw: (g, w, hh, p = log()) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.fillStyle = '#188038'; g.fillRect(0, 0, w, 78); ink(g, 'บันทึกอุณหภูมิห้องเรียน', 28, 54, 42, '#fff'); const cw = [80, 270, 190]; g.fillStyle = '#e8f3ec'; g.fillRect(0, 78, 540, 56); ink(g, 'เวลา', 110, 118, 34, '#1d5b34'); ink(g, p.rows.some(r => r[2] != null) ? '°C / %' : '°C', 390, 118, 34, '#1d5b34'); const last = p.rows.slice(-9), n0 = p.sent - last.length; for (let i = 0; i < 9; i++) { const y = 134 + i * 64; g.strokeStyle = '#d5dbe0'; g.lineWidth = 2; g.strokeRect(0, y, cw[0], 64); g.strokeRect(cw[0], y, cw[1], 64); g.strokeRect(cw[0] + cw[1], y, cw[2], 64); const r = last[i]; if (!r) continue; if (i === last.length - 1) { g.fillStyle = '#fff3c4'; g.fillRect(cw[0] + 2, y + 2, cw[1] + cw[2] - 4, 60); } ink(g, n0 + i + 2 + '', 40, y + 44, 28, '#6a7480', 'center'); ink(g, hhmm(r[0]), 104, y + 44, 34, '#1b2233'); ink(g, r[2] == null ? cell(r[1]) : `${cell(r[1])} / ${r[2].toFixed(0)}`, 510, y + 44, 34, '#1b2233', 'right'); } ink(g, 'กราฟ', 570, 128, 34, '#1d5b34'); g.strokeStyle = '#d5dbe0'; g.strokeRect(570, 150, w - 600, hh - 190); const q = p.rows.slice(-40), Yv = v => hh - 60 - clamp((v - 15) / 30) * (hh - 240); g.strokeStyle = '#e8710a'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); q.forEach((r, i) => g.lineTo(584 + i / Math.max(q.length - 1, 9) * (w - 630), Yv(r[1]))); g.stroke(); } });
  // คิวในบอร์ด: การ์ดข้อมูลรอส่ง
  const cards = Array.from({ length: HOLD }, (_, i) => add(root, box(.62, .12, .9, .03), mat(i % 2 ? 0xffd23f : 0xffe28a, 'paper'), { at: [cx - 2.4 + (i % 10) * .62 + .3, Y + 1.7 + Math.floor(i / 10) * .25, 2.9], part: 'queue' }));
  const f1 = flyer(root, A, R, 1.4), f2 = flyer(root, R, [9.6, 6.6, -5.4], 1.6), f3 = flyer(root, [9.6, 5.4, -5.2], [8.6, 6.4, .3], .8), wa = waves(root, A), wr = waves(root, R); let t = 0, key = '';
  return { update(dt) { const my = mine(st), p = my ? book(st) : st.p, ok = my ? joined(st) : st.fault !== 'wifi'; t += st.playing ? dt : 0; const k = p.sent + ',' + p.rows.length + my; if (k !== key) { key = k; table(p); } pw(1); net(ok ? 1 : Math.sin(t * 9) > 0 ? .8 : 0); rl.forEach((f, i) => f(i < 2 ? 1 : ok && Math.sin(t * (7 + i * 3)) > 0 ? 1 : .1)); wa(t, ok ? 1 : .25); wr(t + .3, 1); const u = p.fly; f1(u * 3); f2(u * 3 - 1); f3(u * 3 - 2, 0x2fae5f); lamps.forEach((m, i) => m.material.color.set(Math.sin(t * (3 + i) + i) > 0 ? 0x35e07f : 0x1d5b34)); cards.forEach((c, i) => { c.visible = i < p.wait.length; }); } };
}

const N = { every: 10, room: 30, buffer: 'no', fault: 'none' };
const seed = () => { const p = log(), s = { ...N }; for (let i = 0; i < 900; i++) tick(p, s, .1); return p; };
export default {
  id: 'gsheet', title: 'ส่งค่าขึ้น Google Sheet', en: 'Sensor logging to Google Sheets',
  view: { from: [3, 18, 27], at: [.4, 2.8, -1.8], size: [28, 18] },
  hint: 'เวลาในภาพเดินเร็วกว่าจริง 5 เท่า',
  state: { ...N, p: seed() }, build,
  lab: { tasks: SHEET, set: { fault: 'none', sensor: 'ok' }, use: ['room', { type: 'seg', key: 'sensor', label: 'เซนเซอร์', options: [['ok', 'ปกติ'], ['bad', 'อ่านไม่ได้']] }],
    io: st => ({ board: 'esp', dht: p => p === 27 && st.sensor === 'ok' ? { t: +st.room, h: 62 } : null, http(q) { const c = answer(q.url); if (okay(c)) book(st).wait.push([q.t / 1000, num(q, 'temp'), num(q, 'hum')]); return c; } }) },
  tick(st, dt) { if (mine(st)) ride(st, dt); else if (st.playing) for (let i = 0; i < 5; i++) tick(st.p, st, dt); },
  live: st => { if (mine(st)) return st.sketch ? `<b>${joined(st) ? `ชีตได้รับ ${book(st).sent} แถว` : 'ยังไม่ได้ต่อ Wi-Fi'}</b><span>ผ่านไป ${Math.floor(st.sketch.time / 1000)} วินาที</span>` : idle; const p = st.p; return `<b>${st.fault === 'none' ? `บันทึกแล้ว ${p.sent} แถว` : 'ส่งไม่สำเร็จ'}</b><span>${p.wait.length ? `รอส่ง ${p.wait.length} ค่า` : 'ไม่มีค่าค้าง'}${p.lost ? ` หายไป ${p.lost} ค่า` : ''}</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE(st), act(st)), gs: st => codeBox('Apps Script ในชีต', GS, st.p.fly > .66 ? [1, 2, 3] : []) },
  parts: [
    { id: 'sensor', key: 1, name: 'เซนเซอร์ DHT22', en: 'DHT22 sensor', at: [0, 2.6, 0], text: 'วัดอุณหภูมิและความชื้น อ่านได้ไม่ถี่กว่า 2 วินาทีต่อครั้ง' },
    ...ESP.map(p => p.id === 'module' ? { ...p, key: 1, at: [-.5, .5, .4] } : p),
    { id: 'board', name: 'บอร์ดพัฒนา', en: 'Dev board', text: 'จ่ายไฟและต่อ USB ให้โมดูล' },
    { id: 'router', key: 1, name: 'เราเตอร์', en: 'Router', at: [1.8, 3.6, -1.5], text: 'พาข้อมูลออกอินเทอร์เน็ต ESP32 ใช้คลื่น 2.4 GHz' },
    { id: 'server', key: 1, name: 'Apps Script บน Google', short: 'Apps Script', en: 'Web app', at: [1.2, 6.2, 1.2], text: 'โปรแกรมสั้น ๆ ที่รอรับค่า แล้วเขียนลงชีต' },
    { id: 'sheet', key: 1, name: 'Google Sheet', en: 'Spreadsheet', at: [3.6, 2.3, .2], text: 'หนึ่งครั้งที่ส่ง เพิ่มหนึ่งแถว ทำกราฟต่อได้ทันที' },
    { id: 'queue', name: 'คิวในบอร์ด', en: 'Buffer', text: `เก็บค่าไว้ได้ ${HOLD} ค่า ส่งย้อนหลังเมื่อเน็ตกลับมา` }
  ],
  overview: `<p class="lead">บอร์ดวัดอุณหภูมิแล้วเขียนลงชีตเองทั้งวันทั้งคืน ครูและนักเรียนเปิดดูกราฟจากที่ไหนก็ได้</p>
  <h3>เส้นทางของค่าหนึ่งค่า</h3><ol><li>เซนเซอร์ส่งค่าให้ ESP32</li><li>บอร์ดส่งคำขอ POST ผ่าน Wi-Fi</li><li>Apps Script รับค่าและเพิ่มแถว</li><li>ชีตวาดกราฟใหม่</li></ol>
  <h3>คิดจำนวนแถวก่อนตั้งเวลา</h3><p>หนึ่งวันมี 86,400 วินาที ส่งทุก 10 วินาทีได้ 8,640 แถวต่อวัน ส่งทุก 5 นาทีได้ 288 แถว ซึ่งพอสำหรับอุณหภูมิห้อง</p>
  <h3>ทำชีตให้พร้อม</h3><ol><li>เปิดชีต เลือกส่วนขยาย แล้ว Apps Script</li><li>วางโค้ด doPost</li><li>ทำให้ใช้งานได้ เลือกเว็บแอป ผู้มีสิทธิ์คือทุกคน</li><li>คัดลอก URL ที่ลงท้ายด้วย exec มาใส่ในบอร์ด</li></ol>
  <div class="danger"><b>ระวัง</b> ใครมี URL ก็ส่งค่าเข้าชีตได้ อย่าเผยแพร่ใน GitHub และอย่าเก็บข้อมูลส่วนตัวของนักเรียนด้วยวิธีนี้</div>`,
  steps: [
    { title: 'อ่านเซนเซอร์', text: 'ถ้าอ่านไม่ได้ให้ข้าม ไม่ส่งค่าผิดเข้าชีต', set: { ...N }, focus: 'sensor' },
    { title: 'ส่งผ่าน Wi-Fi', text: 'คำขอ POST พกค่า temp ไปด้วย', set: { ...N }, focus: 'router' },
    { title: 'สคริปต์เขียนแถว', text: 'appendRow ต่อท้ายพร้อมเวลา', set: { ...N }, focus: 'server' },
    { title: 'เน็ตหลุด', text: 'ไม่มีคิว ค่าที่วัดหายไป', set: { ...N, fault: 'wifi' }, focus: 'router' },
    { title: 'เพิ่มคิวในบอร์ด', text: 'เก็บไว้ก่อน เน็ตกลับมาแล้วส่งย้อนหลัง', set: { ...N, buffer: 'yes', fault: 'wifi' }, focus: 'queue' }
  ],
  controls: [
    { type: 'seg', key: 'every', label: 'ส่งทุก', options: [[5, '5 วินาที'], [10, '10 วินาที'], [60, '1 นาที'], [300, '5 นาที']] },
    { type: 'range', key: 'room', label: 'อุณหภูมิห้อง', min: 20, max: 40, step: 1, fmt: v => v + ' °C' },
    { type: 'seg', key: 'buffer', label: 'คิวในบอร์ด', options: [['no', 'ไม่มี'], ['yes', 'มี']] },
    { type: 'seg', key: 'fault', label: 'สถานการณ์', options: [['none', 'ปกติ'], ['wifi', 'Wi-Fi หลุด'], ['url', 'สิทธิ์ผิด']] },
    { type: 'html', live: 'code' }, { type: 'html', live: 'gs' },
    { type: 'act', label: 'ชีต', options: [['clear', 'ล้างข้อมูล']], run: st => { st.p = log(); } }
  ],
  readout: st => { const n = perDay(st.every); return { big: [n.toLocaleString() + ' แถว', 'ต่อหนึ่งวัน'], rows: [['คิดจาก', `86,400 ÷ ${st.every}`], ['ต่อเดือน 30 วัน', (n * 30).toLocaleString() + ' แถว'], ['ส่งสำเร็จ', st.p.sent + ' แถว'], ['ค่าที่หาย', st.p.lost + ' ค่า']], note: WHY[st.fault] || (n > 5000 ? 'ถี่เกินจำเป็น ชีตจะช้า อุณหภูมิห้องวัดทุก 5 นาทีก็พอ' : 'ชีตหนึ่งไฟล์เก็บได้ 10 ล้านช่อง'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'ส่งค่าทุก 1 นาที หนึ่งวันได้กี่แถว', c: ['60', '144', '1,440', '86,400'], a: 2, why: '86,400 ÷ 60 = 1,440' },
    { q: 'ส่วนใดเขียนแถวลงชีต', c: ['เราเตอร์', 'Apps Script', 'เซนเซอร์', 'สาย USB'], a: 1, why: 'ฟังก์ชัน doPost เรียก appendRow' },
    { q: 'เน็ตหลุดบ่อย ควรทำอย่างไรไม่ให้ข้อมูลหาย', c: ['ส่งถี่ขึ้น', 'เก็บค่าไว้ในบอร์ดแล้วส่งย้อนหลัง', 'ปิดเซนเซอร์', 'ใช้สายยาวขึ้น'], a: 1, why: 'คิวเก็บค่าระหว่างที่ส่งไม่ได้' },
    { q: 'isnan(t) ตรวจอะไร', c: ['อุณหภูมิสูง', 'อ่านเซนเซอร์ไม่ได้ ไม่ใช่ตัวเลข', 'Wi-Fi หลุด', 'ชีตเต็ม'], a: 1, why: 'NaN คือไม่ใช่ตัวเลข ไม่ควรส่งเข้าชีต' },
    { q: 'ทำไมไม่ควรเผยแพร่ URL ที่ลงท้ายด้วย exec', c: ['ยาวเกินไป', 'ใครก็ส่งข้อมูลเข้าชีตได้', 'เปิดไม่ได้', 'ทำให้บอร์ดร้อน'], a: 1, why: 'เว็บแอปที่เปิดให้ทุกคน ไม่มีการตรวจตัวตน' }
  ]
};
