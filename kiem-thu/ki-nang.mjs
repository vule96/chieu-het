// Soát phần chữ của nút Vì sao: gọi đúng tên kĩ năng, câu nói khớp với bàn cờ, khai cuộc nhận đúng, hai ngôn ngữ đủ như nhau. Chạy: node kiem-thu/ki-nang.mjs
import assert from 'node:assert/strict';
globalThis.document = { documentElement: {} };
const { Chess } = await import('../www/chess.js'), { doc, NHOM, KN } = await import('../www/kinang.js'), { tenVan, nhanh, CAY } = await import('../www/khaicuoc.js'), { TACTICS } = await import('../www/data.js'), { story, outcome } = await import('../www/coach.js'), { setLang } = await import('../www/lang.js');
const START = new Chess().fen(), di = s => { const c = new Chess(); s.split(' ').filter(Boolean).forEach(m => c.move(m)); return c; }, lan = (fen, san) => new Chess(fen).move(san).lan;
// thế hoặc chuỗi nước, nước đi, kĩ năng phải ra, một mẩu câu phải có
const co = (the, san, k, chu = '', o = {}) => { const fen = the.includes('/') ? the : di(the).fen(), l = lan(fen, san), d = doc(fen, l, { ...o, pv: o.pv && [l, ...o.pv] }); assert.equal(d.k, k, `${san}: ra "${d.ten}: ${d.day}"`); assert.ok(d.day.includes(chu), `${san}: ${d.day}`); return d; };

/* ---------- Đòn đánh ---------- */
const the = Object.fromEntries(TACTICS.map(x => [x.id, x]));   // mười một thế cờ trong game: đòn nào phải gọi đúng tên đòn nấy
co(the['don-nia'].fen, 'Nxc7+', 'fork', 'dọa cả Vua và Xe a8'); co(the['hau-bat-doi'].fen, 'Qd5+', 'fork'); co(the.ghim.fen, 'Bc4', 'pin', 'Hậu d5 không được tránh ra'); co(the.xien.fen, 'Re1+', 'skewer', 'mất Hậu e8');
co(the['chieu-mo'].fen, 'Bb5+', 'open', 'Hậu d1 nhìn thẳng vào Hậu d4'); co(the['hang-cuoi'].fen, 'Rd8#', 'mate', 'hàng Tốt của nó'); co(the['ngat-tho'].fen, 'Nf7#', 'mate', 'chỉ Mã'); co(the['an-toan-f7'].fen, 'g6', 'chan', 'Hậu ăn Tốt f7');
co('e4 e5 Bc4 Nc6 Qh5 Nf6', 'Qxf7#', 'mate', 'có Tượng đứng sau'); co('e4 e5 Bc4 Nc6', 'Qh5', 'doa', 'Hậu ăn Tốt f7');
assert.equal(co('r2qk2r/ppp2ppp/2n5/3np1B1/8/3P1N2/PPP2PPP/R2QKB1R b KQkq - 0 1', 'f6', 'save', 'Hậu d8 đang bị Tượng g5 dọa. Tốt đứng ra chắn.').them, 'Dọa ăn quân');
co('rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', 'Nxe5', 'free', 'không có quân nào giữ'); co('4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1', 'exd5', 'free'); co('4k3/8/2p5/3n4/4P3/8/8/4K3 w - - 0 1', 'exd5', 'up', '1 điểm');
co('r3k3/8/8/1b6/8/8/P7/R3K2B w - - 0 1', 'Bxa8', 'free'); co('rnbqk2r/ppp1bppp/3p1n2/4N3/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5', 'Bxf7+', 'take', 'Ô f7: bên ăn có 2 quân nhìn vào, bên giữ có 1');
co('rnbqk1nr/ppp2pb1/6pp/4p3/2B1PB2/2N5/PPP1NPPP/R2Q1RK1 w kq - 0 9', 'Bxf7+', 'lure', 'Vua mà ăn Tượng thì bỏ mất Hậu d8');           // mồi cho Vua bỏ Hậu
co('r1bq1rk1/pppp1ppp/2n5/3Pp3/3b4/8/PPPB1PPP/RN1QKB1R b KQ - 0 8', 'Bxb2', 'trap', 'Xe a1 hết chỗ chạy');
co('6k1/5ppp/8/8/8/3B4/5PPP/3Q2K1 w - - 0 1', 'Bxh7+', 'gambit', 'Cho ăn Tượng', { pv: ['g8h7', 'd1d3', 'g7g6', 'd3d7', 'h7g7'] });
/* ---------- Phòng thủ ---------- */
co('e4 e5 Nf3', 'Nc6', 'save', 'Tốt e5 đang bị Mã f3 dọa. Giờ đã có Mã c6 giữ.'); co('e4 e5 Nf3 Nc6 Bc4 Bc5', 'O-O', 'castle', 'Xe chạy ra f1'); co('e4 e5 Nf3 Nc6 Bb5 a6', 'Ba4', 'flee', 'bị Tốt a6 dọa');
co('4k3/8/8/8/4r3/3B4/3P1P2/4K1N1 w - - 0 1', 'Kf1', 'run'); co('4k3/8/8/8/4r3/3B4/3P1P2/4K1N1 w - - 0 1', 'Ne2', 'block', 'giữa Xe e4 và Vua'); co('4k3/8/8/8/4r3/3B4/3P1P2/4K1N1 w - - 0 1', 'Bxe4', 'kill');
assert.equal(doc(di('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6').fen(), 'd7c6', { prev: di('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6').history({ verbose: true }).at(-1) }).k, 'back');
/* ---------- Bày quân, cuối ván ---------- */
co('', 'e4', 'centre', 'hai ô d5 và f5, mở đường cho Hậu và Tượng'); co('e4', 'c6', 'base', 'đỡ ô d5'); co('e4', 'e6', 'support', 'mở đường cho Hậu và Tượng'); co('d4 d5', 'c4', 'flank', 'Tốt d5'); co('d4 Nf6 c4', 'g6', 'nook', 'ô g7'); co('d4 Nf6 c4 g6 Nc3', 'Bg7', 'corner');
co('e4 e5', 'Nf3', 'tempo', 'dọa ăn Tốt e5'); co('e4 e5 Nf3 Nc6', 'Bc4', 'weak', 'f7'); co('e4 e5 Nf3 Nc6', 'Bb5', 'press', 'Mã c6 đang giữ Tốt e5'); co('e4 e5 Nf3 Nc6 Bc4 Bc5', 'c3', 'base', 'đỡ ô d4');
co('3k4/8/8/4P3/8/8/8/4K3 w - - 0 40', 'e6', 'passed', 'Còn 2 bước'); co('8/8/8/3k4/8/8/7Q/K7 w - - 0 50', 'Qf4', 'ep', 'chỉ còn'); co('3k4/3p4/8/8/8/8/3P4/3K4 w - - 0 40', 'Ke2', 'shift'); co('8/P6k/8/8/8/8/8/K7 w - - 0 50', 'a8=Q', 'promo');
co('4k3/pp3ppp/8/8/8/8/PP3PPP/R3K3 w - - 0 25', 'Rd1', 'file', 'Cột d'); assert.equal(co('6k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 w - - 0 25', 'Rd7', 'hit', 'Tốt b7').them, 'Xe xuống hàng 7'); assert.equal(co('4k3/1ppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNB1K1NR w KQ - 0 20', 'Nf3', 'hit').them, null);
/* ---------- Không nói quá ---------- */
assert.notEqual(doc('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'f1b5').k, 'pin');                                       // giữa Mã và Vua còn Tốt d7
assert.notEqual(doc('4k3/2r3b1/8/8/8/8/8/Q3K3 w - - 0 1', 'a1a4').k, 'mate'); assert.notEqual(doc('r3k3/1r6/8/8/8/8/8/4KB2 w - - 0 1', 'f1g2').k, 'mate');
assert.equal(co('4k3/8/8/8/2b5/8/8/R3K1r1 w - - 0 1', 'Kd2', 'open', 'Vua tránh ra, Xe a1 nhìn thẳng vào Xe g1').them, 'Chạy Vua');

/* ---------- Kho chữ: đủ hai ngôn ngữ, gọn ---------- */
for (const [k, v] of Object.entries(KN)) { assert.ok(NHOM[v.n], k); for (const a of [v.ten, v.la]) assert.ok(a.length === 2 && a[0] && a[1] && a[0] !== a[1], k); assert.ok(v.ten[0].length <= 26 && v.la[0].length <= 96, `${k}: chữ dài quá (${v.ten[0].length}, ${v.la[0].length})`); }
const VN = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

/* ---------- Đánh bừa hàng trăm nước: không nước nào làm hỏng phần giải thích, câu nào cũng khớp bàn cờ ---------- */
let hat = 11, dem = 0; const rnd = () => (hat = hat * 48271 % 2147483647) / 2147483647, thay = {};
for (let v = 0; v < 12; v++) {
  const c = new Chess(); for (let i = 0; i < 70 && !c.isGameOver(); i++) {
    const ms = c.moves({ verbose: true }), an = ms.filter(m => m.captured), m = an.length && rnd() < .5 ? an[Math.floor(rnd() * an.length)] : ms[Math.floor(rnd() * ms.length)], fen = c.fen(), prev = c.history({ verbose: true }).at(-1), n = new Chess(m.after), pv = [m.lan]; for (let j = 0; j < 2 && !n.isGameOver(); j++) { const a = n.moves({ verbose: true }), z = a[Math.floor(rnd() * a.length)]; pv.push(z.lan); n.move(z.lan); }
    for (const l of ['vi', 'en']) {
      setLang(l); const d = doc(fen, m.lan, { pv, prev }), cau = `${d.ten} ${d.la} ${d.day}`; assert.ok(!/undefined|null|NaN|\[object/.test(cau), `${fen} ${m.lan}: ${cau}`); if (l === 'en') assert.ok(!VN.test(d.ten + d.la + d.day), `chữ Việt lọt vào tiếng Anh: ${cau}`); assert.ok(d.day.length < 135, d.day);
      for (const { m: s } of d.ve) { const b = new Chess(m.after), a = new Chess(fen); assert.ok(/^[a-h][1-8][a-h][1-8]$/.test(s) && s.slice(0, 2) !== s.slice(2) && (b.get(s.slice(0, 2)) || a.get(s.slice(0, 2))), `${m.lan} [${d.k}] mũi tên ${s}`); }   // mũi tên phải mọc từ một quân có thật
    }
    setLang('vi'); const d = doc(fen, m.lan, { pv, prev }), b = new Chess(m.after); thay[d.k] = (thay[d.k] || 0) + 1; dem++;
    for (const [, q, s] of d.day.matchAll(/(Tốt|Mã|Tượng|Xe|Hậu) ([a-h][1-8])/g)) { const k = { 'Tốt': 'p', 'Mã': 'n', 'Tượng': 'b', 'Xe': 'r', 'Hậu': 'q' }[q], a = new Chess(fen); if (!['prep', 'route', 'chan', 'doa', 'ready'].includes(d.k)) assert.ok(b.get(s)?.type === k || a.get(s)?.type === k, `${fen} ${m.lan} [${d.k}]: "${d.day}" nhưng ${s} không có ${q}`); }   // gọi tên quân nào thì ô đó phải có quân ấy
    assert.ok(outcome(fen, { pv, cp: 0 }, 3, x => x === 'w' ? 'bạn' : 'Vịt', prev).length > 10); assert.equal(story(fen, pv, { prev }).length, pv.length); c.move(m.lan);
  }
}
/* ---------- Khai cuộc ---------- */
const ten = s => { const c = new Chess(), f = []; for (const m of s.split(' ')) { c.move(m); f.push(c.fen()); } return tenVan(f)?.ten; };
for (const [mv, vi, en, , la, laEn] of CAY) { assert.equal(ten(mv), vi.replace(/^Khai cuộc /, 'Ván '), mv); assert.ok(la.length < 80 && laEn && en, mv); }
assert.equal(ten('Nf3 d5 d4 Nf6 Bf4'), 'Hệ thống London');                                       // đi vòng tới cùng một thế vẫn nhận ra
assert.equal(ten('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6'), 'Ván Ý'); assert.equal(ten('a3 a6'), undefined);
const re = nhanh(di('e4').fen()); assert.deepEqual(re.map(r => r.m.san + ' ' + r.ten), ['e5 Ván mở', 'c5 Phòng thủ Sicilian', 'e6 Phòng thủ Pháp']); assert.equal(nhanh(di('e4 e5 Nf3').fen())[0].ten, 'Ván Ý, Tây Ban Nha'); assert.deepEqual(nhanh(di('a3 a6 b3').fen()), []);
/* ---------- Được gì ---------- */
const ai = x => x === 'w' ? 'bạn' : 'Vịt', f = di('e4 e5 Nf3 d5').fen();
assert.equal(outcome(f, { pv: ['f3e5', 'g8f6', 'd2d4', 'f8e7', 'b1c3'], cp: 90 }, 5, ai), 'Bạn lời một Tốt. Thế của bạn nhỉnh hơn.'); assert.match(outcome(the['hang-cuoi'].fen, { pv: ['d1d8'], mate: 1 }, 5, ai), /Chiếu hết, bạn thắng/);
assert.match(outcome(f, { pv: ['e4d5', 'd8d5', 'b1c3', 'd5a5', 'f1c4'], cp: 40 }, 5, ai), /^Đổi 1 cặp quân, không ai lỗ/);
console.log(`kĩ năng: ${Object.keys(KN).length} loại, ${dem} nước đánh bừa gặp ${Object.keys(thay).length} loại, ${CAY.length} khai cuộc, khớp hết`);
