/** โหลดบท t-id และแทรกภาพอธิบายจาก <ช่าง>-figs-kit.js ไว้ใต้ย่อหน้าแรก */
export const lesson = async (t, id) => {
  const [{ default: L }, { default: F }] = await Promise.all([import(`./lessons/${t}-${id}.js`), import(`./lessons/${t}-figs-kit.js`)]), f = F[id];
  if (f && !L.live_?.fig) { L.live_ = { ...L.live_, fig: f }; L.overview = L.overview.replace('</p>', '</p><div data-live="fig"></div>'); }
  return L;
};
