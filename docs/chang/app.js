import { THREE, res, studio, paint, setAccent, highlight, partOf, pinOf, clamp, mix } from './kit.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { TRADES, ready, store, finder } from './curriculum.js';
import { lesson } from './lesson.js';
import TAPS from './lessons/elec-taps-kit.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), load = $('#load'), trade = document.body.dataset.trade;
const icon = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', turn: 'M20 11a8 8 0 1 0-2.300 5.700M20 4v7h-7', home: 'M4 11l8-7 8 7M6 10v10h12V10', tag: 'M3 12V4h8l10 10-8 8zM7.500 8.500h.01', dots: 'M5 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0', notag: 'M3 12V4h8l10 10-8 8zM7.500 8.500h.01M21 3L3 21',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', exit: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  pause: 'M8 5v14M16 5v14', play: 'M7 4l13 8-13 8z', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6', ok: 'M4 12.500l5 5L20 6.500', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'
};
const BASE = [['overview', 'ภาพรวม'], ['parts', 'ชิ้นส่วน'], ['steps', 'ขั้นตอน'], ['controls', 'ปรับค่า'], ['quiz', 'ทดสอบ']], CODED = [...BASE.slice(0, 4), ['code', 'โค้ด'], BASE[4]], GAMED = [...BASE.slice(0, 4), ['hunt', 'เกม'], BASE[4]];
let TABS = BASE;   // บทที่มี L.lab มีแท็บโค้ดเพิ่ม บทที่มี L.hunt มีแท็บเกมเพิ่ม


/* ---------- ฉาก 3 มิติ ---------- */
let gl = null, cam, orbit, scene, floor, sun, current = null, built = {};
function initGL() {
  if (gl !== null) return gl;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return gl = false; }
  gl.localClippingEnabled = true;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene();
  gl.toneMapping = THREE.NeutralToneMapping;
  scene.environment = studio(gl); scene.environmentIntensity = .62;
  sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
  sun.position.set(-7, 16, 14); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth > 960 ? 2048 : 1024); sun.shadow.radius = 3; sun.shadow.bias = -.0012; sun.shadow.normalBias = .05;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 });
  scene.add(sun, sun.target);
  floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .26 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // ตารางบนพื้น จางหายไปรอบนอก
  const grid = paint(2048, 2048, (c, w) => {
    c.strokeStyle = '#7a5c36'; c.lineWidth = 2;
    for (let i = 0; i <= 32; i++) { const p = i * 64; c.globalAlpha = i % 4 ? .2 : .42; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, w); c.moveTo(0, p); c.lineTo(w, p); c.stroke(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in';
    const f = c.createRadialGradient(w / 2, w / 2, w * .12, w / 2, w / 2, w / 2); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); c.fillStyle = f; c.fillRect(0, 0, w, w);
  });
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshBasicMaterial({ map: grid.tex, transparent: true, depthWrite: false, toneMapped: false }));
  tiles.position.z = -.01; tiles.renderOrder = -1; floor.add(tiles);
  cam = new THREE.PerspectiveCamera(28, 1, .5, 200);
  orbit = new OrbitControls(cam, gl.domElement);
  Object.assign(orbit, { enableDamping: true, dampingFactor: .1, enablePan: false, rotateSpeed: .5, minPolarAngle: .15, maxPolarAngle: 1.62 });
  orbit.addEventListener('start', () => $('.hint')?.style.setProperty('opacity', 0));
  return gl;
}
/** วัตถุแรกของชิ้นส่วน at ของชิ้นเดี่ยวเป็นพิกัดของกลุ่มที่ชิ้นนั้นอยู่ */
function model(t, L) {
  const key = t + '/' + L.id;
  if (built[key]) return built[key];
  const root = new THREE.Group(), st = { ...structuredClone(L.state), playing: true }, m = L.build(root, st);
  m.update(0);
  root.updateMatrixWorld(true);
  const pin = {}; for (const p of L.parts) if (p.at) pin[p.id] = pinOf(root, p);
  const b = new THREE.Box3().setFromObject(root);
  // เก็บโมเดลไว้ไม่เกิน 3 บท คืนหน่วยความจำการ์ดจอของบทที่เปิดนานแล้ว
  const old = Object.keys(built).filter(k => built[k] !== current)[0];
  if (Object.keys(built).length > 2 && old) {
    scene.remove(built[old].root);
    built[old].root.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => m?.map?.dispose()); });
    delete built[old];
  }
  return built[key] = { key, t, L, root, st, m, pin, low: b.min.y };
}
/** รูปย่อของบท ถ่ายไว้ล่วงหน้า (ดู README) */
const thumb = (t, id) => `<img alt="" loading="lazy" src="../thumb/${t}-${id}.webp">`;
function show(B) {
  for (const k in built) if (built[k] !== B) scene.remove(built[k].root);
  scene.add(B.root);
  floor.position.y = B.low - .03;
  setAccent(TRADES[B.t].hot);
}
/** ปุ่มป้ายวนสามแบบ (จำไว้ข้ามบท): names ชื่อครบ, dots เหลือจุด แตะแล้วชื่อขึ้น, off ซ่อนหมด
    จอมือถือเริ่มที่จุด จอใหญ่เริ่มที่ชื่อครบ */
const phone = () => innerWidth < 700 || innerHeight < 500;
const MARKS = { names: ['dots', 'tag', 'แสดงชื่อครบ', 'true'], dots: ['off', 'dots', 'แสดงเฉพาะจุด', 'mixed'], off: ['names', 'notag', 'ซ่อนป้ายและจุด', 'false'] };   // [แบบถัดไป, ไอคอน, คำบอก, aria-pressed]
let marks = null;
/** ระยะกล้องที่เห็นโมเดลทั้งชิ้นในกรอบสัดส่วน a */
function frame(L, a, c = cam) {
  const [w, h] = L.view.size, at = new THREE.Vector3(...L.view.at), dir = new THREE.Vector3(...L.view.from).sub(at).normalize();
  const d = Math.max(h, w / a) / 2 / Math.tan(c.fov * Math.PI / 360) * (c === cam && phone() ? 1.09 : 1.12);
  c.aspect = a; c.position.copy(at).addScaledVector(dir, d); c.lookAt(at); c.updateProjectionMatrix();
  return { at, d };
}
/** ถ่ายภาพนิ่งจากโมเดล ใช้ทำรูปการ์ดและรูปชิ้นส่วน */
function shoot(w, h, setup) {
  const size = gl.getSize(new THREE.Vector2()), pr = gl.getPixelRatio(), c = new THREE.PerspectiveCamera(28, w / h, .1, 200), r0 = res.value.clone();
  gl.setPixelRatio(1); gl.setSize(w * 2, h * 2, false); res.value.set(w * 1.3, h * 1.3);
  const undo = setup(c);
  gl.render(scene, c);
  const url = gl.domElement.toDataURL('image/webp', .9);
  undo?.();
  gl.setPixelRatio(pr); gl.setSize(size.x, size.y, false); res.value.copy(r0);
  return url;
}
const portraits = {};
function portrait(B) {
  return portraits[B.key] ??= (() => {
    const prev = current; show(B);
    const u = shoot(440, 330, c => { frame(B.L, 4 / 3, c); });
    if (prev && prev !== B) show(prev);
    return u;
  })();
}
function partShot(B, id) {
  const key = B.key + '/' + id;
  return portraits[key] ??= shoot(156, 124, c => {
    const back = [], hid = [], bb = new THREE.Box3(), tmp = new THREE.Box3(), fv = floor.visible;
    B.root.traverse(o => {
      if (!o.isMesh && !o.isSprite) return;
      const host = o.userData.hull ? o.parent : o;
      const mine = partOf(host) === id && !o.userData.fx && !o.isSprite;
      back.push([o, o.layers.mask]);
      if (mine) for (let p = o; p && p !== B.root; p = p.parent) if (!p.visible) { p.visible = true; hid.push(p); }   // ชิ้นที่ซ่อนอยู่ในมุมมองอื่นก็ต้องมีรูป
      o.layers.set(mine ? 0 : 5);
      if (mine && o === host) { if (!o.isInstancedMesh) o.geometry.computeBoundingBox(); bb.union(tmp.copy(o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); }
    });
    floor.visible = false;
    const s = bb.getBoundingSphere(new THREE.Sphere()), dir = new THREE.Vector3(...B.L.view.from).sub(new THREE.Vector3(...B.L.view.at)).normalize().add(new THREE.Vector3(.25, .12, 0)).normalize();
    c.position.copy(s.center).addScaledVector(dir, s.radius / Math.sin(14 * Math.PI / 180) * .98); c.lookAt(s.center);
    return () => { back.forEach(([o, m]) => o.layers.mask = m); hid.forEach(o => o.visible = false); floor.visible = fv; };
  });
}

/* ---------- หน้าบทเรียน ---------- */
let ui = null;
function lessonPage(t, L, chapter) {
  ui?.lab?.leave(); if (isFull()) full(false);
  const T = TRADES[t], B = model(t, L), st = B.st;
  current = B; TABS = L.lab ? CODED : L.hunt ? GAMED : BASE;
  const ix = ready(t).findIndex(r => r.id === L.id), chs = T.chapters, own = ready(t)[ix].c;
  main.innerHTML = `<div class="lab">
    <section class="stage" aria-label="โมเดล 3 มิติ ${L.title}"><svg class="lines" aria-hidden="true"></svg><div class="tags"></div>
      <div class="live" aria-hidden="true"></div><div class="hint">${L.hint || (innerWidth > 960 ? 'ลากเพื่อหมุน เลื่อนล้อเมาส์เพื่อซูม' : 'ลากเพื่อหมุน แตะจุดเพื่อดูชื่อ')}</div>
      <p class="sig" lang="en">By KruFlag Peerakan</p>
      <div class="tools"><button data-t="play" aria-label="หยุดภาพ">${icon(I.pause)}</button><button data-t="tag" aria-label="ป้ายชื่อ" aria-pressed="true">${icon(I.tag)}</button><button data-t="in" aria-label="ซูมเข้า">${icon(I.plus)}</button><button data-t="out" aria-label="ซูมออก">${icon(I.minus)}</button><button data-t="turn" aria-label="หมุน 45 องศา">${icon(I.turn)}</button><button data-t="home" aria-label="กลับมุมเดิม">${icon(I.home)}</button><button data-t="full" aria-label="เต็มหน้าจอ" title="เต็มหน้าจอ">${icon(I.full)}</button></div>${L.slide ? '<div class="pull"><button class="btn fill"></button><input type="range" min="0" max="100" aria-label="แยกส่วน"></div>' : ''}
    </section>
    <section class="strip" aria-label="เลือกบทเรียน"></section>
    <section class="panel"><div class="tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" id="t-${k}" data-tab="${k}" aria-controls="body">${n}</button>`).join('')}</div>
      <div class="body" id="body" role="tabpanel" tabindex="0"></div>
      <div class="foot"><span>${chs[own][0]} · บทที่ ${chs[own][1].findIndex(l => l[1] === L.id) + 1} จาก ${chs[own][1].length}</span><button class="btn" data-go="-1" aria-label="ย้อนกลับ">${icon(I.left)}</button><button class="btn fill" data-go="1">ถัดไป ${icon(I.right)}</button></div>
    </section></div>`;
  const stage = $('.stage'), body = $('#body');
  ui = { t, L, B, st, stage, body, tab: '', step: 0, part: null, ans: [], chapter: chapter ?? own, marks: marks ?? (phone() ? 'dots' : 'names'), live: '' };
  tagIcon();

  if (initGL()) {
    stage.prepend(gl.domElement); show(B); resize(); view(); watch.disconnect(); watch.observe(stage);
    const tags = $('.tags'), lines = $('.lines');
    ui.tags = L.parts.filter(p => p.at).map(p => {
      const b = document.createElement('button');
      b.className = 'tag'; b.textContent = p.short || p.name; b.onclick = () => pick(p.id, true);
      tags.append(b);
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      ln.innerHTML = '<path fill="none"/><circle r="2.6"/>'; lines.append(ln);
      return { p, b, ln, ...B.pin[p.id], x: null, y: 0, w: 0 };
    });
    tapToPick(gl.domElement);
  } else stage.insertAdjacentHTML('afterbegin', '<div class="err"><p><b>เครื่องนี้แสดงภาพ 3 มิติไม่ได้</b><br>ลองเปิดด้วย Chrome หรือ Edge รุ่นใหม่ เนื้อหาและแบบทดสอบยังอ่านได้ตามปกติ</p></div>');

  $('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) tab(b.dataset.tab); };
  $('.tabs').onkeydown = e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const i = (TABS.findIndex(x => x[0] === ui.tab) + d + TABS.length) % TABS.length; tab(TABS[i][0]); $('#t-' + ui.tab).focus();
  };
  $('.tools').onclick = e => { const b = e.target.closest('button'); if (b) tool(b.dataset.t, b); };
  if (L.slide) {   // แถบแยกส่วนบนภาพ ใช้ได้จากทุกแท็บ
    const c = L.controls.find(c => c.key === L.slide), [b, r] = $('.pull').children, go = v => { set(c, v); sync(); };
    b.onclick = () => go(st[c.key] > 50 ? 0 : 100); r.oninput = () => go(+r.value);
    ui.pull = () => { const v = st[c.key], t = v > 50 ? 'ประกอบคืน' : 'แยกส่วน'; if (+r.value !== v) r.value = v; if (b.textContent !== t) b.textContent = t; };
  }
  $('.foot').onclick = e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); };
  strip();
  playIcon();
  tab('overview');
}

/* บทเดียวเดินครบ ภาพรวม → ชิ้นส่วน → ขั้นตอน (ทีละขั้น) → ปรับค่า → ทดสอบ → บทถัดไป */
function go(d) {
  if (ui.tab === 'steps') { const n = ui.step + d; if (n >= 0 && n < ui.L.steps.length) return step(n); }
  const i = TABS.findIndex(x => x[0] === ui.tab) + d, r = ready(ui.t), k = r.findIndex(x => x.id === ui.L.id) + d;
  if (TABS[i]) { ui.step = d < 0 ? ui.L.steps.length - 1 : 0; tab(TABS[i][0]); }
  else if (r[k]) location.hash = r[k].id;
}
function foot() {
  const i = TABS.findIndex(x => x[0] === ui.tab), r = ready(ui.t), k = r.findIndex(x => x.id === ui.L.id);
  $('[data-go="-1"]').disabled = i === 0 && !r[k - 1];
  const nx = $('[data-go="1"]'); nx.disabled = i === TABS.length - 1 && !r[k + 1];
}

function strip() {
  const { t, L } = ui, chs = TRADES[t].chapters, c = ui.chapter, [name, ls] = chs[c], done = store.get(), el = $('.strip');
  const own = ls.findIndex(l => l[1] === L.id), fin = l => l.filter(x => done[t + '/' + x[1]]).length, sum = f => chs.reduce((s, [, l]) => s + f(l), 0), next = chs[c + 1];
  el.innerHTML = `<div class="nav"><button class="chap" aria-expanded="false" aria-controls="menu">${icon(I.grid)}<span><small>เลือกหมวดหรือค้นหาบท</small><b>${c + 1}. ${name}</b></span>${icon(I.down)}</button>
      <div class="prog"><p><b>${own < 0 ? `หมวดนี้มี ${ls.length} บท` : `บทที่ ${own + 1} จาก ${ls.length} ในหมวดนี้`}</b><span>เรียนจบ ${sum(fin)} จาก ${sum(l => l.length)} บท</span></p>
        <div class="segs" role="group" aria-label="หมวดทั้งหมด">${chs.map(([n, l], i) => `<button data-c="${i}" style="--p:${fin(l) / l.length * 100}%"${i === c ? ' aria-current="true"' : ''} title="หมวด ${i + 1} ${n} (จบ ${fin(l)} จาก ${l.length} บท)" aria-label="หมวด ${i + 1} ${n} เรียนจบ ${fin(l)} จาก ${l.length} บท">${i + 1}</button>`).join('')}</div></div></div>
    <div class="menu" id="menu" hidden><div class="find"><label for="q">ค้นหาบทจากทุกช่าง</label><input type="search" id="q" placeholder="เช่น แบตเตอรี่" autocomplete="off"><div class="found" role="status"></div></div>${chs.map(([n, l], i) => `<button data-c="${i}"${i === c ? ' aria-current="true"' : ''}><i>${i + 1}</i><span><b>${n}</b><small>${l.length} บท · เรียนจบ ${fin(l)}</small></span></button>`).join('')}<p>ตอบแบบทดสอบท้ายบทครบทุกข้อ นับว่าเรียนจบบทนั้น</p></div>
    <div class="rail"><div class="cards">${ls.map(([n, id, count], i) => id
      ? `<a class="card" href="#${id}"${id === L.id ? ' aria-current="page"' : ''}><i>${i + 1}</i>${thumb(t, id)}<span><b>${n}</b><small>${count} ชิ้นส่วน</small></span>${done[t + '/' + id] ? `<span class="ok" role="img" aria-label="เรียนจบแล้ว">${icon(I.ok)}</span>` : ''}</a>`
      : `<div class="card soon"><i>${i + 1}</i><span><b>${n}</b><small>เร็ว ๆ นี้</small></span></div>`).join('')}${next ? `<button class="card more" data-c="${c + 1}"><span><small>หมวดถัดไป · ${next[1].length} บท</small><b>${c + 2}. ${next[0]}</b></span>${icon(I.right)}</button>` : ''}</div>
      <button class="slide" data-d="-1" aria-label="เลื่อนดูบทก่อนหน้า">${icon(I.left)}</button><button class="slide" data-d="1" aria-label="เลื่อนดูบทถัดไป">${icon(I.right)}</button></div>`;
  const row = $('.cards'), now = $('.card[aria-current]'); if (now) row.scrollLeft += now.getBoundingClientRect().left - row.getBoundingClientRect().left - 60;
  const menu = $('.menu'), btn = $('.chap'), [back, fwd] = $$('.slide');
  row.onscroll = () => { back.hidden = row.scrollLeft < 8; fwd.hidden = row.scrollLeft + row.clientWidth > row.scrollWidth - 8; }; row.onscroll();
  finder($('#q'), $('.found'), '../', on => menu.classList.toggle('typing', on));
  $('.found').onclick = e => { if (e.target.closest('a')) menu.hidden = true; };
  btn.onclick = () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', !menu.hidden); if (!menu.hidden) $('[aria-current]', menu)?.focus(); };
  el.onclick = e => {
    const b = e.target.closest('[data-c]'), d = e.target.closest('[data-d]');
    if (d) row.scrollBy({ left: d.dataset.d * row.clientWidth * .8, behavior: 'smooth' });
    if (b) { ui.chapter = +b.dataset.c; strip(); $('.chap').focus({ preventScroll: true }); }
  };
}
addEventListener('resize', () => $('.cards')?.onscroll());
document.addEventListener('click', e => { const m = $('.menu'); if (m && !m.hidden && !e.target.closest('.menu,.chap')) $('.chap').click(); });
document.addEventListener('keydown', e => { const m = $('.menu'); if (e.key === 'Escape' && m && !m.hidden) { $('.chap').click(); $('.chap').focus(); } });

function tab(k) {
  const { L, st, body } = ui;
  ui.lab?.leave(); ui.lab = null;
  if (ui.tab === 'steps' && k !== 'steps' && L.leaveSteps) Object.assign(st, L.leaveSteps);
  ui.tab = k;
  $$('.tabs button').forEach(b => { const on = b.dataset.tab === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  body.setAttribute('aria-labelledby', 't-' + k);
  if (k !== 'parts') mark(null);
  if (k === 'overview') { body.innerHTML = `<h2>${L.title}</h2><p class="en" lang="en">${L.en}</p>${L.lab ? L.overview.replace('</p>', '</p><p><button class="btn fill" data-tab="code">ลองเขียนโค้ดเอง</button></p>') : L.hunt ? L.overview.replace('</p>', '</p><p><button class="btn fill" data-tab="hunt">เล่นเกมหาชิ้นส่วน</button></p>') : L.overview}`; body.onclick = e => { const b = e.target.closest('[data-tab],[data-zoom]'); if (b?.dataset.tab) tab(b.dataset.tab); else if (b) { const f = b.previousElementSibling; zoom($('[data-live]', f) || f); } }; }
  if (k === 'parts') {
    body.innerHTML = `<p class="note">แตะรายการเพื่อดูว่าชิ้นนั้นอยู่ตรงไหนในโมเดล</p><ul class="plist">${L.parts.map(p => `<li><button data-p="${p.id}" aria-pressed="false">${gl ? `<img alt="" src="${partShot(ui.B, p.id)}">` : ''}<span><b>${p.name} <small lang="en">${p.en}</small></b><span>${p.text}</span></span></button></li>`).join('')}</ul>`;
    body.onclick = e => { const b = e.target.closest('[data-p]'); if (b) pick(b.dataset.p); };
  }
  if (k === 'steps') {
    body.innerHTML = `<ol class="slist">${L.steps.map((s, i) => `<li><button data-s="${i}"><i>${i + 1}</i><span><b>${s.title}</b><span>${s.text}</span></span></button></li>`).join('')}</ol>`;
    body.onclick = e => { const b = e.target.closest('[data-s]'); if (b) step(+b.dataset.s); };
    step(ui.step);
  }
  if (k === 'controls') controls();
  if (k === 'code') codeLab();
  if (k === 'hunt') hunt();
  if (k === 'quiz') quiz();
  body.scrollTop = 0;
  sync(); foot();
  const wire = $('[data-live=schematic]', body), spots = TAPS[L.id]; ui.taps = wire && spots ? tapFig(wire, spots) : null; ui.taps?.();
  if (k === 'overview') $$('figure,[data-live]', body).forEach(f => { if ($('svg', f)) (f.closest('.tapfig') || f).insertAdjacentHTML('afterend', '<button class="zoom" data-zoom>ขยายภาพ</button>'); });
}
/** ภาพอธิบายเต็มจอ เลื่อนดูได้เมื่อภาพกว้างกว่าจอ */
function zoom(f) {
  const d = document.createElement('dialog'); d.className = 'big'; d.setAttribute('aria-label', $('figcaption', f)?.textContent || 'ภาพอธิบาย');
  d.innerHTML = `<button class="btn fill" autofocus>ปิดภาพ</button><div>${f.innerHTML}</div>`; d.onclick = e => { if (e.target === d || e.target.closest('.btn')) d.close(); }; d.onclose = () => d.remove();
  document.body.append(d); d.showModal();
}
async function codeLab() {
  const me = ui, { body, L, st, B } = ui; body.innerHTML = '<p class="note">กำลังเปิดห้องลองโค้ด</p>';
  const M = await import('./code-lab.js').catch(() => null); if (ui !== me || ui.tab !== 'code' || ui.lab) return;
  if (!M) { body.innerHTML = '<p><b>โหลดห้องลองโค้ดไม่สำเร็จ</b> ตรวจอินเทอร์เน็ตแล้วกดแท็บโค้ดอีกครั้ง</p>'; return; }
  ui.lab = M.mount({ body, L, st, key: B.key, panel, play() { st.playing = true; playIcon(); } });
}
async function hunt() {
  const me = ui, { body, L, st, B, stage } = ui; body.innerHTML = '<p class="note">กำลังเปิดเกม</p>';
  if (!gl) { body.innerHTML = '<p>เกมนี้ต้องใช้ภาพ 3 มิติ ซึ่งเครื่องนี้แสดงไม่ได้</p>'; return; }
  const M = await import('./hunt.js').catch(() => null); if (ui !== me || ui.tab !== 'hunt' || ui.lab) return;
  if (!M) { body.innerHTML = '<p><b>โหลดเกมไม่สำเร็จ</b> ตรวจอินเทอร์เน็ตแล้วกดแท็บเกมอีกครั้ง</p>'; return; }
  const kept = ui.marks;
  ui.lab = M.mount({
    body, stage, L, st, key: B.key, small: phone(),
    show(id, named) { mark(id); me.peek = named ? id : null; },
    begin(wide) { B.m.reset?.(); me.marks = 'off'; if (wide !== isFull()) full(wide); me.keep = 0; resize(); view(); },
    finish() { me.marks = kept; if (isFull()) full(false); me.keep = 0; resize(); view(); }
  });
}
function step(i) {
  ui.step = i;
  Object.assign(ui.st, ui.L.steps[i].set, { playing: true });
  $$('[data-s]').forEach((b, j) => j === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  mark(ui.L.steps[i].focus);
  playIcon(); foot();
}
function mark(id) {
  ui.part = id;
  highlight(ui.B.root, id);
  ui.tags?.forEach(g => g.b.classList.toggle('on', g.p.id === id));
}
function pick(id, scroll) {
  const off = ui.part === id && ui.tab === 'parts';
  if (ui.tab !== 'parts') tab('parts');
  const p = ui.L.parts.find(p => p.id === id), to = typeof p.show === 'function' ? p.show(ui.st) : p.show; if (!off && to) { Object.assign(ui.st, to); sync(); }   // show: สลับไปมุมมองที่เห็นชิ้นนี้
  mark(off ? null : id); ui.peek = ui.part;
  if (!off && isFull() && !ui.tags.some(g => g.p.id === id)) say(p.name);   // ชิ้นที่ไม่มีป้าย และไม่เห็นแผงคำอธิบาย
  $$('[data-p]').forEach(b => { const on = b.dataset.p === ui.part; b.setAttribute('aria-pressed', on); if (on && scroll && innerWidth > 960) b.scrollIntoView({ block: 'center' }); });
}
/** ชุดปุ่มและแถบเลื่อนตามรายการ list; get = ค่าที่คำนวณจากสถานะแทน key; คืนฟังก์ชันปรับหน้าจอให้ตรงกับสถานะ */
const val = c => c.get ? c.get(ui.st) : ui.st[c.key];
const set = (c, v) => { const { st } = ui; if (c.run) c.run(st, v); else st[c.key] = v; if (c.pause && st.playing) { st.playing = false; playIcon(); } };
function panel(el, list, after = () => {}) {
  const { st } = ui, put = (c, v) => { set(c, v); paint(); after(); };
  el.innerHTML = list.map((c, i) => c.type === 'html' ? `<div data-live="${c.live}"></div>`
    : c.type === 'range' ? `<div class="ctl"><label class="row" for="c${i}"><span>${c.label}</span><output data-o="${i}"></output></label><input type="range" id="c${i}" data-i="${i}" min="${c.min}" max="${c.max}" step="${c.step}"></div>`
      : `<fieldset class="ctl seg"><legend>${c.label}</legend><div>${c.options.map(([, n], j) => `<button data-i="${i}" data-j="${j}">${n}</button>`).join('')}</div></fieldset>`).join('');
  el.oninput = e => { const c = list[e.target.dataset.i]; if (c) put(c, +e.target.value); };
  el.onclick = e => { const b = e.target.closest('[data-j]'); if (b) { const c = list[b.dataset.i]; put(c, c.options[b.dataset.j][0]); } };
  function paint() {
    list.forEach((c, i) => {
      if (c.type === 'range') { const r = $(`#c${i}`, el), v = val(c), s = c.fmt(v); if (document.activeElement !== r || st.playing) r.value = v; $(`[data-o="${i}"]`, el).textContent = s; r.setAttribute('aria-valuetext', s); }
      if (c.type === 'seg' || c.on) $$(`[data-i="${i}"]`, el).forEach((b, j) => b.setAttribute('aria-pressed', c.on ? c.on(st, c.options[j][0]) : c.options[j][0] === val(c)));
    });
  }
  return paint;
}
/** ผังวงจรที่แตะเปลี่ยนค่าได้ (elec-taps-kit.js): ปุ่มใสวางทับผัง แถบใต้ผังปรับค่าของจุดที่แตะล่าสุด */
function tapFig(el, spots) {
  const { L, st } = ui, box = document.createElement('div'), by = k => L.controls.find(c => c.key === k); let now = null, key = '';
  box.className = 'tapfig'; el.replaceWith(box); box.innerHTML = '<div class="over"><div class="spots"></div></div><div class="tapbar"></div>'; $('.over', box).prepend(el);
  const spot = $('.spots', box), bar = $('.tapbar', box), list = () => typeof spots === 'function' ? spots(st) : spots;
  const word = c => c.type === 'range' ? c.fmt(val(c)) : (c.options.find(o => o[0] === val(c)) || c.options[0])[1];
  const move = (c, d) => {
    if (c.type === 'seg') { const n = c.options.length, i = c.options.findIndex(o => o[0] === val(c)); return set(c, c.options[(i + d + n) % n][0]); }
    const k = Math.max(1, Math.round((c.max - c.min) / 20 / c.step)) * c.step; set(c, +Math.min(c.max, Math.max(c.min, val(c) + d * k)).toFixed(4));
  };
  box.onclick = e => {
    const s = e.target.closest('.spots button'), b = e.target.closest('[data-d]'); if (!s && !b) return;
    if (b) move(by(now), +b.dataset.d);
    else { const [k, , , , , v] = list()[s.dataset.n], c = by(k); now = k; if (v !== undefined) set(c, val(c) === v ? c.options[0][0] : v); else if (c.type === 'seg') move(c, 1); }
    sync();
  };
  return () => {
    const H = $('svg', el).viewBox.baseVal, l = list(), k = JSON.stringify([l, H.y, H.height]);
    if (k !== key) { key = k; spot.style.aspectRatio = `360/${H.height}`; const f = [...spot.children].indexOf(document.activeElement); spot.innerHTML = l.map(([, x, y, w, h], i) => `<button data-n="${i}" style="left:${(x - w / 2) / 3.6}%;top:${(y - h / 2 - H.y) / H.height * 100}%;width:${w / 3.6}%;height:${h / H.height * 100}%"></button>`).join(''); spot.children[f]?.focus(); }
    l.forEach(([q, , , , , v], i) => { const c = by(q), b = spot.children[i], t = `${c.label} ${v === undefined ? word(c) : c.options.find(o => o[0] === v)[1]}`; if (b.getAttribute('aria-label') !== t) b.setAttribute('aria-label', t); b.classList.toggle('on', q === now && (v === undefined || val(c) === v)); });
    const c = now && by(now), m = c ? now : 'hint';
    if (bar.dataset.k !== m) { bar.dataset.k = m; bar.innerHTML = c?.options?.length === 1 ? `<span>${c.label}</span><output></output>` : c ? `<span>${c.label}</span><button data-d="-1" aria-label="${c.type === 'range' ? 'ลด' : 'ค่าก่อนหน้า'}">−</button><output></output><button data-d="1" aria-label="${c.type === 'range' ? 'เพิ่ม' : 'ค่าถัดไป'}">+</button>` : '<p>แตะกรอบเส้นประในผังเพื่อเปลี่ยนค่า</p>'; }
    if (c) { const o = $('output', bar), t = word(c); if (o.textContent !== t) o.textContent = t; }
  };
}
function controls() {
  const { L, st, body, B } = ui;
  body.innerHTML = '<div class="set"></div><div class="out"></div><p class="undo"><button class="btn" data-reset>คืนค่าเดิม</button></p>';
  ui.paint = panel($('.set'), L.controls, sync);
  $('[data-reset]').onclick = () => { Object.assign(st, structuredClone(L.state), { playing: true }); B.m.reset?.(); playIcon(); sync(); };
}
/** ปรับหน้าจอให้ตรงกับสถานะของโมเดล */
let lastOut = '';
function sync() {
  const { L, st, body } = ui;
  $$('[data-live]', body).forEach(el => { const h = L.live_[el.dataset.live](st); if (el.innerHTML0 !== h) { el.innerHTML = h; el.innerHTML0 = h; } });
  ui.taps?.();
  if (ui.tab !== 'controls') return;
  ui.paint();
  const r = L.readout(st), h = `<div class="big"><b>${r.big[0]}</b><span>${r.big[1]}</span></div><dl>${r.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p>${r.note}</p>`, out = $('.out');
  if (h !== lastOut || !out.innerHTML) out.innerHTML = lastOut = h;
  out.classList.toggle('warn', !!r.warn);
}
function quiz() {
  const { L, body, ans } = ui, n = L.quiz.length, all = ans.filter(a => a != null).length === n, ok = L.quiz.filter((q, i) => ans[i] === q.a).length;
  body.innerHTML = `<h2>ทดสอบตัวเอง</h2><p class="note">${n} ข้อ เลือกแล้วเห็นเฉลยทันที ทำใหม่ได้ไม่จำกัด</p>` + L.quiz.map((q, i) => `<fieldset class="q"><legend>${i + 1}. ${q.q}</legend>${q.c.map((c, j) => {
    const a = ans[i], cls = a == null ? '' : j === q.a ? 'good' : j === a ? 'bad' : '';
    return `<button data-q="${i}" data-a="${j}" class="${cls}"${a == null ? '' : ' disabled'}>${c}${cls === 'good' ? ' <b>ถูกต้อง</b>' : cls === 'bad' ? ' <b>ยังไม่ถูก</b>' : ''}</button>`;
  }).join('')}${ans[i] == null ? '' : `<p>${q.why}</p>`}</fieldset>`).join('') + (all ? `<div class="score" role="status"><b>${ok} / ${n}</b><p>${ok === n ? 'เยี่ยมมาก เข้าใจครบทุกข้อ' : ok >= n * .6 ? 'ผ่านแล้ว ลองอ่านเฉลยข้อที่พลาดอีกครั้ง' : 'ลองกลับไปดูขั้นตอนและปรับค่าอีกครั้ง แล้วทำใหม่'}</p><button class="btn" data-again>ทำใหม่</button></div>` : '');
  body.onclick = e => {
    const b = e.target.closest('[data-q]');
    if (b) { const y = body.scrollTop, i = +b.dataset.q; ans[i] = +b.dataset.a; quiz(); body.scrollTop = y; if (L.quiz.every((_, k) => ans[k] != null)) { store.done(ui.B.key); strip(); } }
    if (e.target.closest('[data-again]')) { ui.ans.length = 0; quiz(); body.scrollTop = 0; $('.panel').scrollIntoView({ block: 'nearest' }); }
  };
}

function playIcon() {
  const b = $('[data-t=play]'), on = ui.st.playing;
  b.innerHTML = icon(on ? I.pause : I.play); b.setAttribute('aria-label', on ? 'หยุดภาพ' : 'เล่นต่อ');
}
function tagIcon() {
  const b = $('.tools [data-t=tag]'), [, i, t, on] = MARKS[ui.marks];
  b.innerHTML = icon(I[i]); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', b.title = 'ป้ายชื่อ: ' + t);
}
/** ข้อความสั้นบนภาพ ขึ้นแล้วจางเอง */
function say(t) { const h = $('.hint'); h.textContent = t; h.style.opacity = ''; h.classList.remove('msg'); void h.offsetWidth; h.classList.add('msg'); }
/** เต็มหน้าจอ: เหลือโมเดลกับปุ่มบนภาพ ใช้ CSS เป็นหลัก แล้วขอเต็มจอจริงจากเบราว์เซอร์ถ้าให้ (iPhone ไม่ให้) */
const isFull = () => !!ui?.stage.classList.contains('full');
let fromY = 0;
function full(on) {
  if (on) fromY = scrollY;
  ui.keep = performance.now() + 1500;   // เปลี่ยนขนาดภาพช่วงนี้ให้คงมุมที่หมุนไว้
  ui.stage.classList.toggle('full', on); document.documentElement.classList.toggle('fulled', on);
  $$('.top,.strip,.panel').forEach(e => e.inert = on);
  const b = $('.tools [data-t=full]'), t = on ? 'ออกจากเต็มหน้าจอ' : 'เต็มหน้าจอ'; b.innerHTML = icon(on ? I.exit : I.full); b.setAttribute('aria-label', b.title = t);
  if (on) { ui.stage.requestFullscreen?.().catch(() => {}); say('กดปุ่มมุมขวาล่างเพื่อออก'); }
  else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); scrollTo(0, fromY); }
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && isFull()) full(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isFull()) full(false); });
function tool(k, b) {
  if (k === 'play') { ui.st.playing = !ui.st.playing; playIcon(); }
  if (k === 'tag') { ui.marks = marks = MARKS[ui.marks][0]; ui.peek = null; tagIcon(); say(MARKS[ui.marks][2]); }
  if (k === 'full') full(!isFull());
  if (!gl) return;
  const v = cam.position.clone().sub(orbit.target);
  if (k === 'in' || k === 'out') cam.position.copy(orbit.target).add(v.setLength(clamp(v.length() * (k === 'in' ? .82 : 1.22), orbit.minDistance, orbit.maxDistance)));
  if (k === 'turn') {   // โมเดลผ่าครึ่งหมุนได้เฉพาะด้านหน้า สุดทางขวาแล้ววนไปซ้าย
    const a = Math.atan2(v.x, v.z), to = a > orbit.maxAzimuthAngle - .05 ? orbit.minAzimuthAngle : Math.min(a + Math.PI / 4, orbit.maxAzimuthAngle);
    cam.position.copy(orbit.target).add(v.applyAxisAngle(new THREE.Vector3(0, 1, 0), to - a));
  }
  if (k === 'home') view();
}
function view() {
  const { at, d } = frame(ui.L, cam.aspect);
  const lim = (ui.L.view.turn || 1e9) * Math.PI / 180;
  orbit.minAzimuthAngle = -lim; orbit.maxAzimuthAngle = lim;
  // เกมมีแถบคำถามบังขอบบน จึงถอยกล้องและเลื่อนภาพลงให้เห็นชิ้นบนสุด จอแนวตั้งมีที่เหลือ จึงเข้าใกล้ให้แตะง่าย
  const g = ui.lab?.hunting, H = ui.stage.clientHeight; if (g) cam.position.sub(at).multiplyScalar(cam.aspect > .8 ? 1.18 : .86).add(at);
  if (g && cam.aspect > .8) { cam.setViewOffset(ui.stage.clientWidth, H, 0, -Math.min(44, H * .08), ui.stage.clientWidth, H); } else cam.clearViewOffset();
  orbit.target.copy(at); orbit.minDistance = d * .3; orbit.maxDistance = d * 1.8; orbit.update();
}
function resize() {
  if (!gl || !ui) return;
  const w = ui.stage.clientWidth, h = ui.stage.clientHeight; if (!w || !h) return;
  gl.setPixelRatio(low ? 1 : Math.min(devicePixelRatio || 1, w < 700 ? 1.75 : 2));
  gl.setSize(w, h, false); res.value.set(w, h);
  const was = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix();
  if (Math.abs(was - cam.aspect) > .02) {
    const v = cam.position.clone().sub(orbit.target); view();
    if (ui.keep > performance.now()) { v.setLength(cam.position.distanceTo(orbit.target)); cam.position.copy(orbit.target).add(v); orbit.update(); }
  }
  ui.tags?.forEach(g => g.w = 0);
}
const watch = new ResizeObserver(resize);

/* แตะโมเดล: บางชิ้นสั่งงานได้ เช่น สวิตช์ นอกนั้นเปิดคำอธิบาย
   ลากชิ้นส่วน: บทที่ build คืน drag { through, can(id), start(id), move(จุด, ทิศกล้อง), end(near) } ลากได้ ลากที่อื่นยังหมุนกล้อง */
const ray = new THREE.Raycaster();
function tapToPick(el) {
  let p0 = null, held = null;
  const seen = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const aim = (x, y) => { const r = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); };
  let hit = null;
  const partAt = (x, y) => { aim(x, y); const h = ray.intersectObject(ui.B.root, true).find(h => h.object.isMesh && seen(h.object) && partOf(h.object)); hit = h?.object; return h && partOf(h.object); };
  const plane = new THREE.Plane(), hand = new THREE.Vector3();
  const free = () => { clearTimeout(held?.wait); held = null; orbit.enabled = true; el.style.cursor = ''; ui.stage?.classList.remove('busy'); };
  const begin = () => { if (!held.D.start(held.id, held.obj)) { held.no = true; sync(); return false; } held.on = true; el.style.cursor = 'grabbing'; ui.stage.classList.toggle('busy', !!held.D.hold); return true; };
  el.oncontextmenu = e => e.preventDefault();   // กดค้างบนมือถือไม่ให้เมนูเด้ง
  el.onpointerdown = e => {
    if (held) return;
    p0 = [e.clientX, e.clientY];
    const D = ui.B.m.drag; if (!D || ui.lab?.hunting) return;   // ระหว่างเกม ลาก = หมุนรถอย่างเดียว
    // นิ้วใหญ่กว่าชิ้นเล็ก จึงลองจุดรอบ ๆ ด้วย
    const near = D.grab ?? (e.pointerType === 'touch' ? 14 : 0);   // grab: ระยะพลาดที่ยอมให้ เป็นพิกเซล
    for (const [x, y] of near ? [[0, 0], [0, -.5], [.5, 0], [-.5, 0], [0, .5], [0, -1], [1, 0], [-1, 0], [0, 1]] : [[0, 0]]) {
      const id = partAt(p0[0] + x * near, p0[1] + y * near);
      if (id && D.can(id)) { held = { id, obj: hit, D, pid: e.pointerId }; if (D.hold?.()) held.wait = setTimeout(() => held && !held.on && !held.no && begin(), 200); /* hold: กดค้างแล้วเริ่มเลยโดยไม่ต้องลาก */ orbit.enabled = false; $('.hint').style.opacity = 0; break; }
    }
  };
  el.onpointermove = e => {
    if (!held || held.no || e.pointerId !== held.pid) return;
    if (!held.on) {
      if (Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) <= 6) return;
      if (held.wait && !held.D.quick(held.id)) return free();   // ปัดเร็วบนชิ้นงาน = หมุนกล้อง กดค้าง = เริ่มทำงาน
      clearTimeout(held.wait); if (!begin()) return;
    }
    aim(e.clientX, e.clientY - (e.pointerType === 'touch' ? 46 : 0));   // ยกชิ้นให้พ้นปลายนิ้ว
    plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(hand), held.D.through);
    if (ray.ray.intersectPlane(plane, hand)) held.D.move(hand, plane.normal);
  };
  el.onpointercancel = () => { if (held?.on) held.D.end(null); free(); };
  el.onpointerup = e => {
    if (held && e.pointerId !== held.pid) return;
    const h = held; free();
    if (h?.on) {
      const px = p => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * el.clientWidth, (1 - v.y) / 2 * el.clientHeight]; }, [x, y] = px(hand), reach = clamp(el.clientWidth * .09, 48, 90);
      h.D.end(p => { const [a, b] = px(p); return Math.hypot(a - x, b - y) / reach; });
      return sync();
    }
    if (h?.no) return;
    if (!p0 || Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 6) return;
    if (ui.lab?.hunting) return ui.lab.tap((x, y) => partAt(e.clientX + x, e.clientY + y), e.pointerType === 'touch' ? 14 : 5);
    const id = partAt(e.clientX, e.clientY), set = id && ui.B.m.pick?.(id);
    if (set) { Object.assign(ui.st, set); sync(); return; }
    if (ui.marks === 'dots') {   // แตะใกล้จุดไหนได้ชิ้นนั้น แม้มีชิ้นอื่นบังอยู่
      const r = el.getBoundingClientRect(), far = g => g.ln.style.display === 'none' ? 1e9 : Math.hypot(g.ax - e.clientX + r.left, g.ay - e.clientY + r.top), g = ui.tags.reduce((a, b) => far(b) < far(a) ? b : a, ui.tags[0]);
      if (g && far(g) < 18) return pick(g.p.id, true);
    }
    if (ui.L.parts.some(p => p.id === id)) pick(id, true);
  };
}

/* ป้ายชื่อเรียงสองข้างของภาพ แล้วลากเส้นไปหาชิ้นส่วน */
const v3 = new THREE.Vector3();
function layoutTags(snap) {
  const W = ui.stage.clientWidth, H = ui.stage.clientHeight, small = W < 700, few = ui.marks !== 'names', off = ui.marks === 'off', cols = [[], []]; ui.stage.classList.toggle('few', few);
  const shown = g => { if (g.p.when && g.p.id !== ui.part && !g.p.when(ui.st)) return false; for (let o = g.host; o; o = o.parent) if (!o.visible) return false; return true; };
  // เลือกข้างและลำดับใหม่เฉพาะเมื่อหมุนกล้องหรือมีป้ายหายไป ป้ายของชิ้นที่ขยับจึงอยู่กับที่
  const pose = cam.position.toArray().concat(W, H).map(v => v.toFixed(2)).join() + ui.tags.map(g => +shown(g)).join('') + ui.B.m.settled?.(), moved = pose !== ui.pose; ui.pose = pose;
  for (const g of ui.tags) {
    const vis = shown(g);
    g.b.style.visibility = vis ? '' : 'hidden'; g.ln.style.display = vis ? '' : 'none';
    if (!vis) continue;
    if (!g.w) { g.w = g.b.offsetWidth; g.h = g.b.offsetHeight; }
    g.at(v3);
    v3.project(cam);
    g.ax = (v3.x + 1) / 2 * W; g.ay = (1 - v3.y) / 2 * H;
    if (few) {   // เหลือแต่จุด เว้นชิ้นที่เลือกไว้
      const on = g.p.id === (off ? ui.peek : ui.part); g.ln.style.display = on || !off ? '' : 'none'; g.b.style.visibility = on ? '' : 'hidden'; g.ln.firstChild.style.display = on ? '' : 'none';
      if (!on) { g.ln.lastChild.setAttribute('cx', g.ax.toFixed(1)); g.ln.lastChild.setAttribute('cy', g.ay.toFixed(1)); continue; }
    } else g.ln.firstChild.style.display = '';
    // เปลี่ยนข้างเมื่อข้ามกลางภาพมาชัดเจนแล้วเท่านั้น ป้ายจะได้ไม่กระโดดไปมา
    if (g.side == null || moved && Math.abs(g.ax - W / 2) > 24) g.side = g.ax < W / 2 ? 0 : 1;
    cols[g.side].push(g);
  }
  const gap = Math.max(small ? 22 : 32, (ui.tags.find(g => g.h)?.h || 0) + 2), top = small ? 54 : 76, bot = H - (small ? 62 : 66), pad = small ? 6 : 14;
  // ข้างที่แน่นเกินไป ย้ายป้ายที่อยู่ใกล้กลางที่สุดไปอีกข้าง
  const cap = Math.min(6, Math.max(1, Math.floor((bot - top) / gap) + 1));
  for (const s of [0, 1]) while (cols[s].length > cap && cols[1 - s].length < cap) { cols[s].sort((a, b) => Math.abs(a.ax - W / 2) - Math.abs(b.ax - W / 2)); const g = cols[s].shift(); g.side = 1 - s; cols[1 - s].push(g); }
  if (moved) for (const s of [0, 1]) while (cols[s].length > cols[1 - s].length + 2) {
    const g = cols[s].reduce((a, b) => Math.abs(a.ax - W / 2) < Math.abs(b.ax - W / 2) ? a : b);
    if (Math.abs(g.ax - W / 2) > W * .12) break;
    cols[s].splice(cols[s].indexOf(g), 1); g.side = 1 - s; cols[1 - s].push(g);
  }
  cols.forEach((c, s) => {
    c.sort((a, b) => moved ? a.ay - b.ay : a.rank - b.rank);
    const place = () => {
      let y = top, lim = bot - (small ? 0 : s * 22); // ข้างขวาเว้นที่ให้แถบปุ่ม
      c.forEach(g => { g.ty = Math.max(y, g.ay - 12); y = g.ty + gap; });
      for (let i = c.length - 1; i >= 0; i--) { c[i].ty = Math.min(c[i].ty, lim); lim = c[i].ty - gap; }
    };
    place();
    if (moved) {
      // เส้นของป้ายที่ติดกันไขว้กัน สลับที่กัน
      const end = g => [s ? W - g.w - pad : pad + g.w, g.ty + g.h / 2], ccw = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      const cross = (g, k) => { const a = end(g), b = [g.ax, g.ay], p = end(k), q = [k.ax, k.ay]; return ccw(a, b, p) * ccw(a, b, q) < 0 && ccw(p, q, a) * ccw(p, q, b) < 0; };
      for (let n = 0, go = true; go && n < c.length; n++) { go = false; for (let i = 0; i + 1 < c.length; i++) if (cross(c[i], c[i + 1])) { [c[i], c[i + 1]] = [c[i + 1], c[i]]; place(); go = true; } }
      c.forEach((g, i) => g.rank = i);
    }
    for (const g of c) {
      const tx = s ? W - g.w - pad : pad, k = snap || g.x == null ? 1 : .18;
      g.x = mix(g.x ?? tx, tx, k); g.y = mix(g.y, g.ty, k);
      g.b.style.transform = `translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px)`;
      const ex = g.x + g.w / 2 < g.ax ? g.x + g.w : g.x;
      g.ln.firstChild.setAttribute('d', `M${ex.toFixed(1)} ${(g.y + g.h / 2).toFixed(1)}L${g.ax.toFixed(1)} ${g.ay.toFixed(1)}`);
      g.ln.lastChild.setAttribute('cx', g.ax.toFixed(1)); g.ln.lastChild.setAttribute('cy', g.ay.toFixed(1));
    }
  });
}

/* เครื่องช้า: ถ้าภาพต่ำกว่า 25 ภาพต่อวินาทีติดกันราว 2 วินาที ลดความละเอียดและปิดเงา */
let last = 0, tick = 0, low = false, slow = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, .1); last = now;
  if (!ui || document.hidden) return;
  const { L, st, B } = ui;
  L.tick?.(st, dt);
  ui.lab?.paint(dt); ui.pull?.();
  const live = L.live(st);
  if (live !== ui.live) $('.live').innerHTML = ui.live = live;
  if ((ui.tab === 'controls' || ui.tab === 'overview') && st.playing && ++tick % 6 === 0 && L.tick) sync();
  if (!gl) return;
  B.m.update(dt);
  if (B.m.eye) { const y = B.m.eye() - orbit.target.y; orbit.target.y += y; cam.position.y += y; }   // โมเดลที่สูงต่ำเปลี่ยนได้ ให้กล้องเลื่อนตาม
  orbit.update();
  gl.render(scene, cam);
  if (!low && (slow = dt > .04 ? slow + dt : Math.max(0, slow - dt * 2)) > 2) { low = true; sun.castShadow = false; resize(); }
  layoutTags();
}

/* ---------- เส้นทาง: /chang/<ช่าง>/#<รหัสบท> ---------- */
let turn = 0;
async function route() {
  const n = ++turn, want = location.hash.slice(1), list = ready(trade), id = list.some(r => r.id === want) ? want : list[0].id;
  main.setAttribute('aria-busy', 'true');
  const L = await lesson(trade, id).catch(() => null);
  if (!L && await window.changFresh?.()) return;   // ไฟล์คนละรุ่น ดึงใหม่แล้วกำลังเปิดหน้าซ้ำ
  if (n !== turn) return;   // กดบทอื่นไปแล้วระหว่างรอ
  main.removeAttribute('aria-busy');
  scrollTo(0, 0);
  if (!L) {
    ui = null; current = null;
    main.innerHTML = '<div class="err"><p><b>โหลดบทเรียนไม่สำเร็จ</b><br>ตรวจสัญญาณอินเทอร์เน็ตแล้วลองใหม่</p><button class="btn fill">ลองใหม่</button></div>';
    $('.err .btn').onclick = async () => { if (!await window.changFresh?.(true)) location.reload(); };
    return;
  }
  document.title = `${L.title} · ${TRADES[trade].name} · ห้องช่าง 3 มิติ`;
  initGL();
  lessonPage(trade, L);
}
addEventListener('hashchange', route);
// สำหรับหน้าต่างส่งความเห็น (help.js): แท็บและค่าที่ปรับไว้ตอนนี้
window.changNow = () => ui && { tab: TABS.find(x => x[0] === ui.tab)?.[1], settings: ui.L.controls.filter(c => c.key).map(c => { const v = ui.st[c.key]; return `${c.label}: ${c.options ? c.options.find(o => o[0] === v)?.[1] ?? v : c.fmt ? c.fmt(v) : v}`; }).join(', ').replace(/<[^>]*>/g, '') };
// สำหรับผู้ทำบทเรียน: คืนภาพย่อเป็น data URL
window.changShot = async (t, id) => { const L = await lesson(t, id); initGL(); return portrait(model(t, L)); };

// ฉลากบนโมเดลวาดด้วยฟอนต์ของเว็บ จึงรอฟอนต์ก่อน แต่ไม่เกิน 2.5 วินาที ระหว่างนั้นโหลดบทไปพร้อมกัน
const first = location.hash.slice(1);
if (ready(trade).some(r => r.id === first) || !first) lesson(trade, first || ready(trade)[0].id).catch(() => {});
const fonts = Promise.all(['600 40px Kanit', '700 40px Kanit', '500 40px "IBM Plex Sans Thai"', '600 40px "IBM Plex Sans Thai"', '700 40px "IBM Plex Sans Thai"'].map(f => document.fonts.load(f, 'กA'))).catch(() => {});
await Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]);
await route();
// การ์ดจอเตรียมผิววัสดุครั้งแรกใช้เวลา ให้เสร็จก่อนแล้วค่อยเปิดม่าน
if (gl && ui) { await gl.compileAsync(scene, cam).catch(() => {}); if (ui) gl.render(scene, cam); }
performance.mark('ready');
load.classList.add('off'); setTimeout(() => load.remove(), 350);
requestAnimationFrame(loop);
