import { glow } from '../kit.js';
import { build as computer } from './com-parts.js';
import { monitor, tile } from './os-kit.js';
import { screen, ink } from './show-kit.js';

/** ราคาสมมติ (บาท) คะแนนความเร็ว 0–100 และกำลังวัตต์ */
export const CAT = {
  cpu: [['4 คอร์', 2900, 35, 60], ['6 คอร์', 4900, 60, 65], ['8 คอร์', 8900, 82, 105], ['16 คอร์', 17900, 100, 170]],
  gpu: [['ในซีพียู', 0, 12, 0], ['ระดับเริ่มต้น', 5500, 42, 75], ['ระดับกลาง', 11900, 70, 160], ['ระดับสูง', 24900, 100, 285]],
  ram: [['8 GB', 700, 35, 4], ['16 GB', 1400, 70, 6], ['32 GB', 2800, 95, 10], ['64 GB', 5600, 100, 16]],
  ssd: [['256 GB', 900, 45, 5], ['500 GB', 1500, 70, 6], ['1 TB', 2500, 90, 7], ['2 TB', 4500, 100, 8]],
  psu: [['450 W', 1200, 450], ['550 W', 1600, 550], ['750 W', 2900, 750], ['1000 W', 5500, 1000]]
};
export const BASE = 6500;
/** งานแต่ละแบบให้น้ำหนักชิ้นส่วนไม่เท่ากัน และมีขั้นต่ำ */
export const USE = {
  office: { name: 'เอกสารและเรียนออนไลน์', w: { cpu: .3, gpu: .05, ram: .3, ssd: .35 }, need: { cpu: 0, gpu: 0, ram: 1, ssd: 1 }, budget: 15000 },
  design: { name: 'ออกแบบและตัดต่อวิดีโอ', w: { cpu: .4, gpu: .25, ram: .25, ssd: .1 }, need: { cpu: 2, gpu: 1, ram: 2, ssd: 2 }, budget: 40000 },
  game: { name: 'เกม 3 มิติ', w: { cpu: .25, gpu: .55, ram: .12, ssd: .08 }, need: { cpu: 1, gpu: 2, ram: 1, ssd: 2 }, budget: 35000 },
  code: { name: 'เขียนโปรแกรมและเครื่องเสมือน', w: { cpu: .4, gpu: .02, ram: .38, ssd: .2 }, need: { cpu: 1, gpu: 0, ram: 2, ssd: 1 }, budget: 25000 }
};
const TH = { cpu: 'ซีพียู', gpu: 'การ์ดจอ', ram: 'แรม', ssd: 'SSD', psu: 'PSU' };
export function judge(st) {
  const u = USE[st.use], K = ['cpu', 'gpu', 'ram', 'ssd'], price = BASE + [...K, 'psu'].reduce((s, k) => s + CAT[k][st[k]][1], 0), watt = 60 + K.reduce((s, k) => s + CAT[k][st[k]][3], 0), psu = CAT.psu[st.psu][2], score = K.reduce((s, k) => s + CAT[k][st[k]][2] * u.w[k], 0);
  const short = K.filter(k => st[k] < u.need[k]), over = K.filter(k => st[k] > u.need[k] + 1), low = psu < watt * 1.3;
  return { price, watt, psu, score, short, over, low, bust: price > st.budget, need: Math.ceil(watt * 1.3 / 10) * 10, ok: !short.length && !low && price <= st.budget };
}

function build(root, st) {
  const sim = { explode: 34, load: 30, fault: 'none', flow: null, playing: true, own: 1 }, pc = computer(root, sim);
  const mon = monitor(pc, (g, w, h, s = st) => { const j = judge(s); g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, USE[s.use].name, 50, 90, 58, '#ffd58a', 'left', 700); ink(g, 'คะแนน', 50, 200, 46, '#9fb0c0'); ink(g, j.score.toFixed(0), w - 50, 230, 150, j.short.length ? '#ff9a6a' : '#7fe0a8', 'right', 700); [['ราคา', j.price, s.budget, 'บาท'], ['ไฟที่ต้องใช้', j.need, j.psu, 'วัตต์']].forEach(([n, a, b, c], i) => { const y = 330 + i * 200; ink(g, n, 50, y, 48); ink(g, `${a.toLocaleString()} / ${b.toLocaleString()} ${c}`, w - 50, y, 48, a > b ? '#ff7a5a' : '#fff', 'right'); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(50, y + 30, w - 100, 54); g.fillStyle = a > b ? '#e0452c' : '#3f9fe0'; g.fillRect(50, y + 30, (w - 100) * Math.min(1, a / Math.max(a, b)), 54); g.fillStyle = '#fff'; g.fillRect(50 + (w - 100) * b / Math.max(a, b) - 6, y + 18, 6, 78); }); });
  const bars = screen(root, { at: [4, 12.2, -3], w: 17, h: 4, px: 80, part: 'chart', draw: (g, w, h, s = st) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, 'ความแรงของแต่ละชิ้น เส้นขาวคือขั้นต่ำของงานนี้', 28, 48, 36, '#ffd58a'); ['cpu', 'gpu', 'ram', 'ssd'].forEach((k, i) => { const y = 72 + i * 60, v = CAT[k][s[k]][2], m = CAT[k][USE[s.use].need[k]][2], x0 = 190, W = w - 480; ink(g, TH[k], 28, y + 36, 36); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x0, y + 8, W, 36); g.fillStyle = v < m ? '#e0452c' : s[k] > USE[s.use].need[k] + 1 ? '#e0b020' : '#35b06a'; g.fillRect(x0, y + 8, W * v / 100, 36); g.fillStyle = '#fff'; g.fillRect(x0 + W * m / 100 - 3, y, 6, 52); ink(g, CAT[k][s[k]][0], w - 26, y + 36, 34, '#dbe4ec', 'right'); }); } });
  const C = { cpu: [-1.3, 6.8, .8], gpu: [-1.2, 4.3, 2.6], ram: [1.2, 6.8, 1.6], ssd: [-1.3, 3.5, .4], psu: [-2.1, 1.3, 2.4] }, gl = [0, 1, 2].map(() => { const g = glow(0xff4a2a); root.add(g); return g; }), tag = tile(root, { at: [9.2, .55, 3], w: 5.4, h: 1.1, d: .2, part: 'price', size: .56, rot: [-.3, -.2, 0] }); let t = 0, key = '';
  return { update(dt) { const j = judge(st), k = [st.use, st.cpu, st.gpu, st.ram, st.ssd, st.psu, st.budget].join(); t += st.playing ? dt : 0; pc.update(dt); pc.G.gpu.visible = st.gpu > 0; if (k !== key) { key = k; mon(st); bars(st); tag.set(j.price.toLocaleString() + ' บาท', j.bust ? 0xffb8a8 : 0xc4f0d0); } const bad = [...j.short, ...(j.low ? ['psu'] : [])]; gl.forEach((g, i) => { const c = C[bad[i]]; g.visible = !!c; if (c) { g.position.set(...c); g.scale.setScalar(2.8 + Math.sin(t * 4) * .6); } }); } };
}

const N = { use: 'office', cpu: 0, gpu: 0, ram: 1, ssd: 1, psu: 0, budget: 15000 };
const opt = k => CAT[k].map((c, i) => [i, c[0]]);
export default {
  id: 'spec', title: 'เลือกสเปกให้พอดี', en: 'Choosing a PC build',
  view: { from: [9, 9.5, 29], at: [4.2, 6.9, 0], size: [20, 17.6], turn: 65 },
  hint: 'จุดเรืองแสงสีแดงคือชิ้นที่ต่ำกว่าที่งานต้องใช้',
  state: { ...N, use: 'game', cpu: 1, gpu: 1, ram: 1, ssd: 1, psu: 1, budget: 35000 }, build,
  live: st => { const j = judge(st); return `<b>${j.price.toLocaleString()} บาท ${j.ok ? 'ผ่านทุกข้อ' : 'ยังไม่ผ่าน'}</b><span>${j.short.length ? 'ต่ำไป: ' + j.short.map(k => TH[k]).join(' ') : j.low ? 'PSU ไม่พอ' : j.bust ? 'เกินงบ' : USE[st.use].name}</span>`; },
  parts: [
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [.4, -.4, .15], text: 'คอร์มากช่วยงานตัดต่อและเครื่องเสมือน งานเอกสาร 4 คอร์ก็พอ' },
    { id: 'gpu', key: 1, name: 'การ์ดจอ', en: 'Graphics card', at: [1.6, -.4, 1], text: 'สำคัญที่สุดกับเกม งานเอกสารใช้ตัวในซีพียูได้' },
    { id: 'ram', key: 1, name: 'แรม', en: 'RAM', at: [.8, 1.2, .3], text: '16 GB เป็นขั้นต่ำที่ใช้สบายในปัจจุบัน ใส่คู่เร็วกว่าแถวเดียว' },
    { id: 'ssd', key: 1, name: 'SSD', en: 'SSD', at: [-.9, 0, .1], text: 'เปลี่ยนแล้วรู้สึกเร็วขึ้นทันที เผื่อที่ว่างไว้ 20%' },
    { id: 'psu', key: 1, name: 'พาวเวอร์ซัพพลาย', short: 'PSU', en: 'Power supply', at: [-.8, -.2, 1.5], text: 'เผื่อ 30% และเลือกที่มีมาตรฐาน 80 Plus อย่าประหยัดชิ้นนี้' },
    { id: 'mb', key: 1, name: 'เมนบอร์ด', en: 'Mainboard', at: [2.4, -2.6, .1], text: 'ซ็อกเก็ตต้องตรงกับซีพียู ชนิดแรมต้องตรงกัน' },
    { id: 'case', key: 1, name: 'เคส', en: 'Case', at: [4.3, 6, 1.8], text: 'วัดความยาวการ์ดจอและความสูงพัดลมก่อนซื้อ' },
    { id: 'monitor', key: 1, name: 'ผลประเมิน', en: 'Result', at: [2.4, 5.4, .2], text: 'รวมคะแนน ราคา และกำลังไฟ' },
    { id: 'chart', name: 'กราฟเทียบขั้นต่ำ', en: 'Balance chart', text: 'แดงคือต่ำไป เหลืองคือเกินจำเป็น' }, { id: 'price', name: 'ป้ายราคา', en: 'Price tag', text: 'ราคาสมมติสำหรับฝึกคำนวณ' },
    { id: 'cooler', name: 'พัดลมซีพียู', en: 'CPU cooler', text: 'ซีพียูวัตต์สูงต้องใช้ตัวใหญ่' }, { id: 'fan', name: 'พัดลมเคส', en: 'Case fan', text: 'มีลมเข้าและลมออกอย่างละตัว' }
  ],
  overview: `<p class="lead">เครื่องที่ดีไม่ใช่เครื่องที่แพงที่สุด แต่เป็นเครื่องที่ทุกชิ้นสมดุลกับงานที่ใช้</p>
  <h3>เลือกตามลำดับ</h3><ol><li>ถามว่าใช้ทำอะไร</li><li>ตั้งงบประมาณ</li><li>เลือกชิ้นที่สำคัญกับงานนั้นก่อน</li><li>รวมวัตต์ แล้วเผื่อ PSU 30%</li><li>ตรวจว่าเข้ากันได้ทั้งซ็อกเก็ต แรม และขนาด</li></ol>
  <h3>คำนวณ PSU</h3><p>วัตต์รวมทุกชิ้น × 1.3</p><p>เช่น 65 + 160 + 6 + 7 + 60 = 298 วัตต์ × 1.3 = 388 ใช้ 450 วัตต์ได้</p>
  <h3>คอขวด</h3><p>การ์ดจอแรงแต่ซีพียูอ่อน การ์ดต้องรอ จ่ายแพงแต่ได้ไม่เต็ม</p>
  <h3>คะแนนถ่วงน้ำหนัก</h3><p>งานเกมให้น้ำหนักการ์ดจอ 0.55 ซีพียู 0.25 แรม 0.12 SSD 0.08 คูณคะแนนแต่ละชิ้นแล้วรวมกัน</p>
  <p class="note">ราคาในบทนี้เป็นตัวเลขสมมติ ราคาจริงเปลี่ยนทุกเดือน ให้นักเรียนค้นราคาปัจจุบันแล้วคำนวณใหม่</p>`,
  steps: [
    { title: 'งานเอกสาร', text: 'ไม่ต้องมีการ์ดจอแยก งบ 15,000 บาทก็พอ', set: { ...N }, focus: 'ssd' },
    { title: 'เกม', text: 'การ์ดจอระดับเริ่มต้นยังต่ำไป', set: { ...N, use: 'game', cpu: 1, gpu: 1, ssd: 2, psu: 1, budget: 35000 }, focus: 'gpu' },
    { title: 'เปลี่ยนการ์ดจอ', text: 'ผ่านขั้นต่ำและยังอยู่ในงบ', set: { ...N, use: 'game', cpu: 1, gpu: 2, ssd: 2, psu: 1, budget: 35000 }, focus: 'monitor' },
    { title: 'PSU ไม่พอ', text: 'การ์ดระดับสูงกินไฟ 285 วัตต์ ใช้ PSU 450 ไม่ได้', set: { ...N, use: 'game', cpu: 2, gpu: 3, ram: 2, ssd: 2, psu: 0, budget: 60000 }, focus: 'psu' },
    { title: 'เครื่องเสมือน', text: 'แรมสำคัญกว่าการ์ดจอ', set: { ...N, use: 'code', cpu: 1, ram: 2, ssd: 1, budget: 25000 }, focus: 'ram' }
  ],
  controls: [
    { type: 'seg', key: 'use', label: 'ใช้ทำอะไร', options: [['office', 'เอกสาร'], ['design', 'ตัดต่อ'], ['game', 'เกม'], ['code', 'เขียนโปรแกรม']] },
    { type: 'range', key: 'budget', label: 'งบประมาณ', min: 10000, max: 70000, step: 1000, fmt: v => (+v).toLocaleString() + ' บาท' },
    ...['cpu', 'gpu', 'ram', 'ssd', 'psu'].map(k => ({ type: 'seg', key: k, label: TH[k], options: opt(k) }))
  ],
  readout: st => { const j = judge(st); return { big: [j.score.toFixed(0) + ' คะแนน', USE[st.use].name], rows: [['ราคารวม', j.price.toLocaleString() + ' บาท'], [j.bust ? 'เกินงบ' : 'เหลือเงิน', Math.abs(st.budget - j.price).toLocaleString() + ' บาท'], ['วัตต์รวม × 1.3', j.need + ' วัตต์'], ['คะแนนต่อ 1,000 บาท', (j.score / j.price * 1000).toFixed(1)]], note: j.short.length ? `<b>ต่ำกว่าขั้นต่ำ</b> ${j.short.map(k => TH[k]).join(' ')}` : j.low ? '<b>PSU ไม่พอ</b> เครื่องดับเองตอนใช้งานหนัก' : j.bust ? '<b>เกินงบ</b> ลดชิ้นที่งานนี้ใช้น้อย' : j.over.length ? `จ่ายเกินจำเป็นที่ ${j.over.map(k => TH[k]).join(' ')}` : 'สมดุลดี ค่าเคส เมนบอร์ด และพัดลมรวม 6,500 บาทแล้ว', warn: !j.ok }; },
  quiz: [
    { q: 'งานเอกสารควรทุ่มเงินกับอะไร', c: ['การ์ดจอระดับสูง', 'SSD และแรมที่พอใช้', 'ซีพียู 16 คอร์', 'PSU 1000 วัตต์'], a: 1, why: 'เปิดโปรแกรมและสลับหน้าต่างเร็วขึ้น' },
    { q: 'วัตต์รวม 400 ควรใช้ PSU อย่างน้อยเท่าใด (เผื่อ 30%)', c: ['400', '450', '520', '1200'], a: 2, why: '400 × 1.3 = 520 เลือกขนาดที่มีขายถัดไปคือ 550' },
    { q: 'คอขวดหมายถึงอะไร', c: ['ชิ้นที่ช้าที่สุดทำให้ชิ้นอื่นต้องรอ', 'เคสแคบ', 'สายสั้น', 'พัดลมเสีย'], a: 0, why: 'ความเร็วรวมถูกจำกัดด้วยชิ้นที่อ่อนที่สุด' },
    { q: 'คะแนนซีพียู 60 น้ำหนัก 0.4 แรม 70 น้ำหนัก 0.6 คะแนนรวมเท่าใด', c: ['64', '65', '66', '130'], a: 2, why: '24 + 42 = 66' },
    { q: 'ก่อนซื้อซีพียูกับเมนบอร์ดต้องตรวจอะไร', c: ['สีตรงกัน', 'ซ็อกเก็ตตรงกัน', 'ยี่ห้อเดียวกัน', 'ราคาเท่ากัน'], a: 1, why: 'ซ็อกเก็ตไม่ตรง ใส่ไม่ได้' }
  ]
};
