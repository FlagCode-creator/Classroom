import { plan, at, stage, clock, NAMES } from './sched-kit.js';

export const SET = { convoy: { name: 'งานยาวมาก่อน', j: [[0, 9], [1, 2], [1, 3], [2, 1]] }, mix: { name: 'ปนกัน', j: [[0, 4], [1, 6], [2, 2], [3, 3]] }, starve: { name: 'งานสั้นมาเรื่อย ๆ', j: [[0, 2], [0, 8], [1, 2], [3, 2], [5, 2]] } };
export const jobs = st => SET[st.set].j;
export const both = st => [plan(jobs(st), 'fcfs'), plan(jobs(st), st.pre === 'yes' ? 'srtf' : 'sjf')];
const f = v => v.toFixed(2).replace(/\.?0+$/, ''), end = st => Math.max(...both(st).map(p => p.total));
const wide = st => { const j = jobs(st); return j.length === 5 ? j : [...j, [999, 1]]; };
export default {
  id: 'sjf', title: 'มาก่อนได้ก่อน และงานสั้นก่อน', en: 'FCFS and shortest job first',
  view: { from: [0, 14, 29], at: [0, 3.5, -.8], size: [27.4, 16.4] },
  state: { set: 'convoy', pre: 'no', lane: 1, t: 9.6 },
  build: (root, st) => stage(root, st, { jobs: wide, lanes: [{ get: s => trim(plan(wide(s), 'fcfs')), z: -2.2, name: 'มาก่อนได้ก่อน', title: () => 'มาก่อนได้ก่อน (วินาที)' }, { get: s => trim(plan(wide(s), s.pre === 'yes' ? 'srtf' : 'sjf')), z: 3, name: 'งานสั้นก่อน', title: () => 'งานสั้นก่อน (วินาที)' }], scr: { at: [.6, 6.6, -6.6], w: 16, h: 4.6, leg: 4.1 } }),
  tick: (st, dt) => clock(st, dt, end(st)),
  live: st => { const [a, b] = both(st), n = P => at(jobs(st), P, st.t).done.length; return `<b>วินาทีที่ ${Math.floor(st.t)}</b><span>มาก่อนได้ก่อนเสร็จ ${n(a)} งานสั้นก่อนเสร็จ ${n(b)}</span>`; },
  parts: [
    { id: 'queue', key: 1, name: 'คิวมาก่อนได้ก่อน', short: 'มาก่อนได้ก่อน', en: 'FCFS queue', at: [-7.6, .5, 1.2], text: 'ใครมาก่อนได้ก่อน ง่ายและยุติธรรมแบบเข้าแถว' }, { id: 'queue2', key: 1, name: 'คิวงานสั้นก่อน', short: 'งานสั้นก่อน', en: 'SJF queue', at: [-7.6, .5, 1.2], text: 'ซีพียูว่างเมื่อใด เลือกงานที่สั้นที่สุดในคิว' }, { id: 'cpu', key: 1, name: 'ซีพียูแถวหลัง', en: 'CPU, back lane', at: [1.2, .5, 1], text: 'ใช้กติกามาก่อนได้ก่อน' }, { id: 'cpu2', key: 1, name: 'ซีพียูแถวหน้า', en: 'CPU, front lane', at: [1.2, .5, 1], text: 'ใช้กติกางานสั้นก่อน' }, { id: 'job', name: 'งานแถวหลัง', en: 'Jobs, back lane', text: 'ชุดเดียวกันทั้งสองแถว' }, { id: 'job2', name: 'งานแถวหน้า', en: 'Jobs, front lane', text: 'ลำดับในคิวเปลี่ยนตามความยาวงาน' }, { id: 'left', name: 'เวลาที่เหลือ', en: 'Remaining, back', text: 'แถวมาก่อนได้ก่อน' }, { id: 'left2', name: 'เวลาที่เหลือ', en: 'Remaining, front', text: 'แถวงานสั้นก่อน' }, { id: 'out', name: 'งานเสร็จ', en: 'Finished, back', text: 'แถวมาก่อนได้ก่อน' }, { id: 'out2', key: 1, name: 'งานเสร็จแถวหน้า', en: 'Finished, front', at: [1.4, .3, 1.2], text: 'เสร็จหลายงานตั้งแต่ช่วงแรก' }, { id: 'screen', key: 1, name: 'แผนภูมิแกนต์', en: 'Gantt chart', at: [7.6, 1.4, .2], text: 'เลือกดูแถวใดก็ได้ในแท็บปรับค่า' }
  ],
  overview: `<p class="lead">ร้านถ่ายเอกสาร คนหน้าถ่ายเป็นร้อยแผ่น คนหลังแค่แผ่นเดียว ให้คนน้อยไปก่อน ทุกคนรอเฉลี่ยสั้นลง</p>
  <h3>คำนวณเทียบกัน</h3><p>A 9, B 2, C 3, D 1 วินาที มาถึงที่ 0, 1, 1, 2</p><p>มาก่อนได้ก่อน รอ 0, 8, 10, 12 เฉลี่ย 7.5</p><p>งานสั้นก่อน รอ 0, 9, 11, 7 เฉลี่ย 6.75</p><p>งานสั้นก่อนแบบแทรกได้ รอ 6, 0, 3, 1 เฉลี่ย 2.5</p>
  <h3>ข้อเสีย</h3><ul><li>ต้องเดาว่างานยาวเท่าใด ระบบจริงเดาจากประวัติ</li><li>งานยาวอาจไม่ได้ทำเลยถ้างานสั้นมาไม่หยุด เรียกว่าอดอยาก แก้โดยเพิ่มความสำคัญตามเวลาที่รอ</li></ul>`,
  steps: [
    { title: 'ขบวนรถช้า', text: 'A ยาว 9 วินาที ทุกคนติดหมด', set: { set: 'convoy', pre: 'no', lane: 0, t: 4 }, focus: 'queue' }, { title: 'งานสั้นก่อน', text: 'พอ A เสร็จ เลือก D ก่อนเพราะสั้นสุด', set: { set: 'convoy', pre: 'no', lane: 1, t: 9.2 }, focus: 'queue2' }, { title: 'แทรกได้', text: 'B มาถึงและสั้นกว่า A จึงถูกพัก', set: { set: 'convoy', pre: 'yes', lane: 1, t: 1.2 }, focus: 'cpu2' }, { title: 'อดอยาก', text: 'B ยาว 8 วินาที ถูกงานสั้นแซงตลอด', set: { set: 'starve', pre: 'yes', lane: 1, t: 3 }, focus: 'screen' }
  ],
  controls: [{ type: 'seg', key: 'set', label: 'ชุดงาน', options: Object.entries(SET).map(([k, s]) => [k, s.name]) }, { type: 'seg', key: 'pre', label: 'งานสั้นกว่าแทรกกลางคัน', options: [['no', 'ไม่ได้'], ['yes', 'ได้']] }, { type: 'seg', key: 'lane', label: 'แผนภูมิแสดง', options: [[0, 'มาก่อนได้ก่อน'], [1, 'งานสั้นก่อน']] }, { type: 'range', key: 't', label: 'เลื่อนเวลา', min: 0, max: 18, step: .1, fmt: v => (+v).toFixed(1) + ' วินาที' }],
  readout: st => { const [a, b] = both(st), J = jobs(st); return { big: [f(b.avgWait) + ' วินาที', 'รอเฉลี่ย งานสั้นก่อน'], rows: [['รอเฉลี่ย มาก่อนได้ก่อน', f(a.avgWait) + ' วินาที'], ['ลดลง', a.avgWait ? ((1 - b.avgWait / a.avgWait) * 100).toFixed(0) + '%' : '0%'], ...J.map((j, i) => [`${NAMES[i]} มาที่ ${j[0]} ทำ ${j[1]}`, `รอ ${a.wait[i]} กับ ${b.wait[i]}`])], note: st.set === 'starve' ? 'งาน B รอนานกว่าใคร ถ้างานสั้นมาไม่หยุดจะไม่ได้ทำเลย' : 'งานสั้นก่อนให้เวลารอเฉลี่ยต่ำที่สุดเมื่อรู้ความยาวงานล่วงหน้า', warn: false }; },
  quiz: [
    { q: 'งานมาพร้อมกันยาว 6, 2, 4 งานสั้นก่อนจะทำลำดับใด', c: ['6, 2, 4', '2, 4, 6', '6, 4, 2', '4, 2, 6'], a: 1, why: 'เรียงจากสั้นไปยาว' }, { q: 'จากข้อก่อน เวลารอเฉลี่ยเท่าใด', c: ['2.67', '4', '6', '12'], a: 0, why: '(0 + 2 + 6) ÷ 3 = 2.67' }, { q: 'ปัญหาของมาก่อนได้ก่อนคืออะไร', c: ['งานยาวทำให้งานสั้นรอนาน', 'คำนวณยาก', 'ใช้แรมมาก', 'ต้องเดาความยาว'], a: 0, why: 'เรียกว่า convoy effect' }, { q: 'ปัญหาของงานสั้นก่อนคืออะไร', c: ['ช้าเสมอ', 'งานยาวอาจอดอยาก', 'ใช้ไฟมาก', 'ทำได้งานเดียว'], a: 1, why: 'งานสั้นที่มาใหม่แซงได้ตลอด' }, { q: 'แก้ปัญหางานอดอยากได้อย่างไร', c: ['ลบงานยาว', 'เพิ่มความสำคัญตามเวลาที่รอ', 'ปิดเครื่อง', 'ลดคอร์'], a: 1, why: 'เรียกว่า aging' }
  ]
};
/** ตัดงานตัวเติม (ช่องที่ห้าว่าง) ออกจากเวลารวมของแผน */
function trim(P) { const seg = P.seg.filter(s => s[1] < 900); return { ...P, seg, log: P.log.filter(l => l[0] < 900), total: Math.max(...seg.map(s => s[2])) }; }
