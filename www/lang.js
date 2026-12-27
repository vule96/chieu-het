// Hai ngôn ngữ: t('tiếng Việt', 'English'). Bài học dài nằm ở data.js (Việt) và data.en.js (Anh).
let cur = 'vi', dark = 'den';
export const lang = () => cur;
export const setLang = l => { cur = l === 'en' ? 'en' : 'vi'; document.documentElement.lang = cur; };
export const t = (vi, en) => cur === 'en' ? en : vi;
// Phe đi sau được gọi đúng theo màu quân trên bàn: Đỏ, Đen hay Xanh
const TEN = { do: ['Đỏ', 'Red'], den: ['Đen', 'Black'], xanh: ['Xanh', 'Blue'] };
export const setDark = k => { dark = TEN[k] ? k : 'den'; };
export const phe = c => c === 'w' ? t('Trắng', 'White') : TEN[dark][cur === 'en' ? 1 : 0];
export const mau = s => dark === 'den' ? s : cur === 'en' ? s.replace(/\bBlack\b/g, TEN[dark][1]) : s.replace(/(^|[^\p{L}])Đen(?!\p{L})/gu, '$1' + TEN[dark][0]);
