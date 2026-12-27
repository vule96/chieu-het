// Quân ngẫu nhiên: Vua đứng đúng chỗ, 15 ô còn lại bốc thăm, hai phe khác đội hình nhưng ngang tổng điểm.
// Luật chơi giữ nguyên, chỉ không có nhập thành. app.js nhờ máy cờ xem lại vài thế rồi lấy thế cân nhất.
export const DIEM = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const HANG_SAU = { n: 3, b: 3, r: 2.4, q: 1 }, HANG_TRUOC = { p: 6, n: .8, b: .8, r: .45, q: .2 }, TOI_DA = { q: 3, r: 4, n: 6, b: 6, p: 8 };
const tong = a => a.reduce((s, k) => s + DIEM[k], 0);

function mot(rnd, w) { let r = rnd() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((r -= w[k]) <= 0) return k; return Object.keys(w)[0]; }
// Mỗi phe mỗi lần được ưu ái một loại quân, để ván nào cũng ra dáng riêng
function phe(rnd) {
  for (;;) {
    const hop = w => { const k = Object.keys(w), q = k[Math.floor(rnd() * k.length)]; return { ...w, [q]: w[q] * 2.6 }; }, sau = hop(HANG_SAU), truoc = hop(HANG_TRUOC);
    const a = [...Array.from({ length: 7 }, () => mot(rnd, sau)), ...Array.from({ length: 8 }, () => mot(rnd, truoc))], dem = k => a.filter(x => x === k).length;
    if (dem('p') >= 3 && Object.keys(TOI_DA).every(k => dem(k) <= TOI_DA[k])) return a;
  }
}
const xep = a => [[...a.slice(0, 4), 'k', ...a.slice(4, 7)].join(''), a.slice(7).join('')];   // [hàng cuối, hàng trước]
export function draw(rnd = Math.random) {
  for (;;) {
    const w = phe(rnd), d = tong(w); if (d < 36 || d > 54) continue;
    for (let i = 0; i < 400; i++) { const b = phe(rnd); if (Math.abs(tong(b) - d) > 1) continue; const [w1, w2] = xep(w), [b1, b2] = xep(b); return `${b1}/${b2}/8/8/8/8/${w2.toUpperCase()}/${w1.toUpperCase()} w - - 0 1`; }
  }
}
