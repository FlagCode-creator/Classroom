import { THREE, add, mat, box, paint } from '../kit.js';
import { build as computer } from './com-parts.js';

/* ---------- กติกาการถอดประกอบ ---------- */
export const ORDER = ['mb', 'cpu', 'cooler', 'ram', 'ssd', 'fan', 'psu', 'cable', 'gpu'];
const NAME = { mb: 'เมนบอร์ด', cpu: 'ซีพียู', cooler: 'พัดลมซีพียู', ram: 'RAM', ssd: 'SSD', fan: 'พัดลมเคส', psu: 'PSU', cable: 'สายไฟเมนบอร์ด', gpu: 'การ์ดจอ' };
/** ชื่อในประโยค: ชื่อภาษาอังกฤษเว้นวรรคหน้าหลัง */
const say = k => /^[A-Z]/.test(NAME[k]) ? ` ${NAME[k]} ` : NAME[k];
/** ต้องมีชิ้นไหนอยู่ก่อนจึงใส่ได้ */
const NEEDS = {
  cpu: { mb: 'ซ็อกเก็ตอยู่บนเมนบอร์ด' }, cooler: { cpu: 'ต้องวางทับบนซีพียู' }, ram: { mb: 'ช่อง RAM อยู่บนเมนบอร์ด' }, ssd: { mb: 'ช่อง M.2 อยู่บนเมนบอร์ด' },
  gpu: { mb: 'ช่อง PCIe อยู่บนเมนบอร์ด' }, cable: { mb: 'ปลายสายเสียบที่เมนบอร์ด', psu: 'ต้นสายออกจาก PSU' }
};
/** ชิ้นไหนทับหรือต่ออยู่ ต้องเอาออกก่อน */
const OVER = {
  mb: { cable: 'สายไฟยังเสียบอยู่', gpu: 'การ์ดจอยังเสียบอยู่', cooler: 'ยังยึดกับเมนบอร์ด', cpu: 'ยังอยู่ในซ็อกเก็ต', ram: 'ยังเสียบอยู่', ssd: 'ยังขันสกรูอยู่' },
  cpu: { cooler: 'กดทับซีพียูอยู่' }, ssd: { gpu: 'บังช่อง SSD อยู่' }, psu: { cable: 'สายไฟยังต่ออยู่' }
};
/** เหตุผลที่ใส่หรือถอดชิ้น id ไม่ได้; '' = ทำได้ */
export function check(st, id) {
  if (st.power === 'on') return 'ปิดเครื่องและถอดปลั๊กก่อน จึงจับชิ้นส่วนได้';
  const over = Object.entries(OVER[id] || {}).find(([k]) => st.done.includes(k));
  if (over) return `ถอด${say(over[0])}ก่อน เพราะ${over[1]}`;
  const need = !st.done.includes(id) && Object.entries(NEEDS[id] || {}).find(([k]) => !st.done.includes(k));
  return need ? `ใส่${say(need[0])}ก่อน เพราะ${need[1]}` : '';
}
/** ใส่ชิ้นที่ยังไม่อยู่ หรือถอดชิ้นที่อยู่แล้ว; คืน true เมื่อทำได้ */
export function toggle(st, id) {
  const no = check(st, id), was = st.done.includes(id);
  st.bad = !!no;
  st.msg = no || (was ? `ถอด${say(id)}แล้ว` : `ใส่${say(id)}แล้ว`);
  if (!no) st.done = was ? st.done.filter(k => k !== id) : [...st.done, id];
  return !no;
}
/** กดปุ่มเปิดเครื่องแล้วเกิดอะไรขึ้น; screen: off ไม่มีไฟ, none ไม่มีภาพ, boot หาระบบไม่พบ, ok ใช้งานได้ */
export function boot(done) {
  const no = k => !done.includes(k);
  if (no('psu') || no('cable') || no('mb')) return { screen: 'off', name: 'เปิดไม่ติด', text: `กดปุ่มแล้วเงียบ เพราะยังไม่ได้ใส่${say(['mb', 'psu', 'cable'].find(no))}` };
  if (no('cpu')) return { screen: 'none', name: 'ไม่มีภาพ', text: 'ไม่มีซีพียู จึงไม่มีตัวประมวลผลคำสั่ง' };
  if (no('cooler')) return { screen: 'off', name: 'ติดแล้วดับ', text: 'ไม่มีชุดระบายความร้อน ซีพียูร้อนจัดในไม่กี่วินาที เครื่องจึงดับเพื่อป้องกันตัวเอง ของจริงห้ามลองเปิดแบบนี้' };
  if (no('ram')) return { screen: 'none', name: 'ไม่มีภาพ', text: 'ไม่มี RAM เครื่องมักส่งเสียงบี๊บหรือมีไฟเตือนบนเมนบอร์ด' };
  if (no('gpu')) return { screen: 'none', name: 'ไม่มีภาพ', text: 'สายจอต่อกับการ์ดจอ แต่ยังไม่ได้ใส่การ์ดจอ' };
  if (no('ssd')) return { screen: 'boot', name: 'บูตไม่ได้', text: 'มีภาพแล้ว แต่ไม่มี SSD จึงหาระบบปฏิบัติการไม่พบ' };
  if (no('fan')) return { screen: 'ok', name: 'เปิดติด', text: 'ใช้งานได้ แต่ไม่มีพัดลมเคส ลมร้อนค้างในเครื่อง ใช้งานหนักแล้วจะร้อน', warn: true };
  return { screen: 'ok', name: 'สำเร็จ', text: 'ประกอบครบทุกชิ้น เครื่องเปิดติดและเข้าระบบปฏิบัติการได้' };
}

/* ---------- โมเดล: คอมเครื่องเดียวกับบทส่วนประกอบ แยกชิ้นวางบนแผ่นกันไฟฟ้าสถิต ---------- */
const FLAT = [-Math.PI / 2, 0, 0], TOP = -.08;
/** ที่วางบนแผ่น: [x, z, การหมุน, กว้าง, ลึก] */
const REST = {
  mb: [-1.4, 6.6, FLAT, 6.5, 6.7], gpu: [5.2, 4.55, [0, 0, 0], 5.9, 2.6], psu: [4.2, 8, [0, 0, 0], 4.2, 3.5], cpu: [7.7, 7.2, FLAT, 1.8, 1.8], ssd: [8.3, 9.2, FLAT, 3, 1.1],
  cooler: [9.7, 4.6, FLAT, 2.4, 2.4], ram: [12, 4.75, FLAT, 1.4, 3.4], fan: [11.4, 7.95, [0, 0, Math.PI / 2], 3, 3], cable: [14.9, 6.5, FLAT, 3.5, 6.6]
};
function build(root, st) {
  const sim = { explode: 0, load: 10, fault: 'psu', flow: null, playing: true }, pc = computer(root, sim), item = { ...pc.G, cable: pc.cable };
  pc.cable.userData.part = 'cable';
  const leds = []; root.traverse(o => { if (o.material?.isMeshBasicMaterial && o.material.color.getHex() === 0x35e07f) leds.push(o.material); });
  // แผ่นกันไฟฟ้าสถิต พิมพ์กรอบและชื่อที่วางของแต่ละชิ้น
  const MX = 6, MZ = 6.55, MW = 21.6, MD = 7.7, K = 90, pad = paint(MW * K, MD * K, (g, w, h) => {
    g.fillStyle = '#2d6f8f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2;
    for (let i = 0; i < w; i += K / 2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += K / 2) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.strokeStyle = g.fillStyle = 'rgba(255,255,255,.88)'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 3; g.setLineDash([16, 10]);
    for (const k in REST) { const [x, z, , a, b] = REST[k], X = (x - MX + MW / 2) * K, Z = (z - MZ + MD / 2) * K; g.strokeRect(X - a * K / 2, Z - b * K / 2, a * K, b * K); g.font = `600 ${Math.min(40, a * 16)}px "IBM Plex Sans Thai", sans-serif`; g.fillText(NAME[k], X, Z + 12); }
  }).tex, blue = mat(0x24586f, 'rubber');
  add(root, box(MW, .1, MD, .04), [blue, blue, mat(0xffffff, 'rubber', { map: pad }), blue, blue, blue], { at: [MX, TOP - .05, MZ], part: 'pad' });

  // ตำแหน่งในเครื่อง ตำแหน่งบนแผ่น และตำแหน่งปัจจุบันของแต่ละชิ้น
  const bb = new THREE.Box3(), at = {};
  for (const k in item) {
    const o = item[k], [x, z, rot] = REST[k], slot = o.position.clone();
    o.updateMatrixWorld(true); bb.setFromObject(o);
    const mid = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    o.position.set(0, 0, 0); o.rotation.set(...rot); o.updateMatrixWorld(true); bb.setFromObject(o);
    const c = bb.getCenter(new THREE.Vector3()), rest = new THREE.Vector3(x - c.x, TOP - bb.min.y + .01, z - c.z), turn = o.quaternion.clone();
    at[k] = { slot, mid, size, rest, turn, p: rest.clone(), q: turn.clone() };
  }
  const ghost = add(root, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, opacity: .3, depthTest: false, depthWrite: false, toneMapped: false }), { hull: false, shadow: false });
  ghost.renderOrder = 5; ghost.raycast = () => {};
  const ID = new THREE.Quaternion(), to = new THREE.Vector3(), hand = new THREE.Vector3();
  let held = null, t = 0, rest = 0, still = false;
  return {
    settled: () => rest,
    drag: {
      through: new THREE.Vector3(4, 4.5, 4.2),
      can: id => id in item,
      start(id) {
        const no = check(st, id);
        if (no) { st.msg = no; st.bad = true; return false; }
        held = id; hand.copy(item[id].position).add(at[id].mid).sub(at[id].slot); st.bad = false; st.msg = st.done.includes(id) ? `ลาก${say(id)}ออกมาวางข้างนอก` : `ลาก${say(id)}ไปที่กรอบสีส้ม`;
        return true;
      },
      move(p) { hand.copy(p); },
      /** near(จุด) = ระยะบนจอจากชิ้นที่ถือถึงจุดนั้น เทียบกับระยะที่ดูดเข้าที่ */
      end(near) {
        const id = held, home = near ? near(at[id].mid) < 1 : st.done.includes(id); held = null;
        if (home !== st.done.includes(id)) toggle(st, id); else st.msg = home ? `${say(id)}อยู่ที่เดิม` : `วางให้ตรงกรอบสีส้มในเครื่อง ${NAME[id]}จะเข้าที่เอง`;
      }
    },
    update(dt) {
      const r = boot(st.done), on = st.power === 'on', k = dt ? 1 - Math.exp(-dt * 9) : 1;
      t += dt;
      sim.fault = !on ? 'psu' : { off: 'psu', none: 'ram', boot: 'ssd', ok: 'none' }[r.screen];
      pc.update(dt);
      leds.forEach(m => m.color.setHex(on && r.screen !== 'off' ? 0x35e07f : 0x4b525e));
      let far = 0;
      for (const id in item) {
        const o = item[id], a = at[id], inn = st.done.includes(id);
        if (id === held) to.copy(hand).sub(a.mid).add(a.slot);
        else if (inn) { to.copy(a.slot); if (Math.hypot(a.p.x - to.x, a.p.y - to.y) > .12) to.z += 4.4; }        // เล็งให้ตรงก่อน แล้วค่อยดันเข้า
        else { to.copy(a.rest); if (dt && a.p.z + a.mid.z - a.slot.z < 2.4) { to.x = a.p.x; to.y = a.p.y; } }   // ดึงออกมาก่อน แล้วค่อยวาง
        a.p.lerp(to, k); a.q.slerp(inn || id === held ? ID : a.turn, k);
        far = Math.max(far, a.p.distanceTo(to));
        o.position.copy(a.p); o.quaternion.copy(a.q); o.visible = true;
        if (!inn) pc.fans[id]?.forEach(f => { f.rotation.z = 0; });
      }
      if (far < .02 && !still) rest++;
      still = far < .02;
      ghost.visible = !!held;
      if (held) { ghost.position.copy(at[held].mid); ghost.scale.copy(at[held].size).addScalar(.12); ghost.material.opacity = .24 + Math.sin(t * 6) * .1; }
    }
  };
}

const upTo = id => ORDER.slice(0, ORDER.indexOf(id) + 1), OFF = { power: 'off', msg: '', bad: false };
const next = st => ORDER.find(k => !st.done.includes(k));
const last = st => [...ORDER].reverse().find(k => st.done.includes(k));

export default {
  id: 'assemble', title: 'ประกอบเครื่องทีละขั้น', en: 'Build a computer',
  view: { from: [6.4, 16, 31], at: [5.6, 2.3, 2.6], size: [23, 16.2], turn: 50 },
  hint: 'ลากชิ้นส่วนไปใส่ในเครื่อง',
  state: { done: [], ...OFF },
  build,
  live: st => { const r = boot(st.done); return st.power === 'on' ? `<b>${r.name}</b><span>${st.msg || 'เปิดเครื่องอยู่'}</span>` : `<b>ใส่แล้ว ${st.done.length} จาก ${ORDER.length} ชิ้น</b><span>${st.msg || (st.done.length < ORDER.length ? `ชิ้นถัดไป: ${NAME[next(st)]}` : 'ครบแล้ว ลองกดเปิดเครื่อง')}</span>`; },
  parts: [
    { id: 'mb', key: 1, name: 'เมนบอร์ด', en: 'Mainboard', at: [2.4, -2.6, .1], text: 'วางบนเสารองให้รูตรงกัน แล้วขันสกรูแค่พอแน่น ขันแรงเกินแผ่นวงจรร้าวได้' },
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [.4, -.4, .15], text: 'เล็งสามเหลี่ยมมุมซีพียูให้ตรงกับซ็อกเก็ต วางลงเบา ๆ ห้ามกด แล้วจึงลงคานล็อก' },
    { id: 'cooler', key: 1, name: 'ชุดระบายความร้อนซีพียู', short: 'พัดลมซีพียู', en: 'CPU cooler', at: [-.5, .6, .6], text: 'ทาซิลิโคนขนาดเท่าเม็ดถั่วเขียวก่อนวาง ขันสกรูทแยงมุมสลับกัน แล้วเสียบสายพัดลมที่ช่อง CPU_FAN' },
    { id: 'ram', key: 1, name: 'แรม (RAM)', short: 'RAM', en: 'Memory', at: [.8, 1.2, .3], text: 'ง้างตัวล็อก เล็งรอยบากให้ตรง กดสองปลายจนได้ยินเสียงคลิก สองแถวให้ใส่ช่องตามคู่มือเมนบอร์ด' },
    { id: 'ssd', key: 1, name: 'เอสเอสดี (SSD)', short: 'SSD', en: 'M.2 SSD', at: [-.9, 0, .1], text: 'เสียบเอียงประมาณ 30 องศา กดลงให้ราบ แล้วขันสกรูตัวเล็กที่ปลาย' },
    { id: 'fan', name: 'พัดลมเคส', en: 'Case fan', text: 'ดูลูกศรบนกรอบพัดลมว่าลมเป่าไปทางไหน ด้านหน้าดูดเข้า ด้านหลังเป่าออก' },
    { id: 'psu', key: 1, name: 'พาวเวอร์ซัพพลาย', short: 'PSU', en: 'Power supply', at: [-.8, -.2, 1.5], text: 'ใส่ในช่องล่างแล้วขันสกรูด้านหลัง 4 ตัว ห้ามแกะฝาออกเอง' },
    { id: 'cable', key: 1, name: 'สายไฟเมนบอร์ด 24 พิน', short: 'สายไฟ', en: '24-pin power cable', at: [2.7, 3, .4], text: 'เสียบให้สลักล็อกดังคลิก เครื่องจริงมีสายไฟซีพียู 4 หรือ 8 พินอีกเส้น ลืมบ่อยและทำให้เปิดแล้วไม่มีภาพ' },
    { id: 'gpu', key: 1, name: 'การ์ดจอ', en: 'Graphics card', at: [1.6, .1, .6], text: 'เสียบช่อง PCIe x16 จนตัวล็อกดังคลิก ขันสกรูที่แผ่นหลัง รุ่นแรงต้องต่อสายไฟเพิ่ม' },
    { id: 'case', key: 1, name: 'เคส', en: 'Case', at: [-3, 9.1, 1.2], text: 'เปิดฝาข้างแล้ววางในที่สว่าง แยกสกรูใส่ถ้วยตามขนาด จะได้ไม่ปนกัน' },
    { id: 'pad', name: 'แผ่นกันไฟฟ้าสถิต', en: 'Anti-static mat', text: 'กันไฟฟ้าสถิตจากตัวเราทำลายชิ้นส่วน ถ้าไม่มี ให้แตะโลหะของเคสก่อนจับชิ้นส่วนทุกครั้ง' },
    { id: 'monitor', name: 'จอภาพ', en: 'Monitor', text: 'ต่อสายจอเข้ากับการ์ดจอ ไม่ใช่ช่องบนเมนบอร์ด แล้วดูผลเมื่อกดเปิดเครื่อง' }
  ],
  overview: `<p class="lead">ลงมือประกอบคอมทั้งเครื่องด้วยตัวเอง ลากชิ้นส่วนจากแผ่นสีฟ้าไปใส่ในเคส</p>
  <h3>วิธีเล่น</h3><ul><li><b>ใส่:</b> ลากชิ้นไปที่กรอบสีส้ม ปล่อยใกล้ ๆ แล้วชิ้นจะเข้าที่เอง</li><li><b>ถอด:</b> ลากชิ้นออกจากเครื่อง</li><li><b>ผิดลำดับ:</b> เครื่องจะบอกว่าต้องทำอะไรก่อน และเพราะอะไร</li><li><b>เปิดเครื่อง:</b> กดได้ทุกเมื่อในแท็บปรับค่า ลองใส่ไม่ครบแล้วดูอาการ</li></ul>
  <p class="note">จอเล็กลากไม่ถนัด ใช้ปุ่ม "ใส่ชิ้นถัดไป" ในแท็บปรับค่าแทนได้</p>
  <div class="danger"><b>ก่อนทำกับเครื่องจริง</b> ปิดเครื่อง ถอดปลั๊ก กดปุ่มเปิดค้าง 5 วินาทีเพื่อคายไฟ แล้วแตะโลหะของเคส ห้ามแกะพาวเวอร์ซัพพลาย เพราะมีไฟแรงสูงค้างอยู่ข้างใน</div>
  <h3>เครื่องมือ</h3><p>ไขควงแฉกปลายแม่เหล็ก ซิลิโคนนำความร้อน ถ้วยแยกสกรู และสายรัดจัดสาย</p>
  <h3>ลำดับของช่าง</h3><p>บทนี้ใส่เมนบอร์ดก่อนเพื่อให้เห็นตำแหน่งในเคสชัด ช่างหลายคนใส่ซีพียู พัดลมซีพียู RAM และ SSD บนเมนบอร์ดตั้งแต่อยู่นอกเคส แล้วค่อยยกเข้าทั้งแผ่น เพราะมือเข้าถึงง่ายกว่า</p>`,
  steps: [
    { title: 'ยึดเมนบอร์ดเข้าเคส', text: 'วางแผ่นพอร์ตหลังก่อน จัดรูสกรูให้ตรงเสารอง แล้วขันสกรูให้ครบทุกตัว', set: { ...OFF, done: upTo('mb') }, focus: 'mb' },
    { title: 'วางซีพียู', text: 'ยกคานล็อก เล็งสามเหลี่ยมให้ตรงมุม วางลงโดยไม่ออกแรงกด แล้วปิดคาน ห้ามแตะหน้าสัมผัสสีทอง', set: { ...OFF, done: upTo('cpu') }, focus: 'cpu' },
    { title: 'ทาซิลิโคนแล้วใส่พัดลมซีพียู', text: 'ซิลิโคนเติมร่องเล็ก ๆ ระหว่างผิวโลหะ ความร้อนจึงถ่ายเทได้ดี อย่าลืมเสียบสายพัดลม', set: { ...OFF, done: upTo('cooler') }, focus: 'cooler' },
    { title: 'เสียบ RAM', text: 'รอยบากมีด้านเดียว ถ้าใส่ไม่ลงให้กลับด้าน อย่าฝืนกด', set: { ...OFF, done: upTo('ram') }, focus: 'ram' },
    { title: 'ติดตั้ง SSD', text: 'ใส่ก่อนการ์ดจอ เพราะการ์ดจอจะบังช่อง M.2 ในเมนบอร์ดหลายรุ่น', set: { ...OFF, done: upTo('ssd') }, focus: 'ssd' },
    { title: 'ใส่พัดลมเคส PSU และต่อสายไฟ', text: 'ยึดพาวเวอร์ซัพพลาย แล้วเดินสาย 24 พินมาที่เมนบอร์ด เก็บสายไม่ให้ขวางใบพัด', set: { ...OFF, done: upTo('cable') }, focus: 'cable' },
    { title: 'เสียบการ์ดจอ', text: 'ใส่เป็นชิ้นท้าย ๆ เพราะตัวใหญ่และบังมือ กดให้สุดจนตัวล็อกดังคลิก', set: { ...OFF, done: upTo('gpu') }, focus: 'gpu' },
    { title: 'ตรวจแล้วเปิดเครื่อง', text: 'ตรวจว่าไม่มีสกรูตกค้าง สายครบทุกเส้น แล้วเปิดเครื่อง ถ้าเข้าระบบได้ค่อยปิดฝาข้าง', set: { ...OFF, done: ORDER, power: 'on' }, focus: 'monitor' }
  ],
  controls: [
    { type: 'act', label: 'ทำทีละชิ้น', options: [['next', 'ใส่ชิ้นถัดไป'], ['back', 'ถอดชิ้นล่าสุด'], ['all', 'ใส่ทั้งหมด'], ['none', 'ถอดทั้งหมด']],
      run(st, k) {
        if (st.power === 'on') return toggle(st, 'fan');   // ให้คำเตือนเดียวกับตอนลาก
        if (k === 'all' || k === 'none') return Object.assign(st, OFF, { done: k === 'all' ? ORDER : [] });
        const id = k === 'next' ? next(st) : last(st); if (id) toggle(st, id);
      } },
    { type: 'act', label: 'ปุ่มเปิดเครื่อง', options: [['on', 'เปิด'], ['off', 'ปิดและถอดปลั๊ก']], on: (st, k) => st.power === k, run(st, k) { Object.assign(st, OFF, { power: k }); } },
    { type: 'act', label: 'เลือกใส่หรือถอดทีละชิ้น', options: ORDER.map(k => [k, NAME[k]]), on: (st, k) => st.done.includes(k), run: toggle }
  ],
  readout: st => {
    const r = boot(st.done), on = st.power === 'on', miss = ORDER.filter(k => !st.done.includes(k));
    return {
      big: on ? [r.name, 'ผลเมื่อกดเปิดเครื่อง'] : [`${st.done.length}/${ORDER.length}`, 'ชิ้นที่ใส่แล้ว'],
      rows: [['ยังขาด', miss.length ? miss.map(k => NAME[k]).join(', ') : 'ครบแล้ว'], ['ไฟเข้าเครื่อง', on ? 'เปิดอยู่' : 'ปิด ถอดปลั๊กแล้ว']],
      note: st.bad ? `<b>${st.msg}</b>` : on ? r.text : 'ลากชิ้นส่วนในภาพ หรือใช้ปุ่มด้านบน แล้วกดเปิดเครื่องดูผลได้ทุกเมื่อ',
      warn: st.bad || on && (r.screen !== 'ok' || !!r.warn)
    };
  },
  quiz: [
    { q: 'ก่อนจับชิ้นส่วนในเครื่องต้องทำอะไร', c: ['เปิดเครื่องไว้', 'ปิดเครื่อง ถอดปลั๊ก และคายไฟฟ้าสถิต', 'เช็ดด้วยผ้าเปียก', 'ถอดจอออก'], a: 1, why: 'กันไฟดูด และกันไฟฟ้าสถิตทำลายชิ้นส่วน' },
    { q: 'ต้องการถอดซีพียู ต้องถอดอะไรก่อน', c: ['SSD', 'การ์ดจอ', 'ชุดระบายความร้อนซีพียู', 'พัดลมเคส'], a: 2, why: 'ชุดระบายความร้อนกดทับซีพียูอยู่' },
    { q: 'ซิลิโคนนำความร้อนทาไว้ตรงไหน', c: ['ระหว่างซีพียูกับชุดระบายความร้อน', 'ในช่อง RAM', 'บนหน้าสัมผัสสีทอง', 'รอบสกรูเคส'], a: 0, why: 'ช่วยเติมร่องระหว่างผิวโลหะ ให้ความร้อนถ่ายเทได้ดี' },
    { q: 'เสียบ RAM แล้วไม่ลง ควรทำอย่างไร', c: ['ใช้ค้อนเคาะ', 'กดแรงขึ้น', 'ดูรอยบากแล้วกลับด้าน', 'ตัดรอยบากออก'], a: 2, why: 'รอยบากบังคับให้ใส่ได้ด้านเดียว ฝืนกดแล้วช่องแตกได้' },
    { q: 'ประกอบเสร็จ กดปุ่มแล้วเงียบสนิท ควรตรวจอะไรก่อน', c: ['ปลั๊ก สวิตช์ PSU และสาย 24 พิน', 'ความละเอียดของจอ', 'ไดรเวอร์การ์ดจอ', 'ความเร็วอินเทอร์เน็ต'], a: 0, why: 'เงียบสนิทแปลว่าไฟไม่เข้า จึงเริ่มตรวจจากเส้นทางของไฟ' }
  ]
};
// ponytail: ลำดับถอดประกอบเป็นตารางคงที่ต่อบท ถ้ามีบทถอดประกอบบทที่สอง ค่อยแยก check/toggle กับการเลื่อนชิ้นเป็นไฟล์กลาง
