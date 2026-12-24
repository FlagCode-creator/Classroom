/* ของใช้ร่วมของห้องลองโค้ด: อ่านผลจากโค้ดของผู้เรียน (st.sketch) และเครื่องมือตรวจโจทย์
   ตัวตรวจคืนข้อความบอกว่าผิดตรงไหน หรือ '' เมื่อผ่าน */
export const mine = st => st.program === 'code';
/** บรรทัดที่กำลังทำงาน และค่าที่ขา n ส่งออก (0–1) */
export const lines = st => st.sketch?.line && !st.sketch.error ? [st.sketch.line - 1] : [];
export const pinOut = (st, n) => { const P = st.sketch?.pins[n]; return P?.mode === 1 ? P.out : 0; };
/** เดินโค้ดของผู้เรียน เร็วกว่าเวลาจริง k เท่า */
export const go = (st, dt, k = 1) => { if (st.playing) st.sketch?.step(dt * 1000 * k); };
/** ESP32 ต่อ Wi-Fi ได้แล้วหรือยัง (reach = สัญญาณถึงไหม) */
export const joined = (st, reach = true) => { const S = st.sketch; return !!(reach && S?.wifi && S.time - S.wifi.at >= 1500); };
/** ข้อมูลให้จอโน้ตบุ๊กในโมเดล */
export const typed = st => ['โค้ดของฉัน', st.src || [''], lines(st)];
/** หัวข้อบนโมเดลตอนยังไม่ได้รัน */
export const idle = '<b>รอรันโค้ด</b><span>กดปุ่มรันโค้ดในแท็บโค้ด</span>';
/** true ครั้งเดียวทุกครั้งที่กดรันใหม่ */
export const fresh = st => { if (st.ran === st.sketch) return false; st.ran = st.sketch; return true; };

/** ค่าที่ขาดิจิทัลอ่านได้: ขาที่ลอยอยู่ให้ค่าไม่แน่นอน */
export const level = (down, mode, t) => down ? 0 : mode === 2 ? 1 : +(Math.floor(t / 90) % 3 > 0);
export const close = (list, want, slack = .04) => list.length > 0 && list.every(v => Math.abs(v - want) <= Math.max(12, want * slack));
export const sec = v => `${+(v / 1000).toFixed(2)} วินาที`;
export const last = s => { const m = s.trim().split('\n').pop().match(/-?\d+(\.\d+)?/g); return m ? +m.pop() : null; };
/** ตัดหมายเหตุออก ใช้ตรวจว่ามีคำสั่งนั้นในโค้ดจริงไหม */
export const bare = src => src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
/** ค่าที่เปลี่ยนตามเวลา: [[ถึงวินาที, ค่า], ...] */
export const by = (list, t) => (list.find(([end]) => t < end * 1000) ?? list[list.length - 1])[1];
/** เก็บทุกสภาพที่ค้างอยู่นานพอ: [{ v, at, ms }] */
export function film(src, trial, o, get, min = 30) {
  const L = []; const r = trial(src, { ...o, see(S) { const v = get(S); if (!L.length || L[L.length - 1].v !== v) L.push({ v, at: S.time }); } });
  L.forEach((x, i) => { x.ms = (L[i + 1]?.at ?? o.ms) - x.at; }); const out = [];
  for (const x of L) if (x.ms >= min) { const z = out[out.length - 1]; if (z?.v === x.v) z.ms = x.at + x.ms - z.at; else out.push({ ...x }); }
  return Object.assign(r, { film: out });
}
/** โจทย์ติดดับสลับกันที่ขา pin */
export const blink = (pin, hi, lo, what = 'ไฟ') => (src, trial) => {
  const r = trial(src, { ms: (hi + lo) * 4, pin }); return !r.on.length || !r.off.length ? `${what}ที่ขา ${pin} ยังไม่ติดดับสลับกัน` : !close(r.on, hi) ? `${what}ติดครั้งละ ${sec(r.on[0])} โจทย์ให้ ${sec(hi)}` : !close(r.off, lo) ? `${what}ดับครั้งละ ${sec(r.off[0])} โจทย์ให้ ${sec(lo)}` : '';
};
