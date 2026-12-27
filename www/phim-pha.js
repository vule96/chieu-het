// Phim trận đấu, phần tính toán: pha nào đáng quay, đặt máy ở đâu cho khỏi vướng quân khác. Chạy được trong Node: node kiem-thu/phim.mjs
import { Chess } from './chess.js';
import { step, hut } from './nuoc.js';
import { title, VAL } from './explain.js';
import { doc } from './kinang.js';
import { hitColumn } from './dau/tran.js';
import { BODY } from './dau/luat.js';

export const xz = s => ['abcdefgh'.indexOf(s[0]) - 3.5, 4.5 - s[1]];

/* ---------- Chọn pha ---------- */
// Chấm điểm từng nước ăn quân: ăn quân to, quân nhỏ hạ quân to, kèm chiếu, phong cấp, nước của người chơi thì được cộng thêm. Nước chiếu hết luôn có mặt và đứng cuối.
// Trả tối đa toiDa pha theo thứ tự trong ván: {i, fen, lan, sau: thế sau nước đi, tu, den, quan, an, mau, het, so: nước thứ mấy, ten: "Mã ăn Hậu", kn: tên kĩ năng}
export function chonPha({ start, moves, me }, toiDa = 5) {
  const c = new Chess(start), ds = []; let truoc = null;
  moves.forEach((mv, i) => {
    const fen = c.fen(), m = step(c, mv), sau = new Chess(m.after), het = sau.isCheckmate(), toi = m.color === me, lai = truoc?.captured && truoc.to === m.to;
    if (!hut(mv) && (m.captured || m.promotion || het)) ds.push({ i, fen, m, prev: truoc, het, diem: (het ? 100 : 0) + (m.captured ? VAL[m.captured] : 0) + (m.captured && VAL[m.captured] > VAL[m.piece] ? 2 : 0) + (m.promotion ? 4 : 0) + (sau.isCheck() ? 1 : 0) + (toi ? 2.5 : 0) - (lai ? 2 : 0) - (m.piece === 'k' ? 1 : 0) + i / moves.length });
    truoc = hut(mv) ? null : m;
  });
  const lay = [], kieu = {}; for (const p of [...ds].sort((a, b) => b.diem - a.diem)) {   // đừng quay hai cú ăn qua ăn lại liền nhau, đừng để một loại quân chiếm hết phim
    if (lay.length >= toiDa) break; const k = p.m.piece + p.m.color; if (!p.het && (lay.some(q => Math.abs(q.i - p.i) < 2) || (kieu[k] || 0) > 1)) continue; kieu[k] = (kieu[k] || 0) + 1; lay.push(p);
  }
  return lay.sort((a, b) => a.i - b.i).map(({ i, fen, m, prev, het }) => ({ i, fen, lan: m.lan, sau: m.after, tu: m.from, den: m.to, quan: m.piece, an: m.captured, mau: m.color, het, so: +fen.split(' ')[5], ten: title(m, !m.captured), kn: doc(fen, m.lan, { prev }).ten }));
}

/* ---------- Đặt máy ---------- */
export const em = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const tron = (a, b, k) => a + (b - a) * k;
// Bốn kiểu máy. g: {a, b: chỗ đi và chỗ tới, d: hướng đi, n: hướng vuông góc, c: quân cao thì máy lùi ra và ngẩng lên chừng ấy lần}; u: 0..1 theo thời gian của cảnh; e: đứng bên nào (-1, 1); p: quân đã đi được bao nhiêu phần đường. Trả [x, y, z, nhìn vào x, y, z, góc mở]
export const KIEU = {
  vai({ a, b, d, n, L, c }, u, e, p) { const k = p * Math.max(.58, 1 - 1.05 / L), r = e * (.62 + .30 * u) * c; return [tron(a[0], b[0], k) - d[0] * 1.75 * c + n[0] * r, (1.36 - .28 * em(u)) * c, tron(a[1], b[1], k) - d[1] * 1.75 * c + n[1] * r, tron(a[0], b[0], .5 + .5 * p), .42 * c, tron(a[1], b[1], .5 + .5 * p), 46]; },   // bám sau vai quân đang lao tới
  don({ a, b, d, n, c }, u, e, p) { const r = e * (.92 - .26 * u) * c, k = .36 * (1 - p), l = (1.32 + .30 * u) * c * c; return [b[0] + d[0] * l + n[0] * r, (.60 + .12 * u) * c, b[1] + d[1] * l + n[1] * r, tron(b[0], a[0], k), .50 * c * c, tron(b[1], a[1], k), 44]; },   // nấp sau lưng quân sắp bị ăn, nhìn kẻ tấn công lao vào ống kính
  vong({ b, d, c }, u, e) { const g = Math.atan2(-d[1], -d[0]) + e * (1.30 - 1.40 * em(u)), r = (2.45 - .50 * em(u)) * c; return [b[0] + Math.cos(g) * r, (1.04 - .16 * u) * c, b[1] + Math.sin(g) * r, b[0], .46 * c, b[1], 40]; },   // lượn quanh chỗ va chạm
  ha({ a, b, d, n }, u, e, p) { return [b[0] - d[0] * .9 + n[0] * e * 1.55, 3.3 - 2.05 * em(u * 1.2), b[1] - d[1] * .9 + n[1] * e * 1.55, tron(a[0], b[0], .6 + .4 * p), .34, tron(a[1], b[1], .6 + .4 * p), 46]; }   // từ trên cao hạ xuống
};
export function hinhHoc(tu, den, c = 1) { const a = xz(tu), b = xz(den), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, d, c, n: [-d[1], d[0]] }; }
// Máy đặt kiểu này thì bị che bao nhiêu: đếm quân đứng giữa máy với hai nhân vật chính ở năm thời điểm, và quân đứng sát ống kính
export function vuong(g, khac, kieu, e) {
  let s = 0; for (const [u, nang] of [[.12, .6], [.3, 1], [.48, 2], [.68, 1.6], [.9, 1]]) {
    const p = em(u * 1.9), [x, y, z] = KIEU[kieu](g, u, e, p), may = { x, y, z }, dich = [{ x: tron(g.a[0], g.b[0], p), y: .44, z: tron(g.a[1], g.b[1], p) }, { x: g.b[0], y: .44, z: g.b[1] }];
    for (const q of khac) { const { r, h } = BODY[q.type]; if (Math.hypot(q.x - x, q.z - z) < r + .34 && y < h + .16) s += 4 * nang; for (const t of dich) if (hitColumn(may, t, q.x, q.z, r * .82, h) >= 0) s += nang; }
  }
  return s;
}
// Chọn góc máy cho một pha: ít bị che nhất, ngang nhau thì tránh lặp lại kiểu vừa quay. dung: những kiểu đã dùng, mới nhất đứng cuối
export function gocQuay({ fen, tu, den, an }, dung = [], cao = 1) {
  const g = hinhHoc(tu, den, cao), khac = new Chess(fen).board().flat().filter(q => q && q.square !== tu && q.square !== den).map(q => { const [x, z] = xz(q.square); return { type: q.type, x, z }; }); let hay = null;
  for (const kieu in KIEU) for (const e of [1, -1]) { const s = vuong(g, khac, kieu, e) + (dung.at(-1) === kieu ? 2.4 : dung.includes(kieu) ? 1 : 0) + (kieu === 'ha' ? .8 : 0) + (g.L < 1.5 && kieu === 'vai' ? .6 : 0) + (!an && kieu === 'don' ? .5 : 0); if (!hay || s < hay.s) hay = { kieu, e, s, g }; }
  return hay;
}
