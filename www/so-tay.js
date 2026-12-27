// Sổ kĩ năng. Dùng được kĩ năng nào trong ván thì đóng dấu; mỗi kĩ năng kèm ba thế nhỏ để tự tay tập lại; nước đi hụt của chính người chơi cũng thành bài tập.
// Tiến độ nằm chung danh sách D.done với bài học: 'kn/fork' đã dùng trong ván, 'kn/fork/tu' tự nghĩ ra không cần gợi ý, 'kn/fork/0' đã giải thế thứ nhất. Kiểm thử: node kiem-thu/so-tay.mjs
import { Chess } from './chess.js';
import { BAI } from './baitap.js';
import { KN, doc } from './kinang.js';
import { t } from './lang.js';
import { toWhite, winPct } from './explain.js';
import { dau, hinh, muc, net, nhan } from './manh.js';

export const PHAN = { danh: { icon: 'kiem', get ten() { return t('Đánh', 'Attack'); } }, do: { icon: 'khien', get ten() { return t('Đỡ', 'Defend'); } }, bay: { icon: 'co', get ten() { return t('Bày quân', 'Set up'); } }, cuoi: { icon: 'mien', get ten() { return t('Cuối ván', 'Endgame'); } } };
export const MUC = Object.keys(KN).filter(k => BAI[k]), tenKn = k => t(...KN[k].ten), laKn = k => t(...KN[k].la);   // kĩ năng có mặt trong sổ: những kĩ năng có thế để tập
// Đọc một dòng trong baitap.js: thế cờ | nước đúng và vài nước tiếp theo [| thế trước đó | nước đối thủ vừa đi]
const tach = d => { const [fen, pv, truoc, vua] = d.split('|'); return { fen, pv: pv.split(' '), sol: pv.split(' ')[0], prev: truoc ? new Chess(truoc).move(vua) : undefined }; };
export const baiCua = k => BAI[k].map((d, i) => ({ k, i, ...tach(d) }));

/* ---------- Tiến độ ---------- */
const co = (D, k, them = '') => D.done.includes('kn/' + k + them);
export const baO = (D, k) => [co(D, k), BAI[k].every((_, i) => co(D, k, '/' + i)), co(D, k, '/tu')], NGHIA_O = () => [t('đã dùng trong ván', 'used in a game'), t('giải hết ba thế', 'all three puzzles'), t('tự nghĩ ra, không cần gợi ý', 'found it without a hint')];
export const soDau = (D, n) => MUC.filter(k => co(D, k) && (!n || KN[k].n === n)).length;
// Nước đi đúng dùng kĩ năng k: trả danh sách dấu cần đóng thêm. tu: người chơi tự nghĩ ra, không đi theo mũi tên
export const dauMoi = (D, k, tu) => MUC.includes(k) ? ['kn/' + k, ...(tu ? ['kn/' + k + '/tu'] : [])].filter(x => !D.done.includes(x)) : [];
// Nước đi hụt: giữ thế đó lại, mới nhất đứng đầu, tối đa HUT_MAX thế. Trả true nếu là thế chưa có trong sổ
const HUT_MAX = 24, khoa = fen => fen.split(' ').slice(0, 4).join(' ');
export function giuHut(D, { fen, mv, be }) {
  if (!be || be === mv) return false; const cu = (D.hut || []).filter(x => khoa(x.fen) !== khoa(fen)), moi = cu.length === (D.hut || []).length; D.hut = [{ fen, mv, be }, ...cu].slice(0, HUT_MAX); return moi;
}
export const boHut = (D, fen) => { D.hut = (D.hut || []).filter(x => khoa(x.fen) !== khoa(fen)); };
export const baiHut = D => (D.hut || []).map((x, i) => ({ k: 'hut', i, fen: x.fen, sol: x.be, pv: [x.be], mv: x.mv }));

/* ---------- Chấm bài ---------- */
// Nước lan có giải được bài b không. Đúng khi trùng nước mẫu, hay cũng là kĩ năng ấy mà không kém nước mẫu bao nhiêu. may: máy cờ, có thể null
// Trả {r: 'dung' | 'khac' (nước tốt nhưng là kĩ năng khác) | 'sai', l: dòng máy của nước này, hay: dòng của nước mẫu, y: kĩ năng của nước này}; null nếu máy bị ngắt giữa chừng
const pct = (l, c) => winPct(toWhite(l, c)) * (c === 'w' ? 1 : -1), KEM = 4;
export async function cham(b, lan, may) {
  const c = new Chess(b.fen), me = c.turn(); c.move(lan); const y = l => doc(b.fen, lan, { pv: l?.pv || [lan], mate: l?.mate > 0 ? l.mate : undefined, prev: b.prev });
  if (lan === b.sol) return { r: 'dung', l: { pv: b.pv }, y: y({ pv: b.pv, mate: b.k === 'net' ? 2 : undefined }) }; if (b.k === 'mate' && c.isCheckmate()) return { r: 'dung', l: { pv: [lan] }, y: y() };
  if (!may) return { r: 'sai', y: y() };
  const ds = await may.go('fen ' + b.fen, { mp: 2, ms: 500, only: [b.sol, lan] }), hay = ds?.find(x => x.pv[0] === b.sol), l = ds?.find(x => x.pv[0] === lan); if (!hay || !l) return null;
  const x = y(l), gan = pct(hay, me) - pct(l, me) < KEM, trung = b.k === 'hut' || (b.k === 'net' ? l.mate === 2 : x.k === b.k);
  return { r: gan && trung ? 'dung' : gan ? 'khac' : 'sai', l, hay, y: x };
}

/* ---------- Hình riêng của từng kĩ năng, nét bút trên ô 24 x 24 ---------- */
const VE = {
  mate: 'M5 13.4 4.4 6.6 8 9.4l4-5 4 5 3.6-2.8-.6 6.8ZM8.6 16.6l6.8 4.4M15.4 16.6 8.6 21', net: 'M8 14.4 7.6 9.8l2.4 1.8 2-3.2 2 3.2 2.4-1.8-.4 4.6ZM12 3.2a8.8 8.8 0 0 1 8.4 6.2M20.8 12.6a8.8 8.8 0 0 1-5.6 7.6M12 20.8a8.8 8.8 0 0 1-8.4-6.2M3.2 11.4a8.8 8.8 0 0 1 5.6-7.6',
  sac: 'M12 3.4v8.4M8.6 8.4 12 11.8l3.4-3.4M4.6 14.2h4l1.6 2.4h3.6l1.6-2.4h4v5.8H4.6Z', lure: 'M14.6 6.2v8a4.7 4.7 0 0 1-9.4 0v-2.8l3.2 2.8M14.6 2.8a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4Z',
  fork: 'M12 20.6v-6.4M12 14.2 5.6 6.4M12 14.2l6.4-7.8M5.4 10.8V6h4.8M18.6 10.8V6h-4.8', skewer: 'M3.4 20.6l3-3M10.4 13.6l1.2-1.2M15.4 8.6l5.2-5.2M20.6 7.8V3.4h-4.4M8.4 13a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2ZM13.6 7.8a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z',
  trap: 'M5 20.4V10a7 7 0 0 1 14 0v10.4ZM9.6 3.6v16.8M14.4 3.6v16.8M5 12h14', open: 'M9 12H3.6M15 12h5.4M12 3.6v16.8M6.4 9 3.4 12l3 3M17.6 9l3 3-3 3', guard: 'M12 3.4 19.2 6v5.4c0 4.6-2.9 7.7-7.2 9.4-4.3-1.7-7.2-4.8-7.2-9.4V6ZM9 9l6 6M15 9l-6 6',
  free: 'M12 4.2a7.8 7.8 0 1 0 0 15.6 7.8 7.8 0 0 0 0-15.6ZM12 8.2v7.6M8.2 12h7.6', up: 'M3.6 20h5v-5.2h5V9.6h4.6M14 4.2h6.2v6.2M20.2 4.2l-5 5', pin: 'M8.8 3.8h6.4l-.9 6.2 3.1 3.6H6.6L9.7 10ZM12 13.6v7', gambit: 'M8 4.8a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6ZM6.8 9.4 5.2 16.2h5.6L9.2 9.4M4.2 19.4h7.6M14 12h6.6M17.8 9.2l2.8 2.8-2.8 2.8',
  take: 'M5 4v16M19 4v16M5 8.2h14M5 15.8h14M8.8 6.4V10M11.8 6.4V10M12.6 14v3.6M15.6 14v3.6', doa: 'M3.4 14.4 2.8 7.6l3.5 2.7L10 5.4l3.7 4.9 3.5-2.7-.6 6.8ZM4.2 18.4h11.6M20.4 5.4v7M20.4 15.6v.2', tempo: 'M13.6 3 6.2 13.2h5l-1 7.8 7.6-10.6h-5.2Z', hit: 'M12 4.8a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4ZM12 2v5M12 17v5M2 12h5M17 12h5',
  check: 'M9.6 20.2 9 13.4l3.3 2.6 3-4.6 3 4.6 3.3-2.6-.6 6.8ZM3 3.8l6 6M9.2 5.2v4.8H4.4', press: 'M12 2.8v5.8M9.2 6 12 8.8 14.8 6M12 21.2v-5.8M9.2 18l2.8-2.8 2.8 2.8M3.8 12h16.4', weak: 'M4.8 4.8h14.4v14.4H4.8ZM12.4 4.8l-2.2 4 3.4 2.8-2.8 3.2 1.8 4.4', seventh: 'M7.2 3.6v3.6h9.6V3.6M10.4 3.6v1.8M13.6 3.6v1.8M8.4 7.2v5h7.2v-5M3.4 16h17.2M3.4 20h17.2',
  chan: 'M12 3.2 19.6 6v5.4c0 4.8-3 8-7.6 9.6-4.6-1.6-7.6-4.8-7.6-9.6V6ZM8.4 14.4 8 9.8l2.2 1.8L12 8.6l1.8 3L16 9.8l-.4 4.6Z', kill: 'M12 4.4a7.6 7.6 0 1 0 0 15.2 7.6 7.6 0 0 0 0-15.2ZM9 9l6 6M15 9l-6 6', back: 'M8.6 4.8 4 9.4 8.6 14M4 9.4h9.6a5.2 5.2 0 0 1 0 10.4H8.8', flee: 'M4 5v14M8.4 12H20M15.2 7.2 20 12l-4.8 4.8',
  block: 'M12.6 3.6v16.8M2.8 12h5.8M6 9.2 8.8 12 6 14.8M19 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z', run: 'M3.4 19.4 2.8 12.6l3.4 2.6 3.2-4.6 3.2 4.6 3.4-2.6-.6 6.8ZM13.4 5.6h7M17.6 2.8l2.8 2.8-2.8 2.8', castle: 'M4 8h13.6M14 4.4 17.6 8 14 11.6M20 16H6.4M10 12.4 6.4 16l3.6 3.6', save: 'M12 3.4 19.2 6v5.4c0 4.6-2.9 7.7-7.2 9.4-4.3-1.7-7.2-4.8-7.2-9.4V6ZM8.4 11.8l2.6 2.8 4.8-5.4',
  extra: 'M12 3.4 19.2 6v5.4c0 4.6-2.9 7.7-7.2 9.4-4.3-1.7-7.2-4.8-7.2-9.4V6ZM12 8.2v7.2M8.4 11.8h7.2', luft: 'M4.6 20.4V7l2.2-2.8L9 7v13.4M9.8 20.4V7L12 4.2 14.2 7v13.4M15 20.4V7l2.2-2.8L19.4 7v13.4M3 11h18M3 16h18',
  trade: 'M4 8.2h14.8M15.2 4.6l3.6 3.6-3.6 3.6M20 15.8H5.2M8.8 12.2l-3.6 3.6 3.6 3.6', outpost: 'M2.8 20.4c3-5.2 5.8-7.6 9.2-7.6s6.2 2.4 9.2 7.6ZM12 12.8V3.4M12 4c2.4-1 4 1 6.4 0v4.6c-2.4 1-4-1-6.4 0', centre: 'M4.2 4.2h15.6v15.6H4.2ZM9.2 9.2h5.6v5.6H9.2ZM9.2 4.2v5M14.8 4.2v5M9.2 14.8v5M14.8 14.8v5M4.2 9.2h5M4.2 14.8h5M14.8 9.2h5M14.8 14.8h5',
  flank: 'M4.2 4.2h15.6v15.6H4.2ZM7 17l6.6-6.6M13.8 15v-4.8H9', base: 'M9 4.2h6v5.2H9ZM6 9.4h12v5.2H6ZM3 14.6h18v5.2H3Z', support: 'M12 4v13.4M7.2 8.8 12 4l4.8 4.8M4.4 20.2h15.2M7.4 17.4h9.2', corner: 'M4.2 4.2h15.6v15.6H4.2ZM9 15l7.6-7.6M16.8 12V7.2H12M7 15.4a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4Z', nook: 'M4.4 4v15.6H20M9 15l7.4-7.4M9 10v5h5',
  file: 'M12 20.4V4.2M8 8.2l4-4 4 4M4.6 20.4V4.2M19.4 20.4V4.2', half: 'M4.6 20.4V4.2M19.4 20.4V4.2M12 20.4v-7.8M9.2 15.2l2.8-2.8 2.8 2.8M12 4.2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z', mid: 'M12 3.2v17.6M3.2 12h17.6M9.4 5.8 12 3.2l2.6 2.6M9.4 18.2l2.6 2.6 2.6-2.6M5.8 9.4 3.2 12l2.6 2.6M18.2 9.4l2.6 2.6-2.6 2.6', dev: 'M3.6 20.4h16.8M7 20.4v-5.2h10v5.2M12 12V3.6M8.2 7.4 12 3.6l3.8 3.8',
  promo: 'M4 17.4 3.4 8 8 11.4 12 5l4 6.4L20.6 8 20 17.4ZM4.6 20.6h14.8', passed: 'M7 20.6 10 3.8M17 20.6 14 3.8M12 19.4V17M12 13.6v-2M12 8.6V7.2', ep: 'M20.4 3.6v16.8M16.6 3.6v16.8M3.4 12h9.4M8.8 8l4 4-4 4', king: 'M5 20.4l-.6-6.8L8 16.4l4-5 4 5 3.6-2.8-.6 6.8ZM12 8.4V2.8M9.2 5.6 12 2.8l2.8 2.8'
};
export const hinhKn = k => VE[k] ? `<svg class="hinh" viewBox="0 0 24 24" aria-hidden="true"><path d="${VE[k]}"/></svg>` : hinh(PHAN[KN[k]?.n]?.icon || 'hoi');

/* ---------- Trang danh sách ---------- */
const o3 = (D, k) => `<span class="odau" aria-hidden="true">${baO(D, k).map(x => `<i class="${x ? 'co' : ''}"></i>`).join('')}</span>`;
export function trangSo(D, nhom) {
  const n = (D.hut || []).length, tat = (k, x) => `<span class="odau"><i class="co"></i></span>${x}`;
  return `<div class="phan" role="radiogroup" aria-label="${t('Nhóm kĩ năng', 'Skill groups')}">${Object.entries(PHAN).map(([k, p]) => `<button class="lc" role="radio" aria-checked="${k === nhom}" data-act="knPhan" data-arg="${k}">${hinh(p.icon)}${p.ten}<small>${soDau(D, k)}/${MUC.filter(x => KN[x].n === k).length}</small>${net('khoanh')}</button>`).join('')}</div>
    <div class="luoi-kn">${MUC.filter(k => KN[k].n === nhom).map(k => { const [a, b, c] = baO(D, k); return `<button class="kn n-${nhom}${a ? '' : ' chua'}${a && b && c ? ' du' : ''}" data-act="tap" data-arg="${k}" data-kn="${k}" aria-label="${tenKn(k)}. ${[a, b, c].map((x, i) => x ? NGHIA_O()[i] : '').filter(Boolean).join(', ') || t('chưa dùng', 'not used yet')}"><i>${hinhKn(k)}</i><b>${tenKn(k)}</b>${o3(D, k)}</button>`; }).join('')}</div>
    <hr><p class="chu-giai">${NGHIA_O().map((x, i) => `<span><span class="odau">${[0, 1, 2].map(j => `<i class="${i === j ? 'co' : ''}"></i>`).join('')}</span>${x}</span>`).join('')}</p>
    ${muc('tap', 'lai', t('Chỗ bạn đi hụt', 'Your own slips'), n ? t(`${n} thế để tập lại`, `${n} to practise`) : t('chưa có', 'none yet'), 'hut', false, !n)}`;
}

/* ---------- Trang tập ---------- */
// b: {k, ds: các thế, i, ok, buoc, msg, tro: 0 | 1 | 2 mức gợi ý, nghi: máy đang chấm, y: kĩ năng của nước vừa đi đúng}
export function trangTap(b) {
  const x = b.ds[b.i], hut = b.k === 'hut', cuoi = b.i === b.ds.length - 1, dau_ = `<div class="ky-nang"><i class="${hut ? 'sach' : KN[b.k].n}">${hut ? hinh('lai') : hinhKn(b.k)}</i><span><small>${t('Thế', 'Puzzle')} ${b.i + 1}/${b.ds.length}</small><b>${hut ? t('Chỗ bạn đi hụt', 'Your own slip') : tenKn(b.k)}</b></span></div>`;
  if (b.ok) return [dau_ + `<div class="cho-dau"><span class="moi-dong">${dau(t('Đúng rồi', 'Correct'), 'dung')}</span></div><p>${hut && b.y ? `<b class="kn">${b.y.ten}.</b> ` : ''}${b.y?.day || ''}</p>${b.het ? `<p class="chot">${b.het}</p>` : ''}`,
    (cuoi ? nhan('ve', t('Về sổ', 'Back to notebook'), { chinh: 1 }) : nhan('tapToi', t('Thế tiếp theo', 'Next puzzle'), { arg: b.i + 1, chinh: 1 })) + nhan('tapDien', t('Diễn thử', 'Show me')), 'xong'];
  const viec = hut ? `<p>${t('Hôm trước bạn đi', 'Last time you played')} <span class="xau">${b.daDi}</span>. ${t('Lần này tìm nước hay hơn.', 'Find something better this time.')}</p>` : `<p class="chot">${laKn(b.k)}</p><p>${b.buoc ? t('Còn một nước nữa là chiếu hết. Đi tiếp!', 'One more move and it is mate. Go on!') : `${t('Bạn cầm quân', 'You play')} ${x.fen.split(' ')[1] === 'w' ? t('Trắng', 'White') : t('Đen', 'Black')}. ${t('Tìm nước đi.', 'Find the move.')}`}</p>`;
  return [dau_ + viec + (b.nghi ? `<hr><p class="mo">${t('Để lão xem...', 'Let me look...')}</p>` : b.msg ? `<hr>${b.msg}` : '') + (b.tro ? `<hr><p>${b.tro > 1 ? t('Nước đó đây, theo mũi tên.', 'Here it is, follow the arrow.') : t('Để ý quân đang sáng.', 'Look at the lit piece.')}</p>` : ''), b.tro > 1 ? '' : nhan('tapTro', b.tro ? t('Chỉ luôn', 'Show the move') : t('Gợi ý', 'Hint'), { chinh: 1 }), `${b.i}-${b.buoc}-${b.sai}-${b.tro}-${b.nghi}`];
}
