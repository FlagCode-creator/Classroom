/* ปุ่มมุมขวาบนของห้องช่าง 3 มิติ: ? = วิธีใช้เบื้องต้น, จดหมาย = ส่งความเห็นถึงครู (ลงชีต Feedback ผ่าน Apps Script)
   ปุ่มอยู่ใน HTML ของแต่ละหน้า ไฟล์นี้สร้างหน้าต่างตอนกดครั้งแรก; window.changNow มาจาก app.js เฉพาะหน้าบทเรียน */
{
  const $ = (s, r = document) => r.querySelector(s);
  const icon = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const sheet = (id, title, html) => {
    const d = document.createElement('dialog');
    d.className = 'sheet'; d.id = id; d.setAttribute('aria-labelledby', id + '-h');
    d.innerHTML = `<header><h2 id="${id}-h">${title}</h2><button type="button" class="shut" aria-label="ปิด">${icon('M6 6l12 12M18 6L6 18')}</button></header><div class="in">${html}</div>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.shut')) d.close(); });
    return document.body.appendChild(d);
  };

  // วิธีใช้
  const TOOLS = [['M8 5v14M16 5v14', 'หยุดหรือเล่นภาพเคลื่อนไหว'], ['M3 12V4h8l10 10-8 8zM7.500 8.500h.01', 'สลับป้าย: ชื่อครบ เฉพาะจุด หรือซ่อนทั้งหมด'], ['M12 5v14M5 12h14', 'ซูมเข้า'], ['M5 12h14', 'ซูมออก'], ['M20 11a8 8 0 1 0-2.300 5.700M20 4v7h-7', 'หมุนโมเดลทีละ 45 องศา'], ['M4 11l8-7 8 7M6 10v10h12V10', 'กลับไปมุมมองแรก'], ['M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', 'ดูโมเดลเต็มหน้าจอ กดซ้ำเพื่อออก']];
  const TABS = [['ภาพรวม', 'อ่านก่อนว่าเรื่องนี้คืออะไร'], ['ชิ้นส่วน', 'แตะชื่อเพื่อดูว่าชิ้นนั้นอยู่ตรงไหน'], ['ขั้นตอน', 'ดูการทำงานทีละขั้น'], ['ปรับค่า', 'ลองเปลี่ยนค่าแล้วดูผลที่โมเดล กดคืนค่าเดิมเพื่อเริ่มใหม่'], ['โค้ด', 'มีในบท Arduino และ ESP32 ของช่างคอม แก้โค้ดแล้วกดรัน โมเดลจะทำตาม'], ['เกม', 'มีในบทรถยนต์และมอเตอร์ไซค์ แยกชิ้นส่วน แตะหาชิ้นตามชื่อ เล่นคนเดียวหรือแข่งเป็นทีม'], ['ทดสอบ', 'ตอบครบทุกข้อ นับว่าเรียนจบบทนั้น']];
  const guide = () => sheet('guide', 'วิธีใช้เบื้องต้น', `
    <h3>1. เลือกบทเรียน</h3><p>เลือกช่างที่แถบบน กดปุ่ม <b>เลือกหมวด</b> แล้วเลือกบทจากการ์ดด้านล่าง ปัดการ์ดไปทางซ้ายเพื่อดูบทถัดไป ถ้ารู้ชื่อเรื่องแล้ว พิมพ์ค้นหาได้ในหน้ารวมช่างและในปุ่มเลือกหมวด</p>
    <h3>2. ดูโมเดล</h3><p>ใช้นิ้วเดียวลากเพื่อหมุน ใช้สองนิ้วถ่างหรือหุบเพื่อซูม ถ้าใช้คอม ให้ลากเมาส์และเลื่อนล้อเมาส์ แตะป้ายชื่อเพื่ออ่านว่าชิ้นนั้นทำหน้าที่อะไร บนมือถือ ป้ายย่อเป็นจุดเพื่อไม่ให้บังโมเดล แตะจุดแล้วชื่อจะขึ้น กดปุ่มป้ายเพื่อซ่อนจุดทั้งหมด กดอีกครั้งเพื่อดูทุกชื่อ</p>
    <ul class="keys">${TOOLS.map(([d, t]) => `<li>${icon(d)}<span>${t}</span></li>`).join('')}</ul>
    <h3>3. เรียนตามแท็บ</h3><dl>${TABS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    <p>ในบทช่างไฟฟ้า แตะกรอบเส้นประในผังวงจรเพื่อเปลี่ยนค่าได้เลย ภาพไหนเล็กไป กด <b>ขยายภาพ</b> ใต้ภาพนั้น</p>
    <h3>4. ความคืบหน้า</h3><p>เว็บจำบทที่เรียนจบไว้ในเครื่องที่ใช้อยู่ ถ้าเปลี่ยนเครื่องหรือล้างข้อมูลเบราว์เซอร์ จะเริ่มนับใหม่</p>
    <h3>5. ถ้าใช้งานไม่ได้</h3><p>ถ้าโมเดลไม่ขึ้นหรือภาพค้าง ให้โหลดหน้าใหม่ ถ้ายังไม่หาย กดรูปจดหมายที่มุมขวาบนเพื่อบอกครู</p>`);

  // ฟีดแบ็ก
  const KINDS = [['bug', 'พบข้อผิดพลาด'], ['idea', 'ข้อเสนอแนะ'], ['ask', 'คำถาม']];
  const ERR = { rate_limited: 'ส่งบ่อยเกินไป รอ 1 นาทีแล้วกดส่งใหม่', bad_request: 'ส่งไม่ได้ ลองตรวจข้อความอีกครั้ง' };
  const about = () => {
    const u = navigator.userAgent, has = l => (l.find(([r]) => r.test(u)) || [])[1], now = window.changNow?.() || {};
    const os = has([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac']]) || 'เครื่องอื่น';
    const app = has([[/FBAN|FBAV|Messenger/, 'เปิดใน Facebook'], [/ Line\//, 'เปิดใน LINE'], [/Edg/, 'Edge'], [/CriOS|Chrome/, 'Chrome'], [/FxiOS|Firefox/, 'Firefox'], [/Safari/, 'Safari']]) || 'เบราว์เซอร์อื่น';
    return { page: document.title.replace(' · ห้องช่าง 3 มิติ', '') + (now.tab ? ` · แท็บ${now.tab}` : ''), settings: now.settings || '', short: `${os} · ${app}`, device: `${os} · ${app} · ${innerWidth}×${innerHeight} · ${u}` };
  };
  const visitor = () => { try { return JSON.parse(localStorage.getItem('kf.visitor') || '""'); } catch { return ''; } };
  const mail = () => {
    const d = sheet('mail', 'ส่งความเห็นถึงครู', `<form novalidate>
      <fieldset><legend>เรื่องที่จะส่ง</legend><div class="kinds">${KINDS.map(([k, n], i) => `<label><input type="radio" name="kind" value="${k}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('')}</div></fieldset>
      <label class="f">ข้อความ<textarea name="message" rows="5" maxlength="1000" aria-describedby="mail-s" placeholder="เช่น ป้ายในโมเดลอ่านไม่ออก"></textarea></label>
      <label class="f">ชื่อ (ไม่ใส่ก็ได้)<input name="name" maxlength="80" autocomplete="name"></label>
      <p class="with"></p><p class="say" id="mail-s" role="status"></p><button class="btn fill" type="submit">ส่งถึงครู</button></form>
      <div class="sent" hidden><p><b>ส่งแล้ว ขอบคุณ</b></p><p>ครูจะเห็นข้อความนี้คนเดียว ถ้าถามคำถามไว้ ให้ถามครูในห้องเรียนอีกครั้งได้ เพราะเว็บนี้ตอบกลับไม่ได้</p><button type="button" class="btn" data-again>ส่งอีกข้อความ</button></div>`);
    const f = $('form', d), say = (t, bad) => { const p = $('.say', d); p.textContent = t; p.classList.toggle('bad', !!bad); }, sent = on => { f.hidden = on; $('.sent', d).hidden = !on; };
    $('[data-again]', d).onclick = () => { sent(false); f.message.focus(); };
    f.onsubmit = async e => {
      e.preventDefault();
      const message = f.message.value.trim(), btn = $('[type=submit]', f), a = about();
      if (btn.disabled) return;
      if (!message) { say('พิมพ์ข้อความก่อน แล้วกดส่ง', true); return f.message.focus(); }
      btn.disabled = true; say('กำลังส่ง อาจใช้เวลาถึง 20 วินาที');
      try {
        const res = await fetch(window.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'feedback', kind: f.kind.value, message, name: f.name.value, page: a.page, settings: a.settings, device: a.device, visitor: visitor() }) });
        const r = await res.json();
        if (!r.ok) throw Object.assign(new Error(r.error), { say: ERR[r.error] });
        f.message.value = ''; say(''); sent(true); $('.sent .btn', d).focus();
      } catch (err) { say(err.say || 'ส่งไม่สำเร็จ ข้อความยังอยู่ ตรวจอินเทอร์เน็ตแล้วกดส่งอีกครั้ง', true); }
      btn.disabled = false;
    };
    d.ready = () => { const a = about(); $('.with', d).textContent = `ส่งไปพร้อมข้อความ: ${a.page} · ${a.short}${a.settings ? ' และค่าที่ปรับไว้ในบทนี้' : ''} อย่าใส่รหัสผ่านหรือ PIN`; if (!$('.sent', d).hidden && !f.message.value) sent(false); };
    return d;
  };

  const made = {}, open = (k, make) => { const d = made[k] ??= make(); d.ready?.(); d.showModal(); $('.in', d).scrollTop = 0; };
  $('[data-help]').onclick = () => open('guide', guide);
  const m = $('[data-mail]'); if (window.API_URL) m.onclick = () => open('mail', mail); else m.hidden = true;
}
