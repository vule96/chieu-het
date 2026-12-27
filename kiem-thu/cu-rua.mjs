// Soát cách chỉ bài cho người mới: ba việc A B C, câu gợi ý ngắn, lời chấm "đúng hay chưa". Chạy: node kiem-thu/cu-rua.mjs
import assert from 'node:assert/strict';
import { Chess } from '../www/chess.js';
import { plan, hint, rank, verdict, story } from '../www/coach.js';
import { judge, ledger } from '../www/explain.js';
const START = new Chess().fen(), di = s => { const c = new Chess(); s.split(' ').filter(Boolean).forEach(m => c.move(m)); return c; };
const viec = p => p.rows.map(r => r.state).join(' '), hinh = (p, k) => p.rows.find(r => r.k === k).icons.map(i => i.t + (i.on ? '+' : '-')).join(' ');
const p = (s, me = 'w') => plan(di(s), me, START);

// Mở đầu
assert.equal(p('').id, 'mo'); assert.equal(viec(p('')), 'cho cho cho');
assert.equal(viec(p('e4 e5')), 'xong cho cho'); assert.equal(hinh(p('e4 e5 Nf3 Nc6'), 'B'), 'n- n+ b- b-');
assert.equal(viec(p('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6')), 'xong cho xong');
assert.equal(viec(p('e4 e5 Nf3 Nc6', 'b')), 'xong cho cho'); assert.equal(hinh(p('e4 e5 Nf3 Nc6', 'b'), 'B'), 'n+ n- b- b-');
assert.equal(p('e4 e5 Ke2 Nc6').rows[2].text, 'Giấu Vua vào góc');                       // Vua đã đi thì không nhắc nhập thành nữa
assert.equal(viec(p('e4 d5 exd5 Qxd5')), 'xong cho cho');                                // tốt giữa bàn bị đổi mất vẫn tính là đã làm
// Hết việc mở đầu thì chuyển sang nhìn ba chỗ
const xong = di('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 Nc3 O-O Be3 a6'); assert.equal(plan(xong, 'w', START).id, 'giua');
// Bị chiếu: chạy, che, ăn quân chiếu
assert.notEqual(plan(new Chess('4k3/8/8/8/4r3/8/3PNP2/4K3 w - - 0 1'), 'w').id, 'chieu');   // Mã đang che, chưa bị chiếu
assert.equal(viec(plan(new Chess('4k3/8/8/8/4r3/8/3P1P2/2B1K3 w - - 0 1'), 'w')), 'duoc khong khong');
assert.equal(viec(plan(new Chess('4k3/8/8/8/4r3/3B4/3P1P2/4K1N1 w - - 0 1'), 'w')), 'duoc duoc duoc');
// Giữa ván: quân bị dọa, quân ăn được
const TU_DO = 'r1bqkb1r/pppp1ppp/2n5/4N3/4n3/2N5/PPPP1PPP/R1BQKB1R w KQkq - 0 1', giua = plan(new Chess(TU_DO), 'w', TU_DO);   // ván không bắt đầu từ thế chuẩn thì không có ba việc mở đầu
 assert.equal(giua.id, 'giua'); assert.deepEqual(giua.rows[0].at, ['e5']); assert.ok(giua.rows[1].at.includes('e4'));
// Cuối ván
const cuoi = plan(new Chess('8/8/4k3/8/3K4/4P3/8/8 w - - 0 60'), 'w'); assert.equal(cuoi.id, 'cuoi'); assert.equal(viec(cuoi), 'xong cho cho');

// Gợi ý
const h = hint(di('e4 e5').fen(), ['g1f3', 'b8c6', 'f1c4'], p('e4 e5')); assert.equal(h.title, 'Mã ra ô sáng'); assert.equal(h.why, 'Vừa ra quân, vừa dọa ăn Tốt'); assert.deepEqual(h.hit, ['e5']); assert.equal(h.job, 'B');
const nt = hint(di('e4 e5 Nf3 Nc6 Bc4 Bc5').fen(), ['e1g1'], p('e4 e5 Nf3 Nc6 Bc4 Bc5')); assert.equal(nt.title, 'Nhập thành'); assert.equal(nt.job, 'C');
// Nước dễ hiểu được đưa lên khi điểm gần ngang nhau, nhưng không được hơn nước thắng quân thật sự
const L = (cp, m) => ({ cp, pv: [m] }), f = di('e4 e5').fen();
assert.equal(rank(f, [L(30, 'a2a3'), L(22, 'g1f3')], p('e4 e5'))[0].l.pv[0], 'g1f3'); assert.equal(rank(f, [L(400, 'a2a3'), L(22, 'g1f3')], p('e4 e5'))[0].l.pv[0], 'a2a3');

// Chấm nước vừa đi
const cham = (s, mv, truoc, sau, best, reply) => { const c = di(s), fen = c.fen(); return verdict(judge({ fen, mv, before: { cp: truoc }, after: { cp: sau }, best: { pv: best }, reply: { pv: reply } }), 'Vịt'); };
const lo = cham('e4 e5 Nf3 Nc6', 'f3e5', 40, -280, ['f1c4'], ['c6e5', 'd2d4', 'e5c6']);
assert.equal(lo.kind, 'khoan'); assert.deepEqual(lo.so.duoc, ['p']); assert.deepEqual(lo.so.mat, ['n']); assert.equal(lo.so.loi, -2); assert.equal(lo.text, 'Ăn được Tốt, nhưng Mã sẽ bị ăn lại ngay.'); assert.equal(lo.re, 'c6e5');
assert.equal(cham('e4 e5', 'g1f3', 30, 28, ['g1f3'], ['b8c6']).kind, 'dung');
const quen = cham('e4 e5 Bc4 Nf6 a3 b5', 'a3a4', 60, -300, ['c4b3'], ['b5c4', 'a4a5']); assert.equal(quen.kind, 'khoan'); assert.equal(quen.text, 'Bỏ quên Tượng rồi, nó sẽ bị ăn.'); assert.equal(quen.at, 'c4');
const het = di('f3 e5'), jh = judge({ fen: het.fen(), mv: 'g2g4', before: { cp: -60 }, after: { mate: -1 }, best: { pv: ['e2e4'] }, reply: { pv: ['d8h4'] } }); assert.match(verdict(jh, 'Vịt').text, /chiếu hết sau 1 nước/);
// "Khoan đã" phải nói được vì sao: bỏ lỡ món hời, hoặc đối thủ đáp lại bằng nước gây chuyện. Không chỉ ra được thì chỉ là "Tạm được", trừ khi hớ rất nặng
const lo2 = cham('e4 e5 Nf3 Qg5', 'h2h3', 800, 0, ['f3g5'], ['d7d6']); assert.equal(lo2.title, 'Bỏ lỡ món hời'); assert.equal(lo2.text, 'Đang có nước Mã ăn Hậu: không ai ăn lại được.'); assert.equal(lo2.be, 'f3g5'); assert.equal(lo2.re, undefined);
const doa = cham('e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bb4', 'a2a4', 60, -60, ['g1f3'], ['d7d5']); assert.equal(doa.text, 'Vịt sẽ đáp bằng Tốt: dọa ăn Tượng.'); assert.equal(doa.re, 'd7d5');
assert.equal(cham('', 'd2d3', 60, -60, ['e2e4'], ['d7d5']).kind, 'tam'); assert.equal(cham('', 'd2d3', 60, -260, ['e2e4'], ['d7d5']).kind, 'khoan'); assert.equal(cham('', 'd2d3', 60, 30, ['e2e4'], ['d7d5']).kind, 'dung');
// Đang thắng đậm mà bỏ qua quân ăn không, hay bỏ qua đường chiếu hết, thì chỉ là "Tạm được", không phải "Đúng rồi"
assert.equal(cham('e4 e5 Nf3 Qg5', 'h2h3', 760, 560, ['f3g5'], ['d7d6']).kind, 'tam'); assert.equal(cham('e4 e5 Nf3 Qg5', 'h2h3', 1400, 1100, ['f3g5'], ['d7d6']).kind, 'dung');
const lm = di('e4 e5 Bc4 Nc6 Qh5 Nf6'), lj = judge({ fen: lm.fen(), mv: 'd2d3', before: { mate: 1 }, after: { cp: 700 }, best: { pv: ['h5f7'] }, reply: { pv: ['f6h5'] } }); assert.deepEqual([verdict(lj, 'Vịt').kind, verdict(lj, 'Vịt').text], ['tam', 'Đang có nước chiếu hết ngay kìa.']);
// Đổi ngang thì gạch đi, chỉ tính phần lỗ thật
const doi = ledger('r2qk2r/ppp2ppp/8/3n4/3N4/8/PPP2PPP/R2QK2R w KQkq - 0 1', 'h2h3', ['d5e3', 'f2e3', 'd8d4', 'd1d4']); assert.deepEqual([doi.duoc, doi.mat, doi.doi], [['q'], [], 1]);
// Bị chiếu mà không có ý gì khác thì nói thẳng là hết bị chiếu
assert.equal(hint('4k3/8/8/8/4r3/8/3P1P2/2B1K3 w - - 0 1', ['e1f1', 'e4a4', 'f1g2'], null).why, 'Hết bị chiếu');
// Vì sao
const k = story(di('e4 e5').fen(), ['g1f3', 'b8c6', 'f1c4']); assert.deepEqual(k.map(x => x.title), ['Mã ra f3', 'Mã ra c6', 'Tượng ra c4']);
console.log('Cụ Rùa: khớp hết');
