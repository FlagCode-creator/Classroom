/* ไลบรารีจำลองของห้องลองโค้ด: จอ LCD เซอร์โว DHT, Wi-Fi HTTP เว็บเซิร์ฟเวอร์ และบลูทูธของ ESP32
   METHODS บอกตัวแปลภาษา (ino.js) ว่าคลาสไหนมีคำสั่งอะไร: [จำนวนค่าน้อยสุด, มากสุด, ชนิดผลลัพธ์, ชนิดที่รับ]
   ชนิดที่รับ: n ตัวเลข s ข้อความ f ฟังก์ชัน p แบบ print (รับได้ทุกชนิด)
   library() คือส่วนที่ทำงานตอนรัน ผลเก็บใน S ให้โมเดลอ่าน: S.lcd S.servo S.wifi S.http S.web S.bt */
const none = [0, 0, 'v', ''], print = [1, 2, 'v', 'p'];
export const METHODS = {
  __proto__: null,
  Servo: { __proto__: null, attach: [1, 3, 'v', 'nnn'], write: [1, 1, 'v', 'n'], read: [0, 0, 'i', ''], detach: none },
  LiquidCrystal_I2C: { __proto__: null, init: none, begin: none, backlight: none, noBacklight: none, clear: none, home: none, setCursor: [2, 2, 'v', 'nn'], print, scrollDisplayLeft: none, scrollDisplayRight: none },
  DHT: { __proto__: null, begin: none, readTemperature: [0, 0, 'f', ''], readHumidity: [0, 0, 'f', ''] },
  WiFi: { __proto__: null, begin: [2, 2, 'v', 'ss'], status: [0, 0, 'i', ''], localIP: [0, 0, 's', ''], RSSI: [0, 0, 'i', ''], mode: [1, 1, 'v', 'n'], disconnect: none },
  HTTPClient: { __proto__: null, begin: [1, 1, 'o', 's'], addHeader: [2, 2, 'v', 'ss'], GET: [0, 0, 'i', ''], POST: [1, 1, 'i', 's'], getString: [0, 0, 's', ''], end: none },
  WebServer: { __proto__: null, on: [2, 2, 'v', 'sf'], begin: none, handleClient: none, send: [3, 3, 'v', 'nss'] },
  BluetoothSerial: { __proto__: null, begin: [1, 1, 'o', 's'], available: [0, 0, 'i', ''], read: [0, 0, 'i', ''], print, println: [0, 2, 'v', 'p'], hasClient: [0, 0, 'o', ''] },
  ESP: { __proto__: null, restart: none }
};
/** จำนวนค่าในวงเล็บตอนประกาศ เช่น LiquidCrystal_I2C lcd(0x27, 16, 2); WiFi กับ ESP มีให้ใช้เลย */
export const MAKE = { __proto__: null, Servo: 0, LiquidCrystal_I2C: 3, DHT: 2, HTTPClient: 0, WebServer: 1, BluetoothSerial: 0 };
/** ไฟล์ที่ #include ได้ และบอร์ดที่ใช้ได้ (ว่าง = ทั้งสองบอร์ด) */
export const HEADERS = { __proto__: null, 'Arduino.h': '', 'Wire.h': '', 'DHT.h': '', 'Servo.h': 'uno', 'LiquidCrystal_I2C.h': 'uno', 'WiFi.h': 'esp', 'HTTPClient.h': 'esp', 'WebServer.h': 'esp', 'BluetoothSerial.h': 'esp', 'esp_sleep.h': 'esp' };
export const RESTART = Symbol('restart');

export function library(S, io, say) {
  const up = () => !!S.wifi && io.wifi?.(S.time) !== false && S.time - S.wifi.at >= 1500;
  const DO = {
    Servo: {
      attach(o, [pin]) { o.pin = pin; o.angle ??= 90; S.servo = o; },
      write(o, [a], l) { if (o.pin == null) return say(l, 'ยังไม่ได้เรียก attach( ) ใน setup() เซอร์โวจึงไม่ขยับ'); if (a < 0 || a > 180) say(l, `เซอร์โวหมุนได้ 0 ถึง 180 องศา แต่สั่ง ${a}`); o.angle = Math.min(180, Math.max(0, a)); },
      read: o => o.angle ?? 90, detach(o) { o.pin = null; }
    },
    LiquidCrystal_I2C: {
      init(o) { Object.assign(o, { ready: 1, on: 0, shift: 0, c: 0, r: 0, rows: [0, 1].map(() => Array(40).fill(' ')) }); S.lcd = o; }, begin(o) { this.init(o); },
      backlight(o) { o.on = 1; }, noBacklight(o) { o.on = 0; }, setCursor(o, [c, r], l) { if (c < 0 || c > 39 || r < 0 || r > 1) return say(l, `จอนี้มีช่อง 0 ถึง 15 และบรรทัด 0 กับ 1 แต่สั่งช่อง ${c} บรรทัด ${r}`); o.c = c; o.r = r; },
      *clear(o) { o.rows?.forEach(r => r.fill(' ')); o.c = o.r = o.shift = 0; yield { ms: 2 }; }, home(o) { o.c = o.r = o.shift = 0; }, scrollDisplayLeft(o) { o.shift = (o.shift + 1) % 40; }, scrollDisplayRight(o) { o.shift = (o.shift + 39) % 40; },
      print(o, [s], l) {
        if (!o.ready) return say(l, 'ยังไม่ได้เรียก lcd.init(); ใน setup() จอจึงไม่แสดงอะไร');
        for (const ch of s) { const ok = ch >= ' ' && ch <= '~'; if (!ok) say(l, 'จอรุ่นนี้แสดงภาษาไทยและ \\n ไม่ได้ ใช้ตัวอังกฤษและ setCursor'); o.rows[o.r][o.c] = ok ? ch : '?'; if (++o.c > 39) { o.c = 0; o.r ^= 1; } }
      }
    },
    DHT: { begin(o) { o.ready = 1; }, readTemperature: (o, a, l) => look(o, 't', l), readHumidity: (o, a, l) => look(o, 'h', l) },
    WiFi: { begin() { S.wifi = { at: S.time }; }, status: () => up() ? 3 : 6, localIP: () => up() ? '192.168.1.50' : '0.0.0.0', RSSI: () => up() ? Math.round(io.rssi?.() ?? -60) : 0, mode() { }, disconnect() { S.wifi = null; } },
    HTTPClient: {
      begin(o, [url], l) { o.url = url; if (!/^https?:\/\//.test(url)) say(l, 'ที่อยู่เว็บต้องขึ้นต้นด้วย http:// หรือ https://'); return 1; }, addHeader() { }, GET(o, a, l) { return send(o, 'GET', '', l); }, POST(o, [b], l) { return send(o, 'POST', b, l); }, getString: o => o.text || '', end(o) { o.url = ''; }
    },
    WebServer: {
      on(o, [path, f]) { (o.routes ??= new Map()).set(path, f); }, begin(o) { o.open = 1; S.web = o; },
      *handleClient(o) {
        if (!o.open || !up()) return; const path = io.request?.(S.time); if (path == null) return;
        const f = o.routes?.get(path); o.sent = null; if (f) yield* f(); yield { ms: 5 };
        const reply = { t: S.time, path, ...(o.sent || (f ? { code: 0, body: '' } : { code: 404, body: 'Not found' })) }; o.sent = undefined; S.replies.push(reply); io.reply?.(reply);
      },
      send(o, [code, , body], l) { if (o.sent === undefined) return say(l, 'server.send ใช้ได้เฉพาะในฟังก์ชันที่ผูกไว้กับ server.on'); o.sent = { code, body }; }
    },
    BluetoothSerial: {
      begin(o, [name]) { S.bt = Object.assign(o, { name, got: [], out: '' }); return 1; }, available(o) { fill(o); return o.got?.length || 0; }, read(o) { fill(o); return o.got?.length ? o.got.shift() : -1; },
      print(o, [s], l) { if (!o.got) return say(l, 'ยังไม่ได้เรียก begin("ชื่อ") ใน setup()'); if (io.linked?.() !== false) o.out = (o.out + s).slice(-2000); }, println(o, [s = ''], l) { this.print(o, [s + '\n'], l); }, hasClient: o => o.got && io.linked?.() !== false ? 1 : 0
    },
    ESP: { *restart() { yield { ms: 300 }; throw RESTART; } }
  };
  const fill = o => { const s = o.got && io.bt?.(S.time); if (s) for (const c of s) o.got.push(c.charCodeAt(0) & 255); };
  const look = (o, k, l) => { if (!o.ready) say(l, 'ยังไม่ได้เรียก dht.begin(); ใน setup()'); return o.ready ? io.dht?.(o.args[0], S.time)?.[k] ?? NaN : NaN; };
  function* send(o, method, body, l) {
    if (!o.url) { say(l, 'ต้องเรียก http.begin(ที่อยู่เว็บ) ก่อนส่ง'); return -1; }
    yield { ms: up() ? 600 : 100 }; if (!up()) return -1;
    const q = { t: S.time, method, url: o.url, body }; q.code = io.http?.(q) ?? 200; S.http.push(q); if (S.http.length > 200) S.http.shift(); o.text = q.code === 200 ? 'OK' : ''; return q.code;
  }
  const one = { WiFi: { cls: 'WiFi' }, ESP: { cls: 'ESP' } };
  return {
    lib: n => one[n], make: (cls, args) => ({ cls, args }),
    *call(o, m, a, l) { const r = DO[o.cls][m](o, a, l); return r?.next ? yield* r : r; }
  };
}
/** ข้อความที่เห็นบนจอ LCD บรรทัด r */
export const shown = (o, r) => o?.ready ? Array.from({ length: 16 }, (_, i) => o.rows[r][(i + o.shift) % 40]).join('') : '';
