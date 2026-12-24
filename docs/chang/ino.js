/* ตัวจำลองโค้ด Arduino สำหรับห้องลองโค้ด: แปลภาษา C ส่วนที่ใช้ในบทเรียนเป็น JavaScript แล้วเดินทีละคำสั่งตามเวลาจำลอง
   compile(src) แปลอย่างเดียว ผิดแล้วโยน InoError { line, message }   start(src, io) พร้อมรัน แล้วเรียก step(มิลลิวินาที)
   โค้ดที่สร้างมีแต่ชื่อที่เติม _ นำหน้า ตัวเลข ข้อความจาก JSON.stringify และคำสั่งในตาราง NATIVE ข้อความของผู้ใช้จึงไม่ถูกรันตรง ๆ
   io.board = 'esp' คือบอร์ด ESP32 (int 32 บิต ขา 0 ถึง 39) นอกนั้นเป็น UNO ไลบรารีอยู่ใน ino-lib.js
   ponytail: อาร์เรย์มิติเดียว ไม่มี struct และ printf ทุกคำสั่งใช้เวลาเท่ากัน เลข 64 บิตถูกตัดเหลือ 32 เพิ่มเมื่อบทอื่นต้องใช้ */
import { METHODS, MAKE, HEADERS, RESTART, library } from './ino-lib.js';

export class InoError extends Error { constructor(line, msg) { super(msg); this.line = line; } }
const fail = (line, msg) => { throw new InoError(line, msg); };

/* ชนิดตัวแปรของ UNO: i = int 16 บิต, w = unsigned int, l = long, u = unsigned long, b = byte, o = bool, c = char, f = float, s = String */
const WRAP = { i: v => v << 16 >> 16, w: v => v & 65535, l: v => v | 0, u: v => v >>> 0, b: v => v & 255, o: v => v ? 1 : 0, c: v => v << 24 >> 24, f: v => Math.fround(v), s: v => v };
const WIDE = { ...WRAP, i: WRAP.l, w: WRAP.u };   // ESP32: int กว้าง 32 บิต
const RANK = 'iwluf', up = t => RANK.includes(t) ? t : 'i', wide = (a, b) => RANK[Math.max(RANK.indexOf(up(a)), RANK.indexOf(up(b)))];
const text = (t, v, d = 2) => t === 's' ? v : t === 'c' ? String.fromCharCode(v & 255) : t === 'f' ? Number.isFinite(v) ? v.toFixed(d) : 'nan' : String(v);
const TYPE = new Set(['int', 'long', 'short', 'byte', 'char', 'bool', 'boolean', 'float', 'double', 'word', 'unsigned', 'signed', 'const', 'static', 'String', 'uint8_t', 'int8_t', 'uint16_t', 'int16_t', 'uint32_t', 'int32_t', 'volatile', 'RTC_DATA_ATTR']);
const LATER = { __proto__: null, struct: 'struct', class: 'class', goto: 'goto', enum: 'enum', tone: 'tone()', noTone: 'noTone()', attachInterrupt: 'attachInterrupt()', shiftOut: 'shiftOut()' };
const CONST = { __proto__: null, HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, LED_BUILTIN: 13, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19, true: 1, false: 0, DHT11: 11, DHT22: 22 };
const CONST32 = { ...CONST, __proto__: null, LED_BUILTIN: 2, A0: 36, A1: 37, A2: 38, A3: 39, A4: 32, A5: 33, WL_CONNECTED: 3, WIFI_STA: 1 }, ONLY32 = /^(esp_|ESP$|WiFi$|WL_|WIFI_|RTC_)/;
const num = a => a.map(x => x.c), top = a => a.map(x => x.t).reduce(wide);
const NATIVE = {
  __proto__: null,
  pinMode: [2, 2, 'v', (a, n) => `R.mode(${num(a)},${n})`], digitalWrite: [2, 2, 'v', (a, n) => `R.write(${num(a)},${n})`], digitalRead: [1, 1, 'i', (a, n) => `R.read(${num(a)},${n})`],
  analogWrite: [2, 2, 'v', (a, n) => `R.pwm(${num(a)},${n})`], analogRead: [1, 1, 'i', (a, n) => `R.analog(${num(a)},${n})`],
  delay: [1, 1, 'v', a => `(yield {ms:W.u(${a[0].c})})`], delayMicroseconds: [1, 1, 'v', a => `(yield {ms:W.w(${a[0].c})/1000})`],
  millis: [0, 0, 'u', () => 'R.now(1)'], micros: [0, 0, 'u', () => 'R.now(1000)'],
  map: [5, 5, 'l', (a, n) => `R.map(${n},${a.map(x => `W.l(${x.c})`)})`], constrain: [3, 3, a => top(a), a => `R.clamp(${num(a)})`],
  min: [2, 2, a => top(a), a => `Math.min(${num(a)})`], max: [2, 2, a => top(a), a => `Math.max(${num(a)})`], abs: [1, 1, a => up(a[0].t), a => `Math.abs(${a[0].c})`],
  random: [1, 2, 'l', a => `R.random(${num(a)})`], randomSeed: [1, 1, 'v', () => '0'], isnan: [1, 1, 'o', a => `(Number.isNaN(${a[0].c})?1:0)`],
  pulseIn: [2, 3, 'u', (a, n) => `(yield* R.pulse(${num(a)}${a[2] ? '' : ',1000000'},${n}))`],
  esp_sleep_enable_timer_wakeup: [1, 1, 'v', a => `R.alarm(W.u(${a[0].c}))`], esp_deep_sleep_start: [0, 0, 'v', (a, n) => `(yield* R.sleep(1,${n}))`], esp_light_sleep_start: [0, 0, 'v', (a, n) => `(yield* R.sleep(0,${n}))`],
  'Serial.begin': [1, 1, 'v', () => 'R.open()'], 'Serial.print': [1, 2, 'v', a => `R.print(${str(a)})`], 'Serial.println': [0, 2, 'v', a => `R.print(${a.length ? str(a) : '""'}+"\\n")`]
};
const str = a => `T("${a[0].t}",${a[0].c}${a[1] ? ',' + a[1].c : ''})`;
const NAMES = () => [...Object.keys(NATIVE), ...Object.keys(CONST), ...TYPE, 'void', 'if', 'else', 'for', 'while', 'return', 'break', 'continue', 'switch', 'case', 'default', 'do', 'sizeof', 'Serial', ...Object.keys(METHODS)];

/** ระยะห่างของคำ ใช้เดาว่าผู้เรียนตั้งใจพิมพ์คำไหน */
function far(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
function guess(word, list) {
  const same = list.find(n => n !== word && n.toLowerCase() === word.toLowerCase()); if (same) return ` ตัวพิมพ์เล็กใหญ่ต้องตรงกัน ลองใช้ ${same}`;
  const [n, d] = list.map(n => [n, far(word, n)]).sort((a, b) => a[1] - b[1])[0] || []; return n && d <= (word.length < 4 ? 1 : word.length < 10 ? 2 : 3) ? ` ตั้งใจพิมพ์ ${n} หรือไม่` : '';
}

const LEX = /[ \t\r]+|\/\/[^\n]*|(\/\*[\s\S]*?\*\/)|"((?:\\.|[^"\\\n])*)"|'((?:\\.|[^'\\\n])+)'|(0[xX][\da-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)[uUlLfF]*)|([A-Za-z_]\w*)|(\n)|(<<|>>|&&|\|\||\+\+|--|[=!<>+\-*\/%&|^]=|[-+*\/%=<>!&|^~?:;,.(){}[\]#])/y;
function lex(src) {
  src = src.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/\u00a0/g, ' ');   // แป้นพิมพ์มือถือเปลี่ยนเครื่องหมายคำพูดเอง
  const out = [], defs = new Map(); out.inc = new Map(); let line = 1; LEX.lastIndex = 0;
  while (LEX.lastIndex < src.length) {
    const at = LEX.lastIndex; if (src.startsWith('/*', at) && !src.includes('*/', at + 2)) fail(line, 'เปิดหมายเหตุ /* แล้วไม่มี */ ปิด');
    const m = LEX.exec(src);
    if (!m) fail(line, src[at] === '"' || src[at] === "'" ? `เปิดเครื่องหมาย ${src[at]} แล้วไม่ได้ปิดในบรรทัดเดียวกัน` : /[ก-๙]/.test(src[at]) ? 'มีตัวอักษรไทยอยู่นอกหมายเหตุ ให้ใส่ // ไว้ข้างหน้า' : `ใช้ตัวอักษร ${src[at]} ตรงนี้ไม่ได้`);
    const [all, block, s, c, n, id, nl, op] = m, esc = x => x.replace(/\\(.)/g, (_, e) => ({ n: '\n', t: '\t', r: '\r', 0: '\0' })[e] ?? e);
    if (nl) { line++; continue; }
    if (block) { line += block.split('\n').length - 1; continue; }
    if (s != null) out.push({ k: 's', v: esc(s), line, raw: all });
    else if (c != null) { const ch = esc(c); if (ch.length !== 1) fail(line, `ข้อความยาวกว่าหนึ่งตัวต้องใช้ "${c}" ไม่ใช่ '${c}'`); out.push({ k: 'c', v: ch.charCodeAt(0), line, raw: all }); }
    else if (n) {
      if (/[\w]/.test(src[LEX.lastIndex] || '')) fail(line, `ตัวเลข ${/^\w+/.exec(src.slice(at))[0]} มีตัวอักษรปน`);
      const f = !/^0[xXbB]/.test(n) && /[.fF]/.test(n), v = f ? parseFloat(n) : Number(n.replace(/[uUlL]+$/, '')), big = /[lL]/.test(n);
      if (v > 4294967295) fail(line, `ตัวเลข ${n} ใหญ่เกินไป`);
      out.push({ k: 'n', v, t: f ? 'f' : /[uU]/.test(n) ? big || v > 65535 ? 'u' : 'w' : big || v > 32767 ? v > 2147483647 ? 'u' : 'l' : 'i', line, raw: n });
    } else if (id) out.push({ k: 'id', v: id, line, raw: id });
    else if (op === '#') {
      const end = (src.indexOf('\n', at) + 1 || src.length + 1) - 1, h = /^#\s*include\s*[<"]([\w.]+)[>"]\s*(?:\/\/.*)?$/.exec(src.slice(at, end).trim());
      if (h) { if (!(h[1] in HEADERS)) fail(line, `ห้องลองโค้ดยังไม่มีไลบรารี ${h[1]}` + guess(h[1], Object.keys(HEADERS))); out.inc.set(h[1], line); LEX.lastIndex = end; continue; }
      const d = /^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/.exec(src.slice(at, end).replace(/\/\/.*$/, '').trim());
      if (!d) fail(line, /^#\s*include/.test(src.slice(at, end)) ? 'เขียน #include แบบนี้ #include <Servo.h>' : '#define ต้องมีชื่อและค่า เช่น #define LED 9');
      if (/[;=]/.test(d[2])) fail(line, '#define ไม่ต้องใส่ = และ ; เช่น #define LED 9');
      defs.set(d[1], lex(d[2])); LEX.lastIndex = end;
    } else if (op) out.push({ k: 'op', v: op, line, raw: op });
  }
  return Object.assign(defs.size ? out.flatMap(t => t.k === 'id' && defs.has(t.v) ? defs.get(t.v).map(d => ({ ...d, line: t.line })) : [t]) : out, { inc: out.inc });
}

/** แปลเป็นข้อความ JavaScript; warn = ข้อควรระวังที่คอมไพล์ผ่านแต่น่าจะไม่ตั้งใจ */
export function compile(src, esp = false) {
  const T = lex(src), CONSTS = esp ? CONST32 : CONST, BYTES = { i: esp ? 4 : 2, w: esp ? 4 : 2, l: 4, u: 4, b: 1, o: 1, c: 1, f: 4, s: 6 }, warn = [], fns = new Map(), scopes = [new Map()]; let p = 0, uid = 0, ret = null, loops = 0, picks = 0;
  for (const [h, line] of T.inc) if (HEADERS[h] && HEADERS[h] !== (esp ? 'esp' : 'uno')) fail(line, `บอร์ดในบทนี้ใช้ ${h} ไม่ได้`);
  for (const t of T) if (!esp && t.k === 'id' && ONLY32.test(t.v)) fail(t.line, `${t.v} ใช้ได้กับบอร์ด ESP32 เท่านั้น`);
  const last = T.length ? T[T.length - 1].line : 1, END = { k: 'end', v: '', line: last, raw: 'จบโค้ด' };
  const peek = (d = 0) => T[p + d] || END, is = (v, d = 0) => { const t = peek(d); return t.v === v && (t.k === 'op' || t.k === 'id'); }, eat = v => is(v) && (p++, true), prev = () => T[p - 1] || END;
  const need = (v, msg) => { if (!eat(v)) fail(prev().line, msg || `ขาด ${v} หลัง ${prev().raw}`); };
  const semi = () => need(';', peek().line > prev().line || peek().k === 'end' ? 'ลืมใส่ ; ท้ายบรรทัด' : `ลืมใส่ ; หลัง ${prev().raw}`);
  const find = n => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(n)) return scopes[i].get(n); };
  const known = () => [...NAMES(), ...fns.keys(), ...scopes.flatMap(s => [...s.keys()])];
  const isType = (d = 0) => peek(d).k === 'id' && TYPE.has(peek(d).v);
  const type = () => {
    const w = []; while (isType()) w.push(T[p++].v); const h = x => w.includes(x), un = h('unsigned'), text = h('char') && eat('*'); if (is('*')) fail(peek().line, 'ห้องลองโค้ดยังใช้ตัวชี้ (pointer) ไม่ได้');
    return { konst: h('const'), still: h('static'), keep: h('RTC_DATA_ATTR'), t: text || h('String') ? 's' : h('float') || h('double') ? 'f' : h('long') || h('uint32_t') || h('int32_t') ? un || h('uint32_t') ? 'u' : 'l' : h('byte') || h('uint8_t') || un && h('char') ? 'b' : h('bool') || h('boolean') ? 'o' : h('char') || h('int8_t') ? 'c' : un || h('word') || h('uint16_t') ? 'w' : 'i' };
  };
  const cast = (e, t, line) => {
    if (e.t === 'v') fail(line, 'คำสั่งนี้ไม่ได้ให้ค่ากลับมา จึงเอาไปใช้เป็นค่าไม่ได้');
    if (t === 's') return e.t === 's' ? e.c : `T("${e.t}",${e.c})`;
    if (e.t === 's') fail(line, 'เก็บข้อความในตัวแปรตัวเลขไม่ได้ ให้ใช้ชนิด String');
    return e.t === t ? e.c : `W.${t}(${e.c})`;
  };
  const val = e => { if (e.t === 'v') fail(prev().line, 'คำสั่งนี้ไม่ได้ให้ค่ากลับมา จึงเอาไปใช้เป็นค่าไม่ได้'); return e; };
  const truth = e => { val(e); if (e.t === 's') fail(prev().line, 'ใช้ข้อความเป็นเงื่อนไขไม่ได้'); return `(${e.c})`; };

  function declare(name, t, konst, line) {
    if (name in CONSTS || NATIVE[name] || TYPE.has(name) || METHODS[name]) fail(line, `${name} เป็นคำของ Arduino ตั้งชื่ออื่น`);
    const s = scopes[scopes.length - 1]; if (s.has(name) || scopes.length === 1 && fns.has(name)) fail(line, `มีชื่อ ${name} อยู่แล้ว ประกาศซ้ำไม่ได้`);
    const v = { t, konst, c: `_${name}_${++uid}` }; s.set(name, v); return v;
  }
  /* นิพจน์ */
  const LEVEL = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  function expr() {
    const at = p, e = tern(), t = peek(); if (t.k !== 'op' || !/^(=|[+\-*\/%&|^]=)$/.test(t.v)) return e;
    p++; if (!e.set) fail(t.line, `ด้านซ้ายของ ${t.v} ต้องเป็นชื่อตัวแปร`); if (e.konst) fail(t.line, `${T[at].raw} เป็น const แก้ค่าไม่ได้`);
    const r = expr(), v = t.v === '=' ? r : bin(t.v[0], e, r, t.line); return { t: e.t, c: `(${e.c}=${cast(v, e.t, t.line)})`, set1: t.v === '=' };
  }
  function tern() {
    const a = level(0); if (!eat('?')) return a; const x = val(expr()); need(':', 'เครื่องหมาย ? ต้องมี : คู่กัน'); const y = val(tern()), t = x.t === y.t ? x.t : x.t === 's' || y.t === 's' ? 's' : wide(x.t, y.t);
    return { t, c: `(${truth(a)}?${cast(x, t, prev().line)}:${cast(y, t, prev().line)})` };
  }
  function level(i) {
    if (i === LEVEL.length) return unary();
    let a = level(i + 1); while (peek().k === 'op' && LEVEL[i].includes(peek().v)) { const o = T[p++]; a = bin(o.v, a, level(i + 1), o.line); } return a;
  }
  function bin(o, a, b, line) {
    val(a); val(b);
    if (o === '&&' || o === '||') return { t: 'o', c: `(${truth(a)}${o}${truth(b)}?1:0)` };
    if (a.t === 's' || b.t === 's') { if (o === '+') return { t: 's', c: `(${cast(a, 's')}+${cast(b, 's')})` }; if (a.t === b.t && /^(==|!=)$/.test(o)) return { t: 'o', c: `(${a.c}${o}=${b.c}?1:0)` }; fail(line, `ใช้ ${o} กับข้อความไม่ได้`); }
    const t = wide(a.t, b.t), x = cast(a, t), y = cast(b, t);
    if (/^([=!<>]=|<|>)$/.test(o)) return { t: 'o', c: `(${x}${o}${y}?1:0)` };
    if (t === 'f' && /[%&|^]|<<|>>/.test(o)) fail(line, `ใช้ ${o} กับเลขทศนิยมไม่ได้`);
    const c = o === '/' ? t === 'f' ? `${x}/${y}` : `R.div(${x},${y},${line})` : o === '%' ? `R.mod(${x},${y},${line})` : o === '*' && t !== 'f' ? `Math.imul(${x},${y})` : `${x}${o}${y}`;
    return { t, c: `W.${t}(${c})` };
  }
  function unary() {
    const t = peek();
    if (t.k === 'op') {
      if (eat('!')) return { t: 'o', c: `(${truth(unary())}?0:1)` };
      if (t.v === '-' || t.v === '+' || t.v === '~') { p++; const e = val(unary()), k = up(e.t); if (e.t === 's' || e.t === 'f' && t.v === '~') fail(t.line, `ใช้ ${t.v} ตรงนี้ไม่ได้`); return { t: k, c: `W.${k}(${t.v} ${e.c})` }; }
      if (t.v === '++' || t.v === '--') { p++; return bump(unary(), t, true); }
    }
    let e = prim(); while (is('++') || is('--')) e = bump(e, T[p++], false);
    if (is('[')) fail(peek().line, 'ใช้ [ ] ได้กับอาร์เรย์มิติเดียวเท่านั้น'); return e;
  }
  function bump(e, t, pre) {
    if (!e.set || e.t === 's') fail(t.line, `${t.v} ใช้ได้กับชื่อตัวแปรตัวเลขเท่านั้น`); if (e.konst) fail(t.line, 'ตัวแปรนี้เป็น const แก้ค่าไม่ได้');
    const d = t.v[0], set = `${e.c}=W.${e.t}(${e.c}${d}1)`; return { t: e.t, c: pre ? `(${set})` : `(${set},W.${e.t}(${e.c}${d === '+' ? '-' : '+'}1))` };
  }
  function prim() {
    const t = peek(); p++;
    if (t.k === 'n') return { t: t.t, c: String(t.v) };
    if (t.k === 's') return { t: 's', c: JSON.stringify(t.v) };
    if (t.k === 'c') return { t: 'c', c: `(${WRAP.c(t.v)})` };
    if (t.v === '(' && t.k === 'op') {
      if (isType()) { const k = type().t; need(')', 'ลืมปิดวงเล็บ )'); const e = val(unary()); return { t: k, c: cast(e, k, t.line) }; }
      const e = expr(); need(')', `ลืมปิดวงเล็บ ) หลัง ${prev().raw}`); return { t: e.t, c: `(${e.c})`, set1: e.set1 };
    }
    if (t.k !== 'id') { p--; fail(t.k === 'end' ? t.line : prev().line, t.k === 'end' ? 'โค้ดจบก่อนคำสั่งจะครบ' : `หลัง ${prev().raw} ขาดค่าหรือชื่อตัวแปร (เจอ ${t.raw})`); }
    let name = t.v; if (name === 'Serial') { need('.', 'หลัง Serial ต้องมีจุด เช่น Serial.println'); name += '.' + T[p++]?.v; if (!NATIVE[name]) fail(t.line, `ห้องลองโค้ดไม่รู้จัก ${name}` + guess(name, Object.keys(NATIVE).filter(n => n[6] === '.'))); }
    if (TYPE.has(name) && is('(')) { p--; const k = type().t; p++; const e = val(expr()), d = k === 's' && eat(',') ? val(expr()) : null; need(')', 'ลืมปิดวงเล็บ )'); return { t: k, c: d ? `T("${e.t}",${e.c},${d.c})` : cast(e, k, t.line) }; }
    if (name === 'sizeof') return size(t.line);
    const v = find(name); if (v?.cls) return method(v.c, v.cls, name, t.line); if (METHODS[name]) return name in MAKE ? fail(t.line, `ต้องประกาศตัวแปรก่อน เช่น ${name} x${MAKE[name] ? '(...)' : ''};`) : (header(name, t.line), method(`R.lib("${name}")`, name, name, t.line));
    if (v?.arr) { if (!eat('[')) fail(t.line, `${name} เป็นอาร์เรย์ ต้องบอกช่อง เช่น ${name}[0]`); const i = val(expr()); need(']', `ลืมปิด ] หลัง ${prev().raw}`); return { t: v.t, c: `${v.c}[R.at(${v.c},W.l(${cast(i, 'l', t.line)}),${t.line})]`, set: true, konst: v.konst }; }
    if (v && !is('(')) return { t: v.t, c: v.c, set: true, konst: v.konst };
    if (name in CONSTS) return { t: /^(true|false)$/.test(name) ? 'o' : 'i', c: String(CONSTS[name]) };
    if (LATER[name]) fail(t.line, `ห้องลองโค้ดยังใช้ ${LATER[name]} ไม่ได้`);
    const f = fns.get(name), nat = NATIVE[name];
    if (!f && !nat) fail(t.line, (is('(') ? `ไม่รู้จักคำสั่ง ${name}` : `ยังไม่ได้ประกาศตัวแปร ${name}`) + guess(name, known()));
    need('(', `หลัง ${name} ต้องมีวงเล็บ ( )`); const args = [];
    if (!eat(')')) { do args.push(val(expr())); while (eat(',')); need(')', `ลืมปิดวงเล็บ ) ของ ${name}`); }
    const [lo, hi] = f ? [f.args.length, f.args.length] : nat; if (args.length < lo || args.length > hi) fail(t.line, `${name} ต้องใส่ค่า ${lo === hi ? lo : `${lo} ถึง ${hi}`} ตัว แต่ใส่มา ${args.length} ตัว`);
    if (f) return { t: f.t, c: `(yield* ${f.c}(${args.map((a, i) => cast(a, f.args[i].t, t.line))}))` };
    if (!name.startsWith('Serial.print') && args.some(a => a.t === 's')) fail(t.line, `${name} รับตัวเลข ใส่ข้อความไม่ได้`);
    return { t: typeof nat[2] === 'function' ? nat[2](args) : nat[2], c: nat[3](args, t.line) };
  }
  /* ไลบรารี: อ็อบเจกต์.คำสั่ง( ) */
  const header = (cls, line) => { if (cls !== 'ESP' && !T.inc.has(cls + '.h')) fail(line, `ใส่ #include <${cls}.h> ไว้บรรทัดบนสุดก่อน`); };
  function method(obj, cls, name, line) {
    need('.', `หลัง ${name} ต้องมีจุดและคำสั่ง เช่น ${name}.${Object.keys(METHODS[cls])[0]}( )`); const m = T[p++]?.v, M = METHODS[cls][m]; if (!M) fail(line, `${name} ไม่มีคำสั่ง ${m ?? ''}` + guess(String(m), Object.keys(METHODS[cls])));
    need('(', `หลัง ${name}.${m} ต้องมีวงเล็บ ( )`); const a = [], kind = i => M[3] === 'p' ? 'p' : M[3][i];
    if (!eat(')')) { do a.push(kind(a.length) === 'f' ? handler() : val(expr())); while (eat(',')); need(')', `ลืมปิดวงเล็บ ) ของ ${name}.${m}`); }
    if (a.length < M[0] || a.length > M[1]) fail(line, `${name}.${m} ต้องใส่ค่า ${M[0] === M[1] ? M[0] : `${M[0]} ถึง ${M[1]}`} ตัว แต่ใส่มา ${a.length} ตัว`);
    const c = M[3] === 'p' ? a.length ? [str(a)] : [] : a.map((x, i) => { const k = kind(i); if (k === 's' && x.t !== 's') fail(line, `${name}.${m} ต้องการข้อความ ครอบตัวเลขด้วย String( )`); if (k === 'n' && x.t === 's') fail(line, `${name}.${m} รับตัวเลข ใส่ข้อความไม่ได้`); return k === 'n' ? cast(x, 'l', line) : x.c; });
    return { t: M[2], c: `(yield* R.call(${obj},"${m}",[${c}],${line}))` };
  }
  /** ฟังก์ชันที่ส่งให้ server.on: ชื่อฟังก์ชัน หรือ [] { ... } */
  function handler() {
    const t = peek(); if (t.k === 'id' && fns.has(t.v)) { p++; if (is('(')) fail(t.line, `ใส่แค่ชื่อ ${t.v} ไม่ต้องมีวงเล็บ`); return { t: 'v', c: fns.get(t.v).c }; }
    if (!eat('[')) fail(t.line, t.k === 'id' ? `ไม่มีฟังก์ชันชื่อ ${t.v}` + guess(t.v, [...fns.keys()]) : 'ตรงนี้ต้องเป็นชื่อฟังก์ชัน');
    if (!eat('&')) eat('='); need(']'); if (eat('(')) need(')'); need('{', 'ฟังก์ชันใน server.on ต้องเริ่มด้วย {'); const was = [ret, loops, picks]; ret = 'v'; loops = picks = 0; const c = `function*()${block()}`; [ret, loops, picks] = was; return { t: 'v', c };
  }
  function object(L) {
    const cls = T[p++].v, n = T[p++], a = []; header(cls, L); if (eat('(') && !eat(')')) { do a.push(cast(val(expr()), 'l', L)); while (eat(',')); need(')', `ลืมปิดวงเล็บ ) ของ ${n.raw}`); }
    if (a.length !== MAKE[cls]) fail(L, `${cls} ต้องใส่ค่า ${MAKE[cls]} ตัวในวงเล็บ${cls === 'LiquidCrystal_I2C' ? ' เช่น lcd(0x27, 16, 2)' : cls === 'DHT' ? ' เช่น dht(27, DHT22)' : cls === 'WebServer' ? ' เช่น server(80)' : ''}`);
    semi(); const v = declare(n.v, 'v', true, L); v.cls = cls; if (scopes.length === 1) lets.push(v.c); return `yield ${L};${scopes.length === 1 ? '' : 'let '}${v.c}=R.make("${cls}",[${a}]);`;
  }
  const isObject = () => peek().k === 'id' && peek().v in MAKE && peek(1).k === 'id';
  function size(line) {
    need('(', 'หลัง sizeof ต้องมี ('); let c; if (isType()) c = BYTES[type().t];
    else { const n = T[p++], v = n && find(n.v); if (!v || v.cls) fail(line, 'ใน sizeof( ) ต้องเป็นชื่อตัวแปร'); if (v.arr && eat('[')) { expr(); need(']'); c = BYTES[v.t]; } else c = v.arr ? `(${v.c}.length*${BYTES[v.t]})` : BYTES[v.t]; }
    need(')', 'ลืมปิดวงเล็บ ) ของ sizeof'); return { t: 'w', c: String(c) };
  }
  /* คำสั่ง */
  function vars(ty, line) {
    let out = '';
    do {
      const n = peek(); if (n.k !== 'id') fail(prev().line, `หลัง ${prev().raw} ต้องเป็นชื่อตัวแปร`); p++;
      let t = ty.t, arr = eat('['), many = arr && !is(']') ? cast(val(expr()), 'l', n.line) : null; if (arr) need(']', `ลืมปิด ] หลัง ${prev().raw}`); if (is('[')) fail(n.line, 'ห้องลองโค้ดใช้ได้เฉพาะอาร์เรย์มิติเดียว');
      const has = eat('='); if (arr && t === 'c' && has && peek().k === 's') { arr = false; t = 's'; }
      let init; if (arr) {
        const L = []; if (has) { need('{', `ค่าของ ${n.v} ต้องอยู่ใน { }`); while (!eat('}')) { L.push(cast(val(expr()), t, n.line)); if (!eat(',')) { need('}', `ลืมปิด } ของ ${n.v}`); break; } }}
        if (!many && !has) fail(n.line, `${n.v}[ ] ต้องบอกจำนวนช่องหรือใส่ค่าใน { }`); init = `R.arr(${many ?? L.length},[${L}],${t === 's' ? '""' : 0},${n.line})`;
      } else init = has ? cast(expr(), t, n.line) : t === 's' ? '""' : '0';
      if (ty.konst && !has) fail(n.line, `const ${n.v} ต้องใส่ค่าทันที`);
      const v = declare(n.v, t, ty.konst, n.line); v.arr = arr;
      if (ty.keep) { if (scopes.length > 1) fail(n.line, 'RTC_DATA_ATTR ต้องประกาศไว้นอกฟังก์ชัน'); const k = v.c; v.c = `K.${k}`; out += `if(!("${k}" in K))${v.c}=${init};`; }
      else if (ty.still && scopes.length > 1) { statics.push(`let ${v.c},${v.c}k=0;`); out += `if(!${v.c}k){${v.c}k=1;${v.c}=${init};}`; } else { if (scopes.length === 1) lets.push(v.c); out += `${scopes.length === 1 ? '' : 'let '}${v.c}=${init};`; }
    } while (eat(',')); semi(); return `yield ${line};${out}`;
  }
  const statics = [], lets = [];   // lets = ตัวแปรส่วนกลาง ต้องเห็นได้จากทุกฟังก์ชัน
  function cond(word) {
    need('(', `หลัง ${word} ต้องมี (`); const line = prev().line, e = expr(); need(')', `ลืมปิดวงเล็บ ) ของ ${word}`);
    if (e.set1) warn.push([line, `ใน ${word} ใช้ = ซึ่งเป็นการกำหนดค่า ถ้าต้องการเทียบให้ใช้ ==`]); if (is(';') && word === 'if') warn.push([line, `มี ; ต่อท้าย ${word} (...) คำสั่งข้างในจึงไม่อยู่ใต้เงื่อนไข`]); return truth(e);
  }
  const body = () => { scopes.push(new Map()); const c = stmt(); scopes.pop(); return `{${c}}`; }, inLoop = () => { loops++; const c = body(); loops--; return c; };
  function block() { const open = prev(); scopes.push(new Map()); let c = ''; while (!eat('}')) { if (peek().k === 'end') fail(open.line, `{ ที่บรรทัด ${open.line} ยังไม่มี } ปิด`); c += stmt(); } scopes.pop(); return `{${c}}`; }
  function stmt() {
    const t = peek(), L = t.line;
    if (eat('{')) return block(); if (eat(';')) return '';
    if (t.k === 'id') {
      if (t.v === 'void') fail(L, 'เริ่มฟังก์ชันใหม่ทั้งที่ฟังก์ชันก่อนหน้ายังไม่มี } ปิด');
      if (isType() && !is('(', 1)) return vars(type(), L); if (isObject()) return object(L);
      if (eat('if')) { const c = cond('if'), a = body(); return `yield ${L};if${c}${a}${eat('else') ? 'else ' + body() : ''}`; }
      if (t.v === 'else') fail(L, 'else นี้ไม่มี if คู่กัน ตรวจ { } และ ; ก่อนหน้า');
      if (eat('do')) { const b = inLoop(); if (!eat('while')) fail(prev().line, 'do { } ต้องตามด้วย while ( );'); const c = cond('while'); semi(); return `do{yield ${L};${b}}while${c};`; }
      if (eat('switch')) {
        need('(', 'หลัง switch ต้องมี ('); const x = val(expr()); need(')', 'ลืมปิดวงเล็บ ) ของ switch'); if (x.t === 's') fail(L, 'switch ใช้กับข้อความไม่ได้ ใช้ if แทน'); need('{', 'หลัง switch ( ) ต้องมี {'); scopes.push(new Map()); picks++; let c = '', any = false;
        while (!eat('}')) { const k = peek(); if (k.k === 'end') fail(L, `{ ที่บรรทัด ${L} ยังไม่มี } ปิด`); if (eat('case')) { const y = val(tern()); need(':', 'หลังค่าของ case ต้องมี :'); c += `case ${y.c}:`; any = true; } else if (eat('default')) { need(':', 'หลัง default ต้องมี :'); c += 'default:'; any = true; } else if (!any) fail(k.line, 'ใน switch ต้องเริ่มด้วย case'); else c += stmt(); }
        scopes.pop(); picks--; return `yield ${L};switch(${x.c}){${c}}`;
      }
      if (t.v === 'case' || t.v === 'default') fail(L, `${t.v} ต้องอยู่ใน switch ( ) { }`);
      if (eat('while')) { const c = cond('while'); return `for(;;){yield ${L};if(!${c})break;${inLoop()}}`; }
      if (eat('for')) {
        need('(', 'หลัง for ต้องมี ('); scopes.push(new Map()); const split = 'ใน for ( ) ต้องมี ; คั่น 2 ตัว';
        const a = eat(';') ? '' : isType() ? vars(type(), L) : (x => (need(';', split), `yield ${L};${x.c};`))(expr()), c = is(';') ? '1' : truth(expr()); need(';', split); const s = is(')') ? '' : expr().c; need(')', 'ลืมปิดวงเล็บ ) ของ for');
        const b = inLoop(); scopes.pop(); return `{${a}for(;;${s}){yield ${L};if(!${c})break;${b}}}`;
      }
      for (const w of ['break', 'continue']) if (eat(w)) { if (!loops && !(w === 'break' && picks)) fail(L, `${w} ใช้ได้ใน for หรือ while เท่านั้น`); semi(); return `yield ${L};${w};`; }
      if (eat('return')) { const e = is(';') ? null : expr(); semi(); if (ret === 'v' ? e : !e) fail(L, ret === 'v' ? 'ฟังก์ชัน void ส่งค่ากลับไม่ได้' : 'return ต้องมีค่าส่งกลับ'); return `yield ${L};return ${e ? cast(e, ret, L) : ''};`; }
    }
    if (is('}')) fail(L, 'มี } เกินมา');
    const e = expr(); semi(); return `yield ${L};${e.c};`;
  }
  /* รู้จักฟังก์ชันทั้งหมดก่อน เพราะ Arduino เรียกฟังก์ชันที่เขียนไว้ด้านล่างได้ */
  const head = () => { const t = eat('void') ? 'v' : type().t, n = T[p++], args = []; need('('); if (!eat(')')) { if (is('void') && is(')', 1)) p++; else do { if (!isType()) fail(peek().line, `ตัวแปรในวงเล็บของ ${n.v} ต้องบอกชนิด เช่น int x`); const ty = type(); args.push({ t: ty.t, name: T[p++].v }); } while (eat(',')); need(')', `ลืมปิดวงเล็บ ) ของ ${n.v}`); } return { t, name: n.v, args, line: n.line }; };
  for (let deep = 0, i = 0; i < T.length; i++) {
    if (T[i].k === 'op') { if (T[i].v === '{') deep++; if (T[i].v === '}') deep--; }
    else if (!deep && T[i].k === 'id' && T[i + 1]?.v === '(' && i && (T[i - 1].v === 'void' || TYPE.has(T[i - 1].v))) { p = i - 1; while (p && TYPE.has(T[p - 1].v)) p--; const f = head(), proto = is(';'); if (proto && fns.has(f.name)) continue; if (fns.get(f.name)?.proto === false) fail(f.line, `มีฟังก์ชัน ${f.name} ซ้ำกัน`); if (NATIVE[f.name]) fail(f.line, `${f.name} เป็นคำสั่งของ Arduino ตั้งชื่ออื่น`); fns.set(f.name, { ...f, proto, c: `f_${f.name}` }); }
  }
  p = 0; let out = '', init = '';
  while (p < T.length) {
    const t = peek(); let i = p; while (T[i] && (T[i].v === 'void' || TYPE.has(T[i].v))) i++;
    if (i > p && T[i]?.k === 'id' && T[i + 1]?.v === '(') {
      const f = fns.get(head().name); if (eat(';')) continue; need('{', `หลัง ${f.name}( ) ต้องมี {`);
      scopes.push(new Map()); const args = f.args.map(a => declare(a.name, a.t, false, f.line).c); ret = f.t;
      out += `function* f_${f.name}(${args}){R.deep(1,${f.line});try${block()}finally{R.deep(-1)}${f.t === 'v' ? '' : `return ${f.t === 's' ? '""' : 0};`}}`; scopes.pop(); ret = null;
    } else if (isType()) init += vars(type(), t.line); else if (isObject()) init += object(t.line);
    else fail(t.line, t.v === '}' ? 'มี } เกินมา ฟังก์ชันก่อนหน้าปิดไปแล้ว' : t.v === 'void' ? 'หลัง void ต้องเป็นชื่อฟังก์ชันและ ( )' : i === p && T[p + 1]?.k === 'id' ? `ไม่รู้จัก ${t.raw}` + guess(t.raw, known()) : `${t.raw} อยู่นอกฟังก์ชัน ตรวจว่า { } ครบคู่`);
  }
  for (const n of ['setup', 'loop']) if (!fns.has(n) || fns.get(n).args.length) fail(last, `ต้องมี void ${n}() { }` + guess(n, [...fns.keys()]));
  return { js: `"use strict";${lets.map(l => `let ${l}=0;`).join('')}${statics.join('')}${out}return (function*(){${init}yield* f_setup();for(;;){yield* f_loop();yield 0;}})();`, warn };
}

/** เตรียมรัน: io = { read(ขา, โหมด), analog(ช่อง) } ให้ค่าจากวงจรบนโมเดล; cost = เวลาจำลองต่อคำสั่ง (มิลลิวินาที) */
export function start(src, io = {}, cost = .02) {
  const esp = io.board === 'esp', { js, warn } = compile(src, esp), PWM = [3, 5, 6, 9, 10, 11], told = new Set(), blank = () => Array.from({ length: esp ? 40 : 20 }, () => ({ mode: 0, out: 0 }));
  const S = { time: 0, line: 0, pins: blank(), serial: '', tx: -1e9, error: null, idle: 0, http: [], replies: [], boots: 0, naps: [], nap: null, warn: warn.map(([line, message]) => ({ line, message })) };
  const say = (line, message) => { if (!told.has(message)) { told.add(message); S.warn.push({ line, message }); } };
  const pin = (n, line) => esp && (n > 5 && n < 12) ? fail(line, `ขา ${n} ของ ESP32 ต่อกับหน่วยความจำในบอร์ด ใช้ขาอื่น`) : S.pins[n] || fail(line, esp ? `ESP32 ไม่มีขา ${n} ใช้ได้ 0 ถึง 39` : `บอร์ด UNO ไม่มีขา ${n} ใช้ได้ 0 ถึง 13 และ A0 ถึง A5`); let open = false, deep = 0, wake = 0, alarm = null;
  const R = {
    ...library(S, io, say),
    mode(n, m, l) { const P = pin(n, l); if (esp && n > 33 && m) say(l, `ขา ${n} ของ ESP32 รับเข้าได้อย่างเดียว และไม่มี PULLUP`); P.mode = m; if (m !== 1) P.out = 0; },
    write(n, v, l) { const P = pin(n, l); if (P.mode !== 1) say(l, `ขา ${n} ยังไม่ได้ตั้งเป็น OUTPUT ใส่ pinMode(${n}, OUTPUT); ใน setup()`); if (v && !P.out) P.rise = S.idle; if (!v && P.out) { P.wide = S.idle - P.rise; P.fell = S.time; } P.out = v ? 1 : 0; },
    pwm(n, v, l) { const P = pin(n, l); P.mode = 1; if (v < 0 || v > 255) say(l, `analogWrite รับค่า 0 ถึง 255 แต่ได้ ${v}`); v &= 255; if (!esp && !PWM.includes(n)) say(l, `ขา ${n} หรี่ไฟไม่ได้ ใช้ขาที่มีเครื่องหมาย ~ คือ 3 5 6 9 10 11`); P.out = esp || PWM.includes(n) ? v / 255 : +(v > 127); },
    read(n, l) { const P = pin(n, l); return P.mode === 1 ? +(P.out > .5) : io.read?.(n, P.mode, S.time) ?? (P.mode === 2 ? 1 : 0); },
    analog(n, l) { if (esp) { pin(n, l); return Math.round(io.analog?.(n, S.time) ?? 0); } if (n < 6 && n >= 0) n += 14; if (n < 14 || n > 19) fail(l, 'analogRead ใช้ได้เฉพาะขา A0 ถึง A5'); return Math.round(io.analog?.(n - 14, S.time) ?? 0); },
    now: k => Math.floor(S.time * k) >>> 0, div(a, b, l) { return b ? Math.trunc(a / b) : fail(l, 'หารด้วย 0 ไม่ได้'); }, mod(a, b, l) { return b ? a % b : fail(l, 'หารด้วย 0 ไม่ได้'); },
    map(l, x, a, b, c, d) { return b === a ? fail(l, 'map ต้องมีช่วงเดิมที่ค่าต้นกับค่าปลายต่างกัน') : WRAP.l(Math.trunc((x - a) * (d - c) / (b - a)) + c); }, clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    random(a, b) { if (b == null) [a, b] = [0, a]; return b <= a ? a : a + Math.floor(Math.random() * (b - a)); },
    open() { open = true; }, print(s) { if (!open) return say(S.line, 'ยังไม่ได้เปิด Serial ใส่ Serial.begin(9600); ใน setup()'); S.serial = io.whole ? S.serial.length < 2e4 ? S.serial + s : S.serial : (S.serial + s).slice(-6000); S.tx = S.time; },
    arr(n, list, zero, l) { if (n < 1 || n > 500) fail(l, `อาร์เรย์มี ${n} ช่องไม่ได้ ห้องนี้ให้ 1 ถึง 500 ช่อง`); if (list.length > n) fail(l, `ใส่ค่ามา ${list.length} ตัว แต่อาร์เรย์มี ${n} ช่อง`); return Array.from({ length: n }, (_, i) => list[i] ?? zero); },
    at(a, i, l) { return i >= 0 && i < a.length ? i : fail(l, `อาร์เรย์มีช่อง 0 ถึง ${a.length - 1} แต่เรียกช่อง ${i}`); },
    *pulse(n, v, max, l) { pin(n, l); const us = io.pulse?.(n, v, S) || 0, ok = us > 0 && us <= max; yield { ms: (ok ? us : max) / 1000 }; return ok ? Math.round(us) : 0; },
    alarm(us) { alarm = us / 1000; },
    *sleep(off, l) { if (alarm == null) say(l, 'ยังไม่ได้ตั้งเวลาปลุก บอร์ดจะหลับไปตลอด ใช้ esp_sleep_enable_timer_wakeup ก่อน'); const ms = alarm ?? 1e12; if (off) S.pins = blank(); S.nap = { from: S.time, to: S.time + ms, off }; S.naps.push({ up: S.time - S.boot, ms }); if (S.naps.length > 200) S.naps.shift(); yield { ms }; S.nap = null; S.boot = S.time; if (off) throw RESTART; },
    deep(d, l) { if ((deep += d) > 40) fail(l, 'ฟังก์ชันเรียกตัวเองซ้อนกันลึกเกินไป'); }
  };
  /* เปิดเครื่องใหม่: ตัวแปรเริ่มต้นหมด ยกเว้นที่ประกาศ RTC_DATA_ATTR ซึ่งอยู่ใน K */
  const K = Object.create(null), make = new Function('R', 'W', 'T', 'K', js); let run;
  const boot = () => { S.pins = blank(); S.boots++; S.boot = S.time; S.lcd = S.servo = S.wifi = S.web = S.bt = null; open = false; deep = 0; alarm = null; run = make(R, esp ? WIDE : WRAP, text, K); }; boot();
  /** เวลาที่เหลือก่อนคำสั่งถัดไป ใช้ข้ามช่วงรอ */
  S.rest = () => Math.max(0, wake - S.time);
  /** เดินเวลาไปอีก ms มิลลิวินาที คืน false เมื่อหยุดเพราะข้อผิดพลาด */
  S.step = ms => {
    if (S.error) return false; const end = S.time + ms;
    try { for (;;) { if (wake > S.time) { S.time = Math.min(wake, end); if (S.time < wake) return true; } if (S.time >= end) return true; let v; try { v = run.next().value; } catch (e) { if (e !== RESTART) throw e; boot(); v = 0; } if (typeof v === 'object') { wake = S.time + v.ms; S.idle += v.ms; } else { if (v) S.line = v; S.time += cost; } } }
    catch (e) { S.error = { line: e.line || S.line, message: e instanceof InoError ? e.message : 'โปรแกรมหยุดเพราะข้อผิดพลาดที่ไม่รู้จัก' }; return false; }
  };
  return S;
}

/** ลองรันแบบไม่แสดงผลเพื่อตรวจโจทย์: marks = [เวลา, ค่าที่ขา] ทุกครั้งที่ค่าเปลี่ยน at(t) = ค่าที่ขา ณ เวลา t */
export function trial(src, { ms = 6000, pin = 9, see, ...io } = {}) {
  const S = start(src, { ...io, whole: true }, .1), all = S.pins.map(() => [[0, 0]]);   // see(S) ถูกเรียกทุกครั้งที่เวลาเดิน
  while (S.time < ms && S.step(Math.min(ms - S.time, Math.max(1, S.rest())))) { S.pins.forEach((P, n) => { const v = P.mode === 1 ? P.out : 0, m = all[n]; if (v !== m[m.length - 1][1]) m.push([S.time, v]); }); see?.(S); }
  if (S.error) fail(S.error.line, S.error.message);
  const of = n => { const m = all[n], spans = m.slice(1, -1).map(([t, v], i) => [v, m[i + 2][0] - t]); return { marks: m, on: spans.filter(s => s[0]).map(s => s[1]), off: spans.filter(s => !s[0]).map(s => s[1]), at: t => m.findLast(x => x[0] <= t)[1] }; };
  return { S, serial: S.serial, warn: S.warn, mode: S.pins.map(p => p.mode), of, ...of(pin) };
}
