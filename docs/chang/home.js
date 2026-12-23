/* หน้าเลือกช่าง ไม่โหลดตัววาด 3 มิติ จึงเปิดเร็ว */
import { TRADES, ready } from './curriculum.js';

document.querySelector('#main').innerHTML = `<div class="home"><h1>เรียนงานช่างจากของที่หมุนดูได้</h1><p>เลือกช่างที่เรียนอยู่ เปิดดูข้างในเครื่อง ลองปรับค่า แล้วทำแบบทดสอบท้ายบท</p>
  <div class="doors">${Object.entries(TRADES).map(([k, T]) => { const n = T.chapters.reduce((s, c) => s + c[1].length, 0), r = ready(k); return `<a class="door" data-trade="${k}" href="${k}/"><div class="pic"><img alt="" src="thumb/${k}-${r[0].id}.webp"></div><div class="in"><h2>${T.name}</h2><p>${T.about}</p><small>${T.chapters.length} หมวด ${n} บท · พร้อมเรียนแล้ว ${r.length} บท</small></div></a>`; }).join('')}</div></div>`;
