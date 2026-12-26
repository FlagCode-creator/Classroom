/* เกมหาชิ้นส่วน (แท็บเกม): บอกชื่อ แล้วให้แตะชิ้นนั้นบนโมเดลที่แยกออก เล่นคนเดียวหรือผลัดกัน 2–4 ทีม
   บทที่มี L.hunt = { show: ชื่อหมวด, ids: หมวด → รหัสชิ้น } เล่นได้ คะแนนอยู่ในเครื่องที่เล่นเท่านั้น */

/** กติกา ไม่ยุ่งกับหน้าจอ: ถูกครั้งแรก 2 คะแนน ถูกหลังพลาดหนึ่งครั้งหรือหลังขอคำใบ้ 1 คะแนน พลาดสองครั้ง ข้าม หรือหมดเวลา ได้ 0 และเฉลย */
export function makeGame({ ids, teams = 1, per = 10, limit = 30, rnd = Math.random }) {
  const a = [...ids]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const rounds = Math.max(1, Math.min(per, Math.floor(a.length / teams))), list = a.slice(0, rounds * teams);   // ทุกทีมได้จำนวนข้อเท่ากัน ไม่มีชิ้นซ้ำ
  const lose = () => { g.phase = 'lost'; g.miss.push(g.id); };
  const g = {
    list, rounds, i: 0, pts: Array(teams).fill(0), miss: [], time: 0, left: limit, tries: 0, hinted: false, got: 0, phase: 'ask',   // ask → right | lost → ask … → end
    get id() { return list[g.i]; }, get team() { return g.i % teams; },
    answer(id) {
      if (g.phase !== 'ask' || !id) return null;
      if (id === g.id) { g.got = g.tries || g.hinted ? 1 : 2; g.pts[g.team] += g.got; g.phase = 'right'; return 'right'; }
      if (++g.tries < 2) return 'wrong';
      lose(); return 'lost';
    },
    hint() { if (g.phase === 'ask') g.hinted = true; },
    skip() { if (g.phase === 'ask') lose(); },
    /** คืน true เมื่อหมดเวลาพอดี */
    tick(dt) { if (g.phase !== 'ask') return false; g.time += dt; if (!limit || (g.left -= dt) > 0) return false; g.left = 0; lose(); return true; },
    next() { if (g.phase !== 'right' && g.phase !== 'lost') return; if (++g.i === list.length) { g.phase = 'end'; return; } Object.assign(g, { phase: 'ask', left: limit, tries: 0, hinted: false, got: 0 }); }
  };
  return g;
}
/** อันดับทีม คะแนนเท่ากันได้อันดับเดียวกัน */
export const rank = pts => pts.map((p, i) => ({ i, p, n: 1 + pts.filter(q => q > p).length })).sort((a, b) => b.p - a.p || a.i - b.i);
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const spell = s => { const m = Math.floor(s / 60), r = Math.floor(s % 60); return [m && `${m} นาที`, (r || !m) && `${r} วินาที`].filter(Boolean).join(' '); };
/** สถิติเล่นคนเดียว: คะแนนมากกว่าชนะ คะแนนเท่ากันดูเวลา */
export const better = (a, b) => !b || a.p > b.p || a.p === b.p && a.t < b.t;

const TEAM = [['ทีมแดง', '#c4241c'], ['ทีมน้ำเงิน', '#1f5fae'], ['ทีมเขียว', '#15803d'], ['ทีมม่วง', '#7e3aa8']];
const opt = { show: 'all', teams: 1, per: 10, limit: 30 };   // จำค่าที่เลือกไว้จนกว่าจะปิดหน้า
const best = { all() { try { return JSON.parse(localStorage.getItem('chang.hunt')) || {}; } catch { return {}; } }, put(k, v) { try { localStorage.setItem('chang.hunt', JSON.stringify({ ...this.all(), [k]: v })); } catch { /* โหมดส่วนตัว: เล่นได้ แต่ไม่จำสถิติ */ } } };

/** env: body, stage, L, st, key, small (จอมือถือ), show(id, ป้าย) เน้นชิ้น, begin(เต็มจอ), finish() */
export function mount({ body, stage, L, st, key, small, show, begin, finish }) {
  const part = id => L.parts.find(p => p.id === id), name = id => part(id).name, $ = s => hud.querySelector(s);
  let g = null, hud = null, flash = 0, before = null;
  const SETS = [
    ['show', 'หาจากหมวดไหน', Object.entries(L.hunt.show)],
    ['teams', 'เล่นแบบไหน', [[1, 'คนเดียว'], [2, '2 ทีม'], [3, '3 ทีม'], [4, '4 ทีม']]],
    ['per', 'จำนวนข้อ', [[5, '5 ข้อ'], [10, '10 ข้อ'], [20, '20 ข้อ']]],
    ['limit', 'เวลาต่อข้อ', [[30, '30 วินาที'], [60, '60 วินาที'], [0, 'ไม่จับเวลา']]]
  ];
  const recKey = () => [key, opt.show, opt.per].join('/');
  function setup() {
    const n = Math.min(opt.per, Math.floor(L.hunt.ids(opt.show).length / opt.teams)), b = opt.teams === 1 && best.all()[recKey()];
    body.innerHTML = `<h2>เกมหาชิ้นส่วน</h2><p>เกมบอกชื่อ แล้วให้แตะชิ้นนั้นบนโมเดล หมุนและซูมหาได้</p>
      <p class="note">ตอบถูกครั้งแรกได้ 2 คะแนน ถูกหลังพลาดหนึ่งครั้งหรือใช้คำใบ้ได้ 1 คะแนน พลาดสองครั้ง เกมจะเฉลย</p>
      ${SETS.map(([k, t, o]) => `<fieldset class="ctl seg"><legend>${t}${k === 'per' && opt.teams > 1 ? 'ต่อทีม' : ''}</legend><div>${o.map(([v, w]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${opt[k] === v}">${w}</button>`).join('')}</div></fieldset>`).join('')}
      ${n < opt.per ? `<p class="note">หมวดนี้มี ${L.hunt.ids(opt.show).length} ชิ้น จึงเล่นได้${opt.teams > 1 ? 'ทีมละ' : ''} ${n} ข้อ</p>` : ''}
      <p class="acts"><button class="btn fill" data-go="0">${g ? 'เริ่มใหม่' : 'เริ่มเล่น'}</button>${small ? '' : '<button class="btn" data-go="1">เริ่มแบบเต็มจอ</button>'}</p>
      ${b ? `<p>สถิติดีที่สุดในเครื่องนี้ <b>${b.p} คะแนน</b> ใช้เวลา ${spell(b.t)}</p>` : ''}`;
    body.onclick = e => {
      const c = e.target.closest('[data-k]'), s = e.target.closest('[data-go]');
      if (c) { const { k, v } = c.dataset; opt[k] = k === 'show' ? v : +v; setup(); body.querySelector(`[data-k="${k}"][data-v="${v}"]`).focus({ preventScroll: true }); }
      if (s) start(small || s.dataset.go === '1');
    };
  }
  function start(wide) {
    stop();
    before = { show: st.show, e: st.e, auto: st.auto };
    g = makeGame({ ids: L.hunt.ids(opt.show), teams: opt.teams, per: opt.per, limit: opt.limit });
    Object.assign(st, { show: opt.show, e: 100, auto: 'off' });
    hud = document.createElement('div'); hud.className = 'hunt'; stage.append(hud); stage.classList.add('hunting');
    hud.onclick = e => { const b = e.target.closest('[data-h]')?.dataset.h; if (b === 'hint') { g.hint(); ask(); } if (b === 'skip') { g.skip(); shown(); } if (b === 'next') next(); if (b === 'again') start(stage.classList.contains('full')); if (b === 'quit') { stop(); finish(); setup(); } };
    begin(wide); setup(); ask();
  }
  const who = () => opt.teams > 1 ? `<i class="who" style="--k:${TEAM[g.team][1]}">${TEAM[g.team][0]}</i>` : '';
  const score = () => g.pts.map((p, i) => `<span style="--k:${opt.teams > 1 ? TEAM[i][1] : 'var(--ink)'}"${opt.teams > 1 && i === g.team ? ' class="now"' : ''} aria-label="${opt.teams > 1 ? TEAM[i][0] : 'คะแนน'} ${p}">${p}</span>`).join('');
  /** หน้าจอระหว่างข้อ: say = [ชนิด, ข้อความ] ใต้คำถาม */
  function draw(say, acts) {
    hud.innerHTML = `<div class="ask"><b class="clock"></b><p role="status"><small>${who()}ข้อ ${Math.floor(g.i / opt.teams) + 1} จาก ${g.rounds}</small><b>${name(g.id)}</b></p><div class="pts">${score()}</div></div>
      ${say ? `<p class="told ${say[0]}" role="status">${say[1]}</p>` : ''}<div class="do">${acts}<button class="btn" data-h="quit">เลิกเล่น</button></div>`;
    tickTock();
  }
  const ask = say => draw(say || g.hinted && ['tip', part(g.id).text], `${g.hinted ? '' : '<button class="btn" data-h="hint">คำใบ้</button>'}<button class="btn" data-h="skip">ข้าม</button>`);
  /** ตอบแล้ว: ชี้ชิ้นที่ถูกพร้อมป้ายชื่อ และบอกหน้าที่ของชิ้นนั้น */
  function shown(late) {
    const ok = g.phase === 'right', last = g.i + 1 === g.list.length; flash = 0; show(g.id, true);
    draw([ok ? 'good' : 'bad', `<b>${ok ? `ถูกต้อง +${g.got}` : late ? 'หมดเวลา อยู่ตรงนี้' : 'อยู่ตรงนี้'}</b> ${part(g.id).text}`], `<button class="btn fill" data-h="next">${last ? 'ดูผล' : 'ข้อต่อไป'}</button>`);
    $('[data-h=next]').focus({ preventScroll: true });
  }
  function next() { g.next(); show(null); if (g.phase === 'end') result(); else ask(); }
  function result() {
    const solo = opt.teams === 1, R = rank(g.pts), top = R.filter(r => r.n === 1), me = { p: g.pts[0], t: g.time }, was = best.all()[recKey()], full = g.rounds * 2;
    const rec = solo && me.p && better(me, was) ? '<p><b>สถิติใหม่ของเครื่องนี้</b></p>' : ''; if (rec) best.put(recKey(), me);
    hud.innerHTML = `<div class="card-end" role="dialog" aria-labelledby="end-h"><h2 id="end-h">${solo ? `ได้ ${me.p} จาก ${full} คะแนน` : top.length === 1 ? `${TEAM[top[0].i][0]}ชนะ` : 'เสมอกัน'}</h2>
      ${solo ? `<p>ใช้เวลา ${spell(me.t)}</p>${rec}` : `<ol>${R.map(r => `<li style="--k:${TEAM[r.i][1]}"><i>${r.n}</i>${TEAM[r.i][0]}<b>${r.p} คะแนน</b></li>`).join('')}</ol>`}
      ${g.miss.length ? `<p class="missed">ชิ้นที่ยังหาไม่เจอ: ${g.miss.map(name).join(', ')}</p>` : '<p>หาเจอครบทุกชิ้น</p>'}
      <p class="acts"><button class="btn fill" data-h="again">เล่นอีกครั้ง</button><button class="btn" data-h="quit">ปิด</button></p></div>`;
    setup(); $('[data-h=again]').focus({ preventScroll: true });
  }
  function tickTock() { const c = $('.clock'); if (!c) return; const t = opt.limit ? String(Math.ceil(g.left)) : clock(g.time); if (c.textContent !== t) c.textContent = t; c.classList.toggle('hurry', !!opt.limit && g.left <= 5 && g.phase === 'ask'); }
  function stop() { if (!g) return; g = null; hud.remove(); hud = null; flash = 0; stage.classList.remove('hunting'); show(null); Object.assign(st, before); }
  setup();
  return {
    get hunting() { return !!g; },
    /** at(dx, dy) = รหัสชิ้นที่อยู่ห่างจากจุดแตะ; นิ้วใหญ่กว่าชิ้นเล็ก จึงนับว่าถูกเมื่อชิ้นที่ถามอยู่ในระยะ r */
    tap(at, r) {
      if (!g || g.phase !== 'ask') return;
      let id = at(0, 0);
      if (id !== g.id) for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) { const n = at(x * r, y * r); if (n === g.id) { id = n; break; } id ||= n; }
      const a = g.answer(id);
      if (a === 'wrong') { show(id); flash = 1.4; ask(['bad', `<b>นั่นคือ${name(id)}</b> ลองอีกครั้ง`]); }
      else if (a) shown();
    },
    paint(dt) { if (!g) return; if (g.tick(dt)) shown(true); if (flash > 0 && (flash -= dt) <= 0) show(null); tickTock(); },
    leave() { if (g) { stop(); finish(); } }
  };
}
