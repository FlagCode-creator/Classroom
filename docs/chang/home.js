/* หน้าเลือกช่าง ไม่โหลดตัววาด 3 มิติ จึงเปิดเร็ว */
import { TRADES, ready, store, finder } from './curriculum.js';

const done = store.get();
document.querySelector('#main').innerHTML = `<div class="home"><h1>เรียนงานช่างจากของที่หมุนดูได้</h1><p>เลือกช่างที่เรียนอยู่ เปิดดูข้างในเครื่อง ลองปรับค่า แล้วทำแบบทดสอบท้ายบท</p>
  <div class="find"><label for="q">ค้นหาบทเรียน</label><input type="search" id="q" placeholder="เช่น แบตเตอรี่ เบรก Wi-Fi" autocomplete="off"><div class="found" role="status"></div></div>
  <div class="doors">${Object.entries(TRADES).map(([k, T]) => { const n = T.chapters.reduce((s, c) => s + c[1].length, 0), r = ready(k), d = r.filter(l => done[k + '/' + l.id]).length; return `<a class="door" data-trade="${k}" href="${k}/"><div class="pic"><img alt="" src="thumb/${k}-${r[0].id}.webp"></div><div class="in"><h2>${T.name}</h2><p>${T.about}</p><b class="count">${T.chapters.length} หมวด ${n} บท</b><div class="bar" style="--p:${d / n * 100}%"></div><small>เรียนจบ ${d} จาก ${n} บท</small></div></a>`; }).join('')}</div><p class="sig" lang="en">By KruFlag Peerakan</p></div>`;
finder(document.querySelector('#q'), document.querySelector('.found'), '');
