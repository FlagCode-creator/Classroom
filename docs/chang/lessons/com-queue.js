import { plan, at, stage, clock, NAMES } from './sched-kit.js';

export const jobs = st => [[0, +st.a], [1, +st.b], [2, +st.c], [3, +st.d]];
const get = st => plan(jobs(st), 'fcfs');
const f = v => v.toFixed(2).replace(/\.?0+$/, '');
export default {
  id: 'queue', title: 'พื้นฐานการจัดคิว', en: 'Scheduling basics',
  view: { from: [0, 12, 30], at: [0, 3.6, -1.4], size: [27.4, 15.4] },
  state: { a: 5, b: 3, c: 6, d: 2, t: 6 }, build: (root, st) => stage(root, st, { jobs, lanes: [{ get, z: 1.4 }], scr: { at: [0, 6.6, -4.4], w: 18, h: 5, leg: 3.8 } }),
  tick: (st, dt) => clock(st, dt, get(st).total),
  live: st => { const S = at(jobs(st), get(st), st.t); return `<b>วินาทีที่ ${Math.floor(st.t)} ${S.cur < 0 ? 'ว่าง' : NAMES[S.cur] + ' ใช้ซีพียู'}</b><span>รอในคิว ${S.Q.length} งาน เสร็จ ${S.done.length}</span>`; },
  parts: [
    { id: 'queue', key: 1, name: 'คิวพร้อม', en: 'Ready queue', at: [-7, .5, 1.2], text: 'งานที่พร้อมทำแต่ยังไม่ได้ซีพียู' }, { id: 'job', key: 1, name: 'งาน', en: 'Job', at: [0, 2.4, 0], text: 'มาถึงคนละเวลา A มาก่อนสุด' }, { id: 'left', key: 1, name: 'เวลาที่เหลือ', en: 'Remaining time', at: [.4, .2, .1], text: 'นับถอยหลังเฉพาะตอนได้ซีพียู' }, { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [1.2, .5, 1], text: 'ทำทีละงาน' }, { id: 'out', key: 1, name: 'งานเสร็จ', en: 'Finished', at: [1.4, .3, 1.2], text: 'จดเวลาเสร็จไว้คำนวณ' }, { id: 'screen', key: 1, name: 'แผนภูมิแกนต์', en: 'Gantt chart', at: [8, 1.4, .2], text: 'แต่ละแถบคือช่วงที่งานได้ซีพียู' }
  ],
  overview: `<p class="lead">ซีพียูมีคอร์จำกัด งานมีมากกว่า ต้องมีคนจัดคิว บทนี้เรียนคำที่ใช้วัดว่าคิวไหนดี</p>
  <h3>สี่คำต้องรู้</h3><table><tr><th>คำ</th><th>ความหมาย</th></tr><tr><td>เวลามาถึง</td><td>งานเข้าคิวเมื่อใด</td></tr><tr><td>เวลาทำงาน</td><td>ต้องใช้ซีพียูนานเท่าใด</td></tr><tr><td>เวลาครบวงจร</td><td>เวลาเสร็จ − เวลามาถึง</td></tr><tr><td>เวลารอ</td><td>เวลาครบวงจร − เวลาทำงาน</td></tr></table>
  <h3>ตัวอย่าง</h3><p>B มาถึงวินาทีที่ 1 ทำงาน 3 วินาที เสร็จวินาทีที่ 8</p><p>ครบวงจร 8 − 1 = 7 รอ 7 − 3 = 4 วินาที</p>
  <h3>เป้าหมายขัดกัน</h3><p>อยากให้ตอบสนองเร็ว อยากให้งานเสร็จมาก อยากให้ยุติธรรม ทำทุกอย่างให้ดีที่สุดพร้อมกันไม่ได้</p>`,
  steps: [
    { title: 'A มาคนแรก', text: 'ได้ซีพียูทันที เวลารอ 0', set: { a: 5, b: 3, c: 6, d: 2, t: 0 }, focus: 'job' }, { title: 'คิวเริ่มยาว', text: 'B C D มาถึง แต่ A ยังไม่เสร็จ', set: { a: 5, b: 3, c: 6, d: 2, t: 3.2 }, focus: 'queue' }, { title: 'B ได้ทำ', text: 'เริ่มวินาทีที่ 5 เท่ากับรอ 4', set: { a: 5, b: 3, c: 6, d: 2, t: 5.2 }, focus: 'cpu' }, { title: 'D รอนานสุด', text: 'งานแค่ 2 วินาที แต่รอ 11', set: { a: 5, b: 3, c: 6, d: 2, t: 14.2 }, focus: 'screen' }
  ],
  controls: [...['a', 'b', 'c', 'd'].map((k, i) => ({ type: 'range', key: k, label: `งาน ${NAMES[i]} มาถึงวินาทีที่ ${i}`, min: 1, max: 9, step: 1, fmt: v => v + ' วินาที' })), { type: 'range', key: 't', label: 'เลื่อนเวลา', min: 0, max: 36, step: .1, fmt: v => (+v).toFixed(1) + ' วินาที' }],
  readout: st => { const J = jobs(st), P = get(st); return { big: [f(P.avgWait) + ' วินาที', 'เวลารอเฉลี่ย'], rows: [...J.map((j, i) => [`${NAMES[i]} เสร็จที่ ${P.end[i]}`, `ครบวงจร ${P.tat[i]} รอ ${P.wait[i]}`]), ['ครบวงจรเฉลี่ย', f(P.avgTat) + ' วินาที']], note: `(${P.wait.join(' + ')}) ÷ 4 = ${f(P.avgWait)}`, warn: false }; },
  quiz: [
    { q: 'งานมาถึงวินาทีที่ 2 เสร็จวินาทีที่ 10 เวลาครบวงจรเท่าใด', c: ['2', '8', '10', '12'], a: 1, why: '10 − 2 = 8' }, { q: 'ครบวงจร 8 ทำงาน 3 รอเท่าใด', c: ['3', '5', '8', '11'], a: 1, why: '8 − 3 = 5' }, { q: 'แถบในแผนภูมิแกนต์แสดงอะไร', c: ['ช่วงที่งานได้ซีพียู', 'ขนาดไฟล์', 'อุณหภูมิ', 'ราคา'], a: 0, why: 'ช่องว่างในแถวคือช่วงที่รอ' }, { q: 'รอ 0, 4, 6, 2 วินาที เฉลี่ยเท่าใด', c: ['2', '3', '4', '12'], a: 1, why: '12 ÷ 4 = 3' }, { q: 'ผู้ใช้พิมพ์แล้วอยากเห็นตัวอักษรทันที ควรเน้นค่าใด', c: ['เวลาตอบสนอง', 'จำนวนไฟล์', 'ขนาดแรม', 'ความสว่างจอ'], a: 0, why: 'คือเวลาจากมาถึงจนได้ซีพียูครั้งแรก' }
  ]
};
