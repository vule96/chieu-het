// Biến con số của máy thành lời giải thích, bằng tiếng Việt hoặc tiếng Anh.
import { Chess } from './chess.js';
import { t } from './lang.js';
const TEN = { p: ['Tốt', 'pawn'], n: ['Mã', 'knight'], b: ['Tượng', 'bishop'], r: ['Xe', 'rook'], q: ['Hậu', 'queen'], k: ['Vua', 'king'] };
export const low = k => t(k === 'p' ? 'tốt' : TEN[k][0], TEN[k][1]);
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const ten = k => cap(t(TEN[k][0], TEN[k][1]));
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
const other = c => c === 'w' ? 'b' : 'w';

// Quân ở ô sq có thể bị ăn lời không (ước lượng tĩnh)?
function loose(c, sq) {
  const p = c.get(sq);
  if (!p || p.type === 'k') return false;
  const att = c.attackers(sq, other(p.color)), def = c.attackers(sq, p.color);
  if (!att.length) return false;
  const min = Math.min(...att.map(s => VAL[c.get(s).type]));
  if (min === 99) return !def.length;
  return !def.length || min < VAL[p.type];
}
// Quân đầu tiên gặp phải khi từ ô s nhìn theo hướng [dx, dy]
const CHEO = [[1, 1], [1, -1], [-1, 1], [-1, -1]], THANG = [[1, 0], [-1, 0], [0, 1], [0, -1]], HUONG = { b: CHEO, r: THANG, q: [...CHEO, ...THANG] };
function look(c, s, [dx, dy]) {
  for (let x = s.charCodeAt(0) + dx, y = +s[1] + dy; x > 96 && x < 105 && y > 0 && y < 9; x += dx, y += dy) { const square = String.fromCharCode(x) + y, p = c.get(square); if (p) return { ...p, square }; }
  return null;
}
// Đối thủ đáp kiểu gì thì điều ok(thế sau, nước đáp) vẫn đúng? Nước của quân ở ô first được xét trước vì hay là lối thoát nhất
const always = (b, ok, first) => { const a = b.moves({ verbose: true }); return a.sort((x, y) => (y.from === first) - (x.from === first)).every(r => ok(new Chess(r.after), r)); };
const still = (n, r, q) => loose(n, r.from === q.square ? r.to : q.square);   // quân q, đã chạy hay chưa, vẫn bị ăn lời
// Quân đường dài ở ô sq nhìn xuyên quân địch đứng trước thấy quân địch đứng sau: sau quý hơn là ghim, trước quý hơn là xiên
function through(c, sq) {
  const me = c.get(sq), bare = q => !c.attackers(q.square, q.color).length;
  for (const h of HUONG[me.type] || []) {
    const a = look(c, sq, h); if (!a || a.color === me.color || a.type === 'p') continue;
    const b = look(c, a.square, h); if (!b || b.color === me.color) continue;
    if (VAL[b.type] > VAL[a.type] && (VAL[b.type] > VAL[me.type] || bare(b))) return { k: 'pin', at: [a], sau: b };
    if (VAL[a.type] > VAL[b.type] && b.type !== 'p' && (VAL[a.type] > VAL[me.type] || bare(a)) && always(c, (n, r) => still(n, r, b) || a.type !== 'k' && still(n, r, a))) return { k: 'skewer', at: [a], sau: b };
  }
  return null;
}
const pieces = c => c.board().flat().filter(Boolean);
export const nho = s => /^(Tốt|Mã|Tượng|Xe|Hậu|Vua) /.test(s) ? s : s[0].toLowerCase() + s.slice(1);   // ghép vào giữa câu; tên quân thì vẫn viết hoa
const list = a => a.map(p => t(`${low(p.type)} ${p.square}`, `the ${low(p.type)} on ${p.square}`)).join(t(' và ', ' and '));

export function moveName(m) {
  if (m.isKingsideCastle()) return t('Nhập thành ngắn', 'Castles kingside');
  if (m.isQueensideCastle()) return t('Nhập thành dài', 'Castles queenside');
  return t(`${ten(m.piece)} ${m.from} ${m.captured ? 'ăn' : 'đến'} ${m.to}`, `${ten(m.piece)} on ${m.from} ${m.captured ? 'takes' : 'to'} ${m.to}`);
}

// Tên nước đi. Gợi ý thì nói "ô sáng" vì ô đó đang sáng trên bàn; kể lại nước đã đi thì gọi thẳng tên ô.
export const title = (m, tenO) => {
  if (m.isKingsideCastle() || m.isQueensideCastle()) return tenO ? t('Nhập thành', 'Castles') : t('Nhập thành', 'Castle now');
  const a = ten(m.piece), b = low(m.piece), o = tenO ? m.to : t('ô sáng', 'the lit square');
  if (m.promotion) return t(`Tốt thành ${ten(m.promotion)}`, `Pawn to ${low(m.promotion)}`);
  if (m.captured) return t(`${a} ăn ${ten(m.captured)}`, `${a} takes ${low(m.captured)}`);
  return t(m.piece === 'p' ? `Đẩy Tốt lên ${o}` : 'nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8') ? `${a} ra ${o}` : `${a} tới ${o}`, `${a} to ${o}`);
};

// Các ý của một nước đi, dạng dữ kiện: [{k: loại ý, ...}]. Lời nói do DAI (đủ ý, cho lúc phân tích), NGAN (vài chữ, cho người mới) và kinang.js (tên kĩ năng, bản chất) dựng lại.
// pv: dòng máy tính sẵn từ thế này, để nói được kế hoạch khi nước đi không có ý nào thấy ngay trên bàn. prev: nước đối thủ vừa đi, để biết đây có phải là ăn trả.
export function ideas(fen, mv, pv, prev) {
  const a = new Chess(fen), b = new Chess(fen), m = b.move(mv), me = m.color, foe = other(me), out = [], P = m.piece;
  if (b.isCheckmate()) return [{ k: 'mate' }];
  if (b.isDraw()) return [{ k: 'draw' }];
  const ply = (a.moveNumber() - 1) * 2 + (me === 'b' ? 1 : 0), hang = loose(b, m.to), castle = m.isKingsideCastle() || m.isQueensideCastle(), dong = me === 'w' ? +m.to[1] : 9 - m.to[1];   // dong: hàng tính từ phía mình
  const reply = pv?.[1] && new Chess(m.after).move(pv[1]), back = reply?.captured && reply.to === m.to;   // back: đối thủ sẽ ăn quân vừa đi tới
  if (castle) out.push({ k: 'castle' });
  if (m.promotion) out.push({ k: 'promo', p: m.promotion });
  if (m.captured) {
    const safe = !a.attackers(m.to, foe).length, x = m.captured;
    if (prev?.captured && prev.to === m.to) out.push({ k: 'back', p: x, mat: prev.captured });
    out.push({ k: safe ? 'free' : VAL[x] > VAL[P] ? 'up' : VAL[x] === VAL[P] || VAL[x] === 3 && VAL[P] === 3 ? 'trade' : 'take', p: x });
  }
  if (hang) {
    const lai = b.moves({ verbose: true }).filter(r => r.to === m.to), roi = lai.map(r => { const n = new Chess(r.after); return pieces(n).filter(q => q.color === foe && q.square !== m.to && VAL[q.type] > VAL[P] && loose(n, q.square) && !loose(b, q.square)).sort((x, y) => VAL[y.type] - VAL[x.type])[0]; });
    if (lai.length && roi.every(Boolean)) out.push({ k: 'lure', p: P, at: [roi[0]], by: lai[0].piece });
  }
  if (hang && back && !(VAL[m.captured] >= VAL[P])) { const c = new Chess(m.after), so = ledger(fen, mv, pv.slice(1)); for (const u of pv.slice(1)) c.move(u); if (c.isCheckmate() && c.turn() === foe) out.push({ k: 'sac', p: P }); else if (so.loi > 0 && so.duoc.length && VAL[P] > 1) out.push({ k: 'sac', p: P, so }); else if (so.loi < 0) out.push({ k: 'gambit', p: P }); }
  const hit = pieces(b).filter(p => p.color === foe && b.attackers(p.square, me).includes(m.to) &&
    (p.type === 'k' || VAL[p.type] > VAL[P] || !b.attackers(p.square, foe).length)), con = hit.filter(p => p.type !== 'k');
  if (hit.length > 1 && !hang && always(b, (n, r) => con.some(q => still(n, r, q)))) out.push({ k: 'fork', at: hit.sort((x, y) => VAL[y.type] - VAL[x.type]).slice(0, 2) });
  else if (b.isCheck()) out.push({ k: 'check' });
  else if (con.length && !hang) { const q = con.find(q => VAL[q.type] > 2 && always(b, (n, r) => still(n, r, q) && !(r.from === q.square && VAL[r.captured] > 2), q.square)); out.push(q ? { k: 'trap', at: [q] } : { k: 'hit', at: con }); }
  if (!castle) for (const h of HUONG.q) {   // quân vừa đi khỏi để lộ đường cho quân đường dài đứng sau lưng nó
    const s = look(b, m.from, h), q = look(b, m.from, [-h[0], -h[1]]); if (s?.color !== me || s.square === m.to || !HUONG[s.type]?.includes(h) || q?.color !== foe) continue;
    if (q.type === 'k' || VAL[q.type] > 2 && (VAL[q.type] > VAL[s.type] || !b.attackers(q.square, foe).length)) { out.push({ k: 'open', at: [q], tu: s }); break; }
  }
  if (m.captured) {   // quân vừa bị ăn đang giữ quân khác: ai ăn lại thì quân kia cũng mất
    const lai = b.moves({ verbose: true }).filter(r => r.to === m.to), q = lai.length && pieces(b).find(p => p.color === foe && VAL[p.type] > 2 && a.attackers(p.square, foe).includes(m.to) && !loose(a, p.square) && lai.every(r => r.from !== p.square && loose(new Chess(r.after), p.square)));
    if (q) out.push({ k: 'guard', at: [q], p: m.captured });
  }
  if (!hang) {
    const g = through(b, m.to), same = pieces(b).filter(p => p.color !== me && p.type !== 'p' && VAL[p.type] === VAL[P] && !hit.includes(p) && b.attackers(p.square, me).includes(m.to)), weak = me === 'w' ? 'f7' : 'f2', w = b.get(weak);
    if (g) out.push(g);
    else if (same.length && !m.captured) {   // mời đổi; nếu quân đó đang giữ thứ mình nhắm tới thì là ép quân giữ
      let giu = null; const e = same.find(p => giu = pieces(b).find(q => q.color === foe && q.type !== 'k' && b.attackers(q.square, foe).includes(p.square) && b.attackers(q.square, me).some(s => s !== m.to)));
      out.push(e ? { k: 'press', at: [e], giu } : { k: 'offer', at: same.slice(0, 1) });
    }
    if (P === 'n' && dong > 3 && dong < 7 && b.attackers(m.to, me).some(s => b.get(s).type === 'p') && !pieces(b).some(p => p.color === foe && p.type === 'p' && Math.abs(p.square.charCodeAt(0) - m.to.charCodeAt(0)) === 1 && (me === 'w' ? p.square[1] > m.to[1] : p.square[1] < m.to[1]))) out.push({ k: 'outpost' });
    if ('nbq'.includes(P) && /^[de][45]$/.test(m.to)) out.push({ k: 'mid', p: P });
    if (ply < 24 && 'nbq'.includes(P) && w?.type === 'p' && w.color === foe && b.attackers(weak, me).includes(m.to) && !a.attackers(weak, me).includes(m.from) && b.attackers(weak, foe).every(s => b.get(s).type === 'k')) out.push({ k: 'weak', o: weak });
  }
  if (a.isCheck()) out.push({ k: a.attackers(a.findPiece({ type: 'k', color: me })[0], foe).includes(m.to) || m.isEnPassant() ? 'kill' : P === 'k' ? 'run' : 'block', p: P });
  if (loose(a, m.from) && !hang && !m.captured && !a.isCheck()) out.push({ k: 'flee', p: P });
  const saved = pieces(a).filter(p => p.color === me && p.square !== m.from && VAL[p.type] >= 1 && loose(a, p.square) && b.get(p.square) && b.get(p.square).color === me && !loose(b, p.square));
  if (saved.length) out.push({ k: 'save', at: saved.slice(0, 2) });
  if (ply < 26 && 'nb'.includes(P) && m.from[1] === (me === 'w' ? '1' : '8')) out.push({ k: 'dev', p: P, giua: /[c-f][3-6]/.test(m.to) });
  if (P === 'b' && dong === 2 && 'bg'.includes(m.to[0]) && ply < 26) out.push({ k: 'corner' });
  if (P === 'p' && ply < 26) {
    if (/^[de][45]$/.test(m.to)) out.push({ k: 'centre' });
    else if (m.captured) ;
    else if (m.to[0] === 'c' && dong === 4) out.push({ k: 'flank' });
    else if (/[de]/.test(m.to[0]) && dong === 3) out.push({ k: 'support' });
    else if (m.to === (me === 'w' ? 'c3' : 'c6')) out.push({ k: 'base' });
    else if (/[bg]/.test(m.to[0]) && dong === 3 && b.get((m.to[0] === 'b' ? 'c' : 'f') + (me === 'w' ? 1 : 8))?.type === 'b') out.push({ k: 'nook' });
    else if (/[ah]/.test(m.to[0]) && dong === 3) out.push({ k: 'luft' });
  }
  if (P === 'p' && ply >= 26 && !m.promotion && !pieces(b).some(p => p.color === foe && p.type === 'p' && Math.abs(p.square.charCodeAt(0) - m.to.charCodeAt(0)) < 2 && (me === 'w' ? p.square[1] > m.to[1] : p.square[1] < m.to[1]))) out.push({ k: 'passed', con: 8 - dong });
  else if (P === 'p' && ply >= 40 && !m.captured) out.push({ k: 'push' });
  if (P === 'r' && dong === 7 && !hang) out.push({ k: 'seventh' });
  else if (P === 'r' && m.from[0] !== m.to[0] && !pieces(b).some(p => p.type === 'p' && p.square[0] === m.to[0])) out.push({ k: 'file', cot: m.to[0] });
  if (P === 'k' && pieces(b).filter(p => !'pk'.includes(p.type)).length < 5 && /[c-f][3-6]/.test(m.to)) out.push({ k: 'king' });
  if (!out.length && pv?.[2]) {   // nước sau ăn đúng quân đối thủ vừa đi tới thì đó là lời đáp, không phải kế hoạch
    const r = b.move(pv[1]), x = b.move(pv[2]); out.push(x.captured && x.to === r.to ? { k: 'ready', m: r, x } : { k: 'prep', m: x });
  }
  if (!out.length) out.push({ k: 'act' });
  return out;
}
const DAI = {
  mate: () => t('chiếu hết', 'checkmate'), draw: () => t('đưa ván cờ về hòa', 'steers the game to a draw'),
  castle: () => t('đưa Vua vào nơi an toàn và kéo Xe ra trung tâm', 'gets the king to safety and brings the rook to the centre'),
  promo: i => t(`phong cấp thành ${low(i.p)}`, `promotes to a ${low(i.p)}`),
  free: i => t(`ăn không ${low(i.p)}`, `wins a free ${low(i.p)}`), up: i => t(`ăn ${low(i.p)}, quân giá trị cao hơn`, `takes the ${low(i.p)}, a more valuable piece`),
  trade: i => t(`đổi ${low(i.p)}`, `trades off the ${low(i.p)}`), take: i => t(`ăn ${low(i.p)}`, `takes the ${low(i.p)}`),
  fork: i => t('bắt đôi ', 'forks ') + list(i.at), check: () => t('chiếu Vua, buộc đối thủ phải đỡ', 'gives check and forces a reply'), hit: i => t('tấn công ', 'attacks ') + list(i.at),
  back: i => t(`ăn lại ${low(i.p)} vừa mất quân`, `takes back`), gambit: i => t(`thí ${low(i.p)} để lấy thế`, `gives up the ${low(i.p)} for the attack`), sac: i => t(`thí ${low(i.p)} để lấy thứ lớn hơn`, `sacrifices the ${low(i.p)} for something bigger`), trap: i => t('nhốt ', 'traps ') + list(i.at),
  skewer: ({ at: [g], sau }) => t(`xiên ${low(g.type)}, lộ ${low(sau.type)} ${sau.square} phía sau`, `skewers the ${low(g.type)} to win the ${low(sau.type)} on ${sau.square}`), open: ({ at: [g], tu }) => t(`mở đường cho ${low(tu.type)} ${tu.square} đánh ${low(g.type)}`, `opens the line of the ${low(tu.type)} on ${tu.square} at the ${low(g.type)}`),
  guard: i => t('ăn mất quân đang giữ ', 'removes the guard of ') + list(i.at), lure: i => t('dụ quân đang giữ ', 'lures away the guard of ') + list(i.at), weak: i => t(`nhắm vào ${i.o}`, `aims at ${i.o}`), corner: () => t('chiếm đường chéo dài', 'takes the long diagonal'), outpost: () => t('chiếm tiền đồn', 'takes an outpost'),
  seventh: () => t('đưa Xe vào hàng 7', 'gets the rook to the seventh rank'), passed: () => t('đẩy tốt thông', 'pushes the passed pawn'), run: () => t('đưa Vua ra khỏi chiếu', 'steps out of check'), kill: () => t('ăn quân đang chiếu', 'takes the checking piece'), block: i => t(`dùng ${low(i.p)} che chiếu`, `blocks the check with the ${low(i.p)}`),
  pin: ({ at: [g], sau }) => t(`ghim ${low(g.type)} ${g.square} vào ${low(sau.type)}`, `pins the ${low(g.type)} on ${g.square} to the ${low(sau.type)}`),
  offer: i => t('mời đổi ', 'offers to trade for ') + list(i.at), press: i => t(`gây áp lực lên ${low(i.at[0].type)} ${i.at[0].square}, quân đang giữ ${low(i.giu.type)} ${i.giu.square}`, `puts pressure on ${list(i.at)}, which guards ${list([i.giu])}`), mid: i => t(`đưa ${low(i.p)} vào giữa bàn`, `brings the ${low(i.p)} to the middle of the board`),
  flee: i => t(`đưa ${low(i.p)} ra khỏi chỗ bị đe dọa`, `moves the ${low(i.p)} out of danger`), save: i => t('bảo vệ ', 'protects ') + list(i.at),
  dev: i => t(`phát triển ${low(i.p)}`, `develops the ${low(i.p)}`) + (i.giua ? t(' về hướng trung tâm', ' towards the centre') : ''),
  centre: () => t('chiếm trung tâm', 'takes the centre'), flank: () => t('đánh vào trung tâm từ cánh', 'hits the centre from the side'),
  support: () => t('củng cố trung tâm và mở đường cho Tượng', 'supports the centre and frees a bishop'), base: () => t('đỡ sẵn ô trung tâm', 'backs up the centre'), nook: () => t('dọn chỗ cho Tượng ra đường chéo dài', 'makes room for the bishop on the long diagonal'),
  luft: () => t('ngăn quân đối phương vào ô bên cạnh và tạo ô thoát cho Vua', 'keeps enemy pieces out and gives the king some air'),
  push: () => t('đẩy tốt gần hơn tới ô phong cấp', 'pushes the pawn closer to promotion'), file: i => t(`chiếm cột ${i.cot} mở`, `takes the open ${i.cot}-file`),
  king: () => t('đưa Vua tham chiến ở tàn cuộc', 'brings the king into the endgame'),
  ready: i => t(`sẵn sàng đáp nước ${moveName(i.m)}`, `is ready to meet ${i.m.san}`), prep: i => t(`chuẩn bị cho nước ${moveName(i.m)}`, `prepares ${i.m.san} next`),
  act: () => t('đưa quân đến vị trí hoạt động hơn', 'puts the piece on a more active square')
};
export const reasons = (fen, mv, pv) => ideas(fen, mv, pv).slice(0, 3).map(i => DAI[i.k](i));

/* ---------- Lời ngắn cho người mới ---------- */
const quy = a => [...a].sort((x, y) => VAL[y.type] - VAL[x.type])[0], tenGon = a => ten(quy(a).type);   // có nhiều quân thì chỉ nhắc quân quý nhất
// Mỗi ý vài chữ. true: cụm động từ, ghép được kiểu "Vừa ra quân, vừa dọa ăn Tốt"
const NGAN = {
  lure: i => [t(`dụ quân giữ ${ten(i.at[0].type)} đi chỗ khác`, `lures away the guard of the ${low(i.at[0].type)}`), true], sac: () => [t('thí quân để lời hơn', 'gives up a piece to win more'), true], gambit: () => [t('thí quân lấy thế đánh', 'gives a piece for the attack'), true], trap: i => [t(`nhốt được ${tenGon(i.at)}`, `traps the ${low(quy(i.at).type)}`), true], skewer: i => [t(`xiên ${ten(i.at[0].type)}, lộ ${ten(i.sau.type)}`, `skewers the ${low(i.at[0].type)}`), true],
  open: i => [t(`mở đường cho ${ten(i.tu.type)}`, `opens the way for the ${low(i.tu.type)}`), true], guard: () => [t('ăn mất quân giữ nhà', 'removes a defender'), true], back: () => [t('lấy lại quân vừa mất', 'takes the piece back')],
  dev: () => [t('ra quân', 'gets a piece out'), true], centre: () => [t('chiếm giữa bàn', 'takes the centre'), true], castle: () => [t('Vua vào góc an toàn', 'the king gets safe')],
  promo: i => [t(`Tốt thành ${ten(i.p)}`, `the pawn becomes a ${low(i.p)}`)], free: () => [t('không ai ăn lại được', 'nobody can take back')], up: i => [t(`lấy ${ten(i.p)} là lời to`, `a ${low(i.p)} is worth more`)],
  fork: () => [t('dọa hai quân một lúc', 'attacks two pieces at once'), true], check: () => [t('chiếu Vua', 'gives check'), true], hit: i => [t(`dọa ăn ${tenGon(i.at)}`, `threatens the ${low(quy(i.at).type)}`), true],
  pin: i => [t(`ghim chặt ${ten(i.at[0].type)}`, `pins the ${low(i.at[0].type)}`), true], kill: () => [t('ăn luôn quân đang chiếu', 'takes the checking piece'), true], block: () => [t('che cho Vua', 'blocks the check'), true], flee: () => [t('thoát chỗ bị dọa', 'escapes danger'), true], save: i => [t(`giữ được ${tenGon(i.at)}`, `guards the ${low(quy(i.at).type)}`), true],
  weak: i => [t(`nhắm ô ${i.o} sát Vua`, `aims at ${i.o} by the king`), true], outpost: () => [t('đứng vững trong đất địch', 'gets a strong outpost'), true], mid: () => [t('đứng giữa bàn', 'stands in the centre'), true], corner: () => [t('canh đường chéo dài', 'guards the long diagonal'), true],
  support: () => [t('mở đường cho Tượng', 'opens the way for a bishop'), true], base: () => [t('đỡ sẵn ô giữa bàn', 'backs up the centre'), true], nook: () => [t('dọn góc cho Tượng', 'makes room for a bishop'), true], flank: () => [t('đánh vào giữa bàn', 'hits the centre'), true],
  seventh: () => [t('Xe vào tận hàng 7', 'the rook reaches the seventh')], file: () => [t('Xe ra cột trống', 'the rook gets an open file')], luft: () => [t('chừa lối thoát cho Vua', 'gives the king some air'), true], passed: () => [t('Tốt này hết bị cản', 'nothing stops this pawn')], push: () => [t('Tốt sắp thành Hậu', 'the pawn nears its queen')],
  king: () => [t('Vua ra trận', 'the king joins in')], trade: () => [t('đổi ngang quân', 'an even trade'), true], press: i => [t(`ép ${ten(i.at[0].type)} đang giữ ${ten(i.giu.type)}`, `puts pressure on a defender`), true], offer: i => [t(`rủ đổi ${ten(i.at[0].type)}`, `offers a trade`), true],
  take: () => [t('được thêm một quân', 'wins a piece')], ready: () => [t('sẵn sàng đáp trả', 'ready to hit back'), true], prep: () => [t('dọn đường cho nước sau', 'sets up the next move'), true], run: () => [t('hết bị chiếu', 'gets out of check')],
  draw: () => [t('ván cờ sẽ hòa', 'this makes a draw')], act: () => [t('quân đứng chỗ tốt hơn', 'a better square')], mate: () => [t('thắng ván này', 'you win the game')]
}, THU_TU = Object.keys(NGAN);
export function short(list, n = 2) {
  const a = list.slice().sort((x, y) => THU_TU.indexOf(x.k) - THU_TU.indexOf(y.k)).slice(0, n).map(i => NGAN[i.k](i));
  if (a.length === 2) return a[0][1] && a[1][1] ? t(`Vừa ${a[0][0]}, vừa ${a[1][0]}`, cap(`${a[0][0]} and ${a[1][0]}`)) : cap(a.map(x => x[0]).join(', '));
  return cap(a[0][0]);
}
// Quân của phe c đang có thể bị ăn lời
export const danger = (ch, c) => pieces(ch).filter(p => p.color === c && loose(ch, p.square));
// Sổ được mất: đi mv rồi hai bên theo pv, tới khi thôi ăn nhau thì mỗi bên đã lấy của nhau những quân gì.
// Đổi ngang thì gạch bớt từng cặp cùng giá (doi: số cặp đã gạch), chỉ còn lại phần lời lỗ thật.
// xong: đã thật sự thôi ăn nhau, không phải vì hết dòng máy tính. it: ít nhất phải đếm hết chừng này nước rồi mới được dừng; no: quân vừa mất ngay trước đó, nước mv là nước ăn trả
export function ledger(fen, mv, pv = [], it = 0, no = []) {
  const c = new Chess(fen), so = { duoc: [], mat: [...no] }, me = c.turn(); let yen = 0, n = 0;
  for (const u of [mv, ...pv.slice(0, 7)]) { const m = c.move(u); if (m.captured) { (m.color === me ? so.duoc : so.mat).push(m.captured); yen = 0; } else if (n && ++yen > 1 && n >= it) { so.xong = true; break; } n++; }
  so.loi = so.duoc.reduce((s, k) => s + VAL[k], 0) - so.mat.reduce((s, k) => s + VAL[k], 0); so.doi = 0;
  so.duoc = so.duoc.filter(k => { const i = so.mat.findIndex(x => VAL[x] === VAL[k]); if (i < 0) return true; so.mat.splice(i, 1); so.doi++; return false; }); return so;
}
export { VAL, pieces, loose, always, still };

// Điểm quy về phe Trắng
export const toWhite = (l, turn) => { const s = turn === 'w' ? 1 : -1; return l.mate !== undefined ? { mate: l.mate * s } : { cp: l.cp * s }; };
const num = s => s.end !== undefined ? s.end * 1e4 : s.mate !== undefined ? (s.mate > 0 ? 1e4 : -1e4) : s.cp;
export const winPct = s => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, num(s))))) - 1);
export const accuracy = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

// Trả {cls, loss: phần trăm cơ hội thắng đã mất, roi: điểm đã đánh rơi, tính bằng phần trăm Tốt, d}
// before/after: điểm (theo Trắng) của nước tốt nhất và của nước đã đi; best: dòng tốt nhất; reply: dòng tốt nhất của đối thủ sau nước đã đi.
// rp: đối thủ sẽ đáp ra sao, chỉ giữ khi nước đi có vấn đề, để tính sổ được mất.
// Chỉ lưu dữ kiện; lời nói do verdict() dựng lại lúc hiện, nên đổi ngôn ngữ giữa ván vẫn đúng.
export function judge({ fen, mv, before, after, best, reply, inBook }) {
  const c = new Chess(fen), m = c.move(mv), s = m.color === 'w' ? 1 : -1, same = best && best.pv[0] === m.lan;
  const loss = same || c.isCheckmate() ? 0 : Math.max(0, (winPct(before) - winPct(after)) * s);
  const cls = inBook && loss < 10 ? 'book' : same || loss < 1 ? 'best' : loss < 5 ? 'good' : loss < 10 ? 'inacc' : loss < 20 ? 'mistake' : 'blunder';
  const cp = x => Math.max(-800, Math.min(800, num(x))) * s;   // đang thắng hay thua đậm thì phần trăm gần như đứng yên, nên giữ thêm điểm đã đánh rơi
  return { cls, loss, roi: same ? 0 : cp(before) - cp(after), d: { fen, mv: m.lan, re: reply?.pv[0], rp: loss < 5 ? undefined : reply?.pv.slice(0, 7), be: best?.pv[0], ma: after.mate, mb: before.mate } };
}
