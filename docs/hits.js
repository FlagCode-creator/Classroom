/* ยอดเข้าชม: แจ้งหลังบ้านว่ามีคนเปิดเว็บ แล้วแสดงยอดในกล่อง [data-hits] ของหน้านั้น (ถ้ามี)
   หนึ่งเครื่องนับครั้งเดียวใน 6 ชั่วโมง ยังไม่ใส่ API_URL หรือต่อไม่ได้ = ไม่แสดงอะไร
   ใช้: <script src="hits.js" data-site="classroom" defer></script> ต่อจาก config.js */
{
  const site = document.currentScript.dataset.site;
  const box = document.querySelector('[data-hits]'), key = 'kf.hits.' + site;
  const show = d => { if (box) { box.innerHTML = `เข้าชมแล้ว <b>${Number(d.total).toLocaleString('th-TH')}</b> ครั้ง · วันนี้ <b>${Number(d.today).toLocaleString('th-TH')}</b> ครั้ง`; box.hidden = false; } };
  const last = () => { try { const d = JSON.parse(localStorage.getItem(key)); return d && d.day === new Date().toDateString() ? d : null; } catch { return null; } };
  const run = async () => {
    if (!window.API_URL) return;
    // หลังบ้านตอบช้าได้ถึงสิบกว่าวินาที ระหว่างรอจึงแสดงยอดล่าสุดที่เครื่องนี้เคยเห็นวันนี้ หรือข้อความรอ
    if (last()) show(last()); else if (box) { box.textContent = 'กำลังโหลดยอดเข้าชม…'; box.hidden = false; }
    let visitor = '';
    try {
      visitor = JSON.parse(localStorage.getItem('kf.visitor') || '""');
      if (!/^[A-Za-z0-9_-]{8,40}$/.test(visitor)) localStorage.setItem('kf.visitor', JSON.stringify(visitor = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')));
    } catch { /* โหมดส่วนตัว: ดูยอดได้ แต่ไม่นับเครื่องนี้ */ }
    const res = await fetch(window.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'hit', site, visitor }) });
    const d = await res.json();
    if (!d.ok) throw new Error(d.error);
    show(d);
    try { localStorage.setItem(key, JSON.stringify({ total: d.total, today: d.today, day: new Date().toDateString() })); } catch { /* โหมดส่วนตัว */ }
  };
  run().catch(() => { if (box && !last()) box.hidden = true; /* ยอดเข้าชมไม่สำคัญพอจะขึ้นข้อความผิดพลาดให้นักเรียนเห็น */ });
}
