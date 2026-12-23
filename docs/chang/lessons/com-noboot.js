import { add, glow, dots, THREE } from '../kit.js';
import { build as computer } from './com-parts.js';
import { monitor } from './os-kit.js';
import { screen, ink } from './show-kit.js';
import { ease } from './chassis-kit.js';

/** จุดเสีย: อาการที่เห็น วิธีตรวจ เวลาตรวจ (นาที) และวิธีแก้ */
export const BAD = {
  plug: { name: 'ปลั๊กและสวิตช์หลังเครื่อง', sym: 'dead', hi: 'psu', min: 1, how: 'เสียบโคมไฟที่เต้ารับเดียวกัน ดูสวิตช์หลัง PSU ว่าอยู่ที่ I', fix: 'เปิดสวิตช์หลัง PSU หรือเปลี่ยนเต้ารับ' },
  front: { name: 'สายปุ่มหน้าเคส', sym: 'standby', hi: 'case', min: 3, how: 'ดูคู่มือ หาขา PWR SW แล้วเสียบใหม่ให้แน่น', fix: 'เสียบสาย PWR SW ให้ตรงขา' },
  cable: { name: 'สายไฟ 24 พินและสายไฟซีพียู', sym: 'dead', hi: 'cable', min: 3, how: 'ดันหัวสายจนตัวล็อกดังคลิก', fix: 'เสียบสายไฟเมนบอร์ดให้สุด' },
  psu: { name: 'ตัว PSU', sym: 'dead', hi: 'psu', min: 10, how: 'ใช้เครื่องทดสอบ PSU หรือสลับกับตัวที่ใช้ได้', fix: 'เปลี่ยน PSU ใหม่ ห้ามแกะซ่อมเอง' },
  ram: { name: 'แรม', sym: 'beep', hi: 'ram', min: 4, how: 'ถอดออก เช็ดหน้าสัมผัสด้วยยางลบ เสียบทีละแถว', fix: 'เสียบแรมให้ตัวล็อกปิดทั้งสองข้าง' },
  gpu: { name: 'การ์ดจอ', sym: 'black', hi: 'gpu', min: 5, how: 'ถอดเสียบใหม่ และดูสายไฟเลี้ยงการ์ด', fix: 'เสียบการ์ดจอและสายไฟเลี้ยงให้แน่น' },
  video: { name: 'สายจอและช่องที่เสียบ', sym: 'black', hi: 'monitor', min: 1, how: 'ดูว่าสายจอเสียบที่การ์ดจอ ไม่ใช่ที่เมนบอร์ด และจอเลือกช่องสัญญาณถูก', fix: 'ย้ายสายจอมาเสียบที่การ์ดจอ' },
  cmos: { name: 'ค่า BIOS และถ่าน', sym: 'black', hi: 'mb', min: 6, how: 'ถอดปลั๊ก ถอดถ่าน CR2032 รอ 5 นาที แล้วใส่กลับ', fix: 'ล้างค่า BIOS และเปลี่ยนถ่าน 3 โวลต์' },
  ssd: { name: 'SSD', sym: 'noboot', hi: 'ssd', min: 4, how: 'เข้า BIOS ดูว่าเห็น SSD ไหม แล้วเสียบใหม่', fix: 'ขันสกรู SSD ให้แน่น ถ้าไม่เห็นต้องเปลี่ยน' },
  order: { name: 'ลำดับการบูต', sym: 'noboot', hi: 'mb', min: 2, how: 'ถอดแฟลชไดรฟ์ แล้วดูลำดับใน BIOS', fix: 'ตั้งให้บูตจาก SSD ก่อน' },
  heat: { name: 'พัดลมซีพียูและซิลิโคน', sym: 'hot', hi: 'cooler', min: 15, how: 'ดูว่าพัดลมหมุน จับว่าชุดระบายความร้อนแน่น', fix: 'ทำความสะอาด ทาซิลิโคนใหม่ และยึดให้แน่น' }
};
export const SYM = { dead: { name: 'เงียบสนิท ไม่มีไฟเลย', fan: 0, led: 0 }, standby: { name: 'ไฟบนเมนบอร์ดติด แต่กดปุ่มแล้วไม่เกิดอะไร', fan: 0, led: 1 }, beep: { name: 'พัดลมหมุน จอมืด มีเสียงบี๊บ', fan: 1, led: 1 }, black: { name: 'พัดลมหมุน จอมืด ไม่มีเสียง', fan: 1, led: 1 }, noboot: { name: 'มีภาพ แต่ไม่พบอุปกรณ์สำหรับบูต', fan: 1, led: 1 }, hot: { name: 'เปิดติดสักพักแล้วดับเอง', fan: 1, led: 1 }, ok: { name: 'เครื่องเปิดติดปกติ', fan: 1, led: 1 } };
/** ผู้ต้องสงสัยที่เหลือ: อาการตรงกัน และยังไม่ได้ตรวจ เรียงจากตรวจง่ายไปยาก */
export const suspects = st => Object.keys(BAD).filter(k => BAD[k].sym === BAD[st.bad].sym && !st.done.includes(k)).sort((a, b) => BAD[a].min - BAD[b].min);
export function test(st, k) { if (st.fixed || st.done.includes(k)) return; st.last = k; st.done = [...st.done, k]; st.min += BAD[k].min; if (k === st.bad) st.fixed = true; }
export const fresh = bad => ({ bad, done: [], last: '', fixed: false, min: 0 });

function build(root, st) {
  const sim = { explode: 12, load: 20, fault: 'none', flow: null, playing: true, own: 1 }, pc = computer(root, sim), leds = []; pc.cs.traverse(o => { if (o.material?.isMeshBasicMaterial && o.material.color.getHex() === 0x35e07f) leds.push(o.material); }); pc.cable.userData.part = 'cable';
  const mon = monitor(pc, (g, w, h, s = 'dead') => { const boot = s === 'noboot', ok = s === 'ok'; g.fillStyle = ok ? '#e0824a' : boot ? '#14306b' : '#07090d'; g.fillRect(0, 0, w, h); if (ok) { ink(g, 'พร้อมใช้งาน', w / 2, 400, 110, '#fff', 'center', 700); } else if (boot) { ink(g, 'ไม่พบอุปกรณ์สำหรับบูต', w / 2, 360, 78, '#fff', 'center'); ink(g, 'No bootable device', w / 2, 460, 54, '#b9cdf5', 'center'); } else if (s === 'hot') { ink(g, 'ซีพียูร้อน 105°C', w / 2, 360, 90, '#ff7a5a', 'center', 700); ink(g, 'กำลังดับเครื่อง', w / 2, 470, 60, '#fff', 'center'); } else ink(g, s === 'beep' || s === 'black' ? 'ไม่มีสัญญาณภาพ' : '', w / 2, 400, 64, '#5b6675', 'center'); });
  const card = screen(root, { at: [4, 12.4, -3], w: 17.4, h: 4, px: 80, part: 'card', draw: (g, w, h, s = st) => { const L = suspects(s), y = SYM[s.fixed ? 'ok' : BAD[s.bad].sym]; g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, y.name, 28, 56, 44, s.fixed ? '#7fe0a8' : '#ffd58a', 'left', 700); ink(g, `ใช้ไป ${s.min} นาที`, w - 28, 56, 40, '#9fd8ff', 'right'); if (s.fixed) { ink(g, `ต้นเหตุ ${BAD[s.bad].name}`, 28, 140, 48, '#fff'); ink(g, BAD[s.bad].fix, 28, 206, 40, '#dbe4ec'); ink(g, `ตรวจไป ${s.done.length} จุด`, 28, 270, 38, '#9fd8ff'); return; } ink(g, 'อาจเป็นเพราะ', 28, 112, 34, '#8fa3b5'); L.slice(0, 4).forEach((k, i) => { const x = 28 + i % 2 * (w / 2 - 20), Y = 130 + (i >> 1) * 74; g.fillStyle = i ? '#26364a' : '#8a4a1c'; g.beginPath(); g.roundRect(x, Y, w / 2 - 40, 62, 12); g.fill(); ink(g, `${BAD[k].name} ${BAD[k].min} นาที`, x + 18, Y + 43, 32); }); if (s.last) ink(g, `${BAD[s.last].name} ปกติ`, 28, h - 14, 32, '#ff9a8a'); } });
  const C = { psu: [-2.1, 1.3, 2], case: [4.4, 8.2, 1.2], cable: [2.8, 4.6, .6], ram: [1.2, 6.8, .8], gpu: [-1.2, 4.3, 1.8], monitor: [9, 4, .6], mb: [0, 3.5, -.6], ssd: [-1.3, 3.5, .2], cooler: [-1.3, 6.8, 1.2] }, halo = glow(0xffa02a); root.add(halo);
  const wave = [0, 1, 2].map(i => { const m = new THREE.MeshBasicMaterial({ color: 0xf0803a, transparent: true, depthWrite: false }); return add(root, new THREE.TorusGeometry(1, .04, 8, 40), m, { at: [2.4, 2.6, 0], hull: false, shadow: false }); }), smoke = dots(root, 14, .18, 0xff7a4a); let t = 0, key = '', pull = {}, old = null;
  return { update(dt) { const s = st.fixed ? 'ok' : BAD[st.bad].sym, y = SYM[s], k = [s, st.done, st.min].join(); t += st.playing ? dt : 0; if (st.done !== old) { if (st.last && st.done.length) pull = { id: BAD[st.last].hi, v: 1 }; old = st.done; } const hot = s === 'hot' && t % 6 > 4.4; sim.playing = !!y.fan && !hot && st.playing; pc.update(dt); if (k + hot !== key) { key = k + hot; mon(hot ? 'dead' : s); card(st); } leds.forEach(m => m.color.setHex(y.fan && !hot ? 0x35e07f : 0x3a4048)); pull.v = ease(pull.v || 0, 0, dt, 1.6); const G = pc.G[pull.id]; if (G && pull.id !== 'mb') G.position.z += pull.v * 1.6; const c = C[pull.v > .05 ? pull.id : BAD[suspects(st)[0] || st.bad].hi]; halo.visible = !st.fixed || pull.v > .05; halo.position.set(c[0], c[1], c[2] + .4); halo.scale.setScalar(3 + Math.sin(t * 4) * .6); wave.forEach((o, i) => { const u = (t * .9 + i / 3) % 1; o.visible = s === 'beep' && t % 2 < 1.2; o.scale.setScalar(.2 + u * 1.3); o.material.opacity = 1 - u; }); smoke.set(i => { const u = (i / 14 + t * .5) % 1; return [-1.3 + Math.sin(i * 3) * .6, 7.4 + u * 2, .6, s === 'hot' ? 1 - u : 0]; }); } };
}

export default {
  id: 'noboot', title: 'เปิดไม่ติด ตรวจตรงไหน', en: 'PC will not start',
  view: { from: [9, 9.5, 29], at: [4, 7.1, 0], size: [20, 17.8], turn: 65 },
  hint: 'เลือกตรวจทีละจุดในแท็บปรับค่า จนเจอต้นเหตุ',
  state: { ...fresh('video') }, build,
  live: st => { const s = st.fixed ? 'ok' : BAD[st.bad].sym; return `<b>${st.fixed ? 'ซ่อมสำเร็จ' : 'อาการ'}</b><span>${SYM[s].name}</span>`; },
  parts: [
    { id: 'card', key: 1, name: 'บัตรแจ้งซ่อม', en: 'Repair ticket', at: [6.4, -1.2, .2], text: 'แสดงอาการและจุดที่ยังน่าสงสัย ช่องสีน้ำตาลคือจุดที่ควรตรวจก่อน' },
    { id: 'psu', key: 1, name: 'พาวเวอร์ซัพพลาย', short: 'PSU', en: 'Power supply', at: [-.8, -.2, 1.5], text: 'ตรวจปลั๊กและสวิตช์ก่อนเสมอ ห้ามแกะฝา ข้างในเก็บไฟแรงดันสูงแม้ถอดปลั๊ก' },
    { id: 'cable', key: 1, name: 'สายไฟ 24 พิน', en: '24-pin cable', at: [2.8, 4.4, .5], text: 'หลวมนิดเดียวเครื่องก็ไม่ติด' },
    { id: 'case', key: 1, name: 'ปุ่มเปิดเครื่อง', en: 'Power button', at: [4.42, 8.25, 1.1], text: 'สายเส้นเล็กไปที่เมนบอร์ด หลุดง่ายหลังทำความสะอาด' },
    { id: 'ram', key: 1, name: 'แรม', en: 'RAM', at: [.8, 1.2, .3], text: 'สาเหตุอันดับต้น ๆ ของจอมืด' },
    { id: 'gpu', key: 1, name: 'การ์ดจอ', en: 'Graphics card', at: [1.6, -.4, 1], text: 'ตัวหนัก เสียบไม่สุดได้หลังย้ายเครื่อง' },
    { id: 'ssd', key: 1, name: 'SSD', en: 'SSD', at: [-.9, 0, .1], text: 'หลุดหรือเสียจะหาระบบไม่พบ' },
    { id: 'cooler', key: 1, name: 'พัดลมซีพียู', en: 'CPU cooler', at: [-.5, .6, .6], text: 'ไม่หมุนหรือไม่แน่น เครื่องร้อนแล้วดับเอง' },
    { id: 'monitor', key: 1, name: 'จอภาพ', en: 'Monitor', at: [2.4, 5.4, .2], text: 'ตรวจสายและช่องสัญญาณ ใช้เวลาแค่ 1 นาที' },
    { id: 'mb', name: 'เมนบอร์ด', en: 'Mainboard', text: 'เปลี่ยนเป็นตัวสุดท้าย หลังตรวจทุกอย่างแล้ว' }, { id: 'cpu', name: 'ซีพียู', en: 'CPU', text: 'เสียเองน้อยมาก' }, { id: 'fan', name: 'พัดลมเคส', en: 'Case fan', text: 'หมุนแปลว่าไฟ 12 โวลต์มา' }
  ],
  overview: `<p class="lead">ช่างเก่งไม่เดา แต่ดูอาการ ตัดจุดที่เป็นไปไม่ได้ แล้วตรวจของง่ายก่อน</p>
  <h3>หลักสามข้อ</h3><ol><li><b>ดูอาการให้ครบ</b> ไฟ พัดลม เสียง ภาพ</li><li><b>ตรวจของง่ายก่อน</b> ปลั๊กและสายใช้เวลา 1 นาที</li><li><b>เปลี่ยนทีละอย่าง</b> แก้พร้อมกันหลายจุด จะไม่รู้ว่าอะไรเสีย</li></ol>
  <h3>อาการบอกอะไร</h3><table><thead><tr><th>อาการ</th><th>จุดที่สงสัย</th></tr></thead><tbody>${['dead', 'standby', 'beep', 'black', 'noboot', 'hot'].map(s => `<tr><td>${SYM[s].name}</td><td>${Object.values(BAD).filter(b => b.sym === s).map(b => b.name).join(' ')}</td></tr>`).join('')}</tbody></table>
  <div class="danger"><b>ความปลอดภัย</b> ถอดปลั๊กแล้วกดปุ่มค้าง 5 วินาทีก่อนเปิดฝา แตะโลหะตัวเคสเพื่อคายไฟฟ้าสถิต ห้ามเปิดฝา PSU ถ้ามีกลิ่นไหม้หรือควัน ให้ตัดไฟและหยุดใช้ทันที</div>`,
  steps: [
    { title: 'ดูอาการ', text: 'พัดลมหมุนแต่จอมืด แปลว่าไฟมาแล้ว ตัด PSU ออกได้', set: { ...fresh('video') }, focus: 'card' },
    { title: 'ตรวจของง่ายก่อน', text: 'สายจอเสียบผิดช่องพบบ่อยมาก', set: { ...fresh('video'), done: ['video'], last: 'video', fixed: true, min: 1 }, focus: 'monitor' },
    { title: 'มีเสียงบี๊บ', text: 'ชี้ไปที่แรมเกือบทุกครั้ง', set: { ...fresh('ram') }, focus: 'ram' },
    { title: 'เงียบสนิท', text: 'ไล่จากปลั๊ก สายไฟ แล้วจึงถึง PSU', set: { ...fresh('psu'), done: ['plug', 'cable'], last: 'cable', min: 4 }, focus: 'psu' },
    { title: 'ติดแล้วดับ', text: 'ร้อนเกิน ตรวจชุดระบายความร้อน', set: { ...fresh('heat') }, focus: 'cooler' }
  ],
  controls: [
    { type: 'act', label: 'ตรวจทีละจุด', options: Object.keys(BAD).map(k => [k, BAD[k].name]), on: (st, k) => st.done.includes(k), run: test },
    { type: 'act', label: 'โจทย์', options: [['next', 'เครื่องใหม่']], run: st => { const K = Object.keys(BAD).filter(k => k !== st.bad); Object.assign(st, fresh(K[Math.floor(Math.random() * K.length)])); } }
  ],
  readout: st => { const L = suspects(st), best = Object.keys(BAD).filter(k => BAD[k].sym === BAD[st.bad].sym).sort((a, b) => BAD[a].min - BAD[b].min), ideal = best.slice(0, best.indexOf(st.bad) + 1).reduce((s, k) => s + BAD[k].min, 0); return { big: [st.fixed ? 'เจอแล้ว' : `เหลือ ${L.length} จุด`, st.fixed ? BAD[st.bad].name : 'ที่ยังน่าสงสัย'], rows: [['ตรวจแล้ว', st.done.length + ' จุด'], ['เวลาที่ใช้', st.min + ' นาที'], ...(st.fixed ? [['ตรวจเรียงจากง่ายจะใช้', ideal + ' นาที']] : []), ...(st.last ? [['จุดล่าสุด', BAD[st.last].name]] : [])], note: st.fixed ? BAD[st.bad].fix : st.last ? BAD[st.last].name + 'ปกติ ' + (BAD[st.last].sym !== BAD[st.bad].sym ? 'จุดนี้ไม่ตรงกับอาการตั้งแต่แรก' : 'ตัดออกได้') : 'เริ่มจาก ' + BAD[L[0]].name + ' วิธีตรวจ ' + BAD[L[0]].how, warn: !st.fixed && !!st.last }; },
  quiz: [
    { q: 'พัดลมหมุน จอมืด มีเสียงบี๊บ ควรตรวจอะไรก่อน', c: ['ปลั๊กไฟ', 'แรม', 'ลำโพง', 'เมาส์'], a: 1, why: 'เสียงบี๊บมาจากการตรวจเครื่องไม่ผ่าน มักเป็นแรม' },
    { q: 'กดปุ่มแล้วเงียบสนิท ควรตรวจสิ่งใดเป็นอย่างแรก', c: ['เปลี่ยนเมนบอร์ด', 'ปลั๊กและสวิตช์หลังเครื่อง', 'ลงระบบใหม่', 'เปลี่ยนซีพียู'], a: 1, why: 'ใช้เวลา 1 นาทีและพบบ่อย' },
    { q: 'ทำไมต้องแก้ทีละจุด', c: ['จะได้รู้ว่าอะไรคือต้นเหตุ', 'ประหยัดน้ำ', 'ช้ากว่าดี', 'กฎหมายกำหนด'], a: 0, why: 'แก้พร้อมกันจะแยกไม่ออก' },
    { q: 'ข้อใดห้ามทำ', c: ['ถอดปลั๊กก่อนเปิดฝา', 'แกะฝา PSU เพื่อซ่อมเอง', 'เสียบแรมใหม่', 'ดูคู่มือเมนบอร์ด'], a: 1, why: 'ตัวเก็บประจุข้างในเก็บไฟแรงดันสูงแม้ถอดปลั๊ก' },
    { q: 'สี่จุดน่าสงสัยเท่ากัน ใช้เวลาตรวจ 1 5 6 10 นาที ตรวจจากน้อยไปมาก เจอที่จุดที่สาม ใช้เวลารวมเท่าใด', c: ['6 นาที', '12 นาที', '16 นาที', '22 นาที'], a: 1, why: '1 + 5 + 6 = 12' }
  ]
};
