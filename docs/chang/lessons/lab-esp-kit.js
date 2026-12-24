/* โจทย์ห้องลองโค้ดของบท ESP32: สั่งไฟผ่านเว็บ ส่งเข้าชีต แจ้งเตือน บลูทูธ และหลับประหยัดไฟ */
import { by, close, sec, level } from './lab-kit.js';

const B = 'esp', JOIN = '  WiFi.begin("ชื่อ Wi-Fi", "รหัสผ่าน");\n  while (WiFi.status() != WL_CONNECTED) delay(500);\n', FORM = '  http.addHeader("Content-Type", "application/x-www-form-urlencoded");\n';
/** Apps Script รับข้อมูลแล้วตอบ 302 ส่วนเว็บอื่นตอบ 200 */
export const answer = url => /^https:\/\/script\.google\.com\//.test(url) ? 302 : 200;
export const okay = code => code === 200 || code === 302;

/* ---------- สั่งไฟผ่าน Wi-Fi ---------- */
const PAGE = (name, v, t) => `void ${name}() {\n  digitalWrite(4, ${v});\n  server.send(200, "text/plain", "${t}");\n}\n`, web = (fns, setup, inc = '') => `#include <WiFi.h>\n#include <WebServer.h>\n${inc}WebServer server(80);\n\n${fns}\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(4, OUTPUT);\n${JOIN}  Serial.println(WiFi.localIP());\n${setup}  server.begin();\n}\nvoid loop() {\n  server.handleClient();\n}`;
const visit = plan => { const q = [...plan]; return t => q.length && t >= q[0][0] * 1000 ? q.shift()[1] : null; }, ON = PAGE('turnOn', 'HIGH', 'ON'), OFF = PAGE('turnOff', 'LOW', 'OFF');
export const WEB = [
  { name: 'ลองอิสระ', ask: 'กดรัน รอต่อ Wi-Fi แล้วแตะเปิดไฟปิดไฟบนมือถือ', code: web(ON + OFF, '  server.on("/on", turnOn);\n  server.on("/off", turnOff);\n') },
  { name: '1 ไฟบอกสถานะ', ask: 'ระหว่างรอต่อ Wi-Fi ไฟที่ขา 4 ดับ ต่อได้แล้วไฟติด', hint: 'คำสั่งหลัง while จะทำงานเมื่อต่อ Wi-Fi ได้แล้วเท่านั้น', code: `#include <WiFi.h>\n\nvoid setup() {\n  pinMode(4, OUTPUT);\n${JOIN}  // เขียนตรงนี้\n\n}\nvoid loop() {\n}`,
    check(src, trial) { const r = trial(src, { board: B, ms: 6000, pin: 4 }), n = trial(src, { board: B, ms: 6000, pin: 4, wifi: () => false }); return !r.at(5900) ? 'ต่อ Wi-Fi ได้แล้วแต่ไฟยังไม่ติด' : r.at(1400) || n.marks.length > 1 ? 'ยังต่อ Wi-Fi ไม่ได้ ไฟต้องดับอยู่' : ''; } },
  { name: '2 ปิดไฟด้วย', ask: 'มือถือเปิดไฟได้แล้ว เพิ่มหน้า /off ให้ปิดไฟได้ด้วย', hint: 'เขียนฟังก์ชัน turnOff แบบเดียวกับ turnOn แล้วผูกด้วย server.on("/off", turnOff);', code: web(ON, '  server.on("/on", turnOn);\n'),
    check(src, trial) { const r = trial(src, { board: B, ms: 9000, pin: 4, request: visit([[4, '/on'], [6, '/off']]) }), [a, b] = r.S.replies; return !a || !r.at(5500) ? 'หน้า /on ต้องยังเปิดไฟได้' : !b ? 'บอร์ดไม่ตอบหน้า /off' : b.code === 404 ? 'ยังไม่มีหน้า /off บอร์ดตอบ 404' : r.at(8500) ? 'เปิดหน้า /off แล้วไฟยังไม่ดับ' : b.code !== 200 ? 'หน้า /off ต้องตอบกลับด้วย server.send(200, ...)' : ''; } },
  { name: '3 ดูอุณหภูมิ', ask: 'เพิ่มหน้า /temp ที่ตอบค่าอุณหภูมิจาก DHT22 ขา 27', hint: 'ใช้ server.send(200, "text/plain", String(dht.readTemperature())); และอย่าลืม dht.begin(); ใน setup()', code: web('void showTemp() {\n  // ส่งค่าอุณหภูมิกลับไปตรงนี้\n\n}\n', '  dht.begin();\n  server.on("/temp", showTemp);\n', '#include <DHT.h>\nDHT dht(27, DHT22);\n'),
    check(src, trial) { const { S } = trial(src, { board: B, ms: 7000, request: visit([[4, '/temp']]), dht: p => p === 27 ? { t: 31.4, h: 62 } : null }), a = S.replies[0]; return !a ? 'บอร์ดไม่ตอบ ตรวจว่าเรียก server.handleClient() ใน loop()' : a.code === 404 ? 'ยังไม่มีหน้า /temp' : a.code !== 200 ? 'หน้า /temp ยังไม่ได้ตอบกลับด้วย server.send(200, ...)' : /nan/.test(a.body) ? 'อ่านเซนเซอร์ไม่ได้ ตรวจ dht.begin() และขา 27' : Math.abs(parseFloat(a.body.match(/\d+(\.\d+)?/)?.[0]) - 31.4) < .5 ? '' : `ห้องร้อน 31.4 องศา แต่หน้าเว็บตอบ "${a.body.slice(0, 30)}"`; } }
];

/* ---------- ส่งเข้า Google Sheet ---------- */
const URL = 'const char* URL = "https://script.google.com/macros/s/XXXX/exec";', gs = (loop, vars = '') => `#include <WiFi.h>\n#include <HTTPClient.h>\n#include <DHT.h>\nDHT dht(27, DHT22);\n${URL}\n${vars}\nvoid send(String data) {\n  HTTPClient http;\n  http.begin(URL);\n${FORM}  Serial.println(http.POST(data));   // 302 คือชีตรับแล้ว\n  http.end();\n}\nvoid setup() {\n  Serial.begin(115200);\n  dht.begin();\n${JOIN}}\nvoid loop() {\n  float t = dht.readTemperature();\n${loop}}`, POST = '  send("temp=" + String(t));\n';
const posts = (src, trial, ms, dht) => trial(src, { board: B, ms, dht: (p, t) => p === 27 ? dht(t) : null, http: q => answer(q.url) }).S.http, tempOf = q => parseFloat(/temp=(-?[\d.]+)/.exec(q.body)?.[1]);
export const SHEET = [
  { name: 'ลองอิสระ', ask: 'กดรัน แล้วดูแถวใหม่ในชีต เวลาในห้องนี้เดินเร็วกว่าจริง 5 เท่า', code: gs(POST + '  delay(5000);\n') },
  { name: '1 ทุก 10 วินาที', ask: 'ส่งอุณหภูมิเข้าชีตทุก 10 วินาที', hint: 'การส่งใช้เวลาไม่ถึง 1 วินาที จึงใช้ delay(10000) ได้เลย', code: gs(POST + '  delay(1000);\n'),
    check(src, trial) { const L = posts(src, trial, 60000, () => ({ t: 30, h: 60 })), gap = L.slice(1).map((q, i) => q.t - L[i].t); return L.length < 2 ? 'ยังไม่มีข้อมูลส่งเข้าชีต' : L.some(q => Math.abs(tempOf(q) - 30) > .1) ? 'ข้อมูลที่ส่งต้องเป็น temp= ตามด้วยอุณหภูมิ' : gap.some(g => g < 9500 || g > 11500) ? `ส่งห่างกัน ${sec(gap[0])} โจทย์ให้ราว 10 วินาที` : ''; } },
  { name: '2 อ่านไม่ได้ไม่ส่ง', ask: 'ถ้าเซนเซอร์อ่านไม่ได้ (ได้ค่า nan) ไม่ต้องส่ง พออ่านได้แล้วส่งต่อ', hint: 'ใช้ if (!isnan(t)) ครอบคำสั่งส่ง', code: gs(POST + '  delay(5000);\n'),
    check(src, trial) { const L = posts(src, trial, 60000, t => t > 15000 && t < 40000 ? null : { t: 30, h: 60 }); return L.some(q => /nan/i.test(q.body)) ? 'มีคำว่า nan หลุดเข้าไปในชีต' : !L.some(q => q.t < 16000) ? 'ตอนเซนเซอร์ปกติต้องส่งข้อมูล' : !L.some(q => q.t > 40000) ? 'เซนเซอร์กลับมาแล้วแต่บอร์ดไม่ส่งต่อ' : ''; } },
  { name: '3 ส่งเมื่อเปลี่ยน', ask: 'ส่งค่าแรก จากนั้นส่งเฉพาะเมื่ออุณหภูมิต่างจากค่าที่ส่งล่าสุดตั้งแต่ 0.5 องศา', hint: 'เก็บค่าที่ส่งไว้ในตัวแปร sent แล้วเทียบด้วย if (abs(t - sent) >= 0.5)', code: gs(POST + '  delay(5000);\n', 'float sent = -100;\n'),
    check(src, trial) { const L = posts(src, trial, 90000, t => ({ t: by([[30, 30], [50, 30.3], [90, 31]], t), h: 60 })), v = L.map(tempOf); return !v.length ? 'ยังไม่มีข้อมูลส่งเข้าชีต' : v.length > 2 ? 'ส่งบ่อยเกินไป อุณหภูมิไม่เปลี่ยนก็ยังส่ง' : v.length < 2 ? 'อุณหภูมิเพิ่มจาก 30 เป็น 31 แล้วแต่ไม่ส่ง' : Math.abs(v[1] - 31) > .05 ? 'ส่งตอนเปลี่ยนแค่ 0.3 องศา ยังไม่ถึง 0.5' : ''; } },
  { name: '4 เพิ่มความชื้น', ask: 'ส่งความชื้นไปด้วยในชื่อ hum เช่น temp=30.0&hum=60.0', hint: 'อ่านด้วย dht.readHumidity() แล้วต่อข้อความ + "&hum=" + String(h)', code: gs(POST + '  delay(5000);\n'),
    check(src, trial) { const q = posts(src, trial, 20000, () => ({ t: 30, h: 62 }))[0]; return !q ? 'ยังไม่มีข้อมูลส่งเข้าชีต' : Math.abs(tempOf(q) - 30) > .1 ? 'ต้องยังส่ง temp อยู่' : !/&hum=/.test(q.body) ? 'ยังไม่มี &hum= ในข้อมูลที่ส่ง' : Math.abs(parseFloat(/&hum=([\d.]+)/.exec(q.body)?.[1]) - 62) > .5 ? 'ค่าหลัง &hum= ไม่ตรงกับความชื้น 62' : ''; } }
];

/* ---------- แจ้งเตือน ---------- */
const nt = (loop, vars = '') => `#include <WiFi.h>\n#include <HTTPClient.h>\nconst int DOOR = 27;   // ประตูเปิดอ่านได้ HIGH\n${vars}\nvoid notify(String m) {\n  HTTPClient http;\n  http.begin("https://api.telegram.org/bot<TOKEN>/sendMessage");\n${FORM}  http.POST("chat_id=123&text=" + m);\n  http.end();\n}\nvoid setup() {\n  pinMode(DOOR, INPUT_PULLUP);\n${JOIN}}\nvoid loop() {\n  bool open = digitalRead(DOOR);\n${loop}  delay(50);\n}`, WAS = 'bool was = false;\n', EDGE = '  if (open && !was) notify("ประตูห้องคอมเปิด");\n  was = open;\n';
export const textOf = q => /text=([^&]*)/.exec(q.body)?.[1] ?? '';
const doorIs = (list, t) => list.some(([a, b]) => t >= a * 1000 && t < b * 1000), alerts = (src, trial, s, list) => trial(src, { board: B, ms: s * 1000, read: (n, mode, t) => level(!(n === 27 && doorIs(list, t)), mode, t) }).S.http;
export const ALERT = [
  { name: 'ลองอิสระ', ask: 'กดรัน รอต่อ Wi-Fi แล้วเปิดประตู ลองเปลี่ยนข้อความ', code: nt(EDGE, WAS) },
  { name: '1 เตือนครั้งเดียว', ask: 'เปิดประตูหนึ่งครั้งส่งข้อความเดียว ถึงเปิดค้างก็ไม่ส่งซ้ำ', hint: 'จำสถานะรอบก่อนไว้ในตัวแปร was ส่งเมื่อ open && !was แล้วจบ loop ด้วย was = open;', code: nt('  if (open) notify("ประตูห้องคอมเปิด");\n', WAS),
    check(src, trial) { const n = alerts(src, trial, 25, [[5, 12], [16, 20]]).length; return n === 2 ? '' : n > 2 ? `เปิดประตู 2 ครั้ง แต่ส่ง ${n} ข้อความ` : `เปิดประตู 2 ครั้ง แต่ส่ง ${n} ข้อความ ต้องส่งทุกครั้งที่เปิดใหม่`; } },
  { name: '2 เปิดและปิด', ask: 'ส่งข้อความตอนประตูเปิด และส่งอีกข้อความตอนประตูปิด', hint: 'เพิ่ม if (!open && was) สำหรับตอนที่เพิ่งปิด', code: nt(EDGE, WAS),
    check(src, trial) { const L = alerts(src, trial, 25, [[5, 10], [16, 20]]).map(textOf); return L.length !== 4 ? `เปิดปิด 2 รอบต้องได้ 4 ข้อความ ตอนนี้ได้ ${L.length}` : L.some((m, i) => !m.includes(i % 2 ? 'ปิด' : 'เปิด')) ? 'ตอนเปิดข้อความต้องมีคำว่า เปิด ตอนปิดต้องมีคำว่า ปิด' : ''; } },
  { name: '3 พักก่อนส่งซ้ำ', ask: 'ส่งแล้วพัก 10 วินาที ถ้าประตูเปิดซ้ำในช่วงนั้นไม่ต้องส่ง', hint: 'เก็บเวลาที่ส่งไว้ใน last = millis(); แล้วเพิ่มเงื่อนไข millis() - last > 10000', code: nt(EDGE, WAS + 'unsigned long last = 0;\n'),
    check(src, trial) { const L = alerts(src, trial, 45, [[15, 16], [18, 19], [21, 22], [35, 36]]); return L.length > 2 ? 'ประตูเปิดซ้ำภายใน 10 วินาทีแล้วยังส่ง' : L.length < 2 || L[1].t < 34000 ? 'พักครบ 10 วินาทีแล้ว เปิดใหม่ต้องส่งอีก' : L[0].t > 17500 ? 'ครั้งแรกที่เปิดต้องส่งทันที' : ''; } }
];

/* ---------- บลูทูธ ---------- */
const bt = (loop, vars = '') => `#include <BluetoothSerial.h>\n#include <DHT.h>\nBluetoothSerial BT;\nDHT dht(27, DHT22);\n${vars}\nvoid setup() {\n  pinMode(4, OUTPUT);\n  dht.begin();\n  BT.begin("ห้องคอม-1");\n}\nvoid loop() {\n${loop}  delay(20);\n}`, HEAR = (a, b) => `  if (BT.available()) {\n    char c = BT.read();\n    if (c == '1') ${a}\n${b}  }\n`, HI = 'digitalWrite(4, HIGH);', LO = `    if (c == '0') digitalWrite(4, LOW);\n`;
const talk = (src, trial, ms, plan) => { const q = [...plan]; return trial(src, { board: B, ms, pin: 4, dht: p => p === 27 ? { t: 31.4, h: 60 } : null, bt: t => q.length && t >= q[0][0] * 1000 ? q.shift()[1] : '' }); };
export const BLUE = [
  { name: 'ลองอิสระ', ask: 'กดรัน แล้วส่ง 1 หรือ 0 จากมือถือ', code: bt(HEAR(HI, LO)) },
  { name: '1 เปิดและปิด', ask: 'ได้รับ 1 ให้ไฟขา 4 ติด ได้รับ 0 ให้ไฟดับ', hint: "ตัวอักษรตัวเดียวใช้เครื่องหมายเดี่ยว เช่น if (c == '0')", code: bt(HEAR(HI, '    // เขียนต่อตรงนี้\n\n')),
    check(src, trial) { const r = talk(src, trial, 5000, [[1, '1'], [3, '0']]); return r.at(900) ? 'ยังไม่ได้ส่งอะไร ไฟต้องดับอยู่' : !r.at(2500) ? 'ส่ง 1 แล้วไฟยังไม่ติด' : r.at(4500) ? 'ส่ง 0 แล้วไฟยังไม่ดับ' : ''; } },
  { name: '2 ส่งอุณหภูมิ', ask: 'ส่งอุณหภูมิไปมือถือทุก 1 วินาที บรรทัดละค่า', hint: 'ใช้ BT.println(dht.readTemperature()); แล้วรอ 1 วินาที', code: bt('  // เขียนตรงนี้\n\n'),
    check(src, trial) { const L = talk(src, trial, 10000, []).S.bt?.out.trim().split('\n') ?? []; return !L[0] ? 'มือถือยังไม่ได้รับข้อความ' : L.some(x => Math.abs(parseFloat(x.match(/\d+(\.\d+)?/)?.[0]) - 31.4) > .5) ? `อุณหภูมิ 31.4 แต่มือถือได้รับ "${L[0].slice(0, 30)}"` : L.length < 8 || L.length > 11 ? `ใน 10 วินาทีส่ง ${L.length} บรรทัด โจทย์ให้วินาทีละครั้ง` : ''; } },
  { name: '3 ตอบกลับ', ask: 'เปิดไฟแล้วตอบ ON ปิดไฟแล้วตอบ OFF กลับไปที่มือถือ', hint: 'ใช้ { } ครอบสองคำสั่งใน if เช่น { digitalWrite(4, HIGH); BT.println("ON"); }', code: bt(HEAR(HI, LO)),
    check(src, trial) { const r = talk(src, trial, 5000, [[1, '1'], [3, '0']]), s = (r.S.bt?.out || '').trim().split(/\s*\n\s*/).join(' '); return !r.at(2500) || r.at(4500) ? 'ไฟต้องยังเปิดปิดได้ตามคำสั่ง' : s === 'ON OFF' ? '' : s ? `มือถือได้รับ "${s.slice(0, 40)}" โจทย์ให้ตอบ ON แล้ว OFF` : 'มือถือยังไม่ได้รับคำตอบ'; } },
  { name: '4 กะพริบ 3 ครั้ง', ask: 'เพิ่มคำสั่งตัว b เมื่อได้รับแล้วไฟกะพริบ 3 ครั้งแล้วดับ', hint: 'ใช้ for (int i = 0; i < 3; i++) สั่งติด รอ ดับ รอ', code: bt(`  if (BT.available()) {\n    switch (BT.read()) {\n      case '1': digitalWrite(4, HIGH); break;\n      case '0': digitalWrite(4, LOW); break;\n      // เพิ่ม case 'b': ตรงนี้\n\n    }\n  }\n`),
    check(src, trial) { const r = talk(src, trial, 12000, [[1, 'b']]), n = r.marks.filter(x => x[1]).length; return !n ? 'ส่ง b แล้วไฟยังไม่ติด' : n !== 3 ? `ไฟติด ${n} ครั้ง โจทย์ให้ 3 ครั้ง` : r.at(11900) ? 'กะพริบครบแล้วไฟต้องดับ' : r.on.some(v => v < 80) || r.off.some(v => v < 80) ? 'กะพริบเร็วเกินไปจนมองไม่ทัน' : ''; } }
];

/* ---------- Deep Sleep ---------- */
const nap = (setup, vars = '', inc = '') => `${inc}${vars}\nvoid setup() {\n  Serial.begin(115200);\n${setup}  esp_deep_sleep_start();\n}\nvoid loop() {   // หลับก่อนถึงบรรทัดนี้\n}`, WAKE = s => `  esp_sleep_enable_timer_wakeup(${s}ULL * 1000000);\n`, NET = `#include <WiFi.h>\n#include <HTTPClient.h>\n#include <DHT.h>\nDHT dht(27, DHT22);\n${URL}\n`, SEND = `  HTTPClient http;\n  http.begin(URL);\n${FORM.replace(/^/gm, '').trimEnd()}\n  http.POST("temp=" + String(dht.readTemperature()));\n  http.end();\n`;
const night = (src, trial, h, o = {}) => trial(src, { board: B, ms: h * 36e5, dht: p => p === 27 ? { t: 30, h: 60 } : null, http: q => answer(q.url), ...o });
export const SLEEP = [
  { name: 'ลองอิสระ', ask: 'กดรัน ดูบอร์ดตื่นแล้วหลับสลับกัน ช่วงหลับในภาพถูกย่อให้สั้น', code: nap('  count++;\n  Serial.println(count);\n  delay(2000);                    // แทนงานที่ทำตอนตื่น\n' + WAKE(600), 'RTC_DATA_ATTR int count = 0;   // จำได้ข้ามการหลับ\n') },
  { name: '1 ตื่นทุก 1 นาที', ask: 'แก้ให้บอร์ดหลับครั้งละ 1 นาที', hint: 'เวลาปลุกนับเป็นไมโครวินาที 1 วินาทีเท่ากับ 1,000,000 ไมโครวินาที', code: nap('  Serial.println("ตื่นแล้ว");\n' + WAKE(600)),
    check(src, trial) { const { S } = trial(src, { board: B, ms: 300000 }), n = S.naps; return !n.length ? 'บอร์ดยังไม่หลับ' : n.some(x => x.ms > 1e9) ? 'ยังไม่ได้ตั้งเวลาปลุก บอร์ดจะไม่ตื่นอีก' : !close(n.map(x => x.ms), 60000, .01) ? `หลับครั้งละ ${sec(n[0].ms)} โจทย์ให้ 60 วินาที` : ''; } },
  { name: '2 จำรอบ', ask: 'แสดงจำนวนครั้งที่ตื่นเป็น 1 2 3 ไปเรื่อย ๆ ตอนนี้ตื่นกี่ครั้งก็ได้ 1', hint: 'ตัวแปรธรรมดาหายตอนหลับ เติม RTC_DATA_ATTR ไว้หน้าการประกาศ', code: nap('  count++;\n  Serial.println(count);\n' + WAKE(60), 'int count = 0;\n'),
    check(src, trial) { const { S } = trial(src, { board: B, ms: 300000 }), v = S.serial.trim().split(/\s+/); return S.naps.length < 3 ? 'บอร์ดต้องยังหลับและตื่นเป็นรอบ' : v.slice(0, 3).join() === '1,2,3' ? '' : v[1] === '1' ? 'ตื่นใหม่แล้วค่ายังกลับไปเริ่มที่ 1' : `ได้ ${v.slice(0, 4).join(' ')} โจทย์ให้ 1 2 3`; } },
  { name: '3 ส่งแล้วหลับ', ask: 'ตื่นมาส่งอุณหภูมิเข้าชีตหนึ่งครั้ง แล้วหลับ 1 ชั่วโมง', hint: '1 ชั่วโมงเท่ากับ 3,600 วินาที คำสั่งส่งมีให้แล้ว เหลือตั้งเวลาปลุก', code: nap(`  dht.begin();\n${JOIN}${SEND}  // ตั้งเวลาปลุกตรงนี้\n\n`, '', NET),
    check(src, trial) { const { S } = night(src, trial, 3.5), n = S.naps; return !n.length ? 'บอร์ดยังไม่หลับ' : n[0].ms > 1e9 ? 'ยังไม่ได้ตั้งเวลาปลุก บอร์ดจะไม่ตื่นอีก' : !close(n.map(x => x.ms), 36e5, .01) ? `หลับครั้งละ ${sec(n[0].ms)} โจทย์ให้ 3,600 วินาที` : S.http.length !== S.boots ? `ตื่น ${S.boots} ครั้ง แต่ส่ง ${S.http.length} ครั้ง ต้องส่งรอบละหนึ่งครั้ง` : ''; } },
  { name: '4 เน็ตล่มก็หลับ', ask: 'รอ Wi-Fi ไม่เกิน 10 วินาที ถ้าต่อไม่ได้ให้หลับเลย แบตเตอรี่จะได้ไม่หมด', hint: 'จำเวลาเริ่ม แล้วเพิ่มเงื่อนไขใน while: && millis() < 10000 จากนั้นส่งเฉพาะเมื่อต่อได้', code: nap(`  dht.begin();\n${JOIN}${SEND}${WAKE(3600)}`, '', NET),
    check(src, trial) { const bad = trial(src, { board: B, ms: 60000, wifi: () => false }).S, good = night(src, trial, 1.5).S; return !bad.naps.length ? 'ต่อ Wi-Fi ไม่ได้แล้วบอร์ดรอไม่จบ แบตเตอรี่จะหมด' : bad.naps[0].up > 11500 ? `รอ ${sec(bad.naps[0].up)} ก่อนหลับ โจทย์ให้ไม่เกิน 10 วินาที` : bad.naps[0].up < 4000 ? 'รอสั้นเกินไป Wi-Fi จริงใช้เวลาต่อหลายวินาที' : !good.http.length ? 'Wi-Fi ปกติแต่ไม่ส่งข้อมูล' : good.naps[0]?.ms > 1e9 ? 'ยังไม่ได้ตั้งเวลาปลุก' : ''; } }
];
