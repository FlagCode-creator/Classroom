/* ห้องลองโค้ด: แท็บ "โค้ด" ของบทที่มี L.lab = { tasks: [{ name, ask, hint, code, check }], io(st), use, set, note }
   use = ตัวปรับค่าที่ให้เล่นระหว่างรัน (key ของ L.controls หรือออบเจกต์แบบเดียวกัน) set = สถานะที่ตั้งให้ตอนเปิดแท็บ คืนค่าเดิมเมื่อออก
   โค้ดรันด้วย ino.js โมเดลอ่านผลจาก st.sketch ตอน st.program เป็น 'code' ร่างของผู้เรียนเก็บในเครื่องนั้นเอง */
import { start, trial } from './ino.js';

const KEY = 'chang.code', safe = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (k, v) => { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), [k]: v })); } catch { /* โหมดส่วนตัว: ไม่จำก็ยังลองได้ */ } };
const INK = /(\/\/.*)|("(?:\\.|[^"\\])*"?)|\b(void|int|long|unsigned|byte|bool|boolean|float|const|String|char|if|else|for|while|do|switch|case|default|return|break|continue|sizeof|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|LED_BUILTIN|true|false)\b|\b(\d[\w.]*)|([A-Za-z_][\w.]*(?=\s*\())/g;
const tint = l => { let out = '', at = 0; for (const m of l.matchAll(INK)) { const k = 'cskNf'[[1, 2, 3, 4, 5].findIndex(i => m[i] != null)]; out += `${safe(l.slice(at, m.index))}<i class="${k}">${safe(m[0])}</i>`; at = m.index + m[0].length; } return out + safe(l.slice(at)); };
/** จุดที่แตะปรับได้: ตัวเลขใน delay( ) ที่ไม่อยู่ในหมายเหตุ */
export const knobs = src => src.split('\n').flatMap((l, i) => [...l.split('//')[0].matchAll(/\bdelay\s*\(\s*(\d+)\s*\)/g)].map(m => ({ line: i, at: m.index + m[0].indexOf(m[1]), v: +m[1], len: m[1].length }))).slice(0, 4);
export const nudge = (v, d) => { const by = v < 100 || v === 100 && d < 0 ? 10 : 100; return Math.min(60000, Math.max(10, Math.round((v + d * by) / by) * by)); };

export function mount({ body, L, st, key, play, panel }) {
  const T = L.lab.tasks, mem = { at: 0, src: {}, ok: {}, ...load()[key] }, before = { program: st.program }, use = (L.lab.use || []).map(k => typeof k === 'string' ? L.controls.find(c => (c.key || c.label) === k) : k);
  for (const k in L.lab.set) before[k] = st[k]; Object.assign(st, L.lab.set);
  if (!T[mem.at]) mem.at = 0;
  let undo = null, dirty = false, shown = '', tick = 0, log = '';
  body.onclick = body.oninput = null;
  body.innerHTML = `<div class="code-lab"><h2>ลองเขียนโค้ด</h2><p>แก้โค้ด กดรัน แล้วดูผลที่โมเดล</p>
    <fieldset class="seg"><legend>เลือกโจทย์</legend><div class="pickt"></div></fieldset><p class="ask"></p><details><summary>คำใบ้</summary><p></p></details>
    <div class="ed"><div><pre aria-hidden="true"></pre><textarea aria-label="โค้ด Arduino" aria-describedby="lab-say" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" wrap="off"></textarea></div></div>
    <div class="acts"><button class="btn fill" data-a="run"></button><button class="btn" data-a="check">ตรวจโจทย์</button><button class="btn" data-a="copy">คัดลอก</button><button class="btn" data-a="reset"></button></div>
    <p class="now"></p><div id="lab-say" role="status"></div><div class="knobs"></div>
    <div class="use"></div>${L.lab.note ? `<p class="note">${L.lab.note}</p>` : ''}
    <div class="mon"><p><b>Serial Monitor</b><button class="btn" data-a="clear">ล้าง</button></p><pre tabindex="0" aria-label="ข้อความจาก Serial"></pre></div></div>`;
  const $ = s => body.querySelector(s), ta = $('textarea'), pre = $('.ed pre'), dial = panel($('.use'), use), say = (html, kind = '') => { const b = $('#lab-say'); b.className = kind; b.innerHTML = html; };
  const bug = e => { say(`<b>บรรทัด ${e.line}</b> ${safe(e.message)}`, 'bad'); ta.setAttribute('aria-invalid', 'true'); ink(e.line, 'err'); };
  const keep = () => { mem.src[mem.at] = ta.value; save(key, mem); };

  function ink(line = 0, cls = 'on') { const k = ta.value + '\0' + line + cls; if (k === shown) return; shown = k; pre.innerHTML = ta.value.split('\n').map((l, i) => `<span${i + 1 === line ? ` class="${cls}"` : ''}>${tint(l) || ' '}</span>`).join(''); }
  function dials() {
    $('.knobs').innerHTML = knobs(ta.value).map((k, i) => `<div><span>บรรทัด ${k.line + 1} รอ</span><button class="btn" data-k="${i}" data-d="-1" aria-label="ลดเวลารอบรรทัด ${k.line + 1}">−</button><b>${k.v.toLocaleString()} ms</b><button class="btn" data-k="${i}" data-d="1" aria-label="เพิ่มเวลารอบรรทัด ${k.line + 1}">+</button></div>`).join('');
  }
  function face() {
    const on = !!st.sketch; $('[data-a=run]').textContent = !on ? 'รันโค้ด' : dirty ? 'รันโค้ดที่แก้' : 'หยุด';
    $('[data-a=reset]').textContent = undo == null ? 'คืนโค้ดเดิม' : 'เอาโค้ดที่แก้กลับมา'; $('[data-a=reset]').disabled = undo == null && ta.value === T[mem.at].code; dial();
  }
  function edited() { dirty = true; undo = null; ta.removeAttribute('aria-invalid'); say(''); ink(); dials(); keep(); face(); }
  function task(i) {
    mem.at = i; const t = T[i]; ta.value = mem.src[i] ?? t.code; undo = null; stop(); say(''); ta.removeAttribute('aria-invalid'); save(key, mem);
    $('.pickt').innerHTML = T.map((x, j) => `<button data-t="${j}" aria-pressed="${j === i}">${x.name}${mem.ok[j] ? ' <span role="img" aria-label="ผ่านแล้ว">✓</span>' : ''}</button>`).join('');
    $('.ask').textContent = t.ask; const h = $('details'); h.hidden = !t.hint; h.open = false; h.lastElementChild.textContent = t.hint || ''; $('[data-a=check]').hidden = !t.check;
    st.src = ta.value.split('\n'); st.rev = (st.rev || 0) + 1; ink(); dials(); face(); $('.ed').scrollTo(0, 0);
  }
  function stop() { st.sketch = null; dirty = false; }
  function run(quiet) {
    try { st.sketch = start(ta.value, L.lab.io(st)); } catch (e) { stop(); face(); bug(e); return false; }
    st.src = ta.value.split('\n'); st.rev = (st.rev || 0) + 1; dirty = false; log = ''; ta.removeAttribute('aria-invalid'); if (!quiet) say(''); play(); face(); return true;
  }
  st.again = () => st.sketch && run();   // ปุ่มรีเซ็ตบนบอร์ด
  function check() {
    const i = mem.at; let wrong; try { wrong = T[i].check(ta.value, trial); } catch (e) { stop(); face(); return bug(e); }
    run(true); if (wrong) return say(`<b>ยังไม่ผ่าน</b> ${safe(wrong)}`, 'bad');
    mem.ok[i] = 1; keep(); $(`[data-t="${i}"]`).innerHTML = `${T[i].name} <span role="img" aria-label="ผ่านแล้ว">✓</span>`; say(`<b>ผ่านแล้ว</b> โค้ดทำงานตรงตามโจทย์${T[i + 1] ? ' <button class="btn" data-t="' + (i + 1) + '">โจทย์ถัดไป</button>' : ''}`, 'good');
  }
  const DO = {
    run() { if (st.sketch && !dirty) { stop(); face(); ink(); } else run(); }, check, clear() { if (st.sketch) st.sketch.serial = ''; log = ''; $('.mon pre').textContent = ''; },
    reset() { const back = undo; if (back == null) { const mine = ta.value; ta.value = T[mem.at].code; edited(); undo = mine; } else { ta.value = back; edited(); } face(); },
    async copy(b) { try { await navigator.clipboard.writeText(ta.value); b.textContent = 'คัดลอกแล้ว'; } catch { ta.select(); b.textContent = 'กดคัดลอกเอง'; } setTimeout(() => b.textContent = 'คัดลอก', 1800); }
  };
  body.firstElementChild.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) return task(+b.dataset.t); if (b.dataset.a) return DO[b.dataset.a](b);
    if (b.dataset.k) { const { k, d } = b.dataset, x = knobs(ta.value)[k], ls = ta.value.split('\n'), was = !!st.sketch; ls[x.line] = ls[x.line].slice(0, x.at) + nudge(x.v, +d) + ls[x.line].slice(x.at + x.len); ta.value = ls.join('\n'); edited(); $(`[data-k="${k}"][data-d="${d}"]`).focus({ preventScroll: true }); if (was) run(); }
  };
  ta.oninput = edited;
  // จอมือถือ: กล่องโมเดลย่อระหว่างพิมพ์ รอให้การแตะปุ่มจบก่อนค่อยขยายกลับ ไม่อย่างนั้นปุ่มเลื่อนหนีนิ้วและการกดหาย
  let back; ta.onfocus = () => { clearTimeout(back); $('.ed').classList.add('typing'); }; ta.onblur = () => { back = setTimeout(() => ta.parentElement?.closest('.ed')?.classList.remove('typing'), 300); };
  st.program = 'code'; task(mem.at);
  return {
    /** เรียกทุกเฟรม แต่อัปเดตหน้าจอราว 10 ครั้งต่อวินาที */
    paint() {
      if (++tick % 6) return; const s = st.sketch; face();
      if (s?.error && !dirty && ta.getAttribute('aria-invalid') !== 'true') bug(s.error);
      $('.now').textContent = !s ? 'ยังไม่ได้รัน' : s.error ? 'โปรแกรมหยุดแล้ว' : !st.playing ? 'พักอยู่ กดเล่นที่โมเดลเพื่อรันต่อ' : `กำลังรัน ${(s.time / 1000).toFixed(1)} วินาที${dirty ? ' (โค้ดก่อนแก้)' : ''}`;
      if (!s) return; if (!s.error && !dirty) ink(s.line);
      if (s.warn.length && !$('#lab-say').innerHTML) say(s.warn.map(w => `<b>ข้อสังเกต บรรทัด ${w.line}</b> ${safe(w.message)}`).join('<br>'), 'warn');
      if (s.serial !== log) { log = s.serial; const m = $('.mon pre'); m.textContent = log; m.scrollTop = m.scrollHeight; }
    },
    leave() { stop(); st.again = null; Object.assign(st, before); if (st.program === 'code') st.program = L.state.program; }
  };
}
