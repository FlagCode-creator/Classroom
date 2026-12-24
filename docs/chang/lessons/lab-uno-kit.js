/* โจทย์ห้องลองโค้ดของบท Arduino: จอ LCD เซอร์โว วัดระยะ รีเลย์ รดน้ำ (โจทย์ไฟกะพริบอยู่ใน com-arduino.js) */
import { shown } from '../ino-lib.js';
import { blink, close, sec, last, by, film, bare } from './lab-kit.js';

/* ---------- จอ LCD ---------- */
const lcdCode = (setup, loop = '') => `#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\n\nvoid setup() {\n  lcd.init();\n  lcd.backlight();\n${setup}}\nvoid loop() {\n${loop}}`;
const row = r => S => S.lcd?.args[0] === 0x27 ? shown(S.lcd, r) : '';
const STALE = 'เลขเก่ายังค้างอยู่ท้ายบรรทัด พิมพ์ช่องว่างต่อท้ายเพื่อทับ';
export const LCD = [
  { name: 'ลองอิสระ', ask: 'เปลี่ยนข้อความในเครื่องหมายคำพูด แล้วกดรัน จอนี้ใช้ได้เฉพาะตัวอังกฤษ', code: lcdCode('  lcd.setCursor(0, 0);\n  lcd.print("Hello, Thailand!");\n  lcd.setCursor(0, 1);\n  lcd.print("KruFlag 3D Lab");\n') },
  { name: '1 สองบรรทัด', ask: 'บรรทัดบนแสดง My name is บรรทัดล่างแสดงชื่อตัวเองเป็นตัวอังกฤษ', hint: 'setCursor(0, 1) คือช่องแรกของบรรทัดล่าง ต้องสั่งก่อน print ครั้งที่สอง', code: lcdCode('  lcd.setCursor(0, 0);\n  lcd.print("My name is");\n  // เขียนต่อตรงนี้\n\n'),
    check(src, trial) { const { S } = trial(src, { ms: 1500 }), a = row(0)(S).trim(), b = row(1)(S).trim(); return a !== 'My name is' ? `บรรทัดบนแสดง "${a}" โจทย์ให้ "My name is"` : b.length < 2 ? 'บรรทัดล่างยังไม่มีชื่อ' : /\?/.test(b) ? 'ใช้ตัวอังกฤษเท่านั้น จอแสดงตัวไทยไม่ได้' : ''; } },
  { name: '2 กลางจอ', ask: 'แสดงคำว่า HELLO ให้อยู่กลางบรรทัดบน', hint: 'จอกว้าง 16 ช่อง คำยาว 5 ตัว เหลือ 11 ช่อง แบ่งซ้ายขวาข้างละประมาณ 5', code: lcdCode('  lcd.setCursor(0, 0);\n  lcd.print("HELLO");\n'),
    check(src, trial) { const s = row(0)(trial(src, { ms: 1500 }).S), i = s.indexOf('HELLO'); return s.trim() !== 'HELLO' ? 'บรรทัดบนต้องมีแค่คำว่า HELLO' : i === 5 || i === 6 ? '' : `คำเริ่มที่ช่อง ${i} ยังไม่อยู่กลางจอ`; } },
  { name: '3 แสดงค่า A0', ask: 'บรรทัดล่างแสดงค่าจาก A0 ตลอดเวลา หมุนจากค่ามากไปค่าน้อยแล้วต้องไม่มีเลขเก่าค้าง', hint: 'พิมพ์ค่าแล้วพิมพ์ช่องว่างต่อท้ายอีก 4 ช่อง lcd.print("    ") เพื่อทับเลขเก่า', code: lcdCode('  lcd.print("A0 value");\n', '  int v = analogRead(A0);\n  lcd.setCursor(0, 1);\n  // เขียนต่อตรงนี้\n\n  delay(200);\n'),
    check(src, trial) { const at = {}; trial(src, { ms: 4500, analog: n => n ? 0 : at.v ?? 1023, see(S) { at.v = S.time < 1500 ? 1023 : S.time < 3000 ? 7 : 512; const s = row(1)(S).replace(/a0/i, '').match(/\d+/g) || []; if (S.time < 1490) at.a = s; else if (S.time > 1900 && S.time < 2990) at.b = s; else if (S.time > 3400) at.c = s; } });
      return !at.a?.length ? 'บรรทัดล่างยังไม่มีตัวเลข' : +at.a[0] !== 1023 ? `A0 เป็น 1023 แต่จอแสดง ${at.a.join(' ')}` : at.b?.length === 1 && +at.b[0] === 7 ? +at.c?.[0] === 512 && at.c.length === 1 ? '' : 'หมุนกลับแล้วค่าบนจอไม่เปลี่ยนตาม' : /^7/.test(at.b?.[0]) ? STALE : 'หมุนแล้วค่าบนจอไม่เปลี่ยน'; } },
  { name: '4 นับถอยหลัง', ask: 'บรรทัดบนนับ 10 ถึง 0 ลดทีละ 1 ทุก 1 วินาที', hint: 'ใช้ for (int i = 10; i >= 0; i--) ใน setup() ตอนเลขเหลือหลักเดียวให้พิมพ์ช่องว่างต่อท้าย', code: lcdCode('  // เขียนตรงนี้\n\n'),
    check(src, trial) { const L = film(src, trial, { ms: 12500 }, S => row(0)(S).trim()).film.filter(x => /\d/.test(x.v)), n = L.map(x => +x.v.match(/\d+/)[0]); if (!n.length) return 'บรรทัดบนยังไม่มีตัวเลข'; if (n[0] !== 10) return `ต้องเริ่มที่ 10 แต่เริ่มที่ ${n[0]}`; if (n[1] === 90) return STALE; const bad = n.slice(0, 11).findIndex((v, i) => v !== 10 - i); return bad >= 0 ? `หลัง ${n[bad - 1]} ต้องเป็น ${11 - bad} แต่ได้ ${n[bad]}` : n.length < 11 ? `นับถึง ${n[n.length - 1]} ใน 12 วินาที ยังไม่ถึง 0` : close(L.slice(0, 10).map(x => x.ms), 1000, .06) ? '' : `แต่ละเลขค้าง ${sec(L[0].ms)} โจทย์ให้ 1 วินาที`; } }
];

/* ---------- เซอร์โว ---------- */
const srv = loop => `#include <Servo.h>\nServo s;\n\nvoid setup() {\n  s.attach(9);\n}\nvoid loop() {\n${loop}}`, angle = S => S.servo?.pin === 9 ? S.servo.angle : null;
const holds = plan => (src, trial) => {
  const all = film(src, trial, { ms: plan.reduce((s, x) => s + x[1], 0) * 3 }, angle).film.filter(x => x.v != null), k = all.findIndex((x, i) => x.v === plan[0][0] && (i > 0 || x.v !== 90)), L = all.slice(k).slice(0, plan.length * 2);
  if (!all.length) return 'เซอร์โวยังไม่ขยับ ตรวจว่า attach(9)'; if (k < 0) return `แขนยังไม่ไปที่ ${plan[0][0]} องศา`;
  for (let i = 0; i < plan.length * 2; i++) { const [a, ms] = plan[i % plan.length]; if (L[i]?.v !== a) return L[i] ? `หลังจาก ${L[i - 1].v} องศา ต้องไปที่ ${a} องศา แต่ไปที่ ${L[i].v}` : 'แขนต้องทำซ้ำไปเรื่อย ๆ'; if (i < plan.length * 2 - 1 && !close([L[i].ms], ms, .06)) return `ค้างที่ ${a} องศา ${sec(L[i].ms)} โจทย์ให้ ${sec(ms)}`; } return '';
};
export const SERVO = [
  { name: 'ลองอิสระ', ask: 'เปลี่ยนมุมใน s.write( ) ระหว่าง 0 ถึง 180 แล้วกดรัน', code: srv('  s.write(30);\n  delay(1000);\n  s.write(150);\n  delay(1000);\n') },
  { name: '1 สามตำแหน่ง', ask: 'หมุนไปที่ 0 แล้ว 90 แล้ว 180 องศา ค้างตำแหน่งละ 1 วินาที ทำซ้ำไปเรื่อย ๆ', hint: 'ใช้ s.write( ) สามครั้ง ตามด้วย delay(1000) ทุกครั้ง', code: srv('  s.write(0);\n  delay(1000);\n  // เขียนต่อตรงนี้\n\n'), check: holds([[0, 1000], [90, 1000], [180, 1000]]) },
  { name: '2 ไม้กั้นรถ', ask: 'ลดไม้ที่ 0 องศานาน 2 วินาที แล้วยกที่ 90 องศานาน 3 วินาที ทำซ้ำไปเรื่อย ๆ', hint: 'เวลาใน delay เป็นมิลลิวินาที 3 วินาทีคือ 3000', code: srv('  s.write(0);\n  delay(500);\n  s.write(90);\n  delay(500);\n'), check: holds([[0, 2000], [90, 3000]]) },
  { name: '3 หมุนตามมือ', ask: 'หมุนตัวปรับค่าที่ A0 แล้วแขนหมุนตามครบ 0 ถึง 180 องศา', hint: 'A0 อ่านได้ 0 ถึง 1023 ใช้ map(v, 0, 1023, 0, 180) แปลงเป็นมุม', code: srv('  int v = analogRead(A0);\n  // แปลง v เป็นมุม แล้วสั่ง s.write\n\n  delay(15);\n'),
    check(src, trial) { const T = [[1, 0], [2, 512], [3, 1023]], at = []; trial(src, { ms: 3000, analog: (n, t) => n ? 0 : by(T, t), see(S) { for (const i of [0, 1, 2]) if (S.time < (i + 1) * 1000 - 5) { if (S.time > i * 1000 + 500) at[i] = angle(S); break; } } }); return at.some(v => v == null) ? 'เซอร์โวยังไม่ขยับ' : at[0] === at[2] ? 'หมุนแล้วแขนไม่ขยับตาม' : at[0] > 2 ? `หมุนซ้ายสุดควรได้ 0 องศา แต่ได้ ${at[0]}` : at[2] < 178 ? `หมุนขวาสุดควรได้ 180 องศา แต่ได้ ${at[2]}` : Math.abs(at[1] - 90) > 3 ? `หมุนครึ่งทางควรได้ 90 องศา แต่ได้ ${at[1]} ค่าที่ส่งให้ s.write อาจเกิน 180` : ''; } },
  { name: '4 กวาดช้า ๆ', ask: 'ค่อย ๆ หมุนจาก 0 ไป 180 องศา แล้วค่อย ๆ กลับ แต่ละเที่ยวใช้ 2 ถึง 5 วินาที', hint: 'ใช้ for เพิ่มมุมทีละ 1 แล้ว delay(15) อีก for หนึ่งลดมุมกลับ', code: srv('  for (int a = 0; a <= 180; a++) {\n    s.write(a);\n  }\n'),
    check(src, trial) { const L = film(src, trial, { ms: 16000 }, angle, 0).film.filter(x => x.v != null), z = L.findIndex(x => x.v <= 1), M = L.slice(z), top = M.findIndex(x => x.v >= 179), end = M.findIndex((x, i) => i > top && x.v <= 1); if (z < 0 || top < 0) return 'แขนต้องไปให้ถึงทั้ง 0 และ 180 องศา'; const jump = (a, b) => a.some((x, i) => i && Math.abs(x.v - a[i - 1].v) > 5), up = M.slice(0, top + 1), down = end < 0 ? [] : M.slice(top, end + 1), t = M[top].at - M[0].at; return jump(up) ? 'ขาไปหมุนทีละมาก เพิ่มมุมทีละ 1 องศา' : t < 1950 ? `ขาไปใช้ ${sec(t)} เร็วเกินไป ใส่ delay ใน for` : t > 5100 ? `ขาไปใช้ ${sec(t)} ช้าเกินไป` : end < 0 ? 'แขนยังไม่กลับมาที่ 0 องศา' : jump(down) ? 'ขากลับยังกระโดดทีเดียว ใช้ for ลดมุมทีละ 1 องศา' : M[end].at - M[top].at < 1950 ? 'ขากลับเร็วเกินไป' : ''; } }
];

/* ---------- วัดระยะ ---------- */
/** เสียงสะท้อนกลับมาเมื่อขา 7 ส่งพัลส์อย่างน้อย 10 ไมโครวินาทีเท่านั้น */
export const echo = (us, n, v, S) => { const P = S.pins[7]; return n === 6 && v === 1 && P.mode === 1 && P.wide >= .0099 && S.time - P.fell < 1 ? us : 0; };
const ping = '  digitalWrite(TRIG, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(TRIG, LOW);\n  long us = pulseIn(ECHO, HIGH);\n', sonar = loop => `int TRIG = 7, ECHO = 6;\n// ไฟเขียวขา 10 เหลืองขา 11 แดงขา 12\n\nvoid setup() {\n  Serial.begin(9600);\n  pinMode(TRIG, OUTPUT);\n  pinMode(ECHO, INPUT);\n  pinMode(10, OUTPUT);\n  pinMode(11, OUTPUT);\n  pinMode(12, OUTPUT);\n}\nvoid loop() {\n${ping}${loop}}`;
const far = plan => ({ pulse: (n, v, S) => echo(2 * by(plan, S.time) / .0343, n, v, S) }), CM = '  float cm = us * 0.0343 / 2;\n';
export const SONAR = [
  { name: 'ลองอิสระ', ask: 'กดรัน แล้วเลื่อนวัตถุ ดูระยะใน Serial Monitor', code: sonar(CM + '  Serial.println(cm);\n  delay(200);\n') },
  { name: '1 คำนวณระยะ', ask: 'คำนวณระยะเป็นเซนติเมตรจากเวลา us แล้วแสดงใน Serial Monitor', hint: 'เสียงเดินทาง 0.0343 เซนติเมตรต่อไมโครวินาที และเวลาที่ได้เป็นเวลาไปกลับ จึงต้องหารด้วย 2', code: sonar('  // คำนวณและแสดงผลตรงนี้\n\n  delay(200);\n'),
    check(src, trial) { for (const d of [20, 100]) { const v = last(trial(src, { ms: 1200, ...far([[9, d]]) }).serial); if (v == null) return 'ยังไม่มีตัวเลขใน Serial Monitor'; if (Math.abs(v - d * 2) < d * .05) return 'ได้ระยะเป็นสองเท่า เพราะเสียงเดินทางไปและกลับ ต้องหารด้วย 2'; if (Math.abs(v - d) > Math.max(1, d * .02)) return `วัตถุอยู่ที่ ${d} เซนติเมตร แต่โค้ดแสดง ${v}`; } return ''; } },
  { name: '2 เตือนใกล้', ask: 'วัตถุใกล้กว่า 15 เซนติเมตร ไฟแดงติด ไกลกว่านั้นไฟแดงดับ', hint: 'ใช้ if (cm < 15) สั่ง digitalWrite(12, HIGH) และใช้ else สั่งดับ', code: sonar(CM + '  // เขียนตรงนี้\n\n  delay(60);\n'),
    check(src, trial) { const r = trial(src, { ms: 3000, pin: 12, ...far([[1, 100], [2, 10], [3, 20]]) }); return !r.at(1900) ? 'วัตถุอยู่ที่ 10 เซนติเมตร แต่ไฟแดงยังไม่ติด' : r.at(900) || r.at(2900) ? `วัตถุอยู่ที่ ${r.at(900) ? 100 : 20} เซนติเมตร แต่ไฟแดงยังติดอยู่` : ''; } },
  { name: '3 ไฟสามสี', ask: 'ตั้งแต่ 40 เซนติเมตรขึ้นไปไฟเขียวติด 15 ถึง 40 ไฟเหลืองติด ใกล้กว่า 15 ไฟแดงติด ติดทีละดวง', hint: 'สั่งครบทั้งสามขาทุกครั้ง เช่น digitalWrite(10, cm >= 40);', code: sonar(CM + '  // เขียนตรงนี้\n\n  delay(60);\n'),
    check(src, trial) { const D = [60, 25, 10, 25, 60], r = trial(src, { ms: 5000, ...far(D.map((d, i) => [i + 1, d])) }), P = [[10, 'เขียว'], [11, 'เหลือง'], [12, 'แดง']]; for (const [i, d] of D.entries()) { const want = d >= 40 ? 'เขียว' : d >= 15 ? 'เหลือง' : 'แดง', got = P.filter(([p]) => r.of(p).at(i * 1000 + 900)).map(x => x[1]); if (got.join() !== want) return `ระยะ ${d} เซนติเมตร ไฟ${want}ต้องติดดวงเดียว ตอนนี้${got.length ? 'ติด ' + got.join(' กับ ') : 'ไม่มีดวงไหนติด'}`; } return ''; } },
  { name: '4 ถอยรถ', ask: 'ไฟแดงกะพริบ ยิ่งใกล้ยิ่งกะพริบถี่', hint: 'ใช้ระยะเป็นเวลารอ เช่น delay(cm * 10) ทั้งตอนติดและตอนดับ', code: sonar(CM + '  digitalWrite(12, HIGH);\n  delay(300);\n  digitalWrite(12, LOW);\n  delay(300);\n'),
    check(src, trial) { const T = [10, 30, 60].map(d => { const r = trial(src, { ms: 9000, pin: 12, ...far([[99, d]]) }), m = r.marks.filter(x => x[1]); return m.length > 2 ? (m[m.length - 1][0] - m[0][0]) / (m.length - 1) : 0; }); return T.some(t => !t) ? 'ไฟแดงต้องกะพริบทุกระยะ' : T[0] < T[1] * .85 && T[1] < T[2] * .85 ? '' : `ที่ 10 เซนติเมตรกะพริบรอบละ ${sec(T[0])} ที่ 60 เซนติเมตรรอบละ ${sec(T[2])} ระยะใกล้ต้องเร็วกว่า`; } }
];

/* ---------- รีเลย์ ---------- */
const rl = (setup, loop) => `int RELAY = 8;\n\nvoid setup() {\n  pinMode(RELAY, OUTPUT);\n${setup}}\nvoid loop() {\n${loop}}`, SW = (a, b) => `  digitalWrite(RELAY, HIGH);\n  delay(${a});\n  digitalWrite(RELAY, LOW);\n  delay(${b});\n`;
export const RELAY = [
  { name: 'ลองอิสระ', ask: 'เปลี่ยนเวลาใน delay แล้วฟังจังหวะรีเลย์จากหลอดไฟ', code: rl('', SW(1000, 1000)) },
  { name: '1 ติด 3 ดับ 1', ask: 'ให้หลอดไฟติด 3 วินาที ดับ 1 วินาที ทำซ้ำไปเรื่อย ๆ', hint: 'delay ตัวแรกคือเวลาที่ไฟติด', code: rl('', SW(1000, 1000)), check: blink(8, 3000, 1000, 'รีเลย์') },
  { name: '2 ไฟทางเดิน', ask: 'เปิดเครื่องแล้วไฟติด 5 วินาที จากนั้นดับตลอด', hint: 'งานที่ทำครั้งเดียวต้องอยู่ใน setup() และปล่อย loop() ว่างไว้', code: rl('', SW(5000, 1000)),
    check(src, trial) { const m = trial(src, { ms: 15000, pin: 8 }).marks.filter((x, i) => i || x[1]); return !m.length ? 'รีเลย์ยังไม่ทำงาน' : m.length > 2 ? 'ไฟกลับมาติดอีก ต้องทำครั้งเดียวแล้วหยุด' : m.length < 2 ? 'ไฟติดแล้วยังไม่ดับ' : close([m[1][0] - m[0][0]], 5000) ? '' : `ไฟติดนาน ${sec(m[1][0] - m[0][0])} โจทย์ให้ 5 วินาที`; } },
  { name: '3 กะพริบ 3 ครั้ง', ask: 'ให้หลอดไฟติดดับ 3 ครั้ง แล้วดับตลอด', hint: 'ใช้ for (int i = 0; i < 3; i++) { } ใน setup()', code: rl('  // เขียนตรงนี้\n\n', ''),
    check(src, trial) { const r = trial(src, { ms: 20000, pin: 8 }), n = r.marks.filter(x => x[1]).length; return n !== 3 ? n > 3 ? 'ไฟติดเกิน 3 ครั้ง' : `ไฟติด ${n} ครั้ง โจทย์ให้ 3 ครั้ง` : r.at(19999) ? 'ครบ 3 ครั้งแล้วไฟต้องดับ' : r.off.length < 2 || r.off.some(v => v < 100) || r.on.some(v => v < 100) ? 'กะพริบเร็วเกินไปจนมองไม่ทัน ใส่ delay ทั้งตอนติดและตอนดับ' : ''; } },
  { name: '4 สองงานพร้อมกัน', ask: 'รีเลย์สลับติดดับทุก 2 วินาที พร้อมกับไฟบนบอร์ด (ขา 13) สลับทุก 0.5 วินาที โดยไม่ใช้ delay', hint: 'จำเวลาครั้งก่อนไว้ แล้วเช็ก if (millis() - t1 >= 2000) ทำแยกกันสองชุด', code: 'int RELAY = 8;\nunsigned long t1 = 0, t2 = 0;\nbool a = false, b = false;\n\nvoid setup() {\n  pinMode(RELAY, OUTPUT);\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  if (millis() - t1 >= 2000) {\n    t1 = millis();\n    a = !a;\n    digitalWrite(RELAY, a);\n  }\n  // ทำแบบเดียวกันกับขา 13\n\n}',
    check(src, trial) { if (/\bdelay\s*\(/.test(bare(src))) return 'โจทย์นี้ห้ามใช้ delay เพราะระหว่างรอบอร์ดทำงานอื่นไม่ได้'; const r = trial(src, { ms: 13000, pin: 8 }), L = r.of(13); return !close([...r.on, ...r.off], 2000) ? 'รีเลย์ต้องสลับทุก 2 วินาที' : !close([...L.on, ...L.off], 500) ? 'ไฟขา 13 ต้องสลับทุก 0.5 วินาที' : ''; } }
];

/* ---------- รดน้ำ ---------- */
/** ค่าที่ A0 อ่านได้จากเซนเซอร์เมื่อดินชื้น w เปอร์เซ็นต์ */
export const soil = w => 850 - w * 4.7;
const wat = (loop, vars = '') => `int PUMP = 8;\n${vars}\nvoid setup() {\n  Serial.begin(9600);\n  pinMode(PUMP, OUTPUT);\n}\nvoid loop() {\n  int v = analogRead(A0);\n${loop}  delay(1000);\n}`, WET = '  int wet = map(v, 850, 380, 0, 100);\n', moist = plan => ({ pin: 8, analog: (n, t) => n ? 0 : soil(by(plan, t)) });
export const WATER = [
  { name: 'ลองอิสระ', ask: 'กดรันแล้วรอดินแห้ง ดูว่าปั๊มติดเมื่อไร ลองเปลี่ยนเลข 35', code: wat(WET + '  Serial.println(wet);\n  if (wet < 35) digitalWrite(PUMP, HIGH);\n  else digitalWrite(PUMP, LOW);\n') },
  { name: '1 อ่านความชื้น', ask: 'แสดงความชื้นเป็น 0 ถึง 100 ใน Serial Monitor ดินแห้งสุดอ่าน A0 ได้ 850 เปียกสุดได้ 380', hint: 'ค่าที่อ่านได้กลับทิศกับความชื้น ใช้ map(v, 850, 380, 0, 100)', code: wat('  Serial.println(v);\n'),
    check(src, trial) { for (const w of [20, 80]) { const v = last(trial(src, { ms: 3500, ...moist([[9, w]]) }).serial); if (v == null) return 'ยังไม่มีตัวเลขใน Serial Monitor'; if (Math.abs(v - (100 - w)) < 3) return 'ค่ากลับด้าน ดินเปียกต้องได้ตัวเลขมาก'; if (Math.abs(v - w) > 2) return `ดินชื้น ${w}% แต่โค้ดแสดง ${v}`; } return ''; } },
  { name: '2 รดเมื่อแห้ง', ask: 'ความชื้นต่ำกว่า 35 ให้ปั๊มเดิน ตั้งแต่ 35 ขึ้นไปให้ปั๊มหยุด', hint: 'ปั๊มต่อที่ขา 8 สั่ง HIGH คือเดิน', code: wat(WET + '  // เขียนตรงนี้\n\n'),
    check(src, trial) { const r = trial(src, { ms: 18000, ...moist([[6, 60], [12, 20], [18, 45]]) }); return r.at(5500) ? 'ดินชื้น 60% แต่ปั๊มยังเดิน' : !r.at(11500) ? 'ดินชื้น 20% แต่ปั๊มยังไม่เดิน' : r.at(17500) ? 'ดินชื้น 45% แล้วแต่ปั๊มยังไม่หยุด' : ''; } },
  { name: '3 สองขีด', ask: 'ต่ำกว่า 35 ให้เริ่มรด รดต่อจนเกิน 60 จึงหยุด ปั๊มจะได้ไม่ติดดับถี่', hint: 'ใช้ if (wet < 35) สั่งเดิน และ else if (wet > 60) สั่งหยุด ระหว่าง 35 ถึง 60 ไม่ต้องสั่งอะไร', code: wat(WET + '  if (wet < 35) digitalWrite(PUMP, HIGH);\n  else digitalWrite(PUMP, LOW);\n'),
    check(src, trial) { const r = trial(src, { ms: 25000, ...moist([[5, 50], [10, 30], [15, 50], [20, 65], [25, 50]]) }), a = [4500, 9500, 14500, 19500, 24500].map(r.at); return a[0] ? 'เริ่มต้นดินชื้น 50% ยังไม่ต้องรด' : !a[1] ? 'ดินชื้น 30% ปั๊มต้องเดิน' : !a[2] ? 'กำลังรดอยู่ พอถึง 50% ปั๊มหยุดเร็วไป ต้องรดจนเกิน 60' : a[3] ? 'ดินชื้น 65% แล้วปั๊มต้องหยุด' : a[4] ? 'หยุดแล้ว ลดมาที่ 50% ยังไม่ต้องเริ่มรดใหม่' : ''; } },
  { name: '4 รดแล้วพัก', ask: 'ถ้าต่ำกว่า 35 ให้รด 5 วินาที แล้วพัก 10 วินาทีค่อยวัดใหม่ กันน้ำท่วมตอนเซนเซอร์เสีย', hint: 'ใน if ให้สั่งเดิน delay(5000) สั่งหยุด แล้ว delay(10000)', code: wat(WET + '  if (wet < 35) {\n    digitalWrite(PUMP, HIGH);\n    // เขียนต่อตรงนี้\n\n  }\n'),
    check(src, trial) { if (trial(src, { ms: 20000, ...moist([[99, 70]]) }).marks.length > 1) return 'ดินชื้น 70% ไม่ต้องรด'; const r = trial(src, { ms: 60000, ...moist([[99, 20]]) }); return !r.on.length ? r.at(59000) ? 'ปั๊มเดินไม่หยุด' : 'ดินชื้น 20% แต่ปั๊มยังไม่เดิน' : !close(r.on, 5000, .05) ? `รดครั้งละ ${sec(r.on[0])} โจทย์ให้ 5 วินาที` : r.off.some(v => v < 9900 || v > 12500) ? `พัก ${sec(r.off[0])} โจทย์ให้ 10 วินาที` : ''; } }
];
