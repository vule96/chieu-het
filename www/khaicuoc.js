// Cây khai cuộc: ván đang chơi là khai cuộc gì, phong cách ra sao, và đối thủ đáp nước nào thì thành khai cuộc nào.
// So theo thế cờ chứ không theo thứ tự nước, nên đi vòng tới cùng một thế vẫn nhận ra. Kiểm thử: node kiem-thu/ki-nang.mjs
import { Chess } from './chess.js';
import { OPENINGS } from './data.js';
import { t } from './lang.js';

const PC = { nhanh: ['đánh nhanh', 'attacking'], chac: ['chắc chắn', 'solid'], cong: ['đối công', 'sharp'], phan: ['thủ rồi phản đòn', 'counter-attacking'], siet: ['siết từ từ', 'slow squeeze'], bay: ['gài bẫy', 'tricky'] };
// [các nước, tên Việt, tên Anh, phong cách, bản chất Việt, bản chất Anh]. Nước đáp nào hay gặp hơn thì đứng trước.
export const CAY = [
  ['e4', 'Khai cuộc Tốt Vua', 'King’s Pawn Opening', 'nhanh', 'Mở đường cho Hậu và Tượng ngay nước đầu nên ván nóng sớm.', 'Opens lines for queen and bishop at once, so the game heats up early.'],
  ['e4 e5', 'Ván mở', 'Open Game', 'nhanh', 'Hai bên ngang nhau ở giữa, quân ra nhanh, nhiều đòn đánh.', 'Equal shares of the centre, fast development, lots of tactics.'],
  ['e4 e5 Nf3 Nc6 Bc4', 'Khai cuộc Ý', 'Italian Game', 'nhanh', 'Mã và Tượng cùng nhắm f7, ô chỉ có mỗi Vua giữ.', 'Knight and bishop aim at f7, a square only the king guards.'],
  ['e4 e5 Nf3 Nc6 Bc4 Nf6', 'Phòng thủ Hai Mã', 'Two Knights Defense', 'cong', 'Đen để ngỏ f7 một chút, đổi lại được đánh vào e4.', 'Black leaves f7 a little loose to hit back at e4.'],
  ['e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'Gambit Evans', 'Evans Gambit', 'nhanh', 'Thí Tốt b để dựng giữa bàn thật nhanh.', 'Gives the b-pawn to build a centre at speed.'],
  ['e4 e5 Nf3 Nc6 Bb5', 'Khai cuộc Tây Ban Nha', 'Ruy Lopez', 'siet', 'Tượng ép con Mã đang giữ Tốt e5, rồi siết dần.', 'The bishop leans on the knight that guards e5, then squeezes.'],
  ['e4 e5 Nf3 Nc6 Bb5 Nf6', 'Phòng thủ Berlin', 'Berlin Defense', 'chac', 'Đen chịu đổi bớt quân sớm, rất khó bị phá.', 'Black accepts early trades and is very hard to break.'],
  ['e4 e5 Nf3 Nc6 d4', 'Khai cuộc Scotland', 'Scotch Game', 'nhanh', 'Phá giữa bàn ngay để quân có đường chạy.', 'Breaks the centre open at once so the pieces can run.'],
  ['e4 e5 Nf3 Nc6 Nc3 Nf6', 'Khai cuộc Bốn Mã', 'Four Knights Game', 'chac', 'Bốn Mã ra hết, hai bên đối xứng, ít rủi ro.', 'All four knights are out, symmetrical and low risk.'],
  ['e4 e5 Nf3 Nf6', 'Phòng thủ Petrov', 'Petrov Defense', 'chac', 'Không đỡ Tốt mà đánh trả Tốt, ván thường cân.', 'Hits back at a pawn instead of guarding one, usually level.'],
  ['e4 e5 Nf3 d6', 'Phòng thủ Philidor', 'Philidor Defense', 'chac', 'Đỡ Tốt bằng Tốt: vững, nhưng quân hơi chật.', 'A pawn guards a pawn: firm, though a bit cramped.'],
  ['e4 e5 Nc3', 'Khai cuộc Vienna', 'Vienna Game', 'nhanh', 'Ra Mã trước, để dành Tốt f cho đòn đánh Vua.', 'Knight first, keeping the f-pawn ready for a king attack.'],
  ['e4 e5 Bc4', 'Khai cuộc Tượng', 'Bishop’s Opening', 'nhanh', 'Nhắm f7 ngay từ nước hai.', 'Aims at f7 from move two.'],
  ['e4 e5 f4', 'Gambit Vua', 'King’s Gambit', 'nhanh', 'Thí Tốt để mở đường đánh thẳng vào Vua.', 'Gives a pawn to open the road to the king.'],
  ['e4 e5 d4', 'Khai cuộc Trung tâm', 'Centre Game', 'nhanh', 'Đổi Tốt giữa sớm, nhưng Hậu ra hơi vội.', 'Swaps centre pawns early, though the queen comes out too soon.'],
  ['e4 e5 Qh5', 'Hậu ra sớm', 'Early Queen Attack', 'bay', 'Dọa chiếu hết trong bốn nước. Đỡ được thì Hậu bị đuổi chạy vòng.', 'Threatens mate in four. Once stopped, the queen gets chased around.'],
  ['e4 c5', 'Phòng thủ Sicilian', 'Sicilian Defense', 'cong', 'Lấy Tốt cánh đổi Tốt giữa, hai bên đánh hai phía.', 'Trades a side pawn for a centre pawn, both sides attack.'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'Sicilian Najdorf', 'Sicilian Najdorf', 'cong', 'Giữ ô b5 trước, rồi chọn cách đánh sau.', 'Covers b5 first and picks a plan later.'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'Sicilian Rồng', 'Sicilian Dragon', 'cong', 'Tượng nằm góc, phun lửa dọc đường chéo dài.', 'The corner bishop breathes fire down the long diagonal.'],
  ['e4 c5 Nc3', 'Sicilian kín', 'Closed Sicilian', 'siet', 'Không vội mở giữa bàn, dồn quân sang cánh Vua.', 'Keeps the centre shut and builds up on the king’s side.'],
  ['e4 c5 c3', 'Sicilian Alapin', 'Alapin Sicilian', 'chac', 'Chuẩn bị d4 để có trọn giữa bàn.', 'Prepares d4 to own the whole centre.'],
  ['e4 e6', 'Phòng thủ Pháp', 'French Defense', 'phan', 'Dựng tường Tốt trước, rồi đánh trả vào giữa.', 'Builds a pawn wall first, then strikes at the centre.'],
  ['e4 e6 d4 d5 e5', 'Phòng thủ Pháp, thế khóa', 'French, Advance', 'siet', 'Trắng khóa giữa bàn và lấn đất, Đen đục chân tường.', 'White locks the centre and gains space, Black chips at its base.'],
  ['e4 c6', 'Phòng thủ Caro-Kann', 'Caro-Kann Defense', 'chac', 'Đẩy d5 có Tốt đỡ sẵn, ít sơ hở.', 'Pushes d5 with a pawn already behind it, few weak spots.'],
  ['e4 d5', 'Phòng thủ Scandinavia', 'Scandinavian Defense', 'phan', 'Đánh thẳng vào Tốt e4 ngay nước đầu.', 'Hits the e4 pawn on move one.'],
  ['e4 Nf6', 'Phòng thủ Alekhine', 'Alekhine’s Defense', 'phan', 'Dụ Tốt Trắng lên cao rồi quay lại đánh.', 'Lures White’s pawns forward, then attacks them.'],
  ['e4 d6', 'Phòng thủ Pirc', 'Pirc Defense', 'phan', 'Nhường giữa bàn trước, đánh trả sau.', 'Gives up the centre first and hits back later.'],
  ['e4 g6', 'Phòng thủ Hiện đại', 'Modern Defense', 'phan', 'Tượng nằm góc nhìn xa, chờ Trắng lấn rồi phá.', 'The corner bishop waits for White to overreach.'],
  ['e4 b6', 'Phòng thủ Owen', 'Owen’s Defense', 'phan', 'Tượng góc nhắm Tốt e4 từ xa.', 'The corner bishop eyes the e4 pawn from afar.'],
  ['e4 Nc6', 'Phòng thủ Nimzowitsch', 'Nimzowitsch Defense', 'phan', 'Ra Mã trước, chưa vội giành giữa bàn.', 'Knight first, no hurry for the centre.'],
  ['d4', 'Khai cuộc Tốt Hậu', 'Queen’s Pawn Opening', 'siet', 'Tốt d4 có Hậu đỡ sẵn nên ván chậm và chắc hơn.', 'The queen already guards d4, so the game is slower and firmer.'],
  ['d4 d5', 'Ván kín', 'Closed Game', 'chac', 'Giữa bàn bị khóa, hai bên bày quân xong mới đánh.', 'The centre is locked, both sides set up before fighting.'],
  ['d4 d5 c4', 'Gambit Hậu', 'Queen’s Gambit', 'siet', 'Mời ăn Tốt c4 để giành giữa bàn. Trắng gần như luôn lấy lại được.', 'Offers c4 to win the centre. White nearly always gets it back.'],
  ['d4 d5 c4 e6', 'Gambit Hậu, từ chối', 'Queen’s Gambit Declined', 'chac', 'Đen giữ chặt d5, đổi lại Tượng c8 bị bó một lúc.', 'Black holds d5 firmly, with the c8 bishop shut in for a while.'],
  ['d4 d5 c4 c6', 'Phòng thủ Slav', 'Slav Defense', 'chac', 'Đỡ d5 mà vẫn để ngỏ đường cho Tượng c8.', 'Guards d5 and keeps the c8 bishop free.'],
  ['d4 d5 c4 dxc4', 'Gambit Hậu, nhận Tốt', 'Queen’s Gambit Accepted', 'phan', 'Đen ăn Tốt để được ra quân thoải mái.', 'Black takes the pawn for easy development.'],
  ['d4 d5 Bf4', 'Hệ thống London', 'London System', 'chac', 'Ván nào cũng bày quân gần giống nhau, khó đi sai.', 'The same setup nearly every game, hard to go wrong.'],
  ['d4 d5 Nf3 Nf6 Bf4', 'Hệ thống London', 'London System', 'chac', 'Ván nào cũng bày quân gần giống nhau, khó đi sai.', 'The same setup nearly every game, hard to go wrong.'],
  ['d4 Nf6 Bf4', 'Hệ thống London', 'London System', 'chac', 'Ván nào cũng bày quân gần giống nhau, khó đi sai.', 'The same setup nearly every game, hard to go wrong.'],
  ['d4 d5 Nf3 Nf6 e3', 'Hệ thống Colle', 'Colle System', 'chac', 'Bày quân sau hàng Tốt, chờ lúc đẩy e4.', 'Sets up behind the pawns and waits to push e4.'],
  ['d4 d5 e4', 'Gambit Blackmar', 'Blackmar Gambit', 'nhanh', 'Thí Tốt để quân ra ào ạt.', 'Gives a pawn to rush the pieces out.'],
  ['d4 Nf6', 'Hệ Ấn Độ', 'Indian Defense', 'phan', 'Chưa vội đẩy Tốt, cho Mã giữ ô e4 trước.', 'No rush with pawns, the knight covers e4 first.'],
  ['d4 Nf6 c4 g6', 'Phòng thủ Ấn Độ Vua', 'King’s Indian Defense', 'phan', 'Để Trắng lấn giữa bàn, rồi dồn quân đánh Vua.', 'Lets White take the centre, then storms the king.'],
  ['d4 Nf6 c4 g6 Nc3 d5', 'Phòng thủ Grünfeld', 'Grünfeld Defense', 'phan', 'Cho Trắng dựng giữa bàn rồi bắn phá nó.', 'Lets White build a centre, then shoots at it.'],
  ['d4 Nf6 c4 e6 Nc3 Bb4', 'Phòng thủ Nimzo-Ấn Độ', 'Nimzo-Indian Defense', 'phan', 'Tượng ghim Mã để Trắng khó đẩy e4.', 'The bishop pins the knight so e4 is hard to play.'],
  ['d4 Nf6 c4 e6 Nf3 b6', 'Phòng thủ Ấn Độ Hậu', 'Queen’s Indian Defense', 'chac', 'Tượng góc canh ô e4 từ xa.', 'The corner bishop watches e4 from afar.'],
  ['d4 Nf6 c4 e6 g3', 'Khai cuộc Catalan', 'Catalan Opening', 'siet', 'Tượng góc ép dài xuống cánh Hậu của Đen.', 'The corner bishop leans on Black’s queen’s side.'],
  ['d4 Nf6 c4 c5', 'Phòng thủ Benoni', 'Benoni Defense', 'cong', 'Mỗi bên mạnh một cánh, ai nhanh thì thắng.', 'Each side is strong on one wing, the faster one wins.'],
  ['d4 Nf6 Bg5', 'Tấn công Trompowsky', 'Trompowsky Attack', 'cong', 'Tượng ra sớm, muốn làm hỏng hàng Tốt của Đen.', 'An early bishop that wants to spoil Black’s pawns.'],
  ['d4 f5', 'Phòng thủ Hà Lan', 'Dutch Defense', 'cong', 'Giành ô e4 bằng Tốt f, nhưng cánh Vua hơi hở.', 'Fights for e4 with the f-pawn, leaving the king a bit open.'],
  ['d4 g6', 'Phòng thủ Hiện đại', 'Modern Defense', 'phan', 'Tượng nằm góc nhìn xa, chờ Trắng lấn rồi phá.', 'The corner bishop waits for White to overreach.'],
  ['d4 e5', 'Gambit Englund', 'Englund Gambit', 'bay', 'Đen thí Tốt để gài bẫy. Bình tĩnh thì Trắng lời.', 'Black gives a pawn to set traps. Stay calm and White is better.'],
  ['Nf3', 'Khai cuộc Réti', 'Réti Opening', 'siet', 'Ra Mã trước, chưa để lộ ý định.', 'Knight first, keeping the plan hidden.'],
  ['c4', 'Khai cuộc Anh', 'English Opening', 'siet', 'Giữ ô d5 từ bên cánh, lấn từ từ.', 'Controls d5 from the side and gains ground slowly.'],
  ['f4', 'Khai cuộc Bird', 'Bird’s Opening', 'cong', 'Giữ ô e5 bằng Tốt f, Vua hơi hở.', 'Controls e5 with the f-pawn, the king is a bit open.'],
  ['b3', 'Khai cuộc Larsen', 'Larsen’s Opening', 'phan', 'Tượng góc nhìn xuyên giữa bàn.', 'The corner bishop looks right through the centre.'],
  ['g3', 'Khai cuộc Benko', 'Benko’s Opening', 'phan', 'Tượng góc trước, giành giữa bàn sau.', 'Corner bishop first, the centre later.'],
  ['Nc3', 'Khai cuộc Van Geet', 'Van Geet Opening', 'cong', 'Mã ra trước, dễ chuyển sang nhiều kiểu khác.', 'An early knight that can turn into many setups.'],
  ['b4', 'Khai cuộc Sokolsky', 'Sokolsky Opening', 'bay', 'Lấn cánh Hậu ngay, lạ mắt nhưng không mạnh.', 'Grabs space on the queen’s side, odd but not strong.'],
  ['g4', 'Khai cuộc Grob', 'Grob’s Attack', 'bay', 'Tự làm hở cánh Vua, chỉ hợp để đánh vui.', 'Opens White’s own king’s side, only good for fun.']
];

const khoa = fen => fen.split(' ').slice(0, 4).join(' ');
// Nút: {ten: mục trong CAY, con: nước đáp -> {m, k: khóa thế sau}}. Lời: khóa thế + nước -> chỗ có câu giải thích trong bài học.
let NUT = null, LOI = null;
function dung() {
  NUT = new Map(); LOI = new Map(); const nut = k => NUT.get(k) || NUT.set(k, { con: new Map() }).get(k);
  for (const e of CAY) { const c = new Chess(); let n = nut(khoa(c.fen())); for (const s of e[0].split(' ')) { const m = c.move(s), k = khoa(m.after); if (!n.con.has(m.lan)) n.con.set(m.lan, { m, k }); n = nut(k); } n.ten ||= e; }
  OPENINGS.forEach((o, i) => o.lines.forEach((l, j) => {
    if (l.trap) return; const c = new Chess(), goc = o.lines[0].moves.slice(0, l.from || 0); for (const s of goc) c.move(s.split('|')[0]);
    l.moves.forEach((s, x) => { const k = khoa(c.fen()), m = c.move(s.split('|')[0]), q = k + m.lan, cu = LOI.get(q); if (!cu || s.length > cu.dai) LOI.set(q, { o: i, l: j, x, dai: s.length }); });
  }));
}
const nut = fen => { if (!NUT) dung(); return NUT.get(khoa(fen)); };
const the = e => ({ ten: t(e[1].replace(/^Khai cuộc /, 'Ván '), e[2]), pc: t(...PC[e[3]]), la: t(e[4], e[5]) });

// Khai cuộc sâu nhất đã nhận ra trên đường đi qua các thế fens: {ten, pc, la} hoặc null
export function tenVan(fens) { let r = null; for (const f of fens) r = nut(f)?.ten || r; return r && the(r); }
// Từ thế này, đối thủ đáp nước nào thì thành khai cuộc nào: [{m, ten, pc}]. Nước chưa có tên riêng thì ghi tên các khai cuộc gần nhất phía sau nó.
export function nhanh(fen, n = 3) {
  const gan = (k, r = []) => { const u = NUT.get(k); if (u.ten) r.push(u.ten); else for (const c of u.con.values()) gan(c.k, r); return r; };
  return [...(nut(fen)?.con.values() || [])].map(({ m, k }) => { const a = [...new Map(gan(k).map(e => [e[1], e])).values()]; return { m, ten: a.slice(0, 2).map((e, i) => i ? the(e).ten.replace(/^Ván /, '') : the(e).ten).join(', '), pc: a.length > 1 && a[0][3] !== a[1][3] ? '' : the(a[0]).pc }; }).slice(0, n);
}
// Câu giải thích riêng cho nước này ở thế này, nếu nó nằm trong bài học
export function loiSach(fen, lan) { nut(fen); const p = LOI.get(khoa(fen) + lan); if (!p) return null; const s = OPENINGS[p.o].lines[p.l].moves[p.x]; return s.slice(s.indexOf('|') + 1); }
