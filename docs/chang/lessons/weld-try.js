/* ลองเชื่อมเอง: ลากหัวเชื่อมไปตามแนว ผลของแต่ละช่องคิดจากเวลาที่หัวเชื่อมอยู่ในช่องนั้นและระยะอาร์กเฉลี่ย */
import { THREE, add, group, mat, box, cyl, ball, clamp, mix, D } from '../kit.js';
import { pins, tile, step, Q, K } from './elec-kit.js';
import { weld, grade, FAULT, RODS, mid, arc, stick, strip, clampOn, M } from './weld-kit.js';

export const LEN = 150, N = 75, CELL = LEN / N, FAST = { hand: 4, auto: 8 };   // แผ่นยาว 150 มม. แบ่ง 75 ช่อง; เวลาเร็วกว่าจริง
const G = { a: 110, d: 3.2, t: 6, gap: 3, v: 150, tilt: 12 };
/** เติมแนวเชื่อมจาก x0 ถึง x1 (มม.) ใช้เวลา sec วินาทีจริง */
export function lay(st, x0, x1, gap, sec) {
  const a = Math.min(x0, x1), b = Math.max(x0, x1), put = (i, s) => { if (i < 0 || i >= N) return; const c = st.cells[i] || (st.cells[i] = { s: 0, g: 0 }); c.s += s; c.g += gap * s; c.at = st.clock; let n = 0, q = 0; for (let j = Math.max(0, i - 4); j <= i; j++) if (st.cells[j]) { n++; q += st.cells[j].s; } c.r = weld({ ...st, gap: c.g / c.s, v: n * CELL / q * 60 }); };   // ความเร็วเฉลี่ย 10 มม. ล่าสุด เท่าความยาวบ่อหลอม
  if (b - a < 1e-6) return put(Math.min(N - 1, Math.floor(a / CELL)), sec);
  for (let i = Math.floor(a / CELL); i <= Math.floor((b - 1e-9) / CELL); i++) put(i, sec * (Math.min(b, (i + 1) * CELL) - Math.max(a, i * CELL)) / (b - a));
}
const wipe = st => { st.cells = []; st.x = 0; st.hx = 0; st.slag = 0; st.arc = false; st.vel = 0; st.pace = 0; };
/** ผลที่เดินไปแล้ว ไม่นับช่องที่ยังเชื่อมค้างอยู่ */
export function result(st) {
  const now = st.arc ? Math.floor(st.x / CELL) : -9, C = st.cells.map((c, i) => c && Math.abs(i - now) > 1 && c.r.lit ? c.r : null).filter(Boolean), n = C.length, avg = k => n ? C.reduce((s, r) => s + r[k], 0) / n : 0, bad = {};
  C.forEach(r => r.bad.forEach(b => bad[b] = (bad[b] || 0) + 1));
  return { n, part: n / N, score: grade(C), w: avg('w'), h: avg('h'), p: avg('p'), heat: avg('heat'), bad: Object.entries(bad).filter(([b, k]) => b === 'hole' || k > n * .08).sort((a, b) => b[1] - a[1]).map(([k, m]) => [k, Math.max(1, Math.round(m / n * 100))]) };
}
export function tick(st, dt) {
  if (st.cmd === 'auto') { wipe(st); st.mode = 'auto'; st.msg = ''; } else if (st.cmd === 'new') { wipe(st); st.mode = 'idle'; st.msg = 'ลากหัวเชื่อมไปทางขวาได้เลย'; } else if (st.cmd === 'chip') { if (st.slag) { st.slag = 0; st.msg = 'เห็นแนวเชื่อมจริงแล้ว'; } }
  st.cmd = '';
  if (!st.playing) return;
  st.clock += dt;
  if (st.mode === 'auto') {
    if (st.x >= LEN) { st.arc = false; st.slag = 1; st.wait += dt; if (st.wait > 1.3) { st.mode = 'idle'; st.slag = 0; } return; }
    const r = weld(st); st.wait = 0; st.vel = st.v; st.hg = st.gap; st.arc = r.lit;
    if (!r.lit) { st.mode = 'idle'; st.msg = FAULT[r.bad[0]].join(' · '); return; }
    const x = Math.min(LEN, st.x + st.v / 60 * FAST.auto * dt); lay(st, st.x, x, st.gap, (x - st.x) / st.v * 60); st.x = x;
  } else if (st.mode === 'hand') {
    const g = st.help === 'on' ? st.gap : st.hg, x = clamp(st.x + (st.hx - st.x) * (1 - Math.exp(-dt * 14)), 0, LEN), q = st.a / mid(st.d); st.hg = g;
    st.vel = mix(st.vel, Math.abs(x - st.x) / dt * 60 / FAST.hand, 1 - Math.exp(-dt * 5));
    if (g < .8 || q < .6 && g < 2) { if (st.arc || !st.msg) st.msg = 'ลวดติดชิ้นงาน ยกขึ้นอีกนิด'; st.arc = false; }
    else if (g > 2.6 * st.d) { if (st.arc) st.msg = 'อาร์กดับ กดหัวลงใกล้ชิ้นงาน'; st.arc = false; }
    else if (!st.arc && g < 1.6 * st.d) { st.arc = true; st.msg = ''; }
    if (st.arc) { lay(st, st.x, x, g, dt * FAST.hand); st.pace = Math.min(LEN, st.pace + 150 / 60 * FAST.hand * dt); }
    st.x = x;
  }
}
const demo = (o, x) => { const st = { ...o, cells: [], clock: 0 }; for (let i = 0; i < x; i += 1) { st.clock += .05; lay(st, i, i + 1, st.gap, 60 / st.v); } return { ...st, x }; };

function build(root, st) {
  const X = mm => mm / 10 - LEN / 20, plate = M.cut();
  pins(root, { plate: [-5.6, .02, 2.4], joint: [6.9, .02, 0], pace: [0, 0, 0], earth: [8.3, .1, -1.9] });
  add(root, box(20, .5, 9.4, .06), M.steel(), { at: [0, -1.5, 0], part: 'table' }); for (const x of [-6, 6]) add(root, box(1, .75, 7), mat(0x3a4250, 'powder'), { at: [x, -.92, 0], part: 'table' });
  const P = [-1, 1].map(s => add(root, box(LEN / 10 + .6, 1, 3.3, .03), plate, { at: [0, -.3, s * 1.665], part: 'plate' }));
  add(root, box(LEN / 10 + .5, .012, .05, .002), mat(0x2b303a), { at: [0, .004, 0], part: 'joint', hull: false }); clampOn(root, { at: [7.7, -.3, -1.9], k: .8 });
  // ไม้บรรทัดบอกระยะตามแนว
  add(root, box(LEN / 10, .1, .8, .02), mat(0xf0c64a, 'plastic'), { at: [0, .06, 2.7], part: 'ruler' }); for (let i = 0; i <= 15; i++) { add(root, box(.03, .02, i % 5 ? .25 : .45, .004), mat(0x1b2233), { at: [X(i * 10) + (i ? i === 15 ? -.03 : 0 : .03), .115, 2.45], part: 'ruler', hull: false, shadow: false }); if (i % 5 === 0) tile(root, { at: [clamp(X(i * 10), -7.05, 7), .1, 2.88], w: .8, h: .36, d: .02, lie: 1, color: 0xf0c64a, text: String(i * 10), size: .32, part: 'ruler' }); }
  const bead = strip(root, LEN / 10, { at: [0, 0, 0] }), slagM = M.slag(), beadM = bead.body.material;
  const T = stick(root, { d: .32, len: 5.4, k: 1, holder: 'holder', tail: [[4.8, .2, -.4], [6.4, -.6, -1.6], [7.4, -2.6, -2.6]], cable: 'holder' }), A = arc(root, { k: .8, reach: 16 });
  const guide = group(root, { part: 'pace' }), gm = new THREE.MeshBasicMaterial({ color: 0x18a058, toneMapped: false }); add(guide, cyl(.2, .5, .01), gm, { at: [0, .3, 1.5], rot: [-Math.PI / 2, 0, 0], hull: false }); add(guide, box(.09, .02, 1.1), gm, { at: [0, .02, 2], hull: false });
  // รอยบกพร่องบนแนว: รูพรุน สะเก็ด กัดขอบ ทะลุ
  const marks = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n), q = new THREE.Object3D(); o.frustumCulled = false; o.raycast = () => {}; o.userData.fx = true; root.add(o); return L => { o.count = Math.min(n, L.length); for (let i = 0; i < o.count; i++) { const [x, y, z, sx = 1, sy = sx, sz = sx] = L[i]; q.position.set(x, y, z); q.scale.set(sx, sy, sz); q.updateMatrix(); o.setMatrixAt(i, q.matrix); } o.instanceMatrix.needsUpdate = true; }; };
  const black = mat(0x15130f), pore = marks(ball(.075, 10), black, N * 2), spat = marks(ball(.09, 10), mat(0x6b6560, 'steel'), N * 3), cut = marks(box(.22, .02, .1, .008), mat(0x2a2623), N * 2), hole = marks(cyl(.3, .03), black, N);
  const R = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
  let t = 0, off = null, seen = -1, cold = 0;
  const draw = () => {
    const c = st.cells, at = i => c[clamp(i, 0, N - 1)]?.r, k = st.slag ? 1.12 : 1;
    bead.set(u => { const f = u * N - .5, i = Math.floor(f), q = f - i, A0 = at(i), B0 = at(i + 1), g = r => r && r.lit ? [r.w, r.h] : [0, 0], [w0, h0] = g(A0), [w1, h1] = g(B0); return [mix(w0, w1, q) / 10 * k, mix(h0, h1, q) / 10 * k + (st.slag && (w0 || w1) ? .05 : 0)]; }, u => { const o = c[clamp(Math.floor(u * N), 0, N - 1)]; return o ? Math.exp(-(st.clock - o.at) * 1.15) * 1.05 - .04 : 0; });
    const po = [], sp = [], un = [], ho = []; if (!st.slag) c.forEach((o, i) => { if (!o?.r.lit) return; const { w, h, bad } = o.r, x = X((i + .5) * CELL), W = w / 20, H = h / 10, r = R(i, 1) - .5; for (const b of bad) { if (b === 'pore' && i % 2) po.push([x, H * .93, r * W, .9 + r * .8], [x + .1, H * .8, -r * W * .9, .7]); if (b === 'spat') for (const s of [-1, 1]) sp.push([x + R(i, s) * .3, .03, s * (W + .15 + R(i, s + 3) ** 2 * 2), .35 + R(i, s + 6) * .7]); if (b === 'under') un.push([x, .012, W + .02], [x, .012, -W - .02]); if (b === 'hole' && i % 3 === 0) ho.push([x, H + .015, r * .2, 1, 1, .8]); } });
    pore(po); spat(sp); cut(un); hole(ho);
  };
  draw();
  return {
    settled: () => `${st.mode}${Math.round(st.x / 25)}`,
    drag: { grab: 24,
      through: new THREE.Vector3(0, .6, 0), can: id => ['rod', 'holder', 'arc'].includes(id),
      start() { if (st.mode === 'auto' || st.x > LEN - 4 || st.slag) wipe(st); st.mode = 'hand'; st.playing = true; st.msg = ''; off = null; st.hx = st.x; if (st.x < 1) st.pace = 0; return true; },
      move(p) { off ??= { x: st.x / 10 - p.x, y: p.y }; st.hx = clamp((p.x + off.x) * 10, 0, LEN); if (st.help !== 'on') st.hg = clamp(3 + (p.y - off.y) * 7, 0, 12); },
      end() { st.mode = 'idle'; st.arc = false; const n = result(st).part; st.slag = n > .05 ? 1 : 0; st.msg = n > .85 ? 'เดินครบแนวแล้ว กดเคาะสแลกเพื่อดูผล' : n > .05 ? 'ยังไม่สุดแนว จับลากต่อได้หลังเคาะสแลก หรือเริ่มแผ่นใหม่' : ''; }
    },
    update(dt) {
      t += st.playing ? dt : 0; const busy = st.arc || st.mode !== 'idle'; cold = busy ? 0 : cold + dt; const key = st.slag * 1000 + st.cells.length; if (busy && st.playing || cold < 5 || key !== seen) draw(); seen = key;
      bead.body.material = st.slag ? slagM : beadM; const g = (st.mode === 'idle' && !st.arc ? 8 : st.hg) / 10, x = X(st.x), h = (st.cells[clamp(Math.floor(st.x / CELL), 0, N - 1)]?.r.h || 0) / 10 * .5;
      T.g.position.set(x, g + h, 0); T.g.rotation.z = -st.tilt * D; T.set(5.6 - st.x / LEN * 2.4); T.R.scale.set(st.d / 3.2, 1, st.d / 3.2); T.tip.visible = st.arc;
      A.g.position.set(x, h, 0); A.set(t, st.arc ? .55 + st.a / 260 : 0, g, clamp((st.a / mid(st.d) - .6) * .7 + st.hg / st.d * .2)); for (const p of P) { p.scale.y = st.t / 10; p.position.y = -st.t / 20; }
      guide.visible = st.help === 'on' && st.mode === 'hand'; guide.position.x = X(st.pace);
    }
  };
}
const auto = o => ({ ...G, ...o, cmd: 'auto', help: 'on' }), nf = v => v.toFixed(1);
export default {
  id: 'try', title: 'ลองเชื่อมเอง', en: 'Weld it yourself', hint: 'จับหัวเชื่อมลากไปทางขวา',
  view: { from: [1.2, 13, 14.5], at: [.6, 1.1, .3], size: [18.6, 11], turn: 70 }, build, tick, live_: {},
  state: { ...demo(G, 96), hx: 0, hg: 3, help: 'on', mode: 'auto', arc: true, slag: 0, vel: 150, pace: 0, wait: 0, cmd: '', msg: '' },
  live: st => { const r = result(st); return st.arc ? `<b>${Math.round(st.vel / 5) * 5} มม./นาที</b><span>ระยะอาร์ก ${nf(st.hg)} มม.</span>` : st.slag ? '<b>สแลกคลุมอยู่</b><span>กดเคาะสแลก</span>' : r.n ? `<b>ผ่าน ${r.score}%</b><span>${r.bad[0] ? FAULT[r.bad[0][0]][0] : 'แนวสม่ำเสมอ'}</span>` : `<b>พร้อมเชื่อม</b><span>ลากได้เลย</span>`; },
  parts: [K('rod', 'ลวดเชื่อม', 'Electrode', 'จับลากได้ ยิ่งเดินยิ่งสั้นลง'), K('holder', 'คีมจับลวด', 'Electrode holder', 'จับลากได้เหมือนกัน', { at: [1.6, 0, 0] }), K('arc', 'อาร์ก', 'Arc', 'ระยะจากปลายลวดถึงชิ้นงาน คุมให้ใกล้เคียงขนาดลวด'), K('bead', 'แนวเชื่อม', 'Weld bead', 'แดงแล้วค่อยเย็นลง กว้างและสูงตามค่าที่ตั้งและมือที่เดิน', { at: [-5, .2, 0] }), K('plate', 'แผ่นเหล็ก', 'Steel plate', 'สองแผ่นวางชิดกัน เลือกความหนาได้'), K('joint', 'รอยต่อ', 'Joint line', 'เส้นที่ต้องเดินหัวเชื่อมตาม'), K('ruler', 'ไม้บรรทัด', 'Ruler', 'แนวยาว 150 มม.', { at: [3, .1, 2.7] }), K('earth', 'คีมสายดิน', 'Work clamp', 'หนีบแน่นก่อนเริ่มทุกครั้ง')],
  overview: `<p class="lead">จับหัวเชื่อมในภาพแล้วลากไปทางขวา แนวเชื่อมจะเกิดตามมือ เดินเร็ว ช้า หรือหยุดค้าง ผลออกมาต่างกัน</p>
  <h3>วิธีเล่น</h3><ol><li>ไปแท็บ <b>ปรับค่า</b> ตั้งกระแสให้พอดีกับขนาดลวด</li><li>กด <b>แผ่นใหม่</b> แล้วลากลวดหรือคีมจับไปทางขวา</li><li>เดินให้ทันลูกศรเขียว จะได้ความเร็วราว 150 มม./นาที</li><li>กด <b>เคาะสแลก</b> ดูแนวและคะแนน</li><li>คล่องแล้วเปลี่ยนเป็น <b>คุมเองทั้งหมด</b> ลากขึ้นลงเพื่อคุมระยะอาร์กด้วย</li></ol>
  <h3>สี่ค่าที่ต้องคุม</h3><table><tr><th>ค่า</th><th>น้อยไป</th><th>มากไป</th></tr><tr><td>กระแส</td><td>แนวนูนแคบ ซึมตื้น</td><td>กัดขอบ สะเก็ด ทะลุ</td></tr><tr><td>ความเร็ว</td><td>แนวกองและเกย</td><td>แนวบาง ซึมตื้น</td></tr><tr><td>ระยะอาร์ก</td><td>ลวดติด</td><td>รูพรุน สะเก็ด</td></tr><tr><td>มุมเอียง</td><td>สแลกไหลนำหน้า</td><td>ซึมตื้น</td></tr></table>
  <h3>กระแสตัวอย่างของลวด E6013</h3><table><tr><th>ลวด</th><th>กระแส</th></tr>${Object.entries(RODS).sort((a, b) => a[0] - b[0]).map(([d, [a, b]]) => `<tr><td>${d} มม.</td><td>${a}–${b} A</td></tr>`).join('')}</table>
  <p class="note">แบบจำลองนี้ย่อให้เห็นแนวโน้ม เวลาเร็วกว่าจริง 4 เท่าตอนลากเอง และ 8 เท่าตอนเดินให้ดู ใช้เตรียมตัวก่อนฝึกกับเครื่องจริงเท่านั้น ค่ากระแสจริงดูข้างกล่องลวดและถามครูช่างเชื่อม</p>`,
  steps: [step('แนวที่ดี', 'ลวด 3.2 มม. กระแส 110 A ห่าง 3 มม. เดิน 150 มม./นาที แนวเรียบสม่ำเสมอ', auto({}), 'bead'), step('กระแสต่ำไป', '80 A เหล็กละลายไม่พอ แนวแคบนูน ซึมตื้น', auto({ a: 80 }), 'bead'), step('กระแสสูงไป', '155 A ขอบแนวถูกกัดเป็นร่อง สะเก็ดเต็มแผ่น', auto({ a: 155 }), 'plate'), step('เดินเร็วไป', '300 มม./นาที แนวบางและซึมไม่ถึง', auto({ v: 300 }), 'bead'), step('เดินช้าไป', '75 มม./นาที เนื้อเชื่อมกองนูนและเกยขอบ', auto({ v: 75 }), 'bead'), step('อาร์กยาวไป', 'ห่าง 6 มม. แก๊สคลุมไม่ทัน เกิดรูพรุน', auto({ gap: 6 }), 'arc'), step('ตาคุณแล้ว', 'จับหัวเชื่อมลากไปทางขวา เดินให้ทันลูกศรเขียว', { ...G, help: 'on', cmd: 'new' }, 'rod')],
  controls: [{ type: 'seg', label: 'คำสั่ง', options: [['new', 'แผ่นใหม่'], ['auto', 'เดินให้ดู'], ['chip', 'เคาะสแลก']], run: (st, v) => { st.cmd = v; st.playing = true; } }, { type: 'seg', key: 'help', label: 'ตอนลากเอง', options: [['on', 'ช่วยคุมระยะอาร์ก'], ['off', 'คุมเองทั้งหมด']] }, { type: 'range', key: 'a', label: 'กระแส', min: 50, max: 200, step: 5, fmt: v => v + ' A' }, { type: 'seg', key: 'd', label: 'ขนาดลวด', options: [[2.6, '2.6 มม.'], [3.2, '3.2 มม.'], [4, '4.0 มม.']] }, { type: 'range', key: 'gap', label: 'ระยะอาร์ก', min: .5, max: 9, step: .5, fmt: v => nf(+v) + ' มม.' }, { type: 'range', key: 'v', label: 'ความเร็ว (ตอนเดินให้ดู)', min: 60, max: 320, step: 10, fmt: v => v + ' มม./นาที' }, { type: 'range', key: 'tilt', label: 'มุมเอียงลวด', min: -20, max: 50, step: 5, fmt: v => v < 0 ? `เอียงย้อน ${-v}°` : v + '°' }, { type: 'seg', key: 't', label: 'ความหนาแผ่น', options: [[3, '3 มม.'], [6, '6 มม.'], [10, '10 มม.']] }],
  readout: st => {
    const r = result(st), ran = r.n > 3, p = weld(st), z = ran ? r : p, bad = ran ? r.bad : p.bad.map(b => [b, 0]), [lo, hi] = RODS[st.d];
    return { big: ran ? [r.score + '%', `แนวที่ผ่าน เดินไป ${Math.round(r.part * 100)}%`] : [p.bad.length ? FAULT[p.bad[0]][0] : 'น่าจะดี', 'คาดจากค่าที่ตั้ง'], rows: [['กว้าง', nf(z.w) + ' มม.'], ['สูง', nf(z.h) + ' มม.'], ['ซึมลึก', nf(z.p) + ' มม.'], ['ความร้อนต่อระยะ', z.heat.toFixed(2) + ' kJ/มม.'], ['กระแสตัวอย่างของลวดนี้', `${lo}–${hi} A`]], note: st.msg && st.mode !== 'auto' ? `<b>${st.msg}</b>` : bad.length ? bad.slice(0, 3).map(([k, n]) => `<b>${FAULT[k][0]}</b>${n ? ` ${n}%` : ''} ${FAULT[k][1]}`).join('<br>') : 'กระแส ระยะ และความเร็วพอดีกัน', warn: bad.length > 0 };
  },
  quiz: [Q('แนวแคบ นูนสูง ซึมตื้น มักเกิดจาก', ['กระแสต่ำไป', 'กระแสสูงไป', 'เดินช้าไป', 'แผ่นบางไป'], 0, 'ความร้อนไม่พอให้เหล็กเหลวแผ่ออก'), Q('ลวด 3.2 มม. ควรรักษาระยะอาร์กราว', ['3 มม.', '0 มม.', '8 มม.', '12 มม.'], 0, 'ใกล้เคียงขนาดแกนลวด'), Q('หยุดหัวเชื่อมค้างที่เดิมบนแผ่นบาง จะเกิดอะไร', ['ความร้อนสะสมจนทะลุ', 'แนวบางลง', 'อาร์กดับเอง', 'ลวดยาวขึ้น'], 0, 'ความร้อนต่อระยะสูงขึ้นเรื่อย ๆ'), Q('เห็นขอบแนวเป็นร่องตลอดแนวและสะเก็ดมาก ควรปรับอะไรก่อน', ['ลดกระแส', 'เพิ่มกระแส', 'เดินเร็วขึ้น', 'ยกหัวให้สูงขึ้น'], 0, 'อาการของกระแสสูงเกิน'), Q('เดินแนว 150 มม. ที่ความเร็ว 150 มม./นาที ใช้เวลาจริงเท่าไร', ['1 นาที', '15 วินาที', '5 นาที', '10 นาที'], 0, '150 ÷ 150 = 1 นาที')]
};
