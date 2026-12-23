import { THREE, add, glow, curve, dots } from '../kit.js';
import { build as computer } from './com-parts.js';
import { monitor } from './os-kit.js';
import { screen, ink } from './show-kit.js';

/** ลำดับการเปิดเครื่อง: เวลาเป็นวินาที ขึ้นกับที่เก็บข้อมูลและแรม */
export function plan(st) {
  const hd = st.disk === 'hdd', os = hd ? 32 : 6;
  return [
    ['พลังงานสำรอง', 1.5, 'psu', 'เสียบปลั๊กแล้ว PSU จ่าย 5 V ให้วงจรปุ่มเปิดเครื่องตลอดเวลา แม้เครื่องปิด'], ['กดปุ่ม', .6, 'case', 'ปุ่มแค่ส่งสัญญาณบอกเมนบอร์ด ไม่ได้ตัดต่อไฟโดยตรง'],
    ['จ่ายไฟหลัก', .5, 'psu', 'PSU จ่าย 12 V 5 V 3.3 V รอจนนิ่งแล้วส่งสัญญาณ Power Good'], ['อ่าน BIOS', 1, 'mb', 'ซีพียูเริ่มอ่านคำสั่งแรกจากชิป BIOS บนเมนบอร์ด'],
    ['ตรวจเครื่อง (POST)', 1.5 + st.ram / 16, 'ram', 'ตรวจซีพียู แรม และการ์ดจอ ผิดพลาดจะส่งเสียงบี๊บหรือไฟเตือน'], ['หาตัวบูต', st.order === 'usb' ? 3 : 1, 'ssd', 'ไล่ดูตามลำดับบูตว่าอุปกรณ์ใดมีระบบปฏิบัติการ'],
    ['โหลดระบบปฏิบัติการ', os, 'ssd', 'ย้ายเคอร์เนลจากที่เก็บข้อมูลเข้าแรม แล้วเริ่มไดรเวอร์'], ['พร้อมใช้งาน', st.apps * (hd ? 3 : .6) + 1, 'gpu', 'เปิดโปรแกรมที่ตั้งให้เริ่มพร้อมเครื่อง แล้วแสดงหน้าจอ']
  ];
}
export function stage(st) { const P = plan(st); let s = 0; for (let i = 0; i < P.length; i++) { if (st.t < s + P[i][1]) return { i, u: (st.t - s) / P[i][1], P }; s += P[i][1]; } return { i: P.length, u: 1, P }; }
export const total = st => plan(st).slice(1).reduce((s, p) => s + p[1], 0);
const start = (st, n) => plan(st).slice(0, n).reduce((s, p) => s + p[1], 0) + .01;

function build(root, st) {
  const sim = { explode: 22, load: 20, fault: 'none', flow: null, playing: true, own: 1 }, pc = computer(root, sim), leds = []; pc.cs.traverse(o => { if (o.material?.isMeshBasicMaterial && o.material.color.getHex() === 0x35e07f) leds.push(o.material); });
  const mon = monitor(pc, (g, w, h, i = 0, u = 0, s = st) => {
    const mid = (t, y, z, c = '#fff', b = 600) => ink(g, t, w / 2, y, z, c, 'center', b); g.fillStyle = i < 4 ? '#07090d' : '#0b1220'; g.fillRect(0, 0, w, h); if (i < 4) return i ? mid('', 0, 1) : mid('เครื่องปิดอยู่', 390, 44, '#39414d');
    if (i === 4) { ink(g, 'BIOS ตรวจเครื่อง', 60, 100, 56, '#ffd58a'); [['ซีพียู 6 คอร์', .15], [`แรม ${s.ram} GB`, .6], ['การ์ดจอ', .8], ['คีย์บอร์ด', .92]].forEach(([n, v], k) => { ink(g, n, 60, 220 + k * 100, 54); ink(g, u > v ? 'ผ่าน' : 'กำลังตรวจ', w - 60, 220 + k * 100, 54, u > v ? '#5fe08a' : '#8fa3b5', 'right'); }); return; }
    if (i === 5) { ink(g, 'ลำดับการบูต', 60, 100, 56, '#ffd58a'); (s.order === 'usb' ? ['USB', 'SSD'] : ['SSD', 'USB']).forEach((n, k) => { const now = s.order === 'usb' ? u < .6 ? 0 : 1 : 0; g.fillStyle = k === now ? '#2f6bd0' : '#1b2636'; g.fillRect(60, 160 + k * 150, w - 120, 120); ink(g, `${k + 1}  ${n === 'SSD' && s.disk === 'hdd' ? 'ฮาร์ดดิสก์' : n}`, 100, 238 + k * 150, 58); if (s.order === 'usb' && k === 0 && u > .55) ink(g, 'ไม่มีระบบ', w - 100, 238, 50, '#ff9a8a', 'right'); }); return; }
    if (i === 6) { for (let k = 0; k < 4; k++) { g.fillStyle = ['#f0803a', '#35a56b', '#2f7fe0', '#e0b020'][k]; g.fillRect(w / 2 - 84 + k % 2 * 90, 190 + (k >> 1) * 90, 78, 78); } mid('กำลังเริ่มระบบ', 480, 50); g.fillStyle = '#26334a'; g.fillRect(w / 2 - 300, 540, 600, 26); g.fillStyle = '#f0803a'; g.fillRect(w / 2 - 300, 540, 600 * u, 26); return; }
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#ffb27a'); b.addColorStop(1, '#c9663a'); g.fillStyle = b; g.fillRect(0, 0, w, h); if (i === 7) { mid('ยินดีต้อนรับ', 330, 90, '#fff', 700); mid(`เปิดโปรแกรม ${Math.min(+s.apps, Math.ceil(u * s.apps))} จาก ${s.apps}`, 440, 48); return; } mid('พร้อมใช้งาน', 360, 100, '#fff', 700); mid(`ใช้เวลา ${total(s).toFixed(1)} วินาที`, 460, 56); g.fillStyle = 'rgba(27,32,45,.92)'; g.fillRect(0, 690, w, 70); ['#ef8443', '#fff', '#5aa2f0', '#38c172'].forEach((k, n) => { g.fillStyle = k; g.fillRect(500 + n * 72, 706, 38, 38); });
  });
  const bar = screen(root, { at: [4.2, 11.6, -3], w: 17, h: 2.4, px: 80, part: 'timeline', draw: (g, w, h, s = st) => { const { i, P } = stage(s), T = P.reduce((a, p) => a + p[1], 0); g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); let x = 24; const W = w - 48; P.forEach((p, k) => { const a = W * p[1] / T; g.fillStyle = k < i ? '#35806a' : k === i ? '#f0803a' : '#2b3b4b'; g.fillRect(x, 84, Math.max(3, a - 4), 52); x += a; }); g.fillStyle = '#fff'; g.fillRect(24 + W * Math.min(1, s.t / T) - 3, 72, 6, 76); ink(g, i < P.length ? `${i + 1} ${P[i][0]}` : 'เปิดเครื่องเสร็จ', 24, 54, 42, '#ffd58a'); ink(g, `${Math.min(s.t, T).toFixed(1)} วินาที`, w - 24, 54, 42, '#fff', 'right', 700); } });
  const C = { psu: [-1.6, 1.6, 2.4], mb: [.4, 3.4, .4], cpu: [-1.3, 6.8, 2.8], ram: [1.2, 6.8, 1.4], ssd: [-1.3, 3.5, .6], gpu: [-1.2, 4.3, 2.4], case: [4.3, 8.2, 1.2], mon: [8.6, 4, .4], bios: [1.4, 3.1, -1] }, way = [[], ['case', 'mb'], ['psu', 'mb'], ['bios', 'cpu'], ['cpu', 'ram'], ['cpu', 'ssd'], ['ssd', 'ram'], ['gpu', 'mon'], []].map(([a, b]) => a ? curve([C[a], [(C[a][0] + C[b][0]) / 2, (C[a][1] + C[b][1]) / 2 + .4, Math.max(C[a][2], C[b][2]) + 1.6], C[b]]) : null), flow = dots(root, 16, .17, 0xff5a1f), halo = glow(0xffb03a); root.add(halo);
  const bios = add(root, new THREE.BoxGeometry(.42, .42, .12), new THREE.MeshStandardMaterial({ color: 0x1a1c21, emissive: 0xff7a1a, emissiveIntensity: 0 }), { at: [1.4, 3.1, -1.5], part: 'bios' }); let t = 0, f = 0;
  return { update(dt) { const { i, u } = stage(st), P = plan(st); t += st.playing ? dt : 0; sim.playing = i >= 2 && st.playing; pc.update(dt); leds.forEach(m => m.color.setHex(i >= 1 ? 0x35e07f : 0x3a4048)); if (f++ % 3 === 0 || !dt) { mon(i, u, st); bar(st); } const w = way[i]; flow.set(k => { if (!w) return [0, 0, 0, 0]; const p = w.getPoint((k / 16 + t * .5) % 1); return [p.x, p.y, p.z, 1]; }); const id = i === 3 ? 'bios' : P[i]?.[2], c = C[id]; halo.visible = !!c; if (c) { halo.position.set(c[0], c[1], c[2] + .3); halo.scale.setScalar(3 + Math.sin(t * 5) * .5); } bios.material.emissiveIntensity = i === 3 ? 1 : 0; } };
}

const N = { disk: 'ssd', ram: 16, order: 'disk', apps: 4 };
export default {
  id: 'poweron', title: 'เปิดเครื่องจนถึงหน้าจอ', en: 'From power button to desktop',
  view: { from: [9, 9.5, 28], at: [4, 6.3, 0], size: [19.4, 15.8], turn: 65 },
  state: { ...N, t: 0, go: -1 }, build,
  tick(st, dt) { if (st.go >= 0) { st.t = start(st, st.go); st.go = -1; } if (st.playing) st.t += dt; if (st.t > total(st) + 7.5) st.t = 0; },
  live: st => { const { i, P } = stage(st); return `<b>${P[i]?.[0] || 'พร้อมใช้งาน'}</b><span>${P[i] ? `ขั้นที่ ${i + 1} จาก ${P.length}` : `รวม ${total(st).toFixed(1)} วินาที`}</span>`; },
  parts: [
    { id: 'case', key: 1, name: 'ปุ่มเปิดเครื่อง', en: 'Power button', at: [4.42, 8.25, 1.1], text: 'ปุ่มกดติดปล่อยดับ ส่งสัญญาณให้เมนบอร์ด กดค้าง 4 วินาทีบังคับปิด' },
    { id: 'psu', key: 1, name: 'พาวเวอร์ซัพพลาย', short: 'PSU', en: 'Power supply', at: [-.8, -.2, 1.5], text: 'จ่ายไฟสำรองตลอดที่เสียบปลั๊ก จึงต้องถอดปลั๊กก่อนซ่อม' },
    { id: 'bios', key: 1, name: 'ชิป BIOS', en: 'BIOS/UEFI chip', at: [1.5, 3.1, -1.4], text: 'เก็บโปรแกรมแรกที่เครื่องอ่าน และค่าที่ตั้งไว้' },
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [.4, -.4, .15], text: 'เริ่มทำงานที่คำสั่งแรกใน BIOS เสมอ' },
    { id: 'ram', key: 1, name: 'แรม', en: 'RAM', at: [.8, 1.2, .3], text: 'ว่างเปล่าทุกครั้งที่เปิดเครื่อง จึงต้องโหลดระบบใหม่' },
    { id: 'ssd', key: 1, name: 'ที่เก็บข้อมูล', en: 'Boot drive', at: [-.9, 0, .1], text: 'เก็บระบบปฏิบัติการ เปลี่ยนจากฮาร์ดดิสก์เป็น SSD ช่วยให้เปิดเครื่องเร็วขึ้นมากที่สุด' },
    { id: 'gpu', key: 1, name: 'การ์ดจอ', en: 'Graphics card', at: [1.6, -.4, 1], text: 'ต้องพร้อมก่อน จึงมีภาพให้เห็น' },
    { id: 'monitor', key: 1, name: 'จอภาพ', en: 'Monitor', at: [2.4, 5.4, .2], text: 'ภาพแรกขึ้นตอนตรวจเครื่อง' },
    { id: 'timeline', name: 'แถบเวลา', en: 'Timeline', text: 'ช่องยาวคือขั้นที่ใช้เวลานาน' },
    { id: 'mb', name: 'เมนบอร์ด', en: 'Mainboard', text: 'คุมลำดับการจ่ายไฟและการเริ่มงาน' }, { id: 'cooler', name: 'พัดลมซีพียู', en: 'CPU cooler', text: 'เริ่มหมุนเมื่อไฟหลักมา' }, { id: 'fan', name: 'พัดลมเคส', en: 'Case fan', text: 'หมุนพร้อมไฟหลัก' }
  ],
  overview: `<p class="lead">กดปุ่มครั้งเดียว เบื้องหลังมีแปดขั้นตอนส่งไม้ต่อกัน รู้ลำดับนี้แล้วจะเดาได้ว่าเครื่องเสียที่ขั้นไหน</p>
  <ol>${plan(N).map(p => `<li><b>${p[0]}</b> ${p[3]}</li>`).join('')}</ol>
  <h3>ใช้ลำดับหาอาการเสีย</h3><table><thead><tr><th>ค้างที่</th><th>สงสัย</th></tr></thead><tbody><tr><td>กดแล้วเงียบ</td><td>ปลั๊ก PSU ปุ่ม</td></tr><tr><td>พัดลมหมุน จอมืด</td><td>แรม การ์ดจอ สายจอ</td></tr><tr><td>ไม่พบตัวบูต</td><td>SSD ลำดับบูต</td></tr><tr><td>ค้างที่โลโก้</td><td>ไฟล์ระบบ ไดรเวอร์</td></tr></tbody></table>
  <div class="danger"><b>ระวัง</b> ปิดเครื่องแล้ว PSU ยังจ่ายไฟสำรองอยู่ ต้องถอดปลั๊กก่อนเปิดฝาเคส</div>`,
  steps: plan(N).map((p, i) => ({ title: p[0], text: p[3], set: { ...N, go: i }, focus: ['psu', 'case', 'psu', 'bios', 'ram', 'ssd', 'ssd', 'gpu'][i] })),
  controls: [
    { type: 'seg', key: 'disk', label: 'ที่เก็บระบบ', options: [['ssd', 'SSD'], ['hdd', 'ฮาร์ดดิสก์']] },
    { type: 'seg', key: 'ram', label: 'แรม', options: [[8, '8 GB'], [16, '16 GB'], [32, '32 GB']] },
    { type: 'seg', key: 'order', label: 'ลำดับบูต', options: [['disk', 'ดิสก์ก่อน'], ['usb', 'USB ก่อน']] },
    { type: 'range', key: 'apps', label: 'โปรแกรมที่เปิดพร้อมเครื่อง', min: 0, max: 15, step: 1, fmt: v => v + ' ตัว' },
    { type: 'act', label: 'ปุ่มเปิดเครื่อง', options: [['on', 'เปิดใหม่']], run: st => { st.t = 1.5; } }
  ],
  readout: st => { const P = plan(st), T = total(st), m = P.slice(1).reduce((a, p) => p[1] > a[1] ? p : a); return { big: [T.toFixed(1) + ' วินาที', 'จากกดปุ่มถึงพร้อมใช้'], rows: [['ช้าที่สุดที่', m[0]], ['ขั้นนั้นใช้', m[1].toFixed(1) + ' วินาที'], ['คิดเป็น', (m[1] / T * 100).toFixed(0) + '% ของทั้งหมด'], ['โปรแกรมเปิดพร้อมเครื่อง', st.apps + ' ตัว']], note: st.disk === 'hdd' ? 'เปลี่ยนเป็น SSD ลดเวลาได้มากที่สุด' : st.apps > 8 ? 'ปิดโปรแกรมที่ไม่จำเป็นใน Task Manager แท็บ Startup' : 'ตัวเลขเป็นค่าโดยประมาณ', warn: false }; },
  quiz: [
    { q: 'โปรแกรมแรกที่ซีพียูอ่านอยู่ที่ใด', c: ['SSD', 'ชิป BIOS', 'แรม', 'การ์ดจอ'], a: 1, why: 'แรมว่างเปล่า และยังไม่รู้จัก SSD' },
    { q: 'POST ทำหน้าที่อะไร', c: ['ส่งอีเมล', 'ตรวจอุปกรณ์สำคัญก่อนเริ่มระบบ', 'ลบไฟล์', 'ปิดเครื่อง'], a: 1, why: 'ตรวจซีพียู แรม และการ์ดจอ' },
    { q: 'เครื่องขึ้นว่าไม่พบอุปกรณ์สำหรับบูต ควรตรวจอะไร', c: ['ลำโพง', 'SSD และลำดับการบูต', 'พัดลมเคส', 'เมาส์'], a: 1, why: 'ผ่าน POST แล้ว แต่หาระบบไม่เจอ' },
    { q: 'ทำไมต้องโหลดระบบปฏิบัติการเข้าแรมทุกครั้งที่เปิดเครื่อง', c: ['แรมลืมข้อมูลเมื่อไม่มีไฟ', 'กันไวรัส', 'เพื่อความสวยงาม', 'SSD เล็ก'], a: 0, why: 'แรมเป็นหน่วยความจำชั่วคราว' },
    { q: 'เปิดเครื่องใช้ 50 วินาที เป็นการโหลดระบบ 32 วินาที คิดเป็นร้อยละเท่าใด', c: ['32', '50', '64', '82'], a: 2, why: '32 ÷ 50 × 100 = 64' }
  ]
};
