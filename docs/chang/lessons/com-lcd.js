import { group, add, mat, box, cyl } from '../kit.js';
import { H, TOP, breadboard, jumper, codeBox, chip } from './board-kit.js';
import { uno, apin, vpin, coder, lcd, UNO } from './mcu-kit.js';
import { stream } from './show-kit.js';
import { shown } from '../ino-lib.js';
import { LCD } from './lab-uno-kit.js';
import { mine, go, typed, idle } from './lab-kit.js';

export const ADDR = { '0x27': '0x27', '0x3F': '0x3F' };
/** ข้อความสองบรรทัดที่จอแสดง ความชัด และสาเหตุถ้าไม่ขึ้น */
export function show(st) {
  if (mine(st)) { const o = st.sketch?.lcd, why = o && o.args[0] !== 0x27 ? 'addr' : '', k = st.contrast / 100; return { a: why ? '' : shown(o, 0), b: why ? '' : shown(o, 1), k, why, light: o?.on, dim: k < .3, over: k > .9 }; }
  const t = Math.floor(st.ms / 1000), T = (st.pot / 1023 * 50).toFixed(1), msg = { hello: ['Hello, Thailand!', 'KruFlag 3D Lab'], temp: ['Temperature', `${T} C ${+T > 35 ? 'HOT' : 'OK'}`], count: ['Time', `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`], scroll: [scroll('Welcome to our classroom   ', Math.floor(st.ms / 350)), 'Room 2/2569'] }[st.program];
  const why = st.fault === 'swap' ? 'swap' : st.addr !== '0x27' ? 'addr' : '', k = st.contrast / 100; return { a: why ? '' : msg[0], b: why ? '' : msg[1], k, why, dim: k < .3, over: k > .9 };
}
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const scroll = (s, n) => (s + s).slice(n % s.length, n % s.length + 16);
const CODE = st => ['#include <Wire.h>', '#include <LiquidCrystal_I2C.h>', `LiquidCrystal_I2C lcd(${st.addr}, 16, 2);`, '', 'void setup() {', '  lcd.init();', '  lcd.backlight();', '}', 'void loop() {', ...{ hello: ['  lcd.setCursor(0, 0);', '  lcd.print("Hello, Thailand!");', '  lcd.setCursor(0, 1);', '  lcd.print("KruFlag 3D Lab");'], temp: ['  float t = analogRead(A0) * 50.0 / 1023;', '  lcd.setCursor(0, 1);', '  lcd.print(t, 1);   // ทศนิยม 1 ตำแหน่ง', '  lcd.print(" C ");'], count: ['  int s = millis() / 1000;', '  lcd.setCursor(0, 1);', '  lcd.print(s / 60);  // นาที', '  lcd.print(s % 60);  // วินาที'], scroll: ['  lcd.scrollDisplayLeft();', '  delay(350);', '', ''] }[st.program], '}'], act = st => [9 + Math.floor(st.ms / 450) % 4].map(i => st.program === 'scroll' ? 9 + i % 2 : i);
const WHY = { addr: '<b>ที่อยู่ I2C ไม่ตรง</b> จอติดไฟแต่ไม่มีตัวหนังสือ รันโปรแกรม I2C Scanner หาที่อยู่จริง มักเป็น 0x27 หรือ 0x3F', swap: '<b>สลับสาย SDA กับ SCL</b> จอไม่ตอบ SDA ต้องต่อ A4 และ SCL ต่อ A5' };

function build(root, st) {
  uno(root); const cd = coder(root), L = lcd(root, [6.4, 0, -1.2]), h = breadboard(root, { cols: 16, x: 5.6, z: 5.4 });
  const bk = group(root, { at: [6.4, .5, 1.5], part: 'i2c' }); add(bk, box(5, .16, 1.5, .02), mat(0x15181d, 'gloss'), { at: [0, 0, .4] }); chip(bk, 1.3, .8, .16, [-1, .08, .4], { pins: 8, sides: 2 }); add(bk, box(.75, .45, .75, .03), mat(0x2f6fd0), { at: [1.1, .3, .4], part: 'contrast' }); add(bk, cyl(.2, .08), mat(0xe0a53a, 'steel'), { at: [1.1, .56, .4], part: 'contrast' }); const sl = add(bk, box(.3, .03, .06), mat(0x5b4a1a), { at: [1.1, .61, .4], hull: false, part: 'contrast' }); add(bk, box(1.5, .3, .35, .02), mat(0x16181c), { at: [-3, .1, .4] });
  const P = i => [2.85 + i * .381, .75, 1.9], W = [[vpin('GND'), 0, 0x23262d], [vpin('5V'), 1, 0xd8402c], [apin(4), 2, 0x3aa65a], [apin(5), 3, 0xf0c02e]].map(([a, i, c]) => jumper(root, a, P(i), c, { lift: 1.6 + i * .3 })), sda = stream(root, W[2].path, 9, .13, 0xb8ffcc), scl = stream(root, W[3].path, 14, .1, 0xfff2b0);
  const pt = group(root, { at: [h(8, 'c')[0], TOP, 5.4 + 1.2], part: 'pot' }); add(pt, cyl(.72, .5), mat(0x2f6fd0), { at: [0, .45, 0] }); const kn = group(pt); add(kn, cyl(.5, .8, .42), mat(0xf1ede4), { at: [0, 1.05, 0] }); add(kn, box(.07, .03, .4), mat(0xd8402c), { at: [0, 1.46, -.2], hull: false }); jumper(root, apin(0), h(8, 'a'), 0x7a4fc0, { lift: 2 }); jumper(root, h(6, 'a'), h(6, 'f+'), 0xd8402c, { lift: .4, plug: false }); jumper(root, h(10, 'a'), h(10, 'f-'), 0x23262d, { lift: .4, plug: false });
  let t = 0;
  return { update(dt) { const q = show(st); if (st.playing) t += dt; L.set(q.a, q.b, q.why ? .95 : q.k, (mine(st) ? q.light : st.light === 'on') ? 1 : 0); cd(...mine(st) ? typed(st) : ['จอ LCD', CODE(st), act(st)]); kn.rotation.y = -(st.pot / 1023 - .5) * 4.7; sl.rotation.y = -st.contrast / 100 * 4.5; sda(t * .4, st.fault === 'swap' ? 0 : 1); scl(t * .7, st.fault === 'swap' ? 0 : 1); } };
}

const N = { program: 'hello', addr: '0x27', contrast: 65, light: 'on', pot: 560, fault: 'none', ms: 0 };
export default {
  id: 'lcd', title: 'จอ LCD แสดงข้อความ', en: '16×2 LCD over I2C',
  view: { from: [3, 22, 25], at: [.8, 1.4, -1.8], size: [25.6, 19] },
  state: { ...N }, build,
  lab: { tasks: LCD, io: st => ({ analog: n => n ? 300 : st.pot }), use: ['pot', 'contrast'], set: { fault: 'none', contrast: 65 } },
  tick(st, dt) { go(st, dt); if (st.playing) st.ms = (st.ms + dt * 1000) % 36e5; },
  live: st => { if (mine(st) && !st.sketch) return idle; const q = show(st); if (mine(st) && !q.why && (q.a + q.b).trim()) return `<b class="lcd">${esc(q.a)}\n${esc(q.b)}</b><span>ข้อความบนจอ</span>`; return `<b>${q.why ? 'จอติดไฟ แต่ไม่มีข้อความ' : q.dim ? 'ตัวหนังสือจางมาก' : q.over ? 'เห็นเป็นกล่องทึบ' : 'จอแสดงข้อความปกติ'}</b><span>ใช้สายสัญญาณแค่ 2 เส้น</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE(st), act(st)) },
  parts: [
    { id: 'lcd', key: 1, name: 'จอ LCD 16 × 2', en: '16×2 LCD', at: [3.6, 1.7, -1.6], text: '2 บรรทัด บรรทัดละ 16 ตัวอักษร แสดงตัวอังกฤษและตัวเลข ภาษาไทยต้องสร้างรูปเอง' },
    { id: 'i2c', key: 1, name: 'แผง I2C', en: 'I2C backpack', at: [-1, .3, .6], text: 'แปลงสาย 2 เส้นให้คุมขาจอ 6 ขา ประหยัดขาบอร์ด' },
    { id: 'contrast', key: 1, name: 'ปุ่มปรับความชัด', en: 'Contrast trimmer', at: [1.1, .6, .4], text: 'หมุนด้วยไขควงเล็ก จอใหม่ไม่เห็นตัวหนังสือให้หมุนตรงนี้ก่อน' },
    { id: 'pot', key: 1, name: 'ตัวปรับค่าแทนเซนเซอร์', short: 'ตัวปรับค่า', en: 'Potentiometer', at: [0, 1.4, 0], text: 'หมุนแล้วค่าอุณหภูมิจำลองบนจอเปลี่ยน' },
    { id: 'breadboard', name: 'โฟโต้บอร์ด', en: 'Breadboard', text: 'ต่อวงจรโดยไม่บัดกรี' },
    ...UNO.map(p => p.id === 'analog' ? { ...p, key: 1, name: 'ขา A4 และ A5', at: [-2.9, 2, 3.6], text: 'A4 คือ SDA ส่งข้อมูล A5 คือ SCL ให้จังหวะ' } : p.id === 'wires' ? { ...p, text: 'สีเขียวคือ SDA สีเหลืองคือ SCL สีแดงคือ 5V ดำคือ GND' } : p)
  ],
  overview: `<p class="lead">จอเล็กราคาไม่ถึงร้อยบาท ทำให้โครงงานบอกค่าได้เองโดยไม่ต้องต่อคอมพิวเตอร์</p>
  <h3>I2C คืออะไร</h3><p>สายสองเส้นใช้ร่วมกันได้หลายอุปกรณ์ เหมือนถนนเส้นเดียวที่ทุกบ้านมีเลขที่ บอร์ดเรียกเลขที่ก่อน แล้วจึงส่งข้อความ</p>
  <table><thead><tr><th>ขาจอ</th><th>ต่อกับ UNO</th></tr></thead><tbody><tr><td>GND</td><td>GND</td></tr><tr><td>VCC</td><td>5V</td></tr><tr><td>SDA</td><td>A4</td></tr><tr><td>SCL</td><td>A5</td></tr></tbody></table>
  <h3>ตำแหน่งตัวอักษร</h3><p>setCursor(คอลัมน์, บรรทัด) เริ่มนับที่ 0 บรรทัดล่างสุดคือ 1 คอลัมน์สุดท้ายคือ 15</p>
  <p class="note">ติดตั้งไลบรารี LiquidCrystal I2C ผ่าน Library Manager ก่อนใช้งาน</p>`,
  steps: [
    { title: 'ต่อสายสี่เส้น', text: 'ไฟ 2 เส้น สัญญาณ 2 เส้น ถอด USB ก่อนต่อ', set: { ...N }, focus: 'wires' },
    { title: 'หาที่อยู่ของจอ', text: 'เลขไม่ตรง จอเงียบ ลองเปลี่ยนเป็น 0x3F', set: { ...N, addr: '0x3F' }, focus: 'i2c' },
    { title: 'ปรับความชัด', text: 'หมุนจนเห็นตัวหนังสือแต่ไม่เห็นกล่องพื้นหลัง', set: { ...N, contrast: 25 }, focus: 'contrast' },
    { title: 'พิมพ์ข้อความ', text: 'setCursor แล้วตามด้วย print', set: { ...N }, focus: 'lcd' },
    { title: 'แสดงค่าจากเซนเซอร์', text: 'อ่าน A0 คำนวณ แล้วพิมพ์ทับที่เดิม', set: { ...N, program: 'temp', pot: 760 }, focus: 'pot' }
  ],
  controls: [
    { type: 'seg', key: 'program', label: 'โปรแกรม', options: [['hello', 'ทักทาย'], ['temp', 'อุณหภูมิ'], ['count', 'จับเวลา'], ['scroll', 'ข้อความวิ่ง']] },
    { type: 'html', live: 'code' },
    { type: 'range', key: 'contrast', label: 'ความชัด', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'pot', label: 'หมุนตัวปรับค่า (A0)', min: 0, max: 1023, step: 1, fmt: v => v + '' },
    { type: 'seg', key: 'addr', label: 'ที่อยู่ในโค้ด', options: [['0x27', '0x27'], ['0x3F', '0x3F']] },
    { type: 'seg', key: 'light', label: 'ไฟหลังจอ', options: [['on', 'เปิด'], ['off', 'ปิด']] },
    { type: 'seg', key: 'fault', label: 'จำลองการต่อผิด', options: [['none', 'ถูกต้อง'], ['swap', 'สลับ SDA SCL']] }
  ],
  readout: st => { const q = show(st); return { big: [q.why ? 'ไม่มีข้อความ' : q.b || q.a, 'บรรทัดล่างของจอ'], rows: [['ที่อยู่จริงของจอนี้', '0x27'], ['ที่อยู่ในโค้ด', st.addr], ['ตัวอักษรทั้งจอ', '16 × 2 = 32 ตัว'], ['ค่าที่ A0', st.pot + '']], note: WHY[q.why] || (q.dim ? 'ความชัดต่ำไป หมุนปุ่มด้านหลังจอเพิ่ม' : q.over ? 'ความชัดสูงไป เห็นกล่องทึบทุกช่อง' : 'พิมพ์ข้อความสั้นทับข้อความยาว ตัวท้ายจะค้าง ให้พิมพ์ช่องว่างปิดท้าย'), warn: !!q.why }; },
  quiz: [
    { q: 'จอ LCD แบบ I2C ใช้สายสัญญาณกี่เส้น', c: ['2', '4', '8', '16'], a: 0, why: 'SDA และ SCL ไม่นับสายไฟ' },
    { q: 'จะพิมพ์ที่บรรทัดล่าง ช่องที่ 5 ต้องสั่งอย่างไร', c: ['setCursor(5, 2)', 'setCursor(4, 1)', 'setCursor(1, 4)', 'setCursor(5, 1)'], a: 1, why: 'นับจาก 0 ช่องที่ 5 คือ 4 บรรทัดล่างคือ 1' },
    { q: 'จอติดไฟแต่ไม่มีตัวหนังสือ ควรทำอะไรก่อน', c: ['ซื้อใหม่', 'ปรับความชัดและตรวจที่อยู่ I2C', 'เพิ่มไฟเป็น 12 โวลต์', 'เปลี่ยนบอร์ด'], a: 1, why: 'สองสาเหตุนี้พบบ่อยที่สุดและแก้ได้ฟรี' },
    { q: 'บนบอร์ด UNO ขา SDA คือขาใด', c: ['A4', 'A5', 'D13', 'D0'], a: 0, why: 'A4 คือ SDA และ A5 คือ SCL' },
    { q: 'ต่อ 125 วินาทีให้เป็นนาทีและวินาที ได้เท่าใด', c: ['1:25', '2:05', '2:50', '12:5'], a: 1, why: '125 ÷ 60 ได้ 2 เศษ 5' }
  ]
};
