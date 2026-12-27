// Cụ Rùa cho người mới: mỗi lúc một gợi ý, ba việc A B C theo giai đoạn ván cờ, và câu trả lời "nước vừa đi đúng hay chưa".
// Chỉ tính toán trên thế cờ rồi trả dữ kiện; app.js lo vẽ lên sổ. Kiểm thử: node kiem-thu/cu-rua.mjs
import { Chess } from './chess.js';
import { t } from './lang.js';
import { ideas, short, ledger, danger, pieces, ten, low, cap, title, nho, toWhite, winPct, VAL } from './explain.js';
import { doc, count } from './kinang.js';

const START = new Chess().fen(), other = c => c === 'w' ? 'b' : 'w';
const HOME = { w: [['n', 'b1'], ['n', 'g1'], ['b', 'c1'], ['b', 'f1']], b: [['n', 'b8'], ['n', 'g8'], ['b', 'c8'], ['b', 'f8']] };
const CENTRE = { w: ['e4', 'd4', 'c4', 'e5', 'd5'], b: ['e5', 'd5', 'c5', 'e4', 'd4'] }, MIDDLE = /^[c-f][3-6]$/, EDGE = /^([ah].|.[18])$/;
const king = (c, side) => c.findPiece({ type: 'k', color: side })[0];
const army = c => pieces(c).reduce((s, p) => s + ('pk'.includes(p.type) ? 0 : VAL[p.type]), 0);   // tổng quân nặng nhẹ hai bên, để biết đã tàn cuộc chưa

/* ---------- Ba việc theo giai đoạn ---------- */
// Mỗi việc: {k: 'A', text, icons: [{t, c, on}], at: [ô để soi trên bàn], state}
// state: 'xong' đã làm, 'cho' chưa làm, 'xau' có chuyện phải lo, 'duoc' có cơ hội, 'khong' không dùng được, '' trung tính
function opening(c, me) {
  const mine = c.history({ verbose: true }).filter(m => m.color === me), own = (sq, k) => { const p = c.get(sq); return p?.color === me && p.type === k; }, k = king(c, me);
  const centre = CENTRE[me].some(q => own(q, 'p')) || mine.some(m => m.piece === 'p' && CENTRE[me].includes(m.to));
  const minor = HOME[me].map(([q, sq]) => ({ t: q, c: me, on: !own(sq, q), sq })), hidden = mine.some(m => m.isKingsideCastle() || m.isQueensideCastle()) || /^[abgh]/.test(k) && k[1] === (me === 'w' ? '1' : '8');
  const rights = c.getCastlingRights(me), can = hidden || rights.k || rights.q;
  return { id: 'mo', title: t('Mở đầu: 3 việc', 'Opening: 3 jobs'), rows: [
    { k: 'A', text: t('Chiếm giữa bàn', 'Take the centre'), icons: [{ t: 'p', c: me, on: centre }], at: CENTRE[me].slice(0, 2), state: centre ? 'xong' : 'cho' },
    { k: 'B', text: t('Đưa Mã, Tượng ra', 'Bring out four pieces'), icons: minor, at: minor.filter(x => !x.on).map(x => x.sq), state: minor.every(x => x.on) ? 'xong' : 'cho' },
    { k: 'C', text: can ? t('Nhập thành, giấu Vua', 'Castle, hide the king') : t('Giấu Vua vào góc', 'Hide the king'), icons: [{ t: 'k', c: me, on: hidden }, ...(can ? [{ t: 'r', c: me, on: hidden }] : [])], at: [k], state: hidden ? 'xong' : 'cho' }
  ] };
}
function middle(c, me) {
  const foe = other(me), sort = a => a.sort((x, y) => VAL[y.type] - VAL[x.type]), bad = sort(danger(c, me)), can = new Set(c.moves({ verbose: true }).filter(m => m.captured).map(m => m.to));
  const good = sort(danger(c, foe).filter(p => can.has(p.square))), lazy = c.turn() === me ? sort(pieces(c).filter(p => p.color === me && 'nbrq'.includes(p.type) && c.moves({ square: p.square }).length < 2)) : [];
  const row = (k, text, a, state) => ({ k, text, icons: a.slice(0, 4).map(p => ({ t: p.type, c: p.color, on: true })), at: a.map(p => p.square), state: a.length ? state : '' });
  return { id: 'giua', title: t('Nhìn 3 chỗ rồi đi', 'Look at 3 things'), rows: [
    row('A', t('Quân bị dọa', 'In danger'), bad, 'xau'), row('B', t('Quân ăn được', 'Can be taken'), good, 'duoc'), row('C', t('Quân ngồi chơi', 'Doing nothing'), lazy, 'cho')
  ] };
}
function ending(c, me) {
  const all = pieces(c), pawns = all.filter(p => p.type === 'p' && p.color === me).sort((x, y) => (me === 'w' ? 1 : -1) * (y.square[1] - x.square[1])), queen = all.some(p => p.type === 'q' && p.color === me), k = king(c, me), e = king(c, other(me));
  return { id: 'cuoi', title: t('Cuối ván: 3 việc', 'Endgame: 3 jobs'), rows: [
    { k: 'A', text: t('Đưa Vua ra giữa', 'Bring the king out'), icons: [{ t: 'k', c: me, on: MIDDLE.test(k) }], at: [k], state: MIDDLE.test(k) ? 'xong' : 'cho' },
    { k: 'B', text: t('Đẩy Tốt thành Hậu', 'Push a pawn to queen'), icons: [{ t: 'p', c: me, on: queen }, { t: 'q', c: me, on: queen }], at: pawns.slice(0, 1).map(p => p.square), state: queen ? 'xong' : pawns.length ? 'cho' : 'khong' },
    { k: 'C', text: t('Dồn Vua địch ra mép', 'Drive their king out'), icons: [{ t: 'k', c: other(me), on: EDGE.test(e) }], at: [e], state: EDGE.test(e) ? 'xong' : 'cho' }
  ] };
}
function escape(c, me) {
  const by = c.attackers(king(c, me), other(me)), run = [], block = [], take = [];
  for (const m of c.moves({ verbose: true })) (by.includes(m.to) || m.isEnPassant() ? take : m.piece === 'k' ? run : block).push(m);
  const row = (k, text, a, at) => ({ k, text, icons: [...new Map(a.map(m => [m.from, { t: m.piece, c: me, on: true }])).values()].slice(0, 4), at, state: a.length ? 'duoc' : 'khong' });
  return { id: 'chieu', title: t('Vua bị chiếu!', 'Your king is in check!'), rows: [
    row('A', t('Chạy Vua', 'Move the king'), run, run.map(m => m.to)), row('B', t('Lấy quân che', 'Block the way'), block, block.map(m => m.from)), row('C', t('Ăn quân chiếu', 'Take the attacker'), take, by)
  ] };
}
// c: thế cờ kèm lịch sử nước đi (để biết đã nhập thành chưa), start: thế ban đầu của ván
export function plan(c, me, start = START) {
  if (c.turn() === me && c.isCheck()) return escape(c, me);
  if (army(c) <= 26) return ending(c, me);
  if (start === START && c.moveNumber() < 15) { const o = opening(c, me); if (o.rows.some(r => r.state !== 'xong')) return o; }
  return middle(c, me);
}

export const LIMIT = 10;   // mất từ 10% cơ hội thắng trở lên mới xét là hớ

/* ---------- Gợi ý một nước ---------- */
// Các nước tự nhiên lúc mở đầu (ra quân, nhập thành, chiếm giữa) mà không bị ăn mất quân: máy cờ chấm thêm nhóm này, vì mấy nước điểm cao nhất đôi khi rất khó hiểu
export function natural(c) {
  if (c.moveNumber() > 14) return [];
  return c.moves({ verbose: true }).filter(m => m.isKingsideCastle() || m.isQueensideCastle() || 'nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8') && MIDDLE.test(m.to) || m.piece === 'b' && /^[beg][2357]$/.test(m.to) && m.from[1] === (m.color === 'w' ? '1' : '8') || m.piece === 'p' && /^[de][45]$/.test(m.to))
    .filter(m => { const n = new Chess(m.after); return !danger(n, m.color).some(p => p.square === m.to); }).map(m => m.lan);
}
// Ý đã nằm sẵn trong tiêu đề thì không nói lại
const VAGUE = ['act', 'prep', 'ready'];
const extra = y => { const r = y.filter(i => !(['take', 'promo'].includes(i.k) && y.length > 1)); return r.length ? r : y; };
// Nước này làm được việc nào trong ba việc
function job(p, y, m) {
  const has = (...k) => y.some(i => k.includes(i.k));
  if (p.id === 'mo') return has('castle') ? 'C' : has('dev') ? 'B' : m.piece === 'p' && has('centre', 'flank', 'support') ? 'A' : null;
  if (p.id === 'giua') return m.captured && has('free', 'up') ? 'B' : has('flee', 'save') ? 'A' : has('dev', 'file', 'support') ? 'C' : null;
  if (p.id === 'cuoi') return m.piece === 'k' ? 'A' : m.piece === 'p' ? 'B' : has('check') ? 'C' : null;
  const r = p.rows.find(x => x.k === 'C' && x.at.includes(m.to)) || p.rows.find(x => x.k === (m.piece === 'k' ? 'A' : 'B')); return r?.k || null;
}
// Vài chữ về một nước đi
const gist = (fen, y) => y.every(i => i.k === 'dev') ? t('Thêm một quân vào trận', 'One more piece joins in') : y.every(i => VAGUE.includes(i.k)) && new Chess(fen).isCheck() ? t('Hết bị chiếu', 'Gets out of check') : short(extra(y));
export function hint(fen, pv, p) {
  const m = new Chess(fen).move(pv[0]), y = ideas(fen, pv[0], pv);
  return { lan: m.lan, from: m.from, to: m.to, piece: m.piece, color: m.color, title: title(m), why: gist(fen, y), hit: y.flatMap(i => ['hit', 'fork', 'pin'].includes(i.k) ? i.at.filter(q => q.type !== 'k').map(q => q.square) : []), job: p ? job(p, y, m) : null };
}
// Máy cờ chỉ quan tâm điểm số; người mới cần nước dễ hiểu. Trong các nước gần ngang nhau thì đưa nước làm được việc thấy ngay trên bàn lên trước.
const EASY = { castle: 3.5, dev: 2.5, centre: 2.5, free: 3, up: 3, back: 2, promo: 4, flee: 1.5, save: 1.5, trap: 3, fork: 2, skewer: 2, open: 1.5, pin: 1, hit: 1.2, weak: .8, file: 1, seventh: 1 };
// sach: các nước có trong bài khai cuộc của game ở thế này
export function rank(fen, lines, p, sach) {
  const side = new Chess(fen).turn(), pct = l => winPct(toWhite(l, side)) * (side === 'w' ? 1 : -1), top = pct(lines[0]), solved = k => p?.rows.find(r => r.k === k)?.state === 'xong';
  return lines.map((l, i) => {
    const m = new Chess(fen).move(l.pv[0]), y = ideas(fen, l.pv[0], l.pv), loss = Math.max(0, top - pct(l)); let s = -loss;
    if (l.mate === undefined || l.mate > 0) for (const q of y) if (!(q.k === 'centre' && solved('A'))) s += (EASY[q.k] || 0) + (q.k === 'dev' && q.giua ? 1 : 0); if (sach?.has(m.lan)) s += 8;
    if (p?.id === 'mo' && !m.captured) { if (m.piece === 'q') s -= 2.5; if (m.piece === 'k' && !y.some(q => q.k === 'castle')) s -= 4; }
    return { l, i, s: loss < 4 || sach?.has(m.lan) && loss < LIMIT ? s : s - 50, loss };
  }).sort((a, b) => b.s - a.s || a.i - b.i);
}

/* ---------- Nước vừa đi đúng hay chưa ---------- */
const pick = (y, ...k) => y.filter(i => k.includes(i.k));
const missed = n => n === 1 ? t('Đang có nước chiếu hết ngay kìa.', 'There was a checkmate right there.') : t(`Đang có đường chiếu hết trong ${n} nước.`, `There was a forced mate in ${n}.`);
// Lý do cụ thể khiến một nước là hớ, hoặc null nếu không chỉ ra được trên bàn.
// re: nước đối thủ sẽ đáp, be: nước đáng lẽ nên đi (chỉ để một trong hai để vẽ mũi tên), so: sổ được mất, at: ô bị bỏ quên
function flaw({ fen, mv, re, rp, be, ma, mb }, foe) {
  const c = new Chess(fen), m = c.move(mv), s = m.color === 'w' ? 1 : -1, reply = re && new Chess(c.fen()).move(re), best = be && new Chess(fen).move(be);
  if (ma !== undefined && ma * s < 0) return { title: t('Coi chừng thua!', 'Careful!'), text: t(`Đi thế này sẽ bị chiếu hết sau ${Math.abs(ma)} nước.`, `This gets you mated in ${Math.abs(ma)}.`), re };
  if (mb !== undefined && mb * s > 0) return { title: t('Lỡ mất rồi!', 'You missed it!'), text: missed(mb * s), be };
  const so = ledger(fen, mv, rp || (re ? [re] : []));
  if (so.mat.length && so.loi < 0) {
    const big = so.mat.reduce((a, b) => VAL[b] > VAL[a] ? b : a), x = so.mat.includes(reply?.captured) ? reply.captured : null, here = x && reply.to === m.to;   // x: quân mất ngay ở nước đáp, không phải quân đã đổi ngang
    return { title: t('Nước này lỗ', 'You lose material'), so, re, at: x ? reply.to : null,
      text: here && m.captured ? t(`Ăn được ${ten(m.captured)}, nhưng ${ten(m.piece)} sẽ bị ăn lại ngay.`, `You win a ${low(m.captured)}, but your ${low(m.piece)} gets taken back.`) : here ? t(`${ten(m.piece)} đứng ở đây sẽ bị ăn mất.`, `Your ${low(m.piece)} gets taken on this square.`) : x ? t(`Bỏ quên ${ten(x)} rồi, nó sẽ bị ăn.`, `You left a ${low(x)} unguarded.`) : so.doi ? t(`Đổi quân xong, bạn lỗ mất ${ten(big)}.`, `After the trades you are down a ${low(big)}.`) : t(`Vài nước nữa sẽ mất ${ten(big)}.`, `You lose a ${low(big)} in a few moves.`) };
  }
  const gain = best ? pick(ideas(fen, be), 'free', 'up', 'fork', 'skewer', 'trap', 'promo') : [];
  if (gain.length) return { title: t('Bỏ lỡ món hời', 'A missed chance'), text: t(`Đang có nước ${title(best, 1)}: ${nho(short(gain))}.`, `You had ${nho(title(best, 1))}: ${nho(short(gain))}.`), be };
  const hurt = reply ? pick(ideas(c.fen(), re), 'fork', 'skewer', 'trap', 'open', 'check', 'hit', 'pin', 'promo', 'free', 'up') : [];
  if (hurt.length) return { title: t('Nước này chưa ổn', 'Not a good move'), text: t(`${foe} sẽ đáp bằng ${ten(reply.piece)}: ${nho(short(hurt, 1))}.`, `${foe} answers with the ${low(reply.piece)}: ${nho(short(hurt, 1))}.`), re };
  return null;
}
// j: kết quả của judge(). Trả {kind: 'dung' | 'tam' | 'khoan', title, text, ...flaw}. Nước trong bài khai cuộc luôn là đúng, dù máy nghĩ nông có chê.
// Chỉ "Khoan đã" khi nói được vì sao, hoặc khi hớ quá nặng; còn lại là "Tạm được", để người mới không bị chặn vì một lý do không ai hiểu.
export function verdict(j, foe) {
  if (!j.d) return { kind: 'dung', title: '', text: '' };   // nước ăn hụt: thắng thua do trận đấu, không chấm
  if (j.cls === 'book' || j.loss < 5 && !(j.roi >= 150)) { const d = doc(j.d.fen, j.d.mv); return { kind: 'dung', title: t('Đúng rồi', 'Correct'), text: d.day, ten: d.ten, k: d.k }; }
  const r = j.loss < LIMIT ? null : flaw(j.d, foe) || (j.loss < LIMIT * 2 ? null : { title: t('Nước này chưa ổn', 'Not a good move'), text: t(`Đi thế này, ${foe} sẽ mạnh lên nhiều.`, `This makes ${foe} much stronger.`), re: j.d.re });
  if (r) return { kind: 'khoan', ...r };
  const s = j.d.fen.split(' ')[1] === 'w' ? 1 : -1, lo = j.d.mb * s > 0 && !(j.d.ma * s > 0);   // vẫn thắng thế nhưng bỏ qua một đường chiếu hết
  return { kind: 'tam', title: t('Tạm được', 'Okay'), text: lo ? missed(j.d.mb * s) : t('Đi được, nhưng có nước hay hơn.', 'Playable, but there was better.') };
}

/* ---------- Vì sao? ---------- */
// Đi tiếp vài nước theo dòng máy tính sẵn; mỗi nước kèm kĩ năng của nó (xem doc() trong kinang.js). prev: nước vừa đi trước đó
export function story(fen, pv, { n = 5, mate, prev } = {}) {
  const c = new Chess(fen), out = [];
  for (const [i, u] of pv.slice(0, n).entries()) {
    const d = doc(c.fen(), u, { pv: pv.slice(i), prev, mate: i % 2 ? undefined : mate - i / 2 }), m = prev = c.move(u);
    out.push({ c: m.color, p: m.piece, lan: m.lan, title: title(m, 1), ...d }); if (c.isGameOver()) break;
  }
  return out;
}
// Diễn xong n nước thì được gì. l: dòng máy {pv, cp | mate} tính theo bên đi trước; ai(phe): cách gọi tên một phe, viết ở giữa câu
export function outcome(fen, l, n, ai, prev) {
  const c = new Chess(fen), me = c.turn(), foe = other(me), A = cap(ai(me)), so = ledger(fen, l.pv[0], l.pv.slice(1), n, prev?.captured && prev.to === l.pv[0].slice(2, 4) ? [prev.captured] : []), v = l.mate !== undefined ? Math.sign(l.mate) * 1e4 : l.cp;
  for (const u of l.pv.slice(0, n)) c.move(u); if (c.isCheckmate()) return t(`Chiếu hết, ${ai(other(c.turn()))} thắng.`, `Checkmate, and ${ai(other(c.turn()))} win${ai(other(c.turn())) === 'you' ? '' : 's'}.`);
  const ra = p => HOME[p].filter(([q, s]) => { const x = c.get(s); return !(x?.type === q && x.color === p); }).length, nap = !/^[abgh]/.test(king(new Chess(fen), me)) && /^[abgh]/.test(king(c, me));
  const mot = !so.xong && (so.loi > 1 && v < 60 || so.loi < -1 && v > -90) ? t('Hai bên còn đang ăn qua ăn lại.', 'The exchanges are not over yet.') : so.loi > 0 && so.duoc.length ? t(`${A} lời ${count(so.duoc)}.`, `Gain for ${ai(me)}: ${count(so.duoc)}.`) : so.loi < 0 && so.mat.length ? v > -90 ? t(`${A} tạm nhường ${count(so.mat)}${v > 60 ? ', bù lại được thế đánh' : ''}.`, `Given up for now: ${count(so.mat)}${v > 60 ? ', in return for the attack' : ''}.`) : t(`${A} mất ${count(so.mat)}, nhưng đi cách khác còn lỗ hơn.`, `Loss for ${ai(me)}: ${count(so.mat)}. Other moves lose more.`)
    : so.doi ? t(`Đổi ${so.doi} cặp quân, không ai lỗ.`, `${so.doi === 1 ? 'One pair of pieces' : so.doi + ' pairs of pieces'} traded, nobody loses out.`) : nap ? t(`Vua của ${ai(me)} đã nấp kỹ.`, `King safe for ${ai(me)}.`) : c.moveNumber() < 14 && ra(me) + ra(foe) ? t(`${A} ra được ${ra(me)} quân, ${ai(foe)} ra được ${ra(foe)}.`, `Pieces out: ${ai(me)} ${ra(me)}, ${ai(foe)} ${ra(foe)}.`) : t('Chưa ai ăn được gì.', 'Nothing has been won yet.');
  return mot + ' ' + (v > 150 ? t(`Thế của ${ai(me)} hơn rõ.`, `The position is clearly better for ${ai(me)}.`) : v > 60 ? t(`Thế của ${ai(me)} nhỉnh hơn.`, `The position is a little better for ${ai(me)}.`) : v > -90 ? t('Thế trận vẫn cân.', 'The position is still level.') : v > -200 ? t(`Thế của ${ai(me)} hơi kém, cứ giữ chắc.`, `The position is a little worse for ${ai(me)}. Stay solid.`) : t(`Thế của ${ai(me)} đang kém nhiều, chờ đối thủ sơ hở.`, `The position is much worse for ${ai(me)}. Wait for a slip.`));
}
