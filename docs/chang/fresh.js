/* แก้ไฟล์เก่าปนไฟล์ใหม่: GitHub Pages ให้เบราว์เซอร์จำไฟล์ไว้ 10 นาที หลังอัปเดตเว็บ เครื่องที่เพิ่งเปิดไปจึงอาจได้ไฟล์คนละรุ่นแล้วโหลดบทไม่ขึ้น
   changFresh() ดึงไฟล์ .js ที่หน้านี้ใช้จากเว็บใหม่ทั้งหมดแล้วเปิดหน้าซ้ำ คืน true ถ้ากำลังเปิดหน้าซ้ำ
   ทำเองไม่เกินนาทีละครั้ง กันวนไม่จบ; changFresh(true) = ผู้ใช้กดลองใหม่ ไม่จำกัด */
{
  let busy = null;
  const run = async force => {
    try {
      const last = Number(sessionStorage.getItem('kf.fresh'));
      if (!force && Date.now() - last < 60000) return false;
      sessionStorage.setItem('kf.fresh', String(Date.now()));   // เก็บไม่ได้ = ไม่ทำ เพราะจะกันวนไม่ได้
      const own = new URL('./', src).href, urls = new Set(performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(own) && /\.js(\?|$)/.test(u) && !u.includes('/vendor/')));
      await Promise.all([...urls].map(async u => { if (!(await fetch(u, { cache: 'reload' })).ok) throw new Error(u); }));
      location.reload();
      return true;
    } catch { return false; }
  };
  const src = document.currentScript.src;
  window.changFresh = force => busy ??= run(force).finally(() => { busy = null; });
  // ไฟล์หลักเองคนละรุ่นกัน: ต่อโมดูลไม่ติด app.js จึงไม่ได้ทำงานเลย
  window.addEventListener('error', e => { if (e.error instanceof SyntaxError) window.changFresh(); });
}
