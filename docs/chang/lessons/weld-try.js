/* ลองเชื่อมเอง: ลากหัวเชื่อมไปตามแนว ผลของแต่ละช่องคิดจากเวลาที่หัวเชื่อมอยู่ในช่องนั้นและระยะอาร์กเฉลี่ย */
import { THREE, add, group, mat, box, cyl, ball, glow, clamp, mix, D } from '../kit.js';
import { swap, tile, step, Q, K } from './elec-kit.js';
import { weld, grade, FAULT, RODS, mid, arc, stick, strip, flank, cable, frameOf, clampOn, OXIDE, M } from './weld-kit.js';
import { JOB, low, pieces, fixture } from './weld-jobs-kit.js';

export const LEN = 150, N = 75, CELL = LEN / N, FAST = { hand: 4, hold: 6, auto: 8, many: 18 }, TOP = 200;   // ทุกแนวยาว 150 มม. แบ่ง 75 ช่อง; เวลาเร็วกว่าจริง
export const MOVE = { str: 'เดินตรง', zig: 'ซิกแซ็ก', moon: 'วงเดือน' };
const G = { j: 'butt', weave: 'str', a: 110, d: 3.2, t: 6, gap: 3, v: 150, tilt: 12 };
export const runs = st => JOB[st.j].n(st.t / 10);
/** เติมแนวเชื่อมจาก x0 ถึง x1 (มม.) ใช้เวลา sec วินาทีจริง */
export function lay(st, x0, x1, gap, sec) {
  const a = Math.min(x0, x1), b = Math.max(x0, x1), put = (i, s) => {
    if (i < 0 || i >= N) return; const c = st.cells[i] || (st.cells[i] = { s: 0, g: 0 }); c.s += s; c.g += gap * s; c.at = st.clock;
    let n = 0, q = 0; for (let j = Math.max(0, i - 4); j <= i; j++) if (st.cells[j]) { n++; q += st.cells[j].s; }   // ความเร็วเฉลี่ย 10 มม. ล่าสุด เท่าความยาวบ่อหลอม
    const r = c.r = weld({ ...st, gap: c.g / c.s, v: n * CELL / q * 60 });
    r.w = Math.min(r.w, 20); r.h = Math.min(r.h, r.w * .45);   // หยุดค้างนาน เหล็กเหลวไหลออก ไม่ตั้งเป็นครีบ
    if (st.weave !== 'str') { r.w *= 1.35; r.h *= .78; }   // ส่าย: เนื้อเท่าเดิมแผ่กว้างขึ้น
    if (st.dirty && r.lit && !r.bad.includes('slag')) r.bad.push('slag');   // เชื่อมทับโดยไม่เคาะสแลก
  };
  if (b - a < 1e-6) return put(Math.min(N - 1, Math.floor(a / CELL)), sec);
  for (let i = Math.floor(a / CELL); i <= Math.floor((b - 1e-9) / CELL); i++) put(i, sec * (Math.min(b, (i + 1) * CELL) - Math.max(a, i * CELL)) / (b - a));
}
const fresh = st => { st.cells = []; st.x = 0; st.hx = 0; st.slag = 0; st.arc = false; st.vel = 0; st.pace = 0; st.wait = 0; };
const wipe = st => { fresh(st); st.done = []; st.pass = 0; st.dirty = 0; };
const full = st => st.x > LEN * .88;   // เดินเกือบสุดถือว่าจบแนว
const next = st => { const d = st.slag; st.done.push(st.cells); st.pass++; fresh(st); st.dirty = d; };
/** ผลที่เดินไปแล้วทุกแนว ไม่นับช่องที่ยังเชื่อมค้างอยู่ */
export function result(st) {
  const now = st.arc ? Math.floor(st.x / CELL) : -9, C = [...st.done.flat(), ...st.cells.map((c, i) => c && Math.abs(i - now) > 1 ? c : null)].map(c => c?.r.lit ? c.r : null).filter(Boolean), n = C.length, avg = k => n ? C.reduce((s, r) => s + r[k], 0) / n : 0, bad = {};
  C.forEach(r => r.bad.forEach(b => bad[b] = (bad[b] || 0) + 1));
  return { n, part: n / N / runs(st), score: grade(C), w: avg('w'), h: avg('h'), p: avg('p'), heat: avg('heat'), bad: Object.entries(bad).filter(([b, k]) => b === 'hole' || k > n * .08).sort((a, b) => b[1] - a[1]).map(([k, m]) => [k, Math.max(1, Math.round(m / n * 100))]) };
}
const WORK = ['rod', 'holder', 'arc', 'plate', 'joint', 'bead', 'pace', 'table', 'ruler'], HOW = 'กดค้างที่ชิ้นงานเพื่อเชื่อม';
/** ปล่อยมือหรือเดินสุดแนว */
function stop(st, n) {
  if (st.mode !== 'hand') return;
  const lit = st.cells.filter(c => c?.r.lit).length / N, hold = st.help === 'hold', chip = hold ? 'กดที่ชิ้นงานอีกครั้งเพื่อเคาะสแลก' : 'แตะค้อนเพื่อเคาะสแลก';
  st.mode = 'idle'; st.arc = false; st.slag = lit ? 1 : 0;
  st.msg = !lit ? st.msg : !full(st) ? `พักไว้ที่ ${Math.round(st.x / LEN * 100)}% ${hold ? 'กดค้าง' : 'จับลาก'}ต่อได้เลย` : lit < .85 ? `แนวขาด เชื่อมติดแค่ ${Math.round(lit * 100)}% ของแนวนี้ อาร์กดับหรือลวดติดกลางทาง` : st.pass < n - 1 ? `แนวที่ ${st.pass + 1} จาก ${n} เสร็จแล้ว ${chip}` : `เดินครบทุกแนวแล้ว ${chip}`;
}
export function tick(st, dt) {
  const key = st.j + st.t; if (key !== st.key) { st.key = key; if (st.cmd !== 'auto') { wipe(st); st.mode = 'idle'; st.msg = `${JOB[st.j].name}: ${HOW} หรือกดดูตัวอย่าง`; } }
  if (st.cmd === 'auto') { wipe(st); st.mode = 'auto'; st.msg = ''; } else if (st.cmd === 'new') { wipe(st); st.mode = 'idle'; st.msg = HOW; } else if (st.cmd === 'chip' && st.slag) { st.slag = 0; st.chip = st.clock; st.msg = full(st) && st.pass < runs(st) - 1 ? `แนวที่ ${st.pass + 1} สะอาดแล้ว เชื่อมต่อแนวที่ ${st.pass + 2} ได้เลย` : 'เห็นแนวเชื่อมจริงแล้ว'; }
  st.cmd = '';
  if (!st.playing) return;
  st.clock += dt;
  if (st.mode === 'auto') {
    const n = runs(st), last = st.pass >= n - 1;
    if (st.x >= LEN) { st.arc = false; if (!st.wait) st.slag = 1; st.wait += dt; if (st.slag && st.wait > (last ? 1.3 : .7)) { st.slag = 0; st.chip = st.clock; } if (st.wait > (last ? 1.4 : 1.5)) last ? st.mode = 'idle' : next(st); return; }
    const r = weld(st); st.vel = st.v; st.hg = st.gap; st.arc = r.lit;
    if (!r.lit) { st.mode = 'idle'; st.msg = FAULT[r.bad[0]].join(' · '); return; }
    const x = Math.min(LEN, st.x + st.v / 60 * (n > 1 ? FAST.many : FAST.auto) * dt); lay(st, st.x, x, st.gap, (x - st.x) / st.v * 60); st.x = x;
  } else if (st.mode === 'hand') {
    // hold: เดินเองตามความเร็วที่ตั้ง, on: ตามนิ้วแต่ไม่เร็วเกิน TOP มม./นาที, off: ตามนิ้วทุกอย่าง
    const hold = st.help === 'hold', fast = hold ? FAST.hold : FAST.hand, g = st.help === 'off' ? st.hg : st.gap, q = st.a / mid(st.d), most = TOP / 60 * fast * dt, d = hold ? st.arc ? st.v / 60 * fast * dt : 0 : ((st.help === 'on' && st.hx > LEN * .92 ? LEN : st.hx) - st.x) * (1 - Math.exp(-dt * 14)), x = clamp(st.x + (st.help === 'on' ? clamp(d, -most, most) : d), 0, LEN); st.hg = g;
    st.vel = mix(st.vel, Math.abs(x - st.x) / dt * 60 / fast, 1 - Math.exp(-dt * 5));
    if (g < .8 || q < .6 && g < 2) { if (st.arc || !st.msg) st.msg = 'ลวดติดชิ้นงาน ยกขึ้นอีกนิด'; st.arc = false; }
    else if (g > 2.6 * st.d) { if (st.arc) st.msg = 'อาร์กดับ กดหัวลงใกล้ชิ้นงาน'; st.arc = false; }
    else if (!st.arc && g < 1.6 * st.d) { st.arc = true; st.msg = ''; }
    if (st.arc) { lay(st, st.x, x, g, dt * fast); st.pace = Math.min(LEN, st.pace + 150 / 60 * FAST.hand * dt); }
    st.x = x; if (st.help !== 'off' && x > LEN - .5) stop(st, runs(st));
  }
}
/** สภาพตัวอย่าง: เชื่อมมาแล้ว pass แนว แนวล่าสุดเดินถึง x มม. */
const demo = (o, pass, x) => { const st = { ...o, done: [], pass: 0, dirty: 0, clock: 0, cells: [] }; for (let k = 0; k <= pass; k++) { if (k) next(st); for (let i = 0; i < (k < pass ? LEN : x); i++) { st.clock += .05; lay(st, i, i + 1, st.gap, 60 / st.v); } } return { ...st, x }; };
const V3 = (...a) => new THREE.Vector3(...a), rand = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };

function build(root, st) {
  const S = group(root), pin = {}, basis = new THREE.Matrix4(), q0 = new THREE.Quaternion(), quat = (x, y, z) => q0.setFromRotationMatrix(basis.makeBasis(x, y, z));
  for (const id of ['plate', 'joint', 'bead']) pin[id] = group(S, { part: id });
  fixture(root, -1.25); const earth = clampOn(S, { k: .8 });
  const ruler = group(S, { part: 'ruler' }), X = mm => mm / 10 - LEN / 20, yellow = mat(0xf0c64a, 'plastic'); add(ruler, box(LEN / 10, .1, .8, .02), yellow, { at: [0, .06, 2.7] });
  for (let i = 0; i <= 15; i++) { add(ruler, box(.03, .02, i % 5 ? .25 : .45, .004), mat(0x1b2233), { at: [X(i * 10) + (i ? i === 15 ? -.03 : 0 : .03), .115, 2.45], hull: false, shadow: false }); if (i % 5 === 0) tile(ruler, { at: [clamp(X(i * 10), -7.05, 7), .1, 2.88], w: .8, h: .36, d: .02, lie: 1, color: 0xf0c64a, text: String(i * 10), size: .32, part: 'ruler' }); }
  const beadM = M.bead(), slagM = M.slag(), clean = [[0, 0xb9c1ca, 1], [.8, 0xb1bac4, .95], [1, 0x9aa5b1, 0]];
  // แผ่นกับแนวเชื่อมของแต่ละงาน สร้างเมื่อเลือกครั้งแรก
  const job = swap(S, (g, key) => {
    const [j, t] = key.split('|'), T = t / 10, J = JOB[j], W = group(g), fix = group(g), info = pieces(W, fix, j, T), n = J.n(T), P = Array.from({ length: n }, (_, k) => J.path(k, T)), side = { toe: J.toe(T), dir: J.dir };
    if (!J.low) for (const x of [-5.4, 5.4]) add(fix, box(1, .5, j === 'lap' ? 8.4 : 6.4), mat(0x3a4250, 'powder'), { at: [x, -T - .25, j === 'lap' ? -.4 : 0], part: 'table' });
    for (const k of j === 'surf' ? [2] : J.turn ? [0, 1] : [0]) { const f = flank(W, P[k], { ...side, bands: clean, lift: .004 }); f.o.renderOrder = 1; f.o.receiveShadow = true; f.set(() => [0, j === 'surf' ? 2.7 : 1.5, 1]); }
    if (!J.turn) { const c = strip(W, LEN / 10, { path: P[0], n: 150, m: mat(j === 'wave' ? 0xf7f3e6 : 0x20252d, 'plastic', { transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), part: 'joint' }); c.g.traverse(o => o.renderOrder = 2); /* วาดทับแถบผิวขัด */ c.set(() => j === 'bead' || j === 'surf' ? [0, 0] : [j === 'wave' ? .09 : .08, .012]); c.g.visible = !['bead', 'surf', 'vee', 'corner'].includes(j); }
    const R = P.map((p, k) => { const o = strip(W, LEN / 10, { path: p, n: 600 }), f = flank(W, J.stack ? P[0] : p, { ...side, bands: OXIDE, lift: .01 }); f.o.renderOrder = 2; f.o.receiveShadow = true; return { ...o, f, at: Array.from({ length: N }, (_, i) => frameOf(p((i + .5) / N))) }; });
    return { J, T, W, n, P, R, info, seen: [] };
  });
  const rod = stick(S, { d: .32, len: 5.4, k: 1, holder: 'holder', tail: null }), lead = cable(root), A = arc(S, { k: .8, reach: 16 });
  const pool = add(S, ball(.5, 20), new THREE.MeshStandardMaterial({ color: 0xffb45a, emissive: 0xff7a18, emissiveIntensity: 1.7, roughness: .12, metalness: .3 }), { hull: false, shadow: false }); pool.raycast = () => {};
  const puff = Array.from({ length: 9 }, () => { const s = glow(0x8f979f); s.material.opacity = 0; root.add(s); return s; });
  const guide = group(S, { part: 'pace' }), gm = new THREE.MeshBasicMaterial({ color: 0x18a058, toneMapped: false }); add(guide, cyl(.2, .5, .01), gm, { at: [0, .1, 1.2], rot: [-Math.PI / 2, 0, 0], hull: false }); add(guide, box(.09, .02, 1), gm, { at: [0, .05, 1.8], hull: false });
  // รอยบนแนว: รูพรุน สะเก็ด กัดขอบ ทะลุ เศษสแลก; รายการ = [ตำแหน่ง, ขนาด, ทิศ]
  const o3 = new THREE.Object3D(), marks = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.raycast = () => {}; o.userData.fx = true; S.add(o); return { o, set(L) { o.count = Math.min(n, L.length); for (let i = 0; i < o.count; i++) { const [p, s, q] = L[i]; o3.position.copy(p); o3.scale.set(...s); q ? o3.quaternion.copy(q) : o3.quaternion.identity(); o3.updateMatrix(); o.setMatrixAt(i, o3.matrix); } o.instanceMatrix.needsUpdate = true; } }; };
  const black = mat(0x15130f), pore = marks(ball(.075, 10), black, N * 6), spat = marks(ball(.09, 10), mat(0x6b6560, 'steel'), N * 8), cut = marks(box(.22, .02, .1, .008), mat(0x2a2623), N * 8), hole = marks(cyl(.3, .03), black, N), chips = marks(box(.34, .05, .24, .01), slagM, 60);
  let t = 0, cold = 9, seen = '', ang = null, from = null, B = null, puffs = 0;
  const cells = k => k < st.done.length ? st.done[k] : k === st.pass ? st.cells : [];
  const profile = (k, slag) => { const c = cells(k), at = i => { const r = c[clamp(i, 0, N - 1)]?.r; return r?.lit ? [r.w, r.h] : [0, 0]; }; return u => { const f = u * N - .5, i = Math.floor(f), q = f - i, [w0, h0] = at(i), [w1, h1] = at(i + 1), w = mix(w0, w1, q) / 10, h = mix(h0, h1, q) / 10, s = B.J.sec(k, w, h, B.T); return w < .01 ? [0, 0, s[2]] : slag ? [s[0] * 1.06, s[1] * 1.1 + .05, s[2]] : s; }; };
  const spot = (F, b, n) => F.p.clone().addScaledVector(F.b, b).addScaledVector(F.n, n);
  const draw = all => {
    B.R.forEach((r, k) => {
      const c = cells(k), last = c.reduce((m, o) => Math.max(m, o?.at ?? -99), -99); if (!all && k !== st.pass && st.clock - last > 5) return;
      const slag = k === st.pass && st.slag, f = profile(k, slag); r.g.visible = r.f.o.visible = c.length > 0; r.body.material = slag ? slagM : beadM; if (!c.length) return;
      r.set(f, u => { const o = c[clamp(Math.floor(u * N), 0, N - 1)]; return o ? Math.exp(-(st.clock - o.at) * 1.05) * 1.05 - .04 : 0; }, st.weave);
      const g = B.J.grow || 0; r.f.set(u => { const x = u * N - .5, i = Math.floor(x), o = c[clamp(i, 0, N - 1)], e = c[clamp(i + 1, 0, N - 1)], a = mix(o?.r.lit ? 1 : 0, e?.r.lit ? 1 : 0, x - i), w = f(u)[0]; return [B.J.stack && k ? 1.02 : w * g, .4 + clamp(o?.r.heat || 0, 0, 2) * .36, a]; });
    });
    const po = [], sp = [], un = [], ho = [];
    B.R.forEach((r, k) => { if (k === st.pass && st.slag) return; const f = profile(k); cells(k).forEach((o, i) => {
      if (!o?.r.lit || !o.r.bad.length) return; const F = r.at[i], [w, h, base = 0] = f((i + .5) / N), W = w / 2, x = rand(i, 1) - .5, top = v => base + h * (1 - v * v), Q = quat(F.t, F.n, F.b).clone();
      for (const b of o.r.bad) {
        if (b === 'pore' && i % 2) po.push([spot(F, x * W, top(x) - .01), [.9 + x * .8, .6, .9 + x * .8], Q], [spot(F, -x * W * 1.1, top(x * 1.1) - .01), [.7, .5, .7], Q]);
        if (b === 'slag' && i % 5 === 2) po.push([spot(F, x * W * 1.2, top(x * 1.2) - .01), [2.6, .5, .9], Q]);
        if (b === 'spat') for (const s of [0, 1]) { const [db, dn] = B.J.dir[s], l = .15 + rand(i, s + 3) ** 2 * 1.8, z = .35 + rand(i, s + 6) * .7; sp.push([spot(F, (s ? W : -W) + db * l, base + dn * l + .02), [z, z, z]]); }
        if (b === 'under') for (const s of [-1, 1]) un.push([spot(F, s * (W + .02), base + .012), [1, 1, 1], Q]);
        if (b === 'hole' && i % 3 === 0) ho.push([spot(F, x * .2, base + h + .015), [1, 1, .8], Q]);
      }
    }); });
    pore.set(po); spat.set(sp); cut.set(un); hole.set(ho);
  };
  const ends = () => full(st) && !st.slag && !st.arc && st.mode !== 'hand' && st.pass < B.n - 1;   // แนวนี้เสร็จและสะอาด รอแนวถัดไป
  /** กรอบของหัวเชื่อมในพิกัด S; งานที่หมุนได้จุดเชื่อมอยู่หน้าเดิมเสมอ */
  const here = (k, u) => frameOf(B.J.path(B.J.turn ? 0 : k, B.T)(clamp(u)));
  const flat = v => v.clone().applyQuaternion(S.quaternion), through = V3();
  const pick = () => { B = job(`${st.j}|${st.t}`); return B; };
  pick();
  return {
    settled: () => `${st.j}${st.t}${st.pass}${st.mode}${Math.round(st.x / 25)}`,
    pick: id => st.slag && (id === 'tools' || st.help === 'hold' && full(st) && WORK.includes(id)) ? { cmd: 'chip', playing: true } : null,   // แตะค้อน หรือแตะชิ้นงานเมื่อสุดแนว = เคาะสแลก
    drag: { grab: 24, through, hold: () => st.help === 'hold', quick: id => WORK.indexOf(id) < 3, can: id => WORK.includes(id),   // จับตรงไหนของงานก็ได้
      start() {
        if (st.mode === 'auto') wipe(st); else if (full(st)) { if (st.slag && st.help === 'hold') { st.cmd = 'chip'; st.playing = true; return false; } st.pass < B.n - 1 ? next(st) : wipe(st); }
        st.slag = 0;   // หยุดกลางแนวแล้วจับใหม่ = เชื่อมต่อจากเดิม
        st.mode = 'hand'; st.playing = true; st.msg = st.dirty ? 'ยังไม่ได้เคาะสแลก สแลกจะฝังอยู่ใต้แนวนี้' : ''; from = null; st.hx = st.x; st.pace = st.x; S.localToWorld(through.copy(here(st.pass, st.x / LEN).p)); return true;
      },
      // แยกการลากเป็นระยะตามแนวกับความสูง โดยเทียบทิศทั้งสองบนระนาบที่กล้องเห็น
      move(p, eye) {
        if (st.help === 'hold') return; from ??= { p: p.clone(), x: st.x }; const k = S.scale.x, side = v => v.addScaledVector(eye, -v.dot(eye)), a = side(flat(V3(1, 0, 0))), b = side(V3(0, 1, 0)), d = p.clone().sub(from.p), aa = a.dot(a), bb = b.dot(b), ab = a.dot(b), z = Math.max(aa * bb - ab * ab, .02);
        st.hx = clamp(from.x + (d.dot(a) * bb - d.dot(b) * ab) / z / k / (B.J.span || LEN / 10) * LEN, 0, LEN);
        if (st.help !== 'on') { const m = side(flat(here(st.pass, st.hx / LEN).p.sub(here(st.pass, from.x / LEN).p)).multiplyScalar(k)); st.hg = clamp(3 + d.sub(m).dot(b) / Math.max(bb, .1) * 7, 0, 12); }
      },
      end() { stop(st, B.n); }
    },
    update(dt) {
      t += st.playing ? dt : 0; const old = B; pick(); const { J, T, W, info } = B, Y = low(st.j, T);
      if (old !== B || ang === null) { S.scale.setScalar(J.k || 1); S.rotation.y = J.yaw || 0; S.position.y = -1.25 - Y * S.scale.x; pin.plate.position.set(...info.plate); earth.position.set(...info.earth); ruler.visible = info.ruler; ang = null; S.updateMatrixWorld(); }
      const wait = ends(), k = Math.min(B.n - 1, st.pass + (wait ? 1 : 0)), u = wait ? 0 : st.x / LEN, F = here(k, u), goal = J.turn ? k * Math.PI : 0; ang = ang === null ? goal : ang + (goal - ang) * (1 - Math.exp(-dt * 7)); W.rotation.set(0, J.turn === 'y' ? ang : 0, J.turn === 'z' ? ang : 0);
      const busy = st.arc || st.mode !== 'idle'; cold = busy ? 0 : cold + dt; const key = [st.j, st.t, st.pass, st.slag, st.cells.length, st.done.length, st.weave].join(); if (key !== seen) draw(true); else if (busy && st.playing || cold < 5) draw(false); seen = key;
      for (const m of [pore, spat, cut, hole, chips]) m.o.rotation.copy(W.rotation);
      const f0 = here(k, .86), f1 = here(k, .16); pin.joint.position.copy(f0.p); pin.bead.position.copy(f1.p).addScaledVector(f1.n, J.dir[1][1] > .5 ? .45 : .12);
      // หัวเชื่อม: ชี้ตามแนวตั้งฉากของรอยต่อ เอียงตามทิศเดิน ส่ายซ้ายขวาเมื่อเลือกท่าส่าย
      const [w, h, base = 0] = profile(k)(u), s = J.sec(k, .99, .2, T), sway = st.weave !== 'str' && st.arc ? Math.sin(st.x * (st.weave === 'zig' ? 1.9 : 1.5)) * s[0] * .26 : 0, z = (w ? base : s[2] || 0) + (h || 0) * .5, g = (st.mode === 'idle' && !st.arc ? 8 : st.hg) / 10, foot = spot(F, sway, z), c = Math.cos(st.tilt * D), q = Math.sin(st.tilt * D), up = F.n.clone().add(V3(0, J.lift || 0, 0)).normalize().multiplyScalar(c).addScaledVector(F.t, q).normalize(), ref = J.turn === 'z' ? V3(.35, 0, -1) : V3(1, 0, 0), sx = ref.addScaledVector(up, -ref.dot(up)).normalize();
      rod.g.position.copy(foot).addScaledVector(F.n, g); rod.g.quaternion.copy(quat(sx, up, V3().crossVectors(sx, up))); rod.set(5.6 - u * 2.4); rod.R.scale.set(st.d / 3.2, 1, st.d / 3.2); rod.tip.visible = st.arc;
      rod.g.updateWorldMatrix(true, true); const e0 = rod.H.localToWorld(V3(3.4, 0, 0)), e1 = rod.H.localToWorld(V3(4.7, 0, 0)); lead([e0, e1, V3(mix(e1.x, 6.4, .45), Math.max(J.over ?? -.2, mix(e1.y, -1, .45)), mix(e1.z, -5.6, .5) - .6), V3(6.2, -.98, -5.7), V3(6.2, -1.2, -6.95), V3(6.2, -4, -7.2)]);
      const Q = quat(F.t, F.n, F.b); A.g.position.copy(foot); A.g.quaternion.copy(Q); A.set(t, st.arc ? .55 + st.a / 260 : 0, g, clamp((st.a / mid(st.d) - .6) * .7 + st.hg / st.d * .2));
      pool.visible = st.arc; pool.quaternion.copy(Q); pool.position.copy(foot).addScaledVector(F.t, -.16); pool.scale.set(1.15, .16 + .02 * Math.sin(t * 19), Math.max(.4, (w || s[0]) * .82));
      // ควันลอยช้า ๆ จากจุดอาร์ก
      puffs = mix(puffs, st.arc ? 1 : 0, 1 - Math.exp(-dt * 3)); const src = S.localToWorld(foot.clone()); puff.forEach((o, i) => { const e = (t * .22 + i / puff.length) % 1; o.position.set(src.x - .5 + Math.sin(i * 2.4 + e * 3) * (.2 + e), src.y + .6 + e * 4.4, src.z - .6 + Math.cos(i * 1.7) * .4 * e); o.scale.setScalar(.8 + e * 2.6); o.material.opacity = puffs * .2 * Math.sin(Math.PI * e); });
      // เศษสแลกกระเด็นหลังเคาะ
      const e = st.clock - (st.chip ?? -9); chips.set(e >= 0 && e < .9 && cells(st.pass).length ? Array.from({ length: 60 }, (_, i) => { const r = B.R[Math.min(st.pass, B.n - 1)].at[Math.floor(i / 60 * N)], v = rand(i, 2) - .5; o3.rotation.set(e * 9 * v, i, e * 7); return [spot(r, v * 3.4 * e, .25 + e * (3.4 + v * 2) - e * e * 5.2), Array(3).fill(1 - e), o3.quaternion.clone()]; }) : []);
      guide.visible = st.help === 'on' && st.mode === 'hand'; if (guide.visible) { const G0 = here(k, st.pace / LEN), [db, dn] = J.dir[1], zz = V3().addScaledVector(G0.b, db).addScaledVector(G0.n, dn), yy = V3().crossVectors(zz, G0.t); guide.position.copy(G0.p); guide.quaternion.copy(quat(G0.t, yy, zz)); }
    }
  };
}
const auto = o => ({ ...G, ...o, cmd: 'auto' }), nf = v => v.toFixed(1);
export default {
  id: 'try', title: 'ลองเชื่อมเอง', en: 'Weld it yourself', hint: 'กดค้างที่ชิ้นงานเพื่อเชื่อม',
  view: { from: [1.2, 13, 14.5], at: [.6, 1.1, .3], size: [18.6, 11], turn: 70 }, build, tick, live_: {},
  state: { ...demo({ ...G, j: 'surf' }, 3, 96), key: 'surf6', chip: -9, hx: 0, hg: 3, help: 'hold', mode: 'auto', arc: true, slag: 0, vel: 150, pace: 0, wait: 0, cmd: '', msg: '' },
  live: st => { const r = result(st); return st.arc ? `<b>${Math.round(st.vel / 5) * 5} มม./นาที</b><span>ระยะอาร์ก ${nf(st.hg)} มม.</span>` : st.mode === 'hand' && st.msg ? `<b>ไม่มีอาร์ก</b><span>${st.hg < 2 ? 'ยกลวดขึ้นอีกนิด' : 'กดหัวลงใกล้ชิ้นงาน'}</span>` : st.slag ? full(st) ? `<b>สแลกคลุมอยู่</b><span>${st.help === 'hold' ? 'กดชิ้นงานเพื่อเคาะ' : 'แตะค้อนเพื่อเคาะ'}</span>` : `<b>พักที่ ${Math.round(st.x / LEN * 100)}%</b><span>${st.help === 'hold' ? 'กดค้าง' : 'ลาก'}ต่อได้เลย</span>` : full(st) && st.pass < runs(st) - 1 && r.part * runs(st) > (st.pass + 1) * .85 ? `<b>เสร็จ ${st.pass + 1} จาก ${runs(st)} แนว</b><span>${st.help === 'hold' ? 'กดค้าง' : 'ลาก'}ทำแนวต่อไป</span>`: r.n ? `<b>${r.part < .85 ? 'ยังไม่ครบ' : `ผ่าน ${r.score}%`}</b><span>${r.bad[0] ? FAULT[r.bad[0][0]][0] : r.part < .85 ? `เชื่อมแล้ว ${Math.round(r.part * 100)}% ของงาน` : 'แนวสม่ำเสมอ'}</span>` : `<b>พร้อมเชื่อม</b><span>${st.help === 'hold' ? 'กดค้างที่ชิ้นงาน' : 'ลากไปทางขวา'}</span>`; },
  parts: [K('rod', 'ลวดเชื่อม', 'Electrode', 'ละลายเป็นเนื้อเชื่อม จึงสั้นลงเรื่อย ๆ'), K('holder', 'คีมจับลวด', 'Electrode holder', 'ฉนวนที่ด้ามกันไฟดูด ห้ามใช้ถ้าแตก', { at: [1.6, 0, 0] }), K('arc', 'อาร์ก', 'Arc', 'ระยะจากปลายลวดถึงชิ้นงาน คุมให้ใกล้เคียงขนาดลวด'), K('bead', 'แนวเชื่อม', 'Weld bead', 'แดงแล้วค่อยเย็นลง ขอบมีสีฟ้า ม่วง และทองจากความร้อน'), K('plate', 'ชิ้นงาน', 'Workpiece', 'แผ่นหรือท่อเหล็ก ขัดผิวข้างแนวให้เงาก่อนเชื่อม'), K('joint', 'รอยต่อ', 'Joint line', 'แนวที่ต้องเดินหัวเชื่อมตาม'), K('ruler', 'ไม้บรรทัด', 'Ruler', 'แนวยาว 150 มม.', { at: [3, .1, 2.7] }), K('earth', 'คีมสายดิน', 'Work clamp', 'หนีบแน่นก่อนเริ่มทุกครั้ง'), K('tools', 'ค้อนและแปรงลวด', 'Chipping hammer, wire brush', 'แตะเพื่อเคาะสแลก ต้องทำทุกแนวก่อนเชื่อมทับ', { at: [2.4, .5, .6] })],
  overview: `<p class="lead">กดค้างที่ชิ้นงาน หัวเชื่อมจะเดินให้เอง ปล่อยมือเมื่อไรก็หยุด กดใหม่แล้วเชื่อมต่อจากจุดเดิม</p>
  <h3>วิธีเล่น</h3><ol><li>ไปแท็บ <b>ปรับค่า</b> ตั้งกระแสให้พอดีกับขนาดลวด</li><li>เลือก <b>ชิ้นงานและรอยต่อ</b> แล้วกดค้างที่ชิ้นงานจนสุดแนว</li><li>กดที่ชิ้นงานอีกครั้งเพื่อเคาะสแลก แล้วดูแนวกับคะแนน งานหลายแนวให้กดค้างต่อเป็นแนวถัดไป</li></ol>
  <h3>วิธีบังคับ 3 ระดับ</h3><table><tr><th>ระดับ</th><th>คุณทำ</th><th>เครื่องช่วย</th></tr><tr><td><b>กดค้าง</b></td><td>กดค้างและปล่อย</td><td>เดินตามความเร็วที่ตั้ง รักษาระยะอาร์ก</td></tr><tr><td><b>ลากเดินเอง</b></td><td>ลากไปทางขวาตามลูกศรสีเขียว</td><td>รักษาระยะอาร์ก ไม่ให้เดินเร็วเกิน ${TOP} มม./นาที</td></tr><tr><td><b>คุมเองทั้งหมด</b></td><td>ลากไปทางขวา และขยับขึ้นลงเพื่อคุมระยะอาร์ก</td><td>ไม่ช่วย</td></tr></table>
  <h3>ชิ้นงาน ${Object.keys(JOB).length} แบบ</h3><table><tr><th>แบบ</th><th>จำนวนแนว (6 มม.)</th><th>จุดสำคัญ</th></tr>${Object.values(JOB).map(o => `<tr><td><b>${o.name}</b></td><td>${o.n(.6)}</td><td>${o.say}</td></tr>`).join('')}</table>
  <h3>สี่ค่าที่ต้องคุม</h3><table><tr><th>ค่า</th><th>น้อยไป</th><th>มากไป</th></tr><tr><td>กระแส</td><td>แนวนูนแคบ ซึมตื้น</td><td>กัดขอบ สะเก็ด ทะลุ</td></tr><tr><td>ความเร็ว</td><td>แนวกองและเกย</td><td>แนวบาง ซึมตื้น</td></tr><tr><td>ระยะอาร์ก</td><td>ลวดติด</td><td>รูพรุน สะเก็ด</td></tr><tr><td>มุมเอียง</td><td>สแลกไหลนำหน้า</td><td>ซึมตื้น</td></tr></table>
  <h3>กระแสตัวอย่างของลวด E6013</h3><table><tr><th>ลวด</th><th>กระแส</th></tr>${Object.entries(RODS).sort((a, b) => a[0] - b[0]).map(([d, [a, b]]) => `<tr><td>${d} มม.</td><td>${a}–${b} A</td></tr>`).join('')}</table>
  <p class="note">แบบจำลองนี้ย่อให้เห็นแนวโน้ม เวลาเร็วกว่าจริง 4 เท่าตอนลากเอง 6 เท่าตอนกดค้าง และ 8 เท่าตอนดูตัวอย่าง (18 เท่าเมื่อมีหลายแนว) ใช้เตรียมตัวก่อนฝึกกับเครื่องจริงเท่านั้น ค่ากระแสจริงดูข้างกล่องลวดและถามครูช่างเชื่อม</p>`,
  steps: [step('แนวที่ดี', 'ลวด 3.2 มม. กระแส 110 A ห่าง 3 มม. เดิน 150 มม./นาที แนวเรียบสม่ำเสมอ', auto({}), 'bead'), step('กระแสต่ำไป', '80 A เหล็กละลายไม่พอ แนวแคบนูน ซึมตื้น', auto({ a: 80 }), 'bead'), step('กระแสสูงไป', '155 A ขอบแนวถูกกัดเป็นร่อง สะเก็ดเต็มแผ่น', auto({ a: 155 }), 'plate'), step('เดินเร็วไป', '300 มม./นาที แนวบางและซึมไม่ถึง', auto({ v: 300 }), 'bead'), step('เดินช้าไป', '75 มม./นาที เนื้อเชื่อมกองนูนและเกยขอบ', auto({ v: 75 }), 'bead'), step('อาร์กยาวไป', 'ห่าง 6 มม. แก๊สคลุมไม่ทัน เกิดรูพรุน', auto({ gap: 6 }), 'arc'), step('ตาคุณแล้ว', 'กดค้างที่ชิ้นงานจนสุดแนว แล้วกดอีกครั้งเพื่อเคาะสแลก', { ...G, help: 'hold', cmd: 'new' }, 'rod'), step('เชื่อมพอกห้าแนว', 'วางแนวชิดกัน ทับแนวเดิมหนึ่งในสาม ผิวจะเรียบเสมอกัน', auto({ j: 'surf' }), 'bead'), step('ร่องวีสามชั้น', 'ราก เติม แล้วปิดหน้า เคาะสแลกทุกชั้น', auto({ j: 'vee' }), 'joint'), step('ต่อตัวทีสามแนว', 'แนวแรกเข้ามุม แนวสองวางล่าง แนวสามวางบน', auto({ j: 'tee' }), 'bead'), step('ท่อกับแผ่น', 'เดินรอบโคนท่อครึ่งวง หมุนงาน แล้วเก็บอีกครึ่ง', auto({ j: 'flange' }), 'bead'), step('ท่อชนท่อ', 'ให้ลวดชี้เข้าหาแกนท่อเสมอ มุมมือจึงต้องเปลี่ยนตามความโค้ง', auto({ j: 'pipe' }), 'rod'), step('ส่ายลวด', 'ส่ายซ้ายขวาให้แนวกว้างขึ้น หยุดสั้น ๆ ที่ขอบ', auto({ j: 'wave', weave: 'zig' }), 'bead')],
  controls: [{ type: 'seg', key: 'j', label: 'ชิ้นงานและรอยต่อ', options: Object.entries(JOB).map(([k, o]) => [k, o.name]) }, { type: 'seg', label: 'คำสั่ง', options: [['new', 'ชิ้นใหม่'], ['auto', 'ดูตัวอย่าง'], ['chip', 'เคาะสแลก']], run: (st, v) => { st.cmd = v; st.playing = true; } }, { type: 'seg', key: 'help', label: 'วิธีบังคับหัวเชื่อม', options: [['hold', 'กดค้าง (ง่าย)'], ['on', 'ลากเดินเอง'], ['off', 'คุมเองทั้งหมด']] }, { type: 'seg', key: 'weave', label: 'ท่าเดินลวด', options: Object.entries(MOVE) }, { type: 'range', key: 'a', label: 'กระแส', min: 50, max: 200, step: 5, fmt: v => v + ' A' }, { type: 'seg', key: 'd', label: 'ขนาดลวด', options: [[2.6, '2.6 มม.'], [3.2, '3.2 มม.'], [4, '4.0 มม.']] }, { type: 'range', key: 'gap', label: 'ระยะอาร์ก', min: .5, max: 9, step: .5, fmt: v => nf(+v) + ' มม.' }, { type: 'range', key: 'v', label: 'ความเร็วเดิน (กดค้างและดูตัวอย่าง)', min: 60, max: 320, step: 10, fmt: v => v + ' มม./นาที' }, { type: 'range', key: 'tilt', label: 'มุมเอียงลวด', min: -20, max: 50, step: 5, fmt: v => v < 0 ? `เอียงกลับทาง ${-v}°` : v + '°' }, { type: 'seg', key: 't', label: 'ความหนาแผ่น', options: [[3, '3 มม.'], [6, '6 มม.'], [10, '10 มม.']] }],
  readout: st => {
    const r = result(st), ran = r.n > 3, p = weld(st), z = ran ? r : p, bad = ran ? r.bad : p.bad.map(b => [b, 0]), [lo, hi] = RODS[st.d];
    return { big: ran ? [r.score + '%', `แนวที่ผ่าน เดินไป ${Math.round(r.part * 100)}%`] : [p.bad.length ? FAULT[p.bad[0]][0] : 'น่าจะดี', 'คาดจากค่าที่ตั้ง'], rows: [['แนวที่', `${Math.min(st.pass + 1, runs(st))} จาก ${runs(st)}`], ['กว้าง', nf(z.w) + ' มม.'], ['สูง', nf(z.h) + ' มม.'], ['ซึมลึก', nf(z.p) + ' มม.'], ['ความร้อนต่อระยะ', z.heat.toFixed(2) + ' kJ/มม.'], ['กระแสตัวอย่างของลวดนี้', `${lo}–${hi} A`]], note: st.msg && st.mode !== 'auto' ? `<b>${st.msg}</b>` : bad.length ? bad.slice(0, 3).map(([k, n]) => `<b>${FAULT[k][0]}</b>${n ? ` ${n}%` : ''} ${FAULT[k][1]}`).join('<br>') : `<b>${JOB[st.j].name}</b> ${JOB[st.j].say}`, warn: bad.length > 0 };
  },
  quiz: [Q('แนวแคบ นูนสูง ซึมตื้น มักเกิดจาก', ['กระแสต่ำไป', 'กระแสสูงไป', 'เดินช้าไป', 'แผ่นบางไป'], 0, 'ความร้อนไม่พอให้เหล็กเหลวแผ่ออก'), Q('ลวด 3.2 มม. ควรรักษาระยะอาร์กราว', ['3 มม.', '0 มม.', '8 มม.', '12 มม.'], 0, 'ใกล้เคียงขนาดแกนลวด'), Q('หยุดหัวเชื่อมค้างที่เดิมบนแผ่นบาง จะเกิดอะไร', ['ความร้อนสะสมจนทะลุ', 'แนวบางลง', 'อาร์กดับเอง', 'ลวดยาวขึ้น'], 0, 'ความร้อนต่อระยะสูงขึ้นเรื่อย ๆ'), Q('เห็นขอบแนวเป็นร่องตลอดแนวและสะเก็ดมาก ควรปรับอะไรก่อน', ['ลดกระแส', 'เพิ่มกระแส', 'เดินเร็วขึ้น', 'ยกหัวให้สูงขึ้น'], 0, 'อาการของกระแสสูงเกิน'), Q('เดินแนว 150 มม. ที่ความเร็ว 150 มม./นาที ใช้เวลาจริงเท่าไร', ['1 นาที', '15 วินาที', '5 นาที', '10 นาที'], 0, '150 ÷ 150 = 1 นาที')]
};
