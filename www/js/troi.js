// Trời ngoài cửa sổ của bàn gỗ: buổi nào, nắng hay mưa. Chỉ tính trên đồng hồ của máy nên không cần mạng.
// Trả về một trong sáu cảnh mà bango.js biết dựng: sang, trua, chieu, toi, mua (mưa ban ngày), toimua.
const MUA = .25;   // cứ bốn buổi thì chừng một buổi có mưa
const bam = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 15) >>> 0) / 4294967296; };   // cùng một buổi thì luôn ra cùng một số
export function troiLuc(d = new Date()) {
  const g = d.getHours() + d.getMinutes() / 60, buoi = g < 5 ? 'toi' : g < 10.5 ? 'sang' : g < 15 ? 'trua' : g < 18.25 ? 'chieu' : 'toi', mua = bam([d.getFullYear(), d.getMonth(), d.getDate(), g < 12 ? 0 : g < 18 ? 1 : 2].join('-')) < MUA;
  return mua ? buoi === 'toi' ? 'toimua' : 'mua' : buoi;
}
// chon: 'that' (theo giờ thật) hoặc một buổi người chơi tự đặt trong Cài đặt
export const troi = (chon, d) => chon === 'that' ? troiLuc(d) : chon;
export const coMua = k => k === 'mua' || k === 'toimua';
