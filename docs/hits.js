/* ยอดเข้าชม: แจ้งหลังบ้านว่ามีคนเปิดเว็บ แล้วแสดงยอดในกล่อง [data-hits] ของหน้านั้น (ถ้ามี)
   หนึ่งเครื่องนับครั้งเดียวใน 6 ชั่วโมง ยังไม่ใส่ API_URL หรือต่อไม่ได้ = ไม่แสดงอะไร
   ใช้: <script src="hits.js" data-site="classroom" defer></script> ต่อจาก config.js */
{
  const site = document.currentScript.dataset.site;
  const run = async () => {
    if (!window.API_URL) return;
    let visitor = '';
    try {
      visitor = JSON.parse(localStorage.getItem('kf.visitor') || '""');
      if (!/^[A-Za-z0-9_-]{8,40}$/.test(visitor)) localStorage.setItem('kf.visitor', JSON.stringify(visitor = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')));
    } catch { /* โหมดส่วนตัว: ดูยอดได้ แต่ไม่นับเครื่องนี้ */ }
    const res = await fetch(window.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'hit', site, visitor }) });
    const d = await res.json(), box = document.querySelector('[data-hits]');
    if (!d.ok || !box) return;
    box.innerHTML = `เข้าชมแล้ว <b>${Number(d.total).toLocaleString('th-TH')}</b> ครั้ง · วันนี้ <b>${Number(d.today).toLocaleString('th-TH')}</b> ครั้ง`;
    box.hidden = false;
  };
  run().catch(() => { /* ยอดเข้าชมไม่สำคัญพอจะขึ้นข้อความผิดพลาดให้นักเรียนเห็น */ });
}
