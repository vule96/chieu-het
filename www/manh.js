// Mảnh ghép giao diện. Mọi thứ trên màn hình là đồ đặt trên bàn gỗ: sổ tay, thẻ gỗ, tấm men, đồng xu, ảnh thẻ, con dấu.
// Hàm nào cũng trả về chuỗi HTML và không giữ trạng thái; trạng thái nằm ở app.js, kiểu dáng ở giao-dien.css.
import { ICONS } from './js/assets.js';
export const UI = 'assets/ui/';

/* ---------- Hình vẽ nét: khai báo một lần thành <symbol>, chỗ dùng chỉ trỏ tới ---------- */
const NET = {
  lui: 'M9 7 4.5 11.5 9 16M5 11.5h9.2a5 5 0 0 1 0 10H11', goiy: 'M9 17.6h6M10 20.8h4M8.6 14.6A6.4 6.4 0 1 1 15.4 14.6c-.7.6-.9 1.2-.9 1.9h-5c0-.7-.2-1.3-.9-1.9Z',
  canh: 'M12 3.6 21.2 19.6H2.8ZM12 9.6v4.6M12 16.9v.2', lat: 'M19.6 9.2A8 8 0 0 0 5 8.4M4.4 14.8A8 8 0 0 0 19 15.6M5 4.2v4.4h4.4M19 19.8v-4.4h-4.4', dung: 'M8.6 5.4v13.2M15.4 5.4v13.2',
  nhin: 'M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12ZM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z',
  loa: 'M4 9.6v4.8h3.4l4.6 4V5.6l-4.6 4ZM15.4 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8', cam: 'M4 9.6v4.8h3.4l4.6 4V5.6l-4.6 4ZM16 9.6l5 4.8M21 9.6l-5 4.8',
  caidat: 'M4 7.5h9M17.5 7.5H20M4 16.5h2.5M11 16.5h9M15.2 5.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6ZM8.8 14.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z',
  ve: 'M20 12H4.6M11 5.6 4.6 12l6.4 6.4', kypho: 'M6 3.8h9l3.4 3.4v13H6ZM9 10h6.4M9 13.4h6.4M9 16.8h4', co: 'M6 21V4M6 4.6c4-2.2 7 2 11.6.2v8.6c-4.6 1.8-7.6-2.4-11.6-.2',
  kiem: 'M4.6 4.2 16 15.6M19.4 4.2 8 15.6M13.4 18.2l5-5M10.6 18.2l-5-5M16.6 16.4l3.2 3.2M7.4 16.4l-3.2 3.2', sach: 'M12 6.6C10 5 7 4.4 3.6 4.8v13c3.4-.4 6.4.2 8.4 1.8 2-1.6 5-2.2 8.4-1.8v-13C17 4.4 14 5 12 6.6ZM12 6.6v13',
  set: 'M9.4 6.6V5.3a2 2 0 1 1 4 0v1.3h4.2v4.2h1.3a2 2 0 1 1 0 4h-1.3v4.6H13.4v-1.3a2 2 0 1 0-4 0v1.3H5.2V6.6Z', nui: 'M4 4h16v16H4ZM12 4v16M4 12h16M5.5 5.5h5v5h-5ZM13.5 13.5h5v5h-5Z',
  cup: 'M7.4 4h9.2v5.4a4.6 4.6 0 0 1-9.2 0ZM7.2 5.8h-3c0 3 1.2 4.6 3.6 5M16.8 5.8h3c0 3-1.2 4.6-3.6 5M12 14v3.6M8.4 20.2h7.2',
  dau: 'M18 5.6v12.8L9 12ZM6 5.6v12.8', truoc: 'M15.6 5.6v12.8L6.8 12Z', sau: 'M8.4 5.6v12.8L17.2 12Z', cuoi: 'M6 5.6v12.8L15 12ZM18 5.6v12.8', dong: 'm6 6 12 12M18 6 6 18', xong: 'm4.8 12.6 4.6 4.8L19.4 6.8',
  hoi: 'M8.6 9a3.6 3.6 0 1 1 5.4 3.2c-1.4.8-2 1.5-2 3M12 18.8v.2', nha: 'M4 11.2 12 4l8 7.2M6.2 9.6v10h11.6v-10M10 19.6v-5.2h4v5.2', lai: 'M19.2 12a7.2 7.2 0 1 1-2.3-5.3M17.4 3v4.2h-4.2',
  tai: 'M12 4v10.4M7.6 10.2l4.4 4.4 4.4-4.4M4.8 19.6h14.4', xucxac: 'M5.6 4h12.8A1.6 1.6 0 0 1 20 5.6v12.8a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.4V5.6A1.6 1.6 0 0 1 5.6 4ZM8.4 8.4v.01M15.6 8.4v.01M12 12v.01M8.4 15.6v.01M15.6 15.6v.01',
  sao: 'm12 3.6 2.5 5.4 5.9.7-4.4 4 1.2 5.8-5.2-2.9-5.2 2.9 1.2-5.8-4.4-4 5.9-.7Z', mien: 'M4 17.4 3.4 8l4.6 3.4L12 5l4 6.4L20.6 8 20 17.4ZM4.6 20.6h14.8',
  lua: 'M12.4 3c.4 3.4 5.4 5.4 5.4 10.6a5.8 5.8 0 0 1-11.6 0c0-2.4 1.2-3.8 2.2-5.2.4 1.3 1.1 1.9 1.9 2.1-.2-2.9.4-5.3 2.1-7.5Z', dich: 'M12 4.8a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4ZM12 2v5M12 17v5M2 12h5M17 12h5',
  but: 'M4.6 19.4l1-4.4L16 4.6l3.4 3.4L9 18.4ZM13.6 7l3.4 3.4',
  lao: 'M3.6 20.4 14.6 9.4M14 6.6l6.6-3.2-3.2 6.6-4.6 1.2ZM11 13l-3.6-.2M11 13l.2 3.6', riu: 'M2.4 20.2L12.4 2.8M11.3 4.7L14.8 6.7C16.3 7.5 18.4 7.6 20.2 6.9C20.6 11.6 18 16.2 13.7 18.2C13.4 16.3 12.3 14.5 10.8 13.7L7.3 11.6M10.3 6.5L8 5.1L6 8.5L8.4 9.8', ngam: 'M12 21V6.4M4 12.6C6 7.8 9 6.4 12 6.4s6 1.4 8 6.2M4 12.6l8 3 8-3M12 3v3.4M9.6 10.2h4.8', phao: 'M4 14.2 15.4 6.8l3.6 5.4L7.6 19.6ZM15.4 6.8l1.8-1.2 3.6 5.4-1.8 1.2M4 14.2l-1 2.6 1.6 2.4 3-.6', truong: 'M12 21v-9M12 12a4.2 4.2 0 0 1-4.2-4.2L6.6 4.6l2.6 1.8L12 3l2.8 3.4 2.6-1.8-1.2 3.2A4.2 4.2 0 0 1 12 12Z',
  gio: 'M12 3.6a8.4 8.4 0 1 0 0 16.8 8.4 8.4 0 0 0 0-16.8ZM12 7.4V12l3.2 2', nang: 'M12 7.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8ZM12 2.4v2M12 19.6v2M2.4 12h2M19.6 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4', lan: 'M3 17.4h18M6.6 21h10.8M7 17.4a5 5 0 0 1 10 0M12 6.6v2.6M4.8 9.8l1.8 1.8M19.2 9.8l-1.8 1.8', trang: 'M19.8 14.2A8.2 8.2 0 1 1 9.8 4.2a6.6 6.6 0 0 0 10 10ZM17.4 3.6v3.2M15.8 5.2H19', mua: 'M7.2 15.2a4 4 0 0 1-.4-8 5.6 5.6 0 0 1 10.6 1.4 3.4 3.4 0 0 1-.2 6.6M8.6 17.4l-1.2 3M12.6 17.4l-1.2 3M16.6 17.4l-1.2 3',
  luot: 'M3 7.4h9.6M5.6 12h6.4M3 16.6h9.6M13.4 5.4 20.4 12l-7 6.6', xuyen: 'M2.8 12h17.6M15.6 7.4l4.8 4.6-4.8 4.6M9.6 4.4v4.2M9.6 15.4v4.2', huc: 'M3.4 6.6v10.8M6.8 8.6v6.8M10 12h6.4M13.4 8.4l3.8 3.6-3.8 3.6M20.6 4.4v15.2', bien: 'M9.4 5.4c.6 4.2 2 5.6 6 6.4-4 .8-5.4 2.2-6 6.4-.6-4.2-2-5.6-6-6.4 4-.8 5.4-2.2 6-6.4ZM17.8 3.2c.3 1.9.9 2.5 2.8 2.9-1.9.4-2.5 1-2.8 2.9-.3-1.9-.9-2.5-2.8-2.9 1.9-.4 2.5-1 2.8-2.9ZM18 15.4c.2 1.5.7 2 2.2 2.3-1.5.3-2 .8-2.2 2.3-.2-1.5-.7-2-2.2-2.3 1.5-.3 2-.8 2.2-2.3Z',
  thap: 'M7 20.6V9.6H5.2V4h3.2v2.2h2.2V4h2.8v2.2h2.2V4h3.2v5.6H17v11ZM10 20.6v-4.2a2 2 0 0 1 4 0v4.2', tim: 'M12 20 4.7 12.7a4.7 4.7 0 0 1 6.6-6.6l.7.7.7-.7a4.7 4.7 0 0 1 6.6 6.6Z', cat: 'M6.4 3.6h11.2M6.4 20.4h11.2M7.8 3.6v3.2c0 2.2 4.2 3.6 4.2 5.2s-4.2 3-4.2 5.2v3.2M16.2 3.6v3.2c0 2.2-4.2 3.6-4.2 5.2s4.2 3 4.2 5.2v3.2',
  phim: 'M3.6 6.4h11.2v11.2H3.6ZM14.8 10.4l5.6-3v9.2l-5.6-3',
  khien: 'M12 3.4 19.2 6v5.4c0 4.6-2.9 7.7-7.2 9.4-4.3-1.7-7.2-4.8-7.2-9.4V6ZM12 8v7.6M8.4 11.6h7.2', nguoi: 'M12 3.4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.6 20.6c.3-4.8 3.1-7 7.4-7s7.1 2.2 7.4 7'
}, NGUEC = {   // nét bút trên sổ
  vong: ['0 0 38 38', 'M30.5 7.6C24.7 1.9 13 1.7 6.6 8.7 1 15 2 26.5 9 32c7 5.3 18.5 4.2 23.5-2.7C37.5 22.3 36 12 28.6 6.3'], tich: ['0 0 52 50', 'M9 27c4 4 7 8 10 13C24 26 32 15 45 6'],
  gach: ['0 0 200 10', 'M3 6c30-3 62-4 95-3s70 1 99 3'], khoanh: ['0 0 200 60', 'M150 6C110-2 40 1 16 16-6 31 12 50 60 55s120 0 131-20C200 16 160 4 96 7'], mui: ['0 0 60 40', 'M4 8c14 14 28 20 48 20M40 17l13 11-15 8']
};
const symbol = (id, box, body) => `<symbol id="${id}" viewBox="${box}">${body}</symbol>`;
export const KHO_HINH = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(NET).map(([k, d]) => symbol('h-' + k, '0 0 24 24', `<path d="${d}"/>`)).join('')}${Object.entries(NGUEC).map(([k, [b, d]]) => symbol('n-' + k, b, `<path d="${d}"/>`)).join('')}${Object.entries(ICONS).map(([k, v]) => symbol('q-' + k, '14 14 72 84', `<path d="${v.d}" style="fill:var(--v);stroke:var(--s);stroke-width:var(--n,5)"/><path d="${v.l}" style="fill:none;stroke:var(--l);stroke-width:4"/>`)).join('')}</svg>`;
export const hinh = (n, cls = '') => `<svg class="hinh ${cls}" aria-hidden="true"><use href="#h-${n}"/></svg>`;
export const net = (n, cls = '') => `<svg class="net ${cls}" aria-hidden="true"${n === 'gach' || n === 'khoanh' ? ' preserveAspectRatio="none"' : ''}><use href="#n-${n}"/></svg>`;
export const quan = (k, c, cls = '') => `<svg class="q ${c} ${cls}" aria-hidden="true"><use href="#q-${k}"/></svg>`;

// Hình quân cỡ lớn: khi bàn đang dùng bộ quân nhân vật thì là chân dung nhân vật cho khớp với bàn, không thì vẫn là hình nét
let chanDung = null; export const datChanDung = m => { chanDung = m; };
export const quanTo = (k, c, cls = '') => chanDung ? `<img class="q chan-dung ${cls}" src="${chanDung[c + k]}" alt="">` : quan(k, c, cls);

/* ---------- Nút ---------- */
const dat = (act, arg) => ` data-act="${act}"${arg !== undefined ? ` data-arg="${arg}"` : ''}`, tat = o => o.off ? ' disabled' : '';
// Đồng xu tròn. text: chữ dưới nút; không có thì nhãn hiện khi rê chuột
export const nut = (act, icon, label, o = {}) => `<button class="nut${o.cls ? ' ' + o.cls : ''}"${dat(act, o.arg)}${tat(o)}${o.on !== undefined ? ` aria-pressed="${!!o.on}"` : ''}${o.text ? '' : ` aria-label="${label}" data-tip="${label}"`}><i>${o.chu ? `<b>${o.chu}</b>` : hinh(icon)}</i>${o.text ? `<span>${o.text}</span>` : ''}</button>`;
// Tấm men chữ nhật: lệnh của game. chinh: việc chính của màn, men xanh
export const the = (act, label, o = {}) => `<button class="the${o.chinh ? ' chinh' : ''}${o.cls ? ' ' + o.cls : ''}"${dat(act, o.arg)}${tat(o)}${o.on !== undefined ? ` role="radio" aria-checked="${!!o.on}"` : ''}>${o.icon ? hinh(o.icon) : ''}<span>${label}</span>${o.sub ? `<small>${o.sub}</small>` : ''}</button>`;
// Nhãn giấy kẹp dưới mép sổ: lệnh của Cụ Rùa
export const nhan = (act, label, o = {}) => `<button class="nhan${o.chinh ? ' chinh' : ''}"${dat(act, o.arg)}${tat(o)}>${label}</button>`;

// Một dòng trong mục lục: hình, tên, hàng chấm, chữ nhỏ bên phải. moi: chữ đóng dấu cạnh tên
export const muc = (act, icon, name, sub, arg, moi, off) => `<button class="muc"${dat(act, arg)}${off ? ' disabled' : ''}>${hinh(icon)}<b>${name}</b>${moi ? `<em>${moi}</em>` : ''}<i class="cham-cham"></i><span>${sub}</span></button>`;

/* ---------- Đồ trên bàn ---------- */
export const so = (inner, { cls = '', tabs = '', key = '', tag = 'section', label = '' } = {}) => `<${tag} class="so cham ${cls}"${label ? ` aria-label="${label}"` : ''}><div class="trang"><div class="ghi" data-k="${key}">${inner}</div></div>${tabs ? `<div class="hang-nhan">${tabs}</div>` : ''}</${tag}>`;
export const bien = (label, sub = '') => `<div class="bien"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
export const vong = (inner, cls = '') => `<span class="vong ${cls}">${inner}</span>`;
export const mat = (id, cls = '', them = '') => vong(`<span class="anh"><img src="${UI}nv-${id}.webp" alt=""></span>${them}`, `mat mat-${id} ${cls}`);
export const dau = (label, kind) => `<span class="dau ${kind}">${label}</span>`;
export const thanh = w => `<span class="thanh"><i style="--w:${w}%"></i></span>`;
export const oTich = (act, arg, label, on) => `<button class="tich" role="switch" aria-checked="${!!on}"${dat(act, arg)}><i>${net('tich')}</i><span>${label}</span></button>`;
export const chon = (label, inner) => `<div class="chon"><span>${label}</span><span class="hang" role="radiogroup" aria-label="${label}">${inner}</span></div>`;
export const bieuNho = (board, flip) => { const b = flip ? board.map(r => [...r].reverse()).reverse() : board; return `<div class="mini" aria-hidden="true">${b.map((r, y) => r.map((p, x) => `<i class="${(x + y) % 2 ? 'd' : ''}">${p ? quan(p.type, p.color) : ''}</i>`).join('')).join('')}</div>`; };
