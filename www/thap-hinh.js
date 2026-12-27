// Leo tháp, phần chữ và hình: trang tháp ngoài sảnh, trang luật trong ván, hộp kết quả. Luật và số liệu nằm ở thap.js.
import { t, lang } from './lang.js';
import { ten, low, VAL } from './explain.js';
import { hinh, quan, quanTo, mat, nhan, dau, net } from './manh.js';
import { TANG, THUONG, VIEN_QUAN, luatCua, tenLuat, noiLuat, doiTa, demChieu, demThang, quanTo as conTo, coHang, coHan, conVien, DOI, NGHI, TRAN, HAN } from './thap.js';

const N = TANG.length, dem = (a, c) => `<div class="doi-hinh">${[...'kqrbnp'].filter(k => k === 'k' || a[k]).map(k => `<span>${quanTo(k, c)}${a[k] || 1}</span>`).join('')}</div>`;
export const mang = (con, tong = Math.max(3, con)) => `<span class="mang" role="img" aria-label="${t(`còn ${con} mạng`, `${con} lives left`)}">${Array.from({ length: tong }, (_, i) => hinh('tim', i < con ? 'co' : '')).join('')}</span>`;
const doNghe = r => [['goiy', r.hoi, t('hỏi Cụ Rùa', 'advice')], ['lui', r.lui, t('đi lại', 'take back')], ['kiem', r.kiem, t('mài vũ khí', 'sharper weapon')], ['khien', r.giap, t('áo giáp', 'armour')]].filter(x => x[1]).map(([i, n, x]) => `<span>${hinh(i)}${n} ${x}</span>`).join('');

/* ---------- Trang tháp ---------- */
// Hình tháp vẽ tay: tầng trên hẹp dần, tầng đã qua có dấu tích, tầng đang đứng thì sáng, tầng chưa tới chỉ hiện mờ
const veThap = r => `<ol class="thap">${TANG.map((x, i) => { const xong = i < r.tang || r.het === 'dinh', nay = i === r.tang && !r.het; return `<li class="${xong ? 'xong' : nay ? 'nay' : 'khoa'}" style="--i:${i}"${nay ? ' aria-current="step"' : ''}><b>${i + 1}</b><span>${tenLuat(i)}</span>${xong ? net('tich', 'tichxanh') : hinh(luatCua(i).icon)}</li>`; }).reverse().join('')}</ol>`;
// dangDo: đang có ván đánh dở ở tầng này
export function trangThap(r, ky, tenDich, dangDo) {
  const i = r.tang, chu = r.chon ? `<h2>${t(`Qua tầng ${i}! Chọn một món`, `Floor ${i} cleared! Pick one`)}</h2>${r.chon.map(([k, a], j) => { const u = THUONG[k]; return `<button class="thuong" data-act="thuong" data-arg="${j}"><i>${u.icon ? hinh(u.icon) : quanTo(k === 'nang' ? a[1] : a, 'w')}</i><span><b>${u.ten(r, a)}</b><small>${u.noi(r, a)}</small></span></button>`; }).join('')}`
    : r.het ? `<div class="cho-dau"><span class="moi-dong">${dau(r.het === 'dinh' ? t('Tới đỉnh', 'The top!') : t('Hết mạng', 'Out of lives'), r.het === 'dinh' ? 'dung' : 'khoan')}</span></div><p>${r.het === 'dinh' ? t(`Bạn đã hạ cả tám tầng sau ${r.van} ván.`, `All eight floors cleared in ${r.van} games.`) : t(`Lần này bạn lên tới tầng ${i + 1}. Leo lại nhé?`, `You reached floor ${i + 1} this time. Climb again?`)}</p>${ky.cao ? `<p class="mo">${t('Cao nhất từ trước tới nay', 'Best so far')}: ${ky.dinh ? t(`tới đỉnh ${ky.dinh} lần`, `the top, ${ky.dinh} time${ky.dinh > 1 ? 's' : ''}`) : t(`tầng ${ky.cao}`, `floor ${ky.cao}`)}</p>` : ''}`
    : `<div class="ky-nang"><i class="sach">${hinh(luatCua(i).icon)}</i><span><small>${t(`Tầng ${i + 1}, gặp ${tenDich}`, `Floor ${i + 1}, facing ${tenDich}`)}</small><b>${tenLuat(i)}</b></span></div><p class="chot">${noiLuat(i)}</p><div class="hai-doi"><div><p class="mo">${t('Quân bạn', 'Yours')}</p>${dem(doiTa(r, i), 'w')}</div><div><p class="mo">${t('Quân địch', 'Theirs')}</p>${dem(TANG[i].dich, 'b')}</div></div>`;
  return [`<div class="thap-so">${veThap(r)}<div class="tang-nay">${chu}<hr><div class="do-nghe">${mang(r.mang)}${doNghe(r)}</div></div></div>`,
    r.chon ? '' : r.het ? nhan('thapMoi', t('Leo lại từ đầu', 'Climb again'), { chinh: 1 }) : (dangDo ? nhan('tiep', t('Chơi tiếp', 'Continue'), { chinh: 1 }) : nhan('thapVao', t(`Vào tầng ${i + 1}`, `Enter floor ${i + 1}`), { chinh: 1 })) + (r.tang || r.van ? nhan('thapMoi', t('Leo lại từ đầu', 'Start over')) : ''), `thap${i}-${r.van}-${!!r.chon}-${r.het}-${!!dangDo}` + lang()];
}

/* ---------- Trong ván ---------- */
const dem2 = (icon, tong, a, b, [ta, dich]) => `<div class="ba-chieu">${[[ta, a], [dich, b]].map(([x, n]) => `<p><span>${x}</span>${Array.from({ length: tong }, (_, i) => hinh(icon, i < n ? 'co' : '')).join('')}</p>`).join('')}</div>`;   // hai hàng đếm: bạn và địch
// Dòng tình hình theo luật của tầng: còn mấy nước có viện binh, chiếu được mấy lần, Vua còn mấy bước tới giữa
function tinhHinh(g, c, dich) {
  return tinhLuat(g, c, dich) + (coHang(g.tang) ? `<hr><p class="mo cach-nao">${t('Thắng bằng cách nào cũng được:', 'Any of these wins:')}</p><div class="cach"><p>${hinh('mien')}<span>${t('Chiếu hết', 'Checkmate')}</span></p><p>${hinh('kiem')}<span>${t('Ăn hết quân to', 'Take all big pieces')}</span><em>${conTo(c, 'b').sort((a, b) => VAL[b] - VAL[a]).map(k => quan(k, 'b')).join('')}</em></p>${coHan(g.tang) ? `<p>${hinh('cat')}<span>${t(`Hơn quân khi hết ${HAN} nước`, `Be ahead after ${HAN} moves`)}</span><em>${t(`còn ${HAN - Math.floor(g.moves.length / 2)}`, `${HAN - Math.floor(g.moves.length / 2)} left`)}</em></p>` : ''}</div>` : '');
}
function tinhLuat(g, c, dich) {
  const l = TANG[g.tang].luat, n = g.moves.length;
  if (l === 'ba') return dem2('mien', 3, ...demChieu(g.start, g.moves), [t('Bạn đã chiếu', 'Your checks'), t(`${dich} đã chiếu`, `${dich}'s checks`)]);
  if (l === 'dau') return dem2('dich', TRAN, ...demThang(g.start, g.moves), [t('Bạn thắng', 'Your wins'), t(`${dich} thắng`, `${dich}'s wins`)]);
  if (l === 'vien') { const con = conVien(n), k = VIEN_QUAN[Math.min(Math.floor(n / 10), VIEN_QUAN.length - 1)]; return `<p class="giua-hang">${quanTo(k, 'w')}<span>${t(`${ten(k)} tới sau ${con} nước nữa`, `A ${low(k)} arrives in ${con} move${con > 1 ? 's' : ''}`)}</span></p>`; }
  if (l === 'doi') { const xa = s => Math.min(...DOI.map(d => Math.max(Math.abs(d.charCodeAt(0) - s.charCodeAt(0)), Math.abs(d[1] - s[1])))), k = x => xa(c.findPiece({ type: 'k', color: x })[0]); return `<p>${t(`Vua bạn cách bốn ô giữa ${k('w')} bước, Vua địch ${k('b')} bước.`, `Your king is ${k('w')} step${k('w') > 1 ? 's' : ''} from the centre, theirs ${k('b')}.`)}</p>`; }
  if (l === 'gio') return `<div class="cat" id="cat"><i>${hinh('cat')}</i><b>${g.moves.length > 1 ? '' : NGHI}</b></div>`;
  return '';
}
// Trang sổ trong ván: [chữ, nhãn giấy, khóa]. loi: lời khuyên đã xin cho nước này (HTML), dang: đang chờ máy nghĩ
export function trangVan(g, c, dich, { loi, dang }) {
  const i = g.tang, toi = c.turn() === g.me; if (g.over) { const o = g.over.res; return [`<h2>${o === 1 ? t('Qua tầng rồi!', 'Floor cleared!') : o ? t('Hòa, đánh lại tầng này', 'A draw, play it again') : t('Thua tầng này', 'You lost this floor')}</h2>`, nhan('thap', t('Về tháp', 'Back to the tower'), { chinh: 1 }), 'het']; }
  return [`<div class="ky-nang"><i class="sach">${hinh(luatCua(i).icon)}</i><span><small>${t(`Tầng ${i + 1}`, `Floor ${i + 1}`)}</small><b>${tenLuat(i)}</b></span></div><p class="chot${g.moves.length > 1 ? ' quen' : ''}">${noiLuat(i)}</p>${tinhHinh(g, c, dich)}${loi ? `<hr>${loi}` : dang ? `<hr><p class="mo">${t('Để lão xem...', 'Let me look...')}</p>` : !toi ? `<hr><p class="mo">${t(`Tới lượt ${dich}.`, `${dich} is thinking.`)}</p>` : g.bao ? `<hr><p>${g.bao}</p>` : ''}`,
    toi && !loi && !dang ? nhan('thapHoi', t(`Hỏi Cụ Rùa (còn ${g.hoi})`, `Ask for advice (${g.hoi} left)`), { chinh: 1, off: !g.hoi }) : '', `thap${i}-${loi ? 'loi' + g.moves.length : dang}`];
}
export const loiKet = (g, r, dich) => g.over.res === 1 ? r.het === 'dinh' ? t('Bạn đã hạ Sư Tử và lên tới đỉnh tháp!', 'You beat the Lion and reached the top!') : t(`Bạn đã hạ ${dich}. Chọn phần thưởng rồi leo tiếp.`, `You beat ${dich}. Pick a reward and climb on.`) : g.over.res ? t('Hòa thì không mất mạng. Đánh lại tầng này nhé.', 'A draw costs no life. Play this floor again.') : r.het ? t('Hết mạng rồi. Leo lại từ tầng một.', 'No lives left. Start again from floor one.') : t(`Mất một mạng, còn ${r.mang}. Đánh lại tầng này nhé.`, `One life lost, ${r.mang} left. Try this floor again.`);
