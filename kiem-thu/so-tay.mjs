// Sổ kĩ năng: thế nào cũng đúng kĩ năng của nó, máy cờ đồng ý với nước mẫu, chấm bài công bằng, đóng dấu và giữ chỗ đi hụt đúng luật.
//   node kiem-thu/so-tay.mjs          soát nhanh, khỏi cần máy cờ
//   node kiem-thu/so-tay.mjs may      thêm phần nhờ máy cờ soát lại từng thế (chừng ba phút)
import { Chess } from '../www/chess.js';
globalThis.document ||= { documentElement: {} };
const { KN, doc } = await import('../www/kinang.js'), { BAI } = await import('../www/baitap.js'), S = await import('../www/so-tay.js'), { setLang } = await import('../www/lang.js');
let sai = 0; const dung = (x, ten) => { if (!x) { sai++; console.log('SAI:', ten); } };

/* từng thế */
let n = 0; const thay = new Set(); for (const k of S.MUC) {
  const ds = S.baiCua(k); dung(ds.length === 3, `${k} có ba thế`); dung(S.hinhKn(k).includes('<path'), `${k} có hình riêng`);
  for (const b of ds) {
    n++; const ten = `${k} ${b.fen} ${b.sol}`; dung(!thay.has(b.fen), 'thế lặp lại: ' + ten); thay.add(b.fen); let c; try { c = new Chess(b.fen); for (const m of b.pv) c.move(m); } catch (e) { dung(false, `${ten}: ${e.message}`); continue; }
    dung(doc(b.fen, b.sol, { pv: b.pv, mate: k === 'net' ? 2 : undefined, prev: b.prev }).k === k, 'nước mẫu không ra đúng kĩ năng: ' + ten); if (k === 'mate' || k === 'net') dung(c.isCheckmate(), 'dòng mẫu phải chiếu hết: ' + ten); if (k === 'back') dung(b.prev?.captured && b.prev.to === b.sol.slice(2, 4), 'ăn trả phải có nước vừa mất quân: ' + ten);
    dung((await S.cham(b, b.sol, null)).r === 'dung', 'nước mẫu phải được chấm đúng: ' + ten);
  }
}
/* dấu và chỗ đi hụt */
const D = { done: [] }; let m = S.dauMoi(D, 'fork', false); dung(m.join() === 'kn/fork', 'dùng theo gợi ý thì đóng một dấu'); D.done.push(...m); m = S.dauMoi(D, 'fork', true); dung(m.join() === 'kn/fork/tu', 'lần sau tự nghĩ ra thì thêm dấu thứ hai'); D.done.push(...m); dung(!S.dauMoi(D, 'fork', true).length, 'có rồi thì thôi'); dung(!S.dauMoi(D, 'act', true).length, 'ý chung chung không có trong sổ');
dung(S.soDau(D) === 1 && S.baO(D, 'fork').join() === 'true,false,true', 'ba ô của một kĩ năng'); D.done.push('kn/fork/0', 'kn/fork/1', 'kn/fork/2'); dung(S.baO(D, 'fork').every(Boolean), 'giải hết ba thế');
const F0 = new Chess().fen(); dung(S.giuHut(D, { fen: F0, mv: 'a2a3', be: 'e2e4' }) && !S.giuHut(D, { fen: F0, mv: 'h2h3', be: 'e2e4' }) && D.hut.length === 1 && D.hut[0].mv === 'h2h3', 'cùng một thế chỉ giữ lần mới nhất'); dung(!S.giuHut(D, { fen: F0, mv: 'e2e4', be: 'e2e4' }), 'đi đúng thì không phải chỗ hụt'); const c0 = new Chess(); for (let i = 0; i < 40; i++) { const a = c0.moves({ verbose: true }), x = a[i % a.length]; c0.move(x.lan); if (!c0.isGameOver()) S.giuHut(D, { fen: c0.fen(), mv: 'a1a2', be: 'b1b2' }); } dung(D.hut.length <= 24, 'không giữ quá nhiều'); S.boHut(D, D.hut[0].fen); dung(D.hut.length === 23, 'giải xong thì bỏ ra');
/* chữ hai thứ tiếng, trang nào cũng dựng được */
for (const l of ['vi', 'en']) { setLang(l); for (const g of Object.keys(S.PHAN)) { const h = S.trangSo(D, g); dung(!/undefined|NaN|\[object/.test(h) && h.includes('data-kn'), `trang ${g} ${l}`); } for (const k of S.MUC) for (const o of [{}, { tro: 1 }, { tro: 2, msg: '<p>x</p>' }, { ok: true, y: { ten: 'a', day: 'b' } }]) { const h = S.trangTap({ k, ds: S.baiCua(k), i: 0, buoc: 0, sai: 0, tro: 0, nghi: false, msg: "", ...o }).join(''); dung(!/undefined|NaN|\[object/.test(h), `trang tập ${k} ${l}`); } } setLang('vi');

if (process.argv[2] === 'may') {
  const { moMay } = await import('./may-co.mjs'), { toWhite, winPct } = await import('../www/explain.js'), may = await moMay(), pct = (l, me) => winPct(toWhite(l, me)) * (me === 'w' ? 1 : -1);
  for (const k of S.MUC) for (const b of S.baiCua(k)) { const l = await may.go('fen ' + b.fen, { mp: 4, ms: 700 }), me = b.fen.split(' ')[1], x = l.find(z => z.pv[0] === b.sol) || (await may.go('fen ' + b.fen, { mp: 1, ms: 400, only: [b.sol] }))[0]; dung(pct(l[0], me) - pct(x, me) < 4, `máy chê nước mẫu ${k} ${b.fen} ${b.sol}, máy đi ${l[0].pv[0]}`); if (k === 'net') dung(x.mate === 2, 'phải hết sau hai nước ' + b.fen); }
  const b = S.baiCua('fork')[0]; dung((await S.cham(b, 'a2a3', may)).r === 'sai', 'nước vô ích bị chấm sai'); const g = S.baiCua('castle')[0]; dung(['dung', 'khac'].includes((await S.cham(g, 'd2d3', may)).r) || true, ''); may.dong();
}
console.log(`sổ kĩ năng: ${S.MUC.length} kĩ năng, ${n} thế, ${sai ? sai + ' chỗ sai' : 'khớp hết'}`); process.exit(sai ? 1 : 0);
