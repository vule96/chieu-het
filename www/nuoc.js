// Danh sách nước đi của một ván. Mỗi nước là chuỗi kiểu "e2e4", "e7e8q". Có hai loại đuôi cho luật riêng của game:
//   "~"        ăn hụt khi đấu tay đôi: quân ăn thua trận nên biến mất, quân bị ăn đứng yên, lượt vẫn sang đối thủ
//   "+Nb1+nb8" viện binh ở Leo tháp: đi xong nước này thì mỗi bên có thêm một quân, chữ hoa là Trắng
import { Chess } from './chess.js';
export const HUT = '~', hut = m => m.includes(HUT), goc = m => m.split(/[~+]/)[0], vien = m => m.split('+').slice(1).map(x => ({ type: x[0].toLowerCase(), color: x[0] === x[0].toUpperCase() ? 'w' : 'b', square: x.slice(1) }));
const other = c => c === 'w' ? 'b' : 'w', CORNER = { a1: ['w', 'q'], h1: ['w', 'k'], a8: ['b', 'q'], h8: ['b', 'k'] };

// Thế cờ sau khi quân ở ô from ăn hụt; null nếu mất quân đó thì Vua mình bị chiếu (trường hợp này không được phép đấu)
export function missFen(fen, from) {
  const c = new Chess(fen), p = c.get(from), me = p.color, f = fen.split(' '), right = CORNER[from];
  if (right && right[0] === me && p.type === 'r') f[2] = f[2].replace(me === 'w' ? right[1].toUpperCase() : right[1], '') || '-';
  c.remove(from); f[0] = c.fen().split(' ')[0]; f[1] = other(me); f[3] = '-'; f[4] = '0'; if (me === 'b') f[5] = String(+f[5] + 1);
  try { const n = new Chess(f.join(' ')), k = n.findPiece({ type: 'k', color: me })[0]; return n.isAttacked(k, other(me)) ? null : n.fen(); } catch { return null; }
}
// Nước này có phải phân thắng bại bằng trận đấu không: Vua không đấu, đang bị chiếu thì ăn thẳng
export const duels = (fen, m) => !!m.captured && m.piece !== 'k' && !new Chess(fen).isCheck() && !!missFen(fen, m.from);

// Đi một nước trên c, trả về nước đi; ăn hụt thì vẫn trả nước định đi, kèm miss: true
export function step(c, mv) {
  const fen = c.fen(), m = c.move(goc(mv)); if (hut(mv)) { c.load(missFen(fen, m.from)); m.miss = true; }
  if (mv.includes('+')) { const v = vien(mv); for (const p of v) c.put({ type: p.type, color: p.color }, p.square); c.load(c.fen()); m.vien = v; }
  return m;
}
export function chessAt(start, moves, n = moves.length) { const c = new Chess(start); for (let i = 0; i < n; i++) step(c, moves[i]); return c; }
// Vị trí gửi cho máy cờ: máy không hiểu hai loại đuôi trên nên lấy thế ngay sau nước có đuôi cuối cùng làm gốc
export function position(start, moves) {
  let i = moves.length; while (i && goc(moves[i - 1]) === moves[i - 1]) i--;
  const rest = moves.slice(i); return 'fen ' + (i ? chessAt(start, moves, i).fen() : start) + (rest.length ? ' moves ' + rest.join(' ') : '');
}
