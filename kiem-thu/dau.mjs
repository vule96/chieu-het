// Cân bằng chế độ Đấu tay đôi: cho một "người chơi mẫu" đánh hàng trăm trận với từng cấp đối thủ, xem tỉ lệ thắng và thời gian. node kiem-thu/dau.mjs [số trận]
import assert from 'node:assert/strict';
import { Chess } from '../www/chess.js';
import { chessAt, duels, missFen, step } from '../www/nuoc.js';
import { Duel, places, hitColumn } from '../www/dau/tran.js';
import { Brain, SKILL } from '../www/dau/may.js';
import { FIGHTER, WEAPON } from '../www/dau/luat.js';
import { VUKHI } from '../www/dau/vukhi.js';

/* ---------- Luật ăn hụt ---------- */
const START = new Chess().fen(), di = (...m) => chessAt(START, m).fen();
assert.equal(di('e2e4', 'd7d5', 'e4d5~').split(' ').slice(0, 2).join(' '), 'rnbqkbnr/ppp1pppp/8/3p4/8/8/PPPP1PPP/RNBQKBNR b');   // quân ăn biến mất, quân bị ăn còn nguyên, tới lượt Đen
assert.equal(missFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'a1').split(' ')[2], 'Kkq');                                       // mất Xe thì mất quyền nhập thành bên đó
const thu = (fen, uci) => { const c = new Chess(fen), m = c.move(uci); return duels(fen, m); };
assert.equal(thu('4r2k/8/8/8/8/4R3/8/4K3 w - - 0 1', 'e3e8'), false);   // Xe đang che Vua: thua là Vua bị chiếu, nên ăn thẳng
assert.equal(thu('7k/8/8/8/8/4p3/8/4K3 w - - 0 1'.replace('4K3', '3QK3').replace('4p3', '3p4'), 'd1d3'), true);
assert.equal(thu('7k/8/8/8/8/8/4p3/4K3 w - - 0 1', 'e1e2'), false);     // Vua không đấu
const c = new Chess(START); for (const m of ['e2e4', 'd7d5', 'e4d5~']) step(c, m); assert.equal(c.turn(), 'b');
/* ---------- Đạn và vật cản ---------- */
const P = (x, y, z) => ({ x, y, z });
assert.ok(hitColumn(P(-1, .5, 0), P(1, .5, 0), 0, 0, .3, 1) > .3); assert.equal(hitColumn(P(-1, 1.2, 0), P(1, 1.2, 0), 0, 0, .3, 1), -1); assert.equal(hitColumn(P(-1, .5, .4), P(1, .5, .4), 0, 0, .3, 1), -1);

/* ---------- Mỗi quân một vũ khí, món nào cũng có số liệu và có hình ---------- */
const MON = Object.values(FIGHTER).map(f => f.weapon); assert.equal(new Set(MON).size, 5); for (const k of MON) assert.ok(WEAPON[k] && VUKHI[k], k);

/* ---------- Đánh thử ---------- */
let hat = 7; const rnd = () => (hat = hat * 48271 % 2147483647) / 2147483647;
const MOI = { miss: .062, react: .38, pace: .62, dodge: .12, lead: .45, run: .92, chieu: .5 };   // đã chơi vài trận, cầm chuột bình thường
const xz = s => ({ x: s.charCodeAt(0) - 100.5, z: 4.5 - s[1] }), THE = [[di('e2e4', 'd7d5'), 'e4d5'], ['r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'f3e5'], ['r2q1rk1/ppp2ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPP2PPP/R2Q1RK1 w - - 0 8', 'c4e6'], ['3r2k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 w - - 0 25', 'd1d8'], ['4k3/pp1q1ppp/8/8/8/8/PP1Q1PPP/4K3 w - - 0 20', 'd2d7'], ['4k3/pp3ppp/3q4/4P3/8/8/PP3PPP/4K3 w - - 0 20', 'e5d6']];
export function tran(fen, uci, attacker, level, me = MOI) {
  const b = new Chess(fen), A = b.get(uci.slice(0, 2)), V = b.get(uci.slice(2, 4)), blocks = b.board().flat().filter(p => p && ![uci.slice(0, 2), uci.slice(2, 4)].includes(p.square)).map(p => ({ type: p.type, ...xz(p.square) }));
  const p = places(blocks, xz(uci.slice(0, 2)), xz(uci.slice(2, 4))), a = { type: A.type, ...p.att }, v = { type: V.type, ...p.def }, d = new Duel({ me: attacker === 'me' ? a : v, foe: attacker === 'me' ? v : a, blocks, attacker, assist: SKILL[level].assist, rnd });
  const m = new Brain(d, d.me, me), f = new Brain(d, d.foe, SKILL[level]); while (!d.over) d.tick(1 / 120, dt => { m.think(dt); f.think(dt); }); return { win: d.over.win, t: d.t, why: d.over.why };
}
const LAN_DAU = { miss: .10, react: .60, pace: .45, dodge: .04, lead: .2, run: .8, chieu: .15 };   // lần đầu cầm: ngắm run tay, bắn chậm, ít né
const n = +process.argv[2] || 40, ti = { dau: {}, quen: {} };
for (const [ten, me] of [['dau', LAN_DAU], ['quen', MOI]]) for (const lv of Object.keys(SKILL)) {
  let w = 0, k = 0, t = 0, g = 0; const tung = [];
  for (const [f, u] of THE) for (const a of ['me', 'foe']) { let q = 0; for (let i = 0; i < n; i++) { const r = tran(f, u, a, lv, me); q += r.win; t += r.t; g += r.why === 'gio'; k++; } w += q; tung.push(Math.round(q / n * 100)); }
  ti[ten][lv] = w / k; console.log({ dau: 'lần đầu chơi', quen: 'đã quen tay' }[ten].padEnd(13), lv.padEnd(4), `thắng ${(w / k * 100).toFixed(0)}%, trung bình ${(t / k).toFixed(1)} giây, hết giờ ${(g / k * 100).toFixed(0)}%   từng thế (tấn công/giữ): ${tung.join(' ')}`);
}
// Dễ thì ai cũng thắng được phần lớn; Grand Master vẫn phải có cửa. Cấp trên luôn khó hơn cấp dưới.
const trong = (x, a, b, ten) => assert.ok(x > a && x < b, `${ten}: ${(x * 100).toFixed(0)}%`), { dau, quen } = ti;
trong(dau.de, .72, .95, 'lần đầu, Dễ'); trong(dau.vua, .42, .70, 'lần đầu, Vừa'); trong(quen.de, .92, 1.01, 'quen, Dễ'); trong(quen.vua, .80, .97, 'quen, Vừa'); trong(quen.kho, .62, .86, 'quen, Khó'); trong(quen.gm, .40, .68, 'quen, Grand Master');
for (const x of [dau, quen]) assert.ok(x.de > x.vua && x.vua > x.kho && x.kho > x.gm);
console.log('đấu tay đôi: khớp hết');
