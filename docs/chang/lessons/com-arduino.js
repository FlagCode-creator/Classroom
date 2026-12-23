import { THREE, add, many, group, mat, box, cyl, tube, curve, screws, dots, paint, rnd, clamp } from '../kit.js';
import { PITCH, H, TOP, FACE, label, breadboard, jumper, resistor, led, button, socket, chip, tiny, dotLed, codeBox, drawCode, laptop } from './board-kit.js';
import { uno, pin, X, Z, PY } from './mcu-kit.js';
import { even, on } from './engine-kit.js';

export const VCC = 5, V_LED = 2, OHM = 220;
export const PROGRAMS = {
  blink: { name: 'ไฟกะพริบ', code: st => ['int LED = 9;', '', 'void setup() {', '  pinMode(LED, OUTPUT);', '}', 'void loop() {', '  digitalWrite(LED, HIGH);  // ติด', `  delay(${st.wait});`, '  digitalWrite(LED, LOW);   // ดับ', `  delay(${st.wait});`, '}'] },
  button: { name: 'กดปุ่มแล้วติด', code: () => ['int LED = 9, BTN = 2;', '', 'void setup() {', '  pinMode(LED, OUTPUT);', '  pinMode(BTN, INPUT_PULLUP);', '}', 'void loop() {', '  if (digitalRead(BTN) == LOW)  // กดอยู่', '    digitalWrite(LED, HIGH);', '  else', '    digitalWrite(LED, LOW);', '}'] },
  dim: { name: 'หมุนปรับความสว่าง', code: () => ['int LED = 9;', '', 'void setup() {', '  pinMode(LED, OUTPUT);', '}', 'void loop() {', '  int v = analogRead(A0);    // 0-1023', '  analogWrite(LED, v / 4);   // 0-255', '}'] }
};
/** สัญญาณที่ขา 9 (0–1) บรรทัดที่กำลังทำงาน และความสว่างจริงของหลอด */
export function run(st) {
  const p = st.program, high = (st.ms % (st.wait * 2)) < st.wait, down = st.btn === 'down', duty = Math.floor(st.pot / 4);
  const out = p === 'blink' ? +high : p === 'button' ? +down : duty / 255, on = p === 'blink' ? high ? [6, 7] : [8, 9] : p === 'button' ? down ? [7, 8] : [9, 10] : [6, 7];
  return { out, on, duty, lit: st.fault === 'none' ? out : 0 };
}
const FAULTS = {
  rev: '<b>LED กลับขั้ว</b> กระแสไหลผ่าน LED ได้ทางเดียว ขายาวต้องอยู่ฝั่งบวก ถ้ากลับแล้วไม่ติดแต่โปรแกรมยังทำงานปกติ ดูได้จากไฟ L บนบอร์ดเมื่อสั่งขา 13',
  gnd: '<b>ลืมต่อ GND</b> วงจรไม่ครบรอบ กระแสไหลกลับบอร์ดไม่ได้ เป็นจุดผิดที่เจอบ่อยที่สุด ให้ไล่สายจากขา 9 จนกลับมาถึง GND'
};

function build(root, st) {
  const { lOn, lL, lTx, lRx } = uno(root);

  // วงจรบนโฟโต้บอร์ด: ขา 9 → 220 Ω → LED → GND, ปุ่มที่ขา 2, ตัวปรับค่าที่ A0
  const h = breadboard(root, { cols: 24, x: 5.5 }), W1 = jumper(root, pin(0, 8), h(2, 'j'), 0xf08a24, { lift: 2.2 });
  resistor(root, h(2, 'g'), h(6, 'g')); const L = led(root, h(6, 'h'), h(7, 'h')), W2 = jumper(root, h(7, 'j'), h(8, 'b-'), 0x23262d, { lift: .5, plug: false });
  const gnd = jumper(root, h(0, 'b-'), pin(0, 3), 0x23262d, { lift: 3.2 }), press = button(root, [h(12, 'e')[0], TOP, 0]);
  jumper(root, pin(1, 5), h(11, 'h'), 0x3aa65a, { lift: 3 }); jumper(root, h(13, 'h'), h(14, 'b-'), 0x23262d, { lift: .5, plug: false });
  const pt = group(root, { at: [h(19, 'c')[0], TOP, h(19, 'c')[2]], part: 'pot' }); add(pt, cyl(.72, .5), mat(0x2f6fd0), { at: [0, .45, 0] }); add(pt, box(1.1, .2, 1.1, .03), mat(0x23262d), { at: [0, .14, 0] }); const kn = group(pt); add(kn, cyl(.5, .8, .42), mat(0xf1ede4), { at: [0, 1.05, 0] }); add(kn, box(.07, .03, .4, .01), mat(0xd8402c), { at: [0, 1.46, -.2], hull: false });
  jumper(root, pin(2, 4), h(0, 'f+'), 0xd8402c, { lift: 1.6 }); jumper(root, pin(3, 0), h(19, 'a'), 0x7a4fc0, { lift: 2 }); jumper(root, h(17, 'a'), h(17, 'f+'), 0xd8402c, { lift: .4, plug: false }); jumper(root, h(21, 'a'), h(21, 'f-'), 0x23262d, { lift: .4, plug: false }); jumper(root, pin(2, 5), h(0, 'f-'), 0x23262d, { lift: 1.2 });

  const scr = paint(1024, 616, (g, w, hh, s = { program: 'blink', wait: 500 }, on = []) => drawCode(g, w, hh, PROGRAMS[s.program].code(s), on, PROGRAMS[s.program].name));
  laptop(root, [.6, 0, -9.6], scr.tex);
  const up = p => [p[0], p[1] + .35, p[2]], way = even([...W1.path, up(h(2, 'g')), up(h(6, 'g')), h(6, 'h'), [h(6, 'h')[0], TOP + 1.2, h(6, 'h')[2]], [h(7, 'h')[0], TOP + 1.2, h(7, 'h')[2]], h(7, 'h'), ...W2.path, h(0, 'b-'), ...gnd.path], 160), flow = dots(root, 46, .125, 0xffd23f);
  let t = 0, key = '';
  return {
    pick: id => id === 'button' ? { btn: st.btn === 'down' ? 'up' : 'down', program: 'button' } : id === 'reset' ? { ms: 0 } : null,
    update(dt) {
      const R = run(st), k = st.program + st.wait + R.on.join(); if (st.playing) t += dt * .16;
      if (k !== key) { key = k; scr.redraw(st, R.on); }
      L.set(R.lit); L.s.rotation.y = st.fault === 'rev' ? Math.PI : 0; gnd.g.visible = st.fault !== 'gnd';
      lOn(1); lL(0); lTx(0); lRx(0); press(st.btn === 'down'); kn.rotation.y = -(st.pot / 1023 - .5) * 4.7;
      flow.set(i => [...on(way, i / 46 + t), R.lit > 0 ? .45 + .55 * clamp(R.lit) : 0]);
    }
  };
}

const code = st => codeBox(PROGRAMS[st.program].name, PROGRAMS[st.program].code(st), run(st).on);
const TXT = () => `<svg viewBox="0 0 380 96" role="img" aria-label="รับค่า ประมวลผล สั่งงาน">${[['รับค่า', 'ปุ่ม เซนเซอร์', '#3aa65a'], ['คิดตามโค้ด', 'ไมโครคอนโทรลเลอร์', '#1f6f9a'], ['สั่งงาน', 'ไฟ มอเตอร์ เสียง', '#d8742c']].map(([a, b, c], i) => `<g transform="translate(${i * 130} 0)"><rect x="2" y="14" width="112" height="66" rx="12" fill="${c}"/><text x="58" y="44" text-anchor="middle" font-size="17" font-weight="700" fill="#fff">${a}</text><text x="58" y="64" text-anchor="middle" font-size="11" fill="#fff">${b}</text>${i < 2 ? '<path d="M116 47h11m-5-5l5 5-5 5" stroke="#1b2233" stroke-width="2.5" fill="none"/>' : ''}</g>`).join('')}</svg>`;

export default {
  id: 'arduino', title: 'Arduino UNO และไฟกะพริบ', en: 'Arduino UNO and Blink',
  view: { from: [2.5, 21, 25], at: [.2, 1.6, -4], size: [24.5, 17.6] },
  hint: 'แตะปุ่มสีเหลืองบนโมเดลเพื่อกด',
  state: { program: 'blink', wait: 500, btn: 'up', pot: 512, fault: 'none', ms: 0 },
  build,
  tick(st, dt) { if (st.playing) st.ms = (st.ms + dt * 1000) % 1e7; },
  live: st => { const R = run(st); return `<b>LED ${R.lit ? st.program === 'dim' ? `สว่าง ${Math.round(R.lit * 100)}%` : 'ติด' : 'ดับ'}</b><span>โปรแกรม${PROGRAMS[st.program].name}</span>`; },
  live_: { code },
  parts: [
    { id: 'mcu', key: 1, name: 'ไมโครคอนโทรลเลอร์', en: 'ATmega328P', at: [.6, 1.05, .2], text: 'สมองของบอร์ด เก็บโปรแกรมและทำงานตามทีละบรรทัด ความเร็ว 16 ล้านรอบต่อวินาที' },
    { id: 'digital', key: 1, name: 'ขาดิจิทัล 0–13', en: 'Digital pins', at: [X(54), PY + 1.3, Z(50.8)], text: 'รับหรือส่งค่าได้สองแบบ คือ HIGH (5 โวลต์) กับ LOW (0 โวลต์) ขาที่มีเครื่องหมาย ~ หรี่ไฟได้' },
    { id: 'analog', key: 1, name: 'ขาแอนะล็อก A0–A5', en: 'Analog pins', at: [X(60), PY + 1.3, Z(2.5)], text: 'อ่านแรงดัน 0–5 โวลต์เป็นตัวเลข 0–1023 ใช้กับเซนเซอร์และตัวปรับค่า' },
    { id: 'power', key: 1, name: 'ขาจ่ายไฟ', en: 'Power pins', at: [X(31), PY + 1.3, Z(2.5)], text: 'จ่ายไฟ 5V และ 3.3V ให้วงจรภายนอก มีขา GND ไว้ให้กระแสไหลกลับ' },
    { id: 'usb', key: 1, name: 'ช่อง USB', en: 'USB port', at: [0, 1.7, 0], text: 'รับไฟและรับโปรแกรมจากคอมพิวเตอร์' },
    { id: 'jack', key: 1, name: 'ช่องเสียบอะแดปเตอร์', en: 'DC jack', at: [0, 1.6, .4], text: 'รับไฟ 7–12 โวลต์ เมื่อไม่ได้ต่อกับคอมพิวเตอร์' },
    { id: 'reg', name: 'วงจรจ่ายไฟ', en: 'Voltage regulator', text: 'ลดไฟจากอะแดปเตอร์ให้เหลือ 5 โวลต์คงที่ กระป๋องเงินคือตัวเก็บประจุช่วยให้ไฟเรียบ' },
    { id: 'crystal', name: 'คริสตัล 16 MHz', en: 'Crystal', text: 'ให้จังหวะคงที่เหมือนเครื่องเคาะจังหวะ ทำให้คำสั่ง delay จับเวลาได้ตรง' },
    { id: 'usbchip', name: 'ชิป USB', en: 'USB interface chip', text: 'แปลภาษาระหว่างคอมพิวเตอร์กับไมโครคอนโทรลเลอร์' },
    { id: 'reset', key: 1, name: 'ปุ่มรีเซ็ต', en: 'Reset button', at: [0, .6, 0], text: 'กดแล้วโปรแกรมเริ่มใหม่ตั้งแต่ต้น โปรแกรมไม่หาย' },
    { id: 'leds', name: 'ไฟบนบอร์ด', en: 'On-board LEDs', text: 'ON คือมีไฟเลี้ยง L ต่อกับขา 13 ส่วน TX และ RX กะพริบตอนส่งข้อมูล' },
    { id: 'icsp', name: 'ขา ICSP', en: 'ICSP header', text: 'ใช้ลงโปรแกรมด้วยเครื่องมือพิเศษ งานทั่วไปไม่ต้องใช้' },
    { id: 'board', name: 'แผ่นวงจร', en: 'Printed circuit board', text: 'เส้นสีอ่อนคือทองแดงที่เชื่อมชิ้นส่วนแทนสายไฟ' },
    { id: 'breadboard', key: 1, name: 'โฟโต้บอร์ด', en: 'Breadboard', at: [9.4, TOP, 2.2], text: 'ต่อวงจรได้โดยไม่ต้องบัดกรี รู 5 ช่องในแถวเดียวกันเชื่อมถึงกัน รางริมใช้จ่ายไฟ' },
    { id: 'resistor', key: 1, name: 'ตัวต้านทาน 220 Ω', en: 'Resistor', at: [0, .15, 0], text: 'จำกัดกระแสไม่ให้ LED ไหม้ แถบสี แดง แดง น้ำตาล ทอง' },
    { id: 'led', key: 1, name: 'หลอด LED', en: 'LED', at: [0, 1.5, 0], text: 'ขายาวคือขั้วบวก ขาสั้นคือขั้วลบ ใส่กลับแล้วไม่ติด' },
    { id: 'button', key: 1, name: 'ปุ่มกด', en: 'Push button', at: [0, .95, 0], text: 'กดแล้วขา 2 ต่อลง GND โปรแกรมจึงอ่านได้ LOW แตะที่โมเดลเพื่อกดหรือปล่อย' },
    { id: 'pot', key: 1, name: 'ตัวต้านทานปรับค่าได้', short: 'ตัวปรับค่า', en: 'Potentiometer', at: [0, 1.45, 0], text: 'หมุนแล้วแรงดันที่ขากลางเปลี่ยน 0–5 โวลต์ ส่งเข้าขา A0' },
    { id: 'wires', name: 'สายจัมเปอร์', en: 'Jumper wires', text: 'แดงใช้กับไฟบวก ดำใช้กับ GND สีอื่นใช้กับสัญญาณ ทำแบบนี้แล้วไล่หาจุดผิดง่าย' },
    { id: 'laptop', name: 'คอมพิวเตอร์เขียนโค้ด', en: 'Arduino IDE', text: 'เขียนโปรแกรมใน Arduino IDE แล้วกดอัปโหลดผ่านสาย USB แถบสีเหลืองคือบรรทัดที่กำลังทำงาน' }
  ],
  overview: `<p class="lead">Arduino คือคอมพิวเตอร์จิ๋วที่เราเขียนโปรแกรมสั่งไฟ มอเตอร์ และเซนเซอร์ได้เอง</p>
  <figure><figcaption>ทุกโครงงานมีสามส่วน</figcaption>${TXT()}</figure>
  <p>โปรแกรมแรกที่ทุกคนเขียนคือ<b>ไฟกะพริบ</b> สั่งขา 9 ให้มีไฟ รอครึ่งวินาที แล้วสั่งให้ดับ วนซ้ำไปเรื่อย ๆ</p>
  <h3>โครงของโปรแกรม</h3><table><tbody><tr><td><b>setup()</b></td><td>ทำครั้งเดียวตอนเปิดเครื่อง เช่น บอกว่าขาไหนเป็นขาออก</td></tr><tr><td><b>loop()</b></td><td>ทำซ้ำไม่รู้จบ ใส่งานหลักไว้ที่นี่</td></tr></tbody></table>
  <h3>ทำไมต้องมีตัวต้านทาน</h3><p>ขา 9 จ่าย 5 โวลต์ LED สีแดงใช้ราว 2 โวลต์ เหลือ 3 โวลต์ให้ตัวต้านทาน กระแสจึงเท่ากับ 3 ÷ 220 = 0.0136 แอมป์ หรือราว 14 มิลลิแอมป์ อยู่ในช่วงปลอดภัยของขา</p>
  <p class="note">ขาดิจิทัลหนึ่งขาควรจ่ายไม่เกิน 20 มิลลิแอมป์ มอเตอร์และรีเลย์จึงต้องมีวงจรขับ ห้ามต่อตรง</p>`,
  steps: [
    { title: 'เสียบ USB และอัปโหลด', text: 'เขียนโค้ดในคอมพิวเตอร์ เลือกรุ่นบอร์ดและพอร์ต แล้วกดอัปโหลด โปรแกรมจะอยู่ในบอร์ดแม้ถอดสายแล้ว', set: { program: 'blink', wait: 500, fault: 'none', btn: 'up' }, focus: 'usb' },
    { title: 'สั่งขา 9 เป็น HIGH', text: 'ขา 9 มีไฟ 5 โวลต์ กระแสไหลผ่านตัวต้านทานและ LED แล้วกลับลง GND หลอดจึงติด', set: { program: 'blink', wait: 1000, ms: 0, fault: 'none' }, focus: 'digital' },
    { title: 'รับค่าจากปุ่ม', text: 'INPUT_PULLUP ทำให้ขา 2 เป็น HIGH ตอนปล่อย พอกดจะต่อลง GND กลายเป็น LOW โปรแกรมจึงสั่งให้ไฟติด', set: { program: 'button', btn: 'down', fault: 'none' }, focus: 'button' },
    { title: 'หรี่ไฟด้วยตัวปรับค่า', text: 'analogRead อ่านได้ 0–1023 หารด้วย 4 ให้เหลือ 0–255 แล้วส่งให้ analogWrite ขาจะเปิดปิดเร็วมากจนตาเห็นเป็นไฟหรี่', set: { program: 'dim', pot: 300, fault: 'none' }, focus: 'pot' }
  ],
  controls: [
    { type: 'seg', key: 'program', label: 'โปรแกรม', options: Object.entries(PROGRAMS).map(([k, p]) => [k, p.name]) },
    { type: 'html', live: 'code' },
    { type: 'range', key: 'wait', label: 'delay ของไฟกะพริบ', min: 100, max: 2000, step: 50, fmt: v => v.toLocaleString() + ' มิลลิวินาที' },
    { type: 'seg', key: 'btn', label: 'ปุ่มกด', options: [['up', 'ปล่อย'], ['down', 'กด']] },
    { type: 'range', key: 'pot', label: 'หมุนตัวปรับค่า (A0)', min: 0, max: 1023, step: 1, fmt: v => v + '' },
    { type: 'seg', key: 'fault', label: 'จำลองการต่อผิด', options: [['none', 'ถูกต้อง'], ['rev', 'LED กลับขั้ว'], ['gnd', 'ลืมสาย GND']] }
  ],
  readout: st => {
    const R = run(st), bad = st.fault !== 'none', ma = (VCC - V_LED) / OHM * 1000;
    const big = st.program === 'blink' ? [(500 / st.wait).toFixed(2), 'ครั้งต่อวินาที ที่ไฟกะพริบ'] : st.program === 'button' ? [st.btn === 'down' ? 'LOW' : 'HIGH', 'ค่าที่อ่านได้จากขา 2'] : [R.duty + '', 'ค่า analogWrite (0–255)'];
    const rows = st.program === 'blink' ? [['คิดจาก', `1,000 ÷ (${st.wait} + ${st.wait})`]] : st.program === 'button' ? [['ปุ่ม', st.btn === 'down' ? 'กดอยู่' : 'ปล่อย']] : [['แรงดันที่ A0', (st.pot / 1023 * 5).toFixed(2) + ' โวลต์'], ['เปิดไฟคิดเป็น', Math.round(R.out * 100) + '% ของเวลา']];
    return { big, rows: [...rows, ['กระแสขณะหลอดติด', bad ? '0 มิลลิแอมป์' : ma.toFixed(1) + ' มิลลิแอมป์']], note: FAULTS[st.fault] || 'ลองเปลี่ยนค่าแล้วดูว่าบรรทัดไหนในโค้ดเปลี่ยนตาม', warn: bad };
  },
  quiz: [
    { q: 'คำสั่งใน loop() ทำงานกี่ครั้ง', c: ['ครั้งเดียว', '2 ครั้ง', 'ซ้ำไปเรื่อย ๆ', 'เฉพาะตอนกดรีเซ็ต'], a: 2, why: 'loop() วนซ้ำตลอดเวลาที่มีไฟเลี้ยง ส่วน setup() ทำครั้งเดียว' },
    { q: 'delay(500) ทั้งสองจุด ไฟกะพริบวินาทีละกี่ครั้ง', c: ['ครึ่งครั้ง', '1 ครั้ง', '2 ครั้ง', '5 ครั้ง'], a: 1, why: 'ติด 0.5 วินาที ดับ 0.5 วินาที ครบรอบ 1 วินาที' },
    { q: 'ต่อ LED กับขา 9 โดยไม่มีตัวต้านทาน มีผลอย่างไร', c: ['ไฟหรี่ลง', 'กระแสเกิน LED และขาบอร์ดอาจเสีย', 'ไม่มีผล', 'ประหยัดไฟ'], a: 1, why: 'ตัวต้านทานจำกัดกระแส ไม่มีแล้วกระแสสูงเกินที่ขาจ่ายได้' },
    { q: 'ใช้ INPUT_PULLUP เมื่อกดปุ่มจะอ่านได้ค่าใด', c: ['HIGH', 'LOW', '1023', 'อ่านไม่ได้'], a: 1, why: 'กดแล้วขาต่อลง GND จึงเป็น LOW' },
    { q: 'analogRead ได้ 512 แรงดันที่ขานั้นประมาณเท่าไร', c: ['0.5 โวลต์', '1.2 โวลต์', '2.5 โวลต์', '5 โวลต์'], a: 2, why: '512 ÷ 1,023 × 5 ได้ประมาณ 2.5 โวลต์' }
  ]
};
