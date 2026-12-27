// Phim trận đấu: soát phần chọn pha và đặt máy. Phần quay, ghép chữ và ghi file thì phải mở trong trình duyệt (choi.py).
//   node kiem-thu/phim.mjs
import { Chess } from '../www/chess.js';
globalThis.document ||= { documentElement: {} };
const { chonPha, gocQuay, KIEU, em, xz } = await import('../www/phim-pha.js'), { step, hut, HUT } = await import('../www/nuoc.js'), { setLang } = await import('../www/lang.js'), { BODY } = await import('../www/dau/luat.js');
let sai = 0; const dung = (x, ten) => { if (!x) { sai++; console.log('SAI:', ten); } };
let hat = 11; const rnd = () => (hat = hat * 48271 % 2147483647) / 2147483647, dau = new Chess().fen(), lan = s => { const c = new Chess(); return s.split(' ').map(x => c.move(x).lan); };

const VAN = [
  { ten: 'Opera 1858', me: 'w', moves: lan('e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#') },
  { ten: 'chiếu hết trong 4 nước', me: 'w', moves: lan('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#') },
  { ten: 'thua nhanh', me: 'w', moves: lan('f3 e5 g4 Qh4#') }
];
// Ván đánh bừa, thích ăn quân; ván lẻ thì có nước ăn hụt như trong Đấu tay đôi
for (let v = 0; v < 60; v++) {
  let c = new Chess(); const moves = []; while (moves.length < 90 && !c.isGameOver()) {
    const a = c.moves({ verbose: true }), an = a.filter(m => m.captured), m = (an.length && rnd() < .5 ? an : a)[Math.floor(rnd() * (an.length && rnd() < .5 ? an : a).length)] || a[0], truot = v % 2 && m.captured && !c.isCheck() && rnd() < .3 ? m.lan + HUT : m.lan;
    try { const d = new Chess(c.fen()); step(d, truot); c = d; moves.push(truot); } catch { break; }
  }
  VAN.push({ ten: 'bừa ' + v, me: v % 4 < 2 ? 'w' : 'b', moves });
}

let soPha = 0, khung = 0, che = 0, trong = 0; const kieu = {};
for (const g of VAN) for (const l of ['vi', 'en']) {
  setLang(l); const pha = chonPha({ start: dau, moves: g.moves, me: g.me }), c = new Chess(dau), theo = g.moves.map(m => { const truoc = c.fen(), x = step(c, m); return { truoc, x }; }), het = c.isCheckmate() && !hut(g.moves.at(-1));
  dung(pha.length <= 5 && pha.every((p, i) => !i || p.i > pha[i - 1].i), `${g.ten}: tối đa năm pha, đúng thứ tự`); dung(!het || pha.at(-1)?.het, `${g.ten}: có nước chiếu hết ở cuối`);
  for (const p of pha) {
    const { truoc, x } = theo[p.i]; dung(p.fen === truoc && p.sau === x.after && p.tu === x.from && p.den === x.to && !hut(g.moves[p.i]), `${g.ten} pha ${p.i}: khớp ván`); dung(p.an || p.het || x.promotion, `${g.ten} pha ${p.i}: có chuyện để quay`);
    dung(p.ten && p.kn && !/undefined|null/.test(p.ten + p.kn) && p.ten.length < 46 && p.kn.length < 26, `${g.ten} pha ${p.i}, ${l}: chữ "${p.ten}" / "${p.kn}"`);
  }
  if (l === 'en') continue; const dungRoi = [];
  for (const p of pha) for (const cao of [1, 1.16]) {   // nhân vật, quân gỗ
    const q = gocQuay(p, dungRoi, cao); if (cao === 1) { dungRoi.push(q.kieu); soPha++; kieu[q.kieu] = (kieu[q.kieu] || 0) + 1; }
    const khac = new Chess(p.fen).board().flat().filter(o => o && o.square !== p.tu && o.square !== p.den).map(o => ({ ...BODY[o.type], p: xz(o.square) }));
    for (let u = 0; u <= 1.001; u += .05) { const [X, Y, Z, a, b, d, f] = KIEU[q.kieu](q.g, u, q.e, em(u * 1.9)); khung++; dung([X, Y, Z, a, b, d, f].every(Number.isFinite) && Y > .3 && Y < 4.2 && f > 30 && f < 60 && Math.hypot(a - X, b - Y, d - Z) > .6, `${g.ten} pha ${p.i} ${q.kieu}: máy đặt sai chỗ`); if (khac.some(o => Y < o.h && Math.hypot(o.p[0] - X, o.p[1] - Z) < o.r * .9)) trong++; }
    if (q.s >= 8) che++;
  }
}
dung(trong / khung < .01, `ống kính chui vào quân khác ${trong} trong ${khung} khung`); dung(che / (soPha * 2) < .08, `${che} trong ${soPha * 2} cảnh bị che nhiều`); dung(Object.keys(kieu).length === 4, 'dùng đủ bốn kiểu máy');
console.log(`${VAN.length} ván, ${soPha} pha, máy: ${Object.entries(kieu).map(([k, n]) => k + ' ' + n).join(', ')}; chui vào quân ${trong}/${khung} khung; bị che nhiều ${che}/${soPha * 2} cảnh`);
console.log(sai ? `${sai} chỗ sai` : 'khớp hết'); process.exit(sai ? 1 : 0);
