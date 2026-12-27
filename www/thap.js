// Leo tháp: tám tầng, mỗi tầng một đối thủ và một luật lạ. Đội quân nhỏ lúc đầu, thắng mỗi tầng được chọn một phần thưởng; thua thì mất một mạng, hòa thì đánh lại.
// File này chỉ có luật và số liệu nên chạy được trong Node: node kiem-thu/thap.mjs (soát luật), node kiem-thu/thap.mjs can <số ván> (đo xem người mới thắng được bao nhiêu).
import { Chess } from './chess.js';
import { t } from './lang.js';
import { ten, low, VAL } from './explain.js';
import { chessAt, step, duels } from './nuoc.js';

export const MANG = 3, DAU = { p: 5, n: 1, b: 1, r: 1, q: 0 };   // số mạng và đội quân lúc bắt đầu leo
// Tám tầng. lv: hình và tên đối thủ; may: máy nghĩ ra sao ở tầng này (cùng nghĩa với LEVELS trong engine.js); dich: đội quân của nó
export const TANG = [
  { luat: 'dua', lv: 'de', dich: { p: 5 }, may: { depth: 4, mp: 10, temp: 125, wild: .20 } },
  { luat: 'vien', lv: 'de', dich: { p: 6, n: 1, b: 1, r: 1 }, may: { depth: 4, mp: 14, temp: 130, wild: .16 } },
  { luat: 'ba', lv: 'vua', dich: { p: 6, n: 1, b: 1, r: 1 }, may: { depth: 4, mp: 10, temp: 110, wild: .12 } },
  { luat: 'dau', lv: 'vua', dich: { p: 6, n: 2, b: 1, r: 1 }, may: { depth: 5, mp: 8, temp: 120, wild: .14 } },
  { luat: 'gio', lv: 'vua', dich: { p: 7, n: 2, b: 2, r: 1 }, may: { depth: 4, mp: 10, temp: 88, wild: .10 } },
  { luat: 'mu', lv: 'kho', dich: { p: 7, n: 2, b: 2, r: 2 }, may: { depth: 4, mp: 10, temp: 90, wild: .10 } },
  { luat: 'doi', lv: 'kho', dich: { p: 8, n: 2, b: 2, r: 2 }, may: { depth: 5, mp: 8, temp: 70, wild: .07 } },
  { luat: 'trum', lv: 'gm', dich: { p: 8, n: 2, b: 2, r: 2, q: 1 }, may: { depth: 5, mp: 8, temp: 58, wild: .04 } }
];
export const NGHI = 20, DOI = ['d4', 'e4', 'd5', 'e5'], VIEN = 5, VIEN_QUAN = ['n', 'b', 'r', 'q'], TRAN = 5, HAN = 30;   // giây cho mỗi nước ở tầng Đồng hồ cát; bốn ô giữa; cứ mấy nước có viện binh; viện binh lần lượt là gì; thắng mấy trận tay đôi thì qua tầng; hết mấy nước thì tính điểm quân
const HANG = new Set(['vien', 'gio', 'mu', 'trum']);   // những tầng đánh tới khi chiếu hết: địch hết quân to thì đầu hàng, và trừ trận trùm thì hết HAN nước bên nào hơn quân bên đó thắng. Không có hai điều này, người mới phải đuổi Vua sáu bảy chục nước
// bien: tên luật tương ứng mà Stockfish hiểu; máy biết luật thì đánh đúng luật
export const LUAT = {
  dua: { icon: 'mien', ten: ['Đua Tốt', 'Pawn race'], noi: ['Chỉ có Vua và Tốt. Tốt bên nào tới hàng cuối trước là thắng.', 'Kings and pawns only. The first pawn to reach the last rank wins.'] },
  vien: { icon: 'nguoi', ten: ['Viện binh', 'Reinforcements'], noi: [`Cứ ${VIEN} nước, mỗi bên có thêm một quân: Mã, Tượng, Xe, rồi Hậu.`, `Every ${VIEN} moves each side gets a new piece: knight, bishop, rook, then queen.`] },
  ba: { icon: 'canh', bien: '3check', ten: ['Ba lần chiếu', 'Three checks'], noi: ['Bên nào chiếu được Vua đối thủ đủ ba lần là thắng.', 'The first side to give three checks wins.'] },
  dau: { icon: 'dich', ten: ['Đấu tay đôi', 'Duels'], noi: [`Muốn ăn quân nào phải thắng quân đó một trận tay đôi. Bên nào thắng ${TRAN} trận trước là thắng.`, `To take a piece you must beat it in a duel. The first side to win ${TRAN} duels wins.`] },
  gio: { icon: 'cat', ten: ['Đồng hồ cát', 'Hourglass'], noi: [`Mỗi nước chỉ được nghĩ ${NGHI} giây. Hết giờ thì quân tự chạy lung tung.`, `You have ${NGHI} seconds per move. Run out and your pieces wander off on their own.`] },
  mu: { icon: 'nhin', ten: ['Sương mù', 'Fog'], noi: ['Quân địch chỉ hiện ra khi đứng gần hoặc nằm trong tầm đánh của quân bạn.', 'Enemy pieces only show when they are close to yours or within their reach.'] },
  doi: { icon: 'nui', bien: 'kingofthehill', ten: ['Đồi Vua', 'King of the hill'], noi: ['Vua bên nào bước vào bốn ô giữa bàn trước là thắng.', 'The first king to step onto the four centre squares wins.'] },
  trum: { icon: 'cup', ten: ['Trùm cuối', 'Final boss'], noi: ['Cờ thật, đủ mười sáu quân. Muốn ăn Xe hay Hậu của Sư Tử thì phải thắng tay đôi.', 'Real chess against a full army. To take a rook or the queen you must win a duel.'] }
};
export const luatCua = i => LUAT[TANG[i].luat], tenLuat = i => t(...luatCua(i).ten), noiLuat = i => t(...luatCua(i).noi);

/* ---------- Xếp quân ---------- */
const NHA = { q: 'd', r: 'ah', b: 'cf', n: 'bg' }, TRONG = 'dcfbgah', TOT = ['de', 'def', 'cdef', 'cdefg', 'bcdefg', 'abcdefg', 'abcdefgh'], VE = 'edcfbgah';
// Một phe: quân to ở hàng cuối, Tốt ở hàng trước, thừa thì lên hàng ba. cot: những cột có Tốt
function phe(a, cot) {
  const h = [{ e: 'k' }, {}, {}]; for (const k of 'qrbn') for (let i = 0; i < (a[k] || 0); i++) { const s = [...NHA[k], ...TRONG].find(f => !h[0][f]); if (s) h[0][s] = k; else { const g = [...VE].reverse().find(f => !h[1][f] && !cot.includes(f)), u = [...VE].find(f => !h[2][f]); if (g) h[1][g] = k; else h[2][u] = k; } }
  for (const f of cot) h[1][f] = 'p'; for (let i = cot.length; i < (a.p || 0); i++) h[2][[...VE].find(f => !h[2][f])] = 'p'; return h;
}
const dong = o => { let s = '', n = 0; for (const f of 'abcdefgh') if (o[f]) { s += (n || '') + o[f]; n = 0; } else n++; return s + (n || ''); };
const chonCot = function* (n) { if (n > 7) return yield 'abcdefgh'; const uu = TOT[Math.max(0, n - 2)]; if (uu.length === n) yield uu; for (const s of ['aefgh', 'acefh', 'abefgh', 'acdefh', 'adefgh', 'abdefgh', 'abcefgh', 'abcdfgh', 'abdefh', 'abcefh', 'acefgh', 'adefh', 'aefh', 'efgh', 'fgh']) if (s.length === n) yield s; yield [...VE].slice(0, n).join(''); };
// Thế mở đầu: Trắng là người chơi. Tìm cách đặt Tốt sao cho chưa quân nào ăn được quân nào
export function xepBan(ta, dich) {
  let dau = null;
  for (const x of chonCot(Math.min(8, ta.p || 0))) for (const y of chonCot(Math.min(8, dich.p || 0))) {
    const w = phe(ta, x), b = phe(dich, y), nhap = (h, K, Q) => (h[0].h === 'r' ? K : '') + (h[0].a === 'r' ? Q : ''), hang = [dong(b[0]), dong(b[1]), dong(b[2]), '8', '8', ...[w[2], w[1], w[0]].map(z => dong(z).toUpperCase())].join('/');
    const fen = s => `${hang} ${s} ${nhap(w, 'K', 'Q') + nhap(b, 'k', 'q') || '-'} - 0 1`; dau ||= fen('w');
    try { if (['w', 'b'].every(s => { const c = new Chess(fen(s)); return !c.isCheck() && !c.moves({ verbose: true }).some(m => m.captured); })) return fen('w'); } catch { }
  }
  return dau;
}
export const quanSo = a => Object.entries(a).reduce((s, [k, n]) => s + VAL[k] * n, 0);
// Đội quân của người chơi ở tầng i: tầng Đua Tốt chỉ cho Tốt ra sân
export const doiTa = (run, i) => TANG[i].luat === 'dua' ? { p: Math.max(5, run.quan.p) } : run.quan;
export const mo = (run, i = run.tang) => xepBan(doiTa(run, i), TANG[i].dich);

/* ---------- Luật ---------- */
// Hai hàm đếm dưới đây đi lại cả ván, mà màn hình hỏi nhiều lần cho cùng một thế: giữ kết quả lần gần nhất
const giuLai = f => { let khoa, kq; return (start, moves) => { const k = start + moves; return k === khoa ? kq : (khoa = k, kq = f(start, moves)); }; };
// Đã chiếu mấy lần: [Trắng, Đen]
export const demChieu = giuLai((start, moves) => { const c = new Chess(start), n = [0, 0]; for (const m of moves) { step(c, m); if (c.isCheck()) n[c.turn() === 'w' ? 1 : 0]++; } return n; });
// Đã thắng mấy trận tay đôi: [Trắng, Đen]. Ăn hụt thì bên giữ quân thắng
export const demThang = giuLai((start, moves) => { const c = new Chess(start), n = [0, 0]; for (const m of moves) { const fen = c.fen(), x = step(c, m); if (x.miss || duels(fen, x)) n[(x.color === 'w') !== !!x.miss ? 0 : 1]++; } return n; });
// Quân to (Mã, Tượng, Xe, Hậu) một phe còn trên bàn, và tầng này có tính chuyện đầu hàng không
export const quanTo = (c, phe) => c.board().flat().filter(p => p?.color === phe && !'kp'.includes(p.type)).map(p => p.type), coHang = i => HANG.has(TANG[i].luat), coHan = i => coHang(i) && TANG[i].luat !== 'trum';
const hon = c => c.board().flat().reduce((s, p) => s + (p && p.type !== 'k' ? VAL[p.type] * (p.color === 'w' ? 1 : -1) : 0), 0);   // Trắng hơn Đen mấy điểm quân
export const hetHan = c => ({ ai: hon(c) > 0 ? 'w' : hon(c) ? 'b' : null, why: 'han' });
// Ván đã xong chưa theo luật của tầng. Trả {ai: 'w' | 'b' | null, why} hoặc null; ai null là hòa
export function hetTang(i, start, moves) {
  const c = chessAt(start, moves), l = TANG[i].luat, vua = moves.length && (c.turn() === 'w' ? 'b' : 'w'), cuoi = moves.at(-1); if (c.isCheckmate()) return { ai: vua, why: 'mate' };
  if (l === 'dua' && cuoi?.[4] && 'qrbn'.includes(cuoi[4])) return { ai: vua, why: 'tot' };
  if (l === 'ba') { const n = demChieu(start, moves); if (n[0] > 2) return { ai: 'w', why: 'ba' }; if (n[1] > 2) return { ai: 'b', why: 'ba' }; }
  if (l === 'dau') { const n = demThang(start, moves); if (n[0] >= TRAN) return { ai: 'w', why: 'tran' }; if (n[1] >= TRAN) return { ai: 'b', why: 'tran' }; }
  if (coHang(i) && vua === 'b' && !quanTo(c, 'b').length && quanTo(c, 'w').length) return { ai: 'w', why: 'hang' };   // xét sau nước của địch: nó không ăn trả được nữa
  if (coHan(i) && moves.length >= HAN * 2) return hetHan(c);
  if (l === 'doi' && vua && DOI.includes(c.findPiece({ type: 'k', color: vua })[0])) return { ai: vua, why: 'doi' };
  if (c.isStalemate()) return { ai: null, why: 'stale' }; if (l === 'dua' && !c.findPiece({ type: 'p', color: 'w' }).length && !c.findPiece({ type: 'p', color: 'b' }).length) return { ai: null, why: 'few' };
  if (c.isInsufficientMaterial() && l !== 'doi') return { ai: null, why: 'few' }; if (c.isThreefoldRepetition()) return { ai: null, why: 'rep' }; return c.isDrawByFiftyMoves() ? { ai: null, why: 'fifty' } : null;
}
// Viện binh: cứ VIEN nước của mỗi bên thì mỗi bên có thêm một quân ở hàng nhà. Trả phần đuôi ghép vào nước vừa đi (xem nuoc.js), rỗng nếu chưa tới lúc
export function vienBinh(start, moves, rnd = Math.random) {
  const n = moves.length; if (!n || n % (VIEN * 2)) return ''; const k = VIEN_QUAN[Math.min(n / (VIEN * 2), VIEN_QUAN.length) - 1], c = chessAt(start, moves); if (c.isCheck()) return ''; let ra = '';
  for (const s of 'wb') { const h = s === 'w' ? '1' : '8', a = [...'abcdefgh'].map(f => f + h).filter(q => !c.get(q)); while (a.length) { const q = a.splice(Math.floor(rnd() * a.length), 1)[0], d = new Chess(c.fen()); d.put({ type: k, color: s }, q); const vua = x => d.findPiece({ type: 'k', color: x })[0]; if (d.isAttacked(vua('w'), 'b') || d.isAttacked(vua('b'), 'w')) continue; c.put({ type: k, color: s }, q); ra += '+' + (s === 'w' ? k.toUpperCase() : k) + q; break; } }
  return ra;
}
export const conVien = n => VIEN - Math.floor(n / 2) % VIEN;   // còn mấy nước nữa thì có viện binh
// Sương mù: phe me nhìn thấy những ô nào. Ô có quân mình, tám ô chung quanh, và mọi ô quân mình đánh tới
export function thay(c, me) {
  const ra = new Set(); for (const h of c.board()) for (const p of h) if (p?.color === me) { const x = p.square.charCodeAt(0), y = +p.square[1]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (x + i > 96 && x + i < 105 && y + j > 0 && y + j < 9) ra.add(String.fromCharCode(x + i) + (y + j)); }
  for (const f of 'abcdefgh') for (let r = 1; r < 9; r++) if (c.isAttacked(f + r, me)) ra.add(f + r); return ra;
}
export const O64 = [...'abcdefgh'].flatMap(f => [1, 2, 3, 4, 5, 6, 7, 8].map(r => f + r));
// Vị trí gửi cho máy ở tầng i: luật Ba lần chiếu cần thêm số lần chiếu còn lại
export function viTri(i, start, moves) {
  const c = chessAt(start, moves), f = c.fen().split(' '); if (TANG[i].luat === 'ba') { const n = demChieu(start, moves); f.splice(4, 0, `${3 - n[0]}+${3 - n[1]}`); } return 'fen ' + f.join(' ');
}
// Nước ăn quân này có phải đánh tay đôi không
export const phaiDau = (i, m) => TANG[i].luat === 'dau' || TANG[i].luat === 'trum' && 'rq'.includes(m.captured);

/* ---------- Phần thưởng ---------- */
export const moiLeo = (rnd = Math.random) => ({ tang: 0, mang: MANG, quan: { ...DAU }, hoi: 3, lui: 1, kiem: 0, giap: 0, chon: null, het: null, van: 0 });
// Mỗi loại thưởng: ten, noi (được gì), icon hoặc quan (vẽ hình quân), lay(run) áp vào
const THEM = { p: 2 };
export const THUONG = {
  quan: { ten: (r, a) => THEM[a] ? t(`Thêm hai ${ten(a)}`, `Two more ${low(a)}s`) : t(`Thêm một ${ten(a)}`, `One more ${low(a)}`), noi: () => t('Vào đội quân từ tầng sau.', 'Joins your army next floor.'), lay: (r, a) => { r.quan[a] = (r.quan[a] || 0) + (THEM[a] || 1); } },
  nang: { ten: (r, a) => t(`${ten(a[0])} lên ${ten(a[1])}`, `${ten(a[0])} to ${low(a[1])}`), noi: (r, a) => t(`Đổi một ${ten(a[0])} lấy một ${ten(a[1])}.`, `Swap a ${low(a[0])} for a ${low(a[1])}.`), lay: (r, a) => { r.quan[a[0]]--; r.quan[a[1]] = (r.quan[a[1]] || 0) + 1; } },
  mang: { icon: 'tim', ten: () => t('Thêm một mạng', 'One more life'), noi: () => t('Thua thêm một lần vẫn được leo tiếp.', 'You can lose once more and keep climbing.'), lay: r => { r.mang++; } },
  hoi: { icon: 'goiy', ten: () => t('Lời khuyên', 'Advice'), noi: () => t('Mỗi tầng hỏi Cụ Rùa thêm hai lần.', 'Ask the Old Tortoise twice more per floor.'), lay: r => { r.hoi += 2; } },
  lui: { icon: 'lui', ten: () => t('Đi lại', 'Take back'), noi: () => t('Mỗi tầng được đi lại thêm một lần.', 'One more take back per floor.'), lay: r => { r.lui++; } },
  kiem: { icon: 'kiem', ten: () => t('Mài vũ khí', 'Sharper weapon'), noi: () => t('Đấu tay đôi: đòn của bạn đau thêm 30%.', 'Duels: your hits do 30% more.'), lay: r => { r.kiem++; } },
  giap: { icon: 'khien', ten: () => t('Áo giáp', 'Armour'), noi: () => t('Đấu tay đôi: máu của bạn thêm 30%.', 'Duels: 30% more health.'), lay: r => { r.giap++; } }
};
// Ba phần thưởng sau khi thắng tầng i: luôn có một món thêm quân, một món nâng quân nếu nâng được, còn lại là đồ nghề
export function bocThuong(run, i, rnd = Math.random) {
  const lay = a => a.splice(Math.floor(rnd() * a.length), 1)[0], q = run.quan, to = i < 2 ? ['n', 'b', 'p'] : i < 4 ? ['n', 'b', 'r'] : ['r', 'r', 'q'], nang = [['p', 'n'], ['n', 'r'], ['b', 'r'], ['r', 'q']].filter(([a]) => q[a] > (a === 'p' ? 3 : 0)).filter(([, b]) => b !== 'q' || i > 2);
  const day = ['p', 'n', 'b', 'r', 'q'].reduce((s, k) => s + (q[k] || 0), 0) > 15, ra = [day ? null : ['quan', lay(to)], nang.length && (day || rnd() < .75) ? ['nang', lay(nang)] : null].filter(Boolean), sapDau = TANG.slice(i + 1).some(x => x.luat === 'dau' || x.luat === 'trum'), nghe = ['hoi', 'lui', ...(run.mang < 5 ? ['mang', 'mang'] : []), ...(sapDau ? ['kiem', 'giap'] : [])];
  while (ra.length < 3) { const k = lay(nghe); if (!ra.some(x => x[0] === k)) ra.push([k]); } return ra;
}
export const layThuong = (run, [k, a]) => { const r = { ...run, quan: { ...run.quan }, chon: null }; THUONG[k].lay(r, a); return r; };
// Ván ở tầng này vừa xong. ai: 'w' là người chơi thắng, null là hòa. Trả lượt leo mới
export function xongTang(run, ai, rnd = Math.random) {
  const r = { ...run, van: run.van + 1 }; if (ai === 'w') { if (r.tang === TANG.length - 1) r.het = 'dinh'; else { r.chon = bocThuong(r, r.tang, rnd); r.tang++; } } else if (ai === 'b' && --r.mang < 1) r.het = 'nga'; return r;
}
