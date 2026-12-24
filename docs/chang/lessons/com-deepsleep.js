import { THREE, group, add, mat, clear, box, cyl, tube, curve, dots, clamp, paint } from '../kit.js';
import { codeBox } from './board-kit.js';
import { esp, dht, rails, waves, ESP } from './mcu-kit.js';
import { screen, ink, stream } from './show-kit.js';
import { SLEEP, answer } from './lab-esp-kit.js';
import { mine, idle, joined } from './lab-kit.js';

export const PHASES = [['ตื่นและอ่านค่า', 40, .5], ['ต่อ Wi-Fi', 130, 2.5], ['ส่งข้อมูล', 190, .5]];
export const AWAKE = 3.5;
/** กระแสเฉลี่ย (mA) และอายุแบตเตอรี่ (วัน) ของรอบ every วินาที */
export function life(st) {
  const idle = st.mode === 'deep' ? st.board === 'dev' ? 5 : .02 : st.mode === 'light' ? st.board === 'dev' ? 6 : .8 : 45, q = PHASES.reduce((s, [, a, t]) => s + a * t, 0) + idle * Math.max(0, st.every - AWAKE), avg = q / st.every;
  return { idle, avg, days: st.cap * .85 / avg / 24, wakes: 86400 / st.every, share: idle * (st.every - AWAKE) / q };
}
/** ช่วงที่กำลังอยู่ จากเวลาในรอบ (0–1): สัดส่วนเวลาตื่นในภาพขยายให้เห็นชัด */
export const phase = u => u < .12 ? 0 : u < .38 ? 1 : u < .5 ? 2 : 3;
/** ห้องลองโค้ด: ช่วงหลับถูกย่อให้เหลือราว 3 วินาที แต่ไม่ข้ามช่วงตื่น; คืนตำแหน่งในรอบ (0–1) */
function doze(st, dt) {
  const S = st.sketch; if (!S) return .05; const z = S.nap, ms = z ? z.to - z.from : 0;
  S.step(z ? Math.max(1, Math.min(dt * 1000 * (ms > 1e9 ? 1000 : Math.max(1, ms / 3000)), S.rest())) : dt * 1000);
  const q = S.nap, h = S.http[S.http.length - 1]; return q ? .5 + .49 * Math.min(1, (S.time - q.from) / (q.to - q.from)) : S.wifi && !joined(st) ? .25 : h && S.time - h.t < 700 ? .44 : .05;
}
const CODE = st => ['#include "esp_sleep.h"', 'RTC_DATA_ATTR int count = 0;   // จำได้ข้ามการหลับ', '', 'void setup() {', '  count++;', '  float t = dht.readTemperature();', '  connectWiFi();', '  sendData(t, count);', ...(st.mode === 'awake' ? [`  delay(${st.every}000);        // ตื่นรอเฉย ๆ`, '  ESP.restart();'] : [`  esp_sleep_enable_timer_wakeup(${st.every}ULL * 1000000);`, st.mode === 'deep' ? '  esp_deep_sleep_start();' : '  esp_light_sleep_start();']), '}', 'void loop() {}   // ไม่เคยมาถึงบรรทัดนี้'], act = st => [[4, 5], [6], [7], st.mode === 'awake' ? [8] : [8, 9]][phase(st.u)];
const span = d => d < 2 ? (d * 24).toFixed(0) + ' ชั่วโมง' : d < 60 ? d.toFixed(0) + ' วัน' : d < 730 ? (d / 30.4).toFixed(1) + ' เดือน' : (d / 365).toFixed(1) + ' ปี';

function build(root, st) {
  const { h, cx, Y, pw, net, F, B } = esp(root, { cols: 24, x: -6.2 }); rails(root, h, F); dht(root, h, 21, B(5));
  // แบตเตอรี่ 18650 ผ่าให้เห็นระดับพลังงาน
  const bt = group(root, { at: [3.4, 0, 1.6], part: 'battery' }), H2 = Math.PI / 2; add(bt, box(7.6, .5, 2.6, .08), mat(0x23272f, 'plastic'), { at: [0, .25, 0] }); for (const s of [-1, 1]) add(bt, box(.4, 1.9, 2.4, .06), mat(0x23272f, 'plastic'), { at: [s * 3.6, 1.2, 0] }); add(bt, cyl(.98, 6.4), clear(0x7fd0a0, .26), { at: [0, 1.6, 0], rot: [0, 0, H2], hull: false }); add(bt, cyl(1, .3), mat(0xc3cad1, 'steel'), { at: [-3.15, 1.6, 0], rot: [0, 0, H2] }); add(bt, cyl(.4, .3), mat(0xc3cad1, 'steel'), { at: [3.32, 1.6, 0], rot: [0, 0, H2] }); const lv = new THREE.MeshStandardMaterial({ color: 0x35b06a, roughness: .5 }), juice = add(bt, new THREE.CylinderGeometry(.86, .86, 1, 40).translate(0, .5, 0), lv, { at: [-3, 1.6, 0], rot: [0, 0, -H2], hull: false }); add(bt, box(.6, .16, .16), mat(0xffffff), { at: [2.6, 2.62, 0], hull: false }); add(bt, box(.16, .17, .6), mat(0xffffff), { at: [2.6, 2.62, 0], hull: false });
  const wire = (p, c) => { const k = curve(p); add(root, tube(k, .09, 60), mat(c, 'gloss'), { part: 'wires' }); return stream(root, k.getPoints(40).map(v => [v.x, v.y + .13, v.z]), 18, .12, 0xffd23f); }, up = wire([[7, 1.6, 1.6], [7.4, 2.4, 3.6], [3, .3, 5.6], [-6, .3, 5.4], [h(0, 'f+')[0] - .4, 1, 3.4], h(1, 'f+')], 0xd8402c); wire([[-.2, 1.4, 1.6], [-.8, 1, 3], [-4, .3, 4.4], h(4, 'f-')], 0x23262d);
  // ภาพขยายในชิป: ส่วนที่หลับดับไป ส่วน RTC ยังทำงาน
  const zm = group(root, { at: [3.6, 6.4, -5.6], rot: [.18, 0, 0], part: 'chip' }); add(zm, box(9.6, 6, .3, .06), mat(0x1b2230, 'gloss')); const blk = [['ซีพียู 2 คอร์', -2.9, 1.5, 3.2, 2.3, 'cpu', 0xff7a1a], ['Wi-Fi และ BT', 1.6, 1.5, 5.6, 2.3, 'radio', 0x2f8fff], ['แรมหลัก', -2.9, -1.4, 3.2, 2.5, 'ram', 0xb06ae0], ['RTC นาฬิกาและแรม 8 KB', 1.6, -1.4, 5.6, 2.5, 'rtc', 0x35d07f]].map(([n, x, y, w, hh, id, c]) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: .5 }), g = group(zm, { at: [x, y, .3], part: id }); add(g, box(w, hh, .35, .06), m); const { tex } = paint(w * 90, hh * 90, (k, W, HH) => ink(k, n, W / 2, HH / 2 + 14, w > 4 ? 42 : 40, '#fff', 'center', 700)); add(g, new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }), { at: [0, 0, .19], hull: false, shadow: false }); return [id, m, new THREE.Color(c)]; }); add(root, cyl(.16, 3.6), mat(0x8b96a2, 'steel'), { at: [3.6, 1.8, -6], part: 'chip' }); add(root, box(5, .2, 2, .05), mat(0x39414d, 'powder'), { at: [3.6, .1, -6], part: 'chip' });
  const Q = screen(root, { at: [-6.4, 5.8, -7], w: 9.6, h: 5, px: 110, leg: 3, part: 'graph', draw: (g, w, hh, s = st) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, hh); ink(g, 'กระแสในหนึ่งรอบ (mA)', 30, 56, 40, '#ffd58a'); const y = v => hh - 50 - Math.sqrt(v / 200) * (hh - 150), X = u => 40 + u * (w - 80), L = life(s), a = [[0, 40], [.12, 130], [.38, 190], [.5, L.idle], [1, L.idle]]; for (const v of [20, 100, 200]) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(40, y(v), w - 80, 2); ink(g, v + '', w - 36, y(v) - 6, 26, '#8fa3b5', 'right'); } g.beginPath(); g.moveTo(X(0), y(0)); a.forEach(([u, v], i) => { g.lineTo(X(u), y(v)); if (a[i + 1]) g.lineTo(X(a[i + 1][0]), y(v)); }); g.lineTo(X(1), y(0)); g.fillStyle = 'rgba(255,138,58,.45)'; g.fill(); g.strokeStyle = '#ff9a3a'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.fillRect(X(s.u) - 3, 80, 6, hh - 130); ink(g, s.mode === 'awake' ? 'รอเฉย ๆ' : 'หลับ', X(.75), y(L.idle) - 26, 36, '#9fd8ff', 'center'); } });
  const wa = waves(root, [cx + 3.4, Y + .5, 0]), zz = dots(root, 3, .22, 0x9fc8ff); let t = 0, f = 0;
  return { update(dt) { const p = phase(st.u), L = life(st), wake = p < 3 || st.mode === 'awake'; t += st.playing ? dt : 0; if (f++ % 3 === 0 || !st.playing) Q(st); pw(st.board === 'dev' ? 1 : 0); net(p === 1 ? Math.sin(t * 20) > 0 ? 1 : .1 : p === 2 ? 1 : 0); wa(t, p === 1 || p === 2 ? 1 : 0); const on = { cpu: wake ? 1 : 0, radio: p === 1 ? .8 : p === 2 ? 1.1 : st.mode === 'awake' ? .35 : 0, ram: wake ? .8 : st.mode === 'light' ? .4 : 0, rtc: .8 }; blk.forEach(([id, m, c]) => { m.emissiveIntensity = on[id] * .8; m.color.copy(c).multiplyScalar(.25 + .75 * Math.min(1, on[id])); }); const left = clamp(1 - st.age / L.days); juice.scale.y = Math.max(.01, left * 6); lv.color.setHex(left > .5 ? 0x35b06a : left > .2 ? 0xffb81a : 0xe0452c); up(t * (.1 + Math.min(1, (p < 3 ? PHASES[p][1] : L.idle) / 150)), p < 3 ? 1.2 : L.idle > 3 ? .7 : 0); zz.set(i => { const u = (t * .3 + i / 3) % 1; return [cx + 1.5 + Math.sin(u * 5 + i) * .3 + u, Y + 1 + u * 2.4, 0, wake ? 0 : (1 - u) * 1.3]; }); } };
}

const N = { every: 600, mode: 'deep', board: 'bare', cap: 2600, u: 0, age: 0 };
export default {
  id: 'deepsleep', title: 'ประหยัดแบตเตอรี่ด้วย Deep Sleep', en: 'Deep sleep',
  view: { from: [1, 15, 29], at: [-1.6, 3.8, -1.6], size: [26, 18] },
  hint: 'ช่วงตื่นในภาพขยายให้ยาวกว่าจริง',
  state: { ...N }, build,
  lab: { tasks: SLEEP, set: { mode: 'deep', board: 'bare', every: 600, u: 0, net: 'on' }, use: [{ type: 'seg', key: 'net', label: 'Wi-Fi', options: [['on', 'ปกติ'], ['off', 'ล่ม']] }],
    io: st => ({ board: 'esp', wifi: () => st.net !== 'off', dht: p => p === 27 ? { t: 30, h: 60 } : null, http: q => answer(q.url) }) },
  tick(st, dt) { if (!st.playing) return; if (mine(st)) { st.u = doze(st, dt); return; } st.u = (st.u + dt / 7) % 1; st.age += life(st).days * dt / 60; if (st.age > life(st).days) st.age = 0; },
  live: st => { if (mine(st)) { const S = st.sketch, z = S?.nap; return S ? `<b>${z ? 'หลับ' : 'ตื่น'} รอบที่ ${S.boots}</b><span>${z ? z.to - z.from > 1e9 ? 'ไม่ได้ตั้งเวลาปลุก' : `หลับ ${((z.to - z.from) / 1000).toLocaleString()} วินาที` : S.wifi ? joined(st) ? 'ต่อ Wi-Fi แล้ว' : 'กำลังต่อ Wi-Fi' : 'กำลังทำงาน'}</span>` : idle; } const p = phase(st.u); return `<b>${p < 3 ? PHASES[p][0] : st.mode === 'awake' ? 'ตื่นรอเฉย ๆ' : 'หลับ'} ${p < 3 ? PHASES[p][1] : life(st).idle} mA</b><span>แบตเตอรี่อยู่ได้ ${span(life(st).days)}</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE(st), act(st)) },
  parts: [
    { id: 'battery', key: 1, name: 'แบตเตอรี่ 18650', en: '18650 cell', at: [1, 2.6, .4], text: 'ลิเธียม 3.7 โวลต์ ระดับสีเขียวคือพลังงานที่เหลือ' },
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [-1, .6, .3], text: 'Deep Sleep ปิดทั้งสองคอร์ ตื่นแล้วเริ่มที่ setup ใหม่' },
    { id: 'radio', key: 1, name: 'วงจรวิทยุ', en: 'Radio', at: [1.6, .6, .3], text: 'กินไฟมากที่สุด 130–190 มิลลิแอมป์' },
    { id: 'ram', key: 1, name: 'แรมหลัก', en: 'Main RAM', at: [-1, -.6, .3], text: 'หลับแล้วข้อมูลหาย ตัวแปรธรรมดากลับเป็นค่าเริ่มต้น' },
    { id: 'rtc', key: 1, name: 'ส่วน RTC', en: 'RTC domain', at: [1.6, -.6, .3], text: 'ทำงานตลอด จับเวลาปลุก และจำตัวแปรที่มี RTC_DATA_ATTR' },
    { id: 'chip', name: 'ภาพขยายในชิป', en: 'Chip view', text: 'สว่างคือทำงาน มืดคือปิด' },
    { id: 'graph', key: 1, name: 'กราฟกระแส', en: 'Current graph', at: [-3.8, 1.9, .2], text: 'พื้นที่ใต้กราฟคือพลังงานที่ใช้' },
    ...ESP.filter(p => p.id !== 'module'), { id: 'module', name: 'โมดูล ESP32', en: 'ESP32 module', text: 'หลับแล้วใช้ราว 0.01–0.02 มิลลิแอมป์' },
    { id: 'board', name: 'บอร์ดพัฒนา', en: 'Dev board', text: 'ไฟแสดงผลและตัวลดแรงดันกินไฟตลอด แม้ชิปหลับ' },
    { id: 'sensor', name: 'เซนเซอร์', en: 'Sensor', text: 'จ่ายไฟผ่านขาบอร์ด จะได้ปิดไปพร้อมกัน' }
  ],
  overview: `<p class="lead">บอร์ดที่วัดค่าทุก 10 นาที ทำงานจริงไม่ถึง 4 วินาที เวลาที่เหลือถ้าหลับ แบตเตอรี่ก้อนเดียวอยู่ได้เป็นปี</p>
  <h3>คำนวณกระแสเฉลี่ย</h3><p>รวม กระแส × เวลา ของทุกช่วง แล้วหารด้วยเวลาทั้งรอบ</p><p>ตื่น: 40 × 0.5 + 130 × 2.5 + 190 × 0.5 = 440 มิลลิแอมป์·วินาที</p><p>หลับ: 0.02 × 596.5 ≈ 12</p><p>เฉลี่ย: 452 ÷ 600 ≈ 0.75 มิลลิแอมป์</p>
  <h3>หาอายุแบตเตอรี่</h3><p>ความจุใช้ได้จริงราว 85% แบตเตอรี่ 2,600 มิลลิแอมป์ชั่วโมง ใช้ได้ 2,210 หารด้วย 0.75 ได้ราว 2,930 ชั่วโมง หรือ 4 เดือน</p>
  <h3>ทำให้นานขึ้น</h3><ul><li>ส่งห่างขึ้น</li><li>ใช้โมดูลเปล่าแทนบอร์ดพัฒนา</li><li>รวมหลายค่าแล้วส่งครั้งเดียว</li></ul>
  <div class="danger"><b>ระวัง</b> แบตเตอรี่ลิเธียมลัดวงจรแล้วไฟไหม้ได้ ใช้รางที่มีวงจรป้องกัน ใส่ขั้วให้ถูก ห้ามเจาะหรือบัดกรีที่ตัวก้อน และอย่าต่อเข้าขา 3V3 ตรง ๆ เพราะแบตเตอรี่เต็ม 4.2 โวลต์</div>`,
  steps: [
    { title: 'ตื่นและอ่านค่า', text: 'เริ่มที่ setup ทุกครั้ง', set: { ...N, u: .02 }, focus: 'cpu' },
    { title: 'ต่อ Wi-Fi', text: 'ใช้เวลานานและกินไฟมาก', set: { ...N, u: .14 }, focus: 'radio' },
    { title: 'หลับ', text: 'ปิดเกือบทุกส่วน เหลือ RTC จับเวลา', set: { ...N, u: .52 }, focus: 'rtc' },
    { title: 'ถ้าไม่หลับ', text: 'ใช้ delay รอ กิน 45 มิลลิแอมป์ตลอด', set: { ...N, mode: 'awake', u: .52 }, focus: 'graph' },
    { title: 'บอร์ดพัฒนากินไฟแฝง', text: 'ชิปหลับแต่ไฟแสดงผลยังติด', set: { ...N, board: 'dev', u: .52 }, focus: 'battery' }
  ],
  controls: [
    { type: 'seg', key: 'mode', label: 'ระหว่างรอ', options: [['awake', 'ตื่นรอ'], ['light', 'Light Sleep'], ['deep', 'Deep Sleep']] },
    { type: 'seg', key: 'every', label: 'ส่งทุก', options: [[60, '1 นาที'], [600, '10 นาที'], [3600, '1 ชั่วโมง']] },
    { type: 'seg', key: 'board', label: 'ชนิดบอร์ด', options: [['bare', 'โมดูลเปล่า'], ['dev', 'บอร์ดพัฒนา']] },
    { type: 'range', key: 'cap', label: 'ความจุแบตเตอรี่', min: 500, max: 5000, step: 100, fmt: v => (+v).toLocaleString() + ' mAh' },
    { type: 'html', live: 'code' }
  ],
  readout: st => { const L = life(st); return { big: [span(L.days), 'อายุแบตเตอรี่โดยประมาณ'], rows: [['กระแสเฉลี่ย', L.avg.toFixed(2) + ' mA'], ['กระแสระหว่างรอ', L.idle + ' mA'], ['ตื่นวันละ', L.wakes.toLocaleString() + ' ครั้ง'], ['พลังงานที่เสียตอนรอ', (L.share * 100).toFixed(0) + '%']], note: st.mode === 'awake' ? 'พลังงานเกือบทั้งหมดเสียไปกับการรอ' : st.board === 'dev' ? 'บอร์ดพัฒนาเหมาะกับทดลอง งานใช้แบตเตอรี่จริงควรใช้โมดูลเปล่าหรือบอร์ดที่ออกแบบมาประหยัดไฟ' : 'ค่าจริงต่างไปตามสัญญาณ Wi-Fi และอุณหภูมิ วัดด้วยมิเตอร์ก่อนใช้งาน', warn: st.mode === 'awake' }; },
  quiz: [
    { q: 'ช่วงใดกินกระแสมากที่สุด', c: ['หลับ', 'อ่านเซนเซอร์', 'ส่งข้อมูลผ่าน Wi-Fi', 'นับเวลา'], a: 2, why: 'วงจรวิทยุใช้ราว 190 มิลลิแอมป์' },
    { q: 'ตื่นจาก Deep Sleep แล้วโปรแกรมเริ่มที่ใด', c: ['บรรทัดถัดไป', 'setup ใหม่', 'ใน loop', 'ไม่เริ่ม'], a: 1, why: 'เหมือนเปิดเครื่องใหม่ แต่ RTC ยังจำค่าได้' },
    { q: 'ใช้ 100 mA นาน 1 วินาที และ 1 mA นาน 99 วินาที เฉลี่ยเท่าใด', c: ['1 mA', '1.99 mA', '50 mA', '101 mA'], a: 1, why: '(100 + 99) ÷ 100 = 1.99' },
    { q: 'แบตเตอรี่ 2,000 mAh ใช้กระแสเฉลี่ย 2 mA อยู่ได้กี่ชั่วโมง (คิดเต็มความจุ)', c: ['100', '1,000', '2,000', '4,000'], a: 1, why: '2,000 ÷ 2 = 1,000' },
    { q: 'อยากนับจำนวนครั้งที่ตื่น ต้องเก็บตัวแปรไว้ที่ใด', c: ['แรมหลัก', 'หน่วยความจำ RTC', 'เซนเซอร์', 'เราเตอร์'], a: 1, why: 'แรมหลักถูกปิดตอนหลับ' }
  ]
};
