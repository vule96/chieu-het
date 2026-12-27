// Leo tháp: soát luật từng tầng, viện binh, sương mù, phần thưởng.
//   node kiem-thu/thap.mjs              soát
//   node kiem-thu/thap.mjs can 30 [tầng] [mới | đỡ]  cho máy đánh thay một người mới chơi, mỗi tầng 30 ván, xem thắng được bao nhiêu
import { Chess } from '../www/chess.js';
globalThis.document ||= { documentElement: {} };
const T = await import('../www/thap.js'), { chessAt, position, goc, step, duels, HUT } = await import('../www/nuoc.js'), { botMove } = await import('../www/engine.js');
let sai = 0; const dung = (x, ten) => { if (!x) { sai++; console.log('SAI:', ten); } };
let hat = 7; const rnd = () => (hat = hat * 48271 % 2147483647) / 2147483647;

if (process.argv[2] !== 'can') {
  /* thế mở đầu: đủ quân, chưa ai ăn được ai */
  for (let v = 0; v < 60; v++) {
    let r = T.moiLeo(); for (let i = 0; i < T.TANG.length; i++) {
      const fen = T.mo(r, i), c = new Chess(fen), dem = (a, s) => Object.entries(a).every(([k, n]) => c.board().flat().filter(p => p && p.color === s && p.type === k).length === n);
      dung(!c.isGameOver() && !c.isCheck(), `tầng ${i + 1} mở được: ${fen}`); dung(dem(T.doiTa(r, i), 'w') && dem(T.TANG[i].dich, 'b'), `tầng ${i + 1} đủ quân: ${fen} ${JSON.stringify(r.quan)}`); if (!v) dung(!c.moves({ verbose: true }).some(m => m.captured), `tầng ${i + 1} chưa ăn được nhau`);
      r.tang = i; const s = T.xongTang(r, 'w', rnd); if (i === T.TANG.length - 1) { dung(s.het === 'dinh', 'tới đỉnh'); break; } dung(s.tang === i + 1 && s.chon.length === 3 && new Set(s.chon.map(x => x[0])).size === 3, `ba phần thưởng khác nhau: ${JSON.stringify(s.chon)}`);
      for (const x of s.chon) { const u = T.THUONG[x[0]]; dung(u.ten(s, x[1]) && u.noi(s, x[1]) && !/undefined/.test(u.ten(s, x[1]) + u.noi(s, x[1])), 'chữ của thưởng ' + x); const n = T.layThuong(s, x); dung(Object.values(n.quan).every(q => q >= 0) && !n.chon, 'áp thưởng ' + x); } r = T.layThuong(s, s.chon[Math.floor(rnd() * 3)]);
    }
  }
  /* mất mạng, hòa */
  let r = T.moiLeo(); r = T.xongTang(r, null); dung(r.mang === 3 && r.tang === 0 && !r.chon, 'hòa thì đánh lại, không mất mạng'); r = T.xongTang(T.xongTang(r, 'b'), 'b'); dung(r.mang === 1 && !r.het, 'thua mất mạng'); dung(T.xongTang(r, 'b').het === 'nga', 'hết mạng');
  /* luật thắng */
  dung(T.hetTang(0, '4k3/P7/8/8/8/8/7p/4K3 w - - 0 1', ['a7a8q'])?.why === 'tot', 'phong cấp là thắng'); dung(!T.hetTang(1, '4k3/P7/8/8/8/8/6pp/4K3 w - - 0 1', ['a7a8q']), 'tầng khác thì phong cấp chưa phải thắng');
  const ba = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'h5f7']; dung(T.demChieu(new Chess().fen(), ba)[0] === 1, 'đếm chiếu'); const st = '4k3/8/8/8/8/8/R7/4K3 w - - 0 1', m3 = ['a2e2', 'e8d8', 'e2d2', 'd8c8', 'd2c2']; dung(T.hetTang(2, st, m3)?.why === 'ba' && T.hetTang(2, st, m3).ai === 'w', 'ba lần chiếu'); dung(!T.hetTang(2, st, m3.slice(0, 3)), 'hai lần thì chưa'); dung(T.viTri(2, st, m3.slice(0, 3)).split(' ')[5] === '1+3', 'báo cho máy số lần chiếu còn lại');
  dung(T.hetTang(6, '6k1/8/8/8/8/3K4/8/8 w - - 0 1', ['d3d4'])?.ai === 'w', 'Vua lên đồi'); dung(T.hetTang(6, '6k1/8/8/8/8/3K4/P7/8 w - - 0 1', ['d3c4']) === null, 'cạnh đồi thì chưa'); dung(T.hetTang(1, '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1', ['a2a7', 'h8g8', 'b1b8'])?.why === 'mate', 'chiếu hết vẫn thắng');
  const X5 = '4k3/8/8/8/8/ppppp3/R7/K7 w - - 0 1', m5 = ['a2a3', 'e8d8', 'a3b3', 'd8e8', 'b3c3', 'e8d8', 'c3d3', 'd8e8', 'd3e3']; dung(T.demThang(new Chess().fen(), ['e2e4', 'd7d5', 'e4d5', 'd8d5']).join() === '1,1', 'đếm trận tay đôi hai bên'); dung(T.demThang(new Chess().fen(), ['e2e4', 'd7d5', 'e4d5', 'd8d5~']).join() === '2,0', 'ăn hụt thì bên giữ quân thắng'); dung(T.hetTang(3, X5, m5)?.why === 'tran' && T.hetTang(3, X5, m5).ai === 'w' && !T.hetTang(3, X5, m5.slice(0, 7)), 'đủ năm trận là thắng');
  const hx = 'r3k3/8/8/8/8/8/8/R3K3 w - - 0 1'; dung(T.hetTang(1, hx, ['a1a8']) === null, 'vừa ăn xong thì địch còn được đáp'); dung(T.hetTang(1, hx, ['a1a8', 'e8d7'])?.why === 'hang', 'địch hết quân to thì đầu hàng'); dung(T.hetTang(2, hx, ['a1a8', 'e8d7']) === null, 'tầng có luật thắng riêng thì không đầu hàng'); dung(T.hetTang(1, '4k3/pp6/8/8/8/8/PP6/4K3 w - - 0 1', ['a2a4', 'a7a5']) === null, 'cả hai bên chỉ còn Tốt thì đánh tiếp');
  const cham = []; { const st = '4k2r/p6p/8/8/8/8/6PP/R3K1N1 w - - 0 1', b = new Chess(st); let k = 0; while (cham.length < 80) { const a = b.moves({ verbose: true }).filter(m => !m.captured && !m.san.includes('+')); const m = a[(k += 7) % a.length]; b.move(m.lan); cham.push(m.lan); if (b.isGameOver()) break; } if (cham.length === 80) { const h = T.hetTang(4, st, cham); dung(h?.why === 'han' && h.ai === 'w' || ['hang', 'mate', 'rep', 'stale', 'fifty'].includes(h?.why), 'hết 40 nước thì bên hơn quân thắng: ' + JSON.stringify(h)); dung(T.hetTang(7, st, cham)?.why !== 'han', 'trận trùm không tính nước'); } }
  /* viện binh: đúng lúc, mỗi bên một quân, không chiếu ai, máy hiểu được thế sau đó */
  for (let v = 0; v < 80; v++) {
    const s = T.mo(T.moiLeo(), 1), mv = []; for (let n = 0; n < 60; n++) {
      const c = chessAt(s, mv); if (c.isGameOver()) break; const a = c.moves({ verbose: true }); mv.push(a[Math.floor(rnd() * a.length)].lan); const truoc = chessAt(s, mv), v2 = T.vienBinh(s, mv, rnd); if ((n + 1) % 10) dung(!v2, 'chưa tới lúc thì không có viện binh');
      if (v2) { mv[n] += v2; const sau = chessAt(s, mv), q = x => x.board().flat().filter(Boolean).length; dung(q(sau) > q(truoc) && q(sau) <= q(truoc) + 2, 'thêm quân'); dung(!sau.isCheck() && goc(mv[n]).length < 6, 'viện binh không chiếu ngay'); dung(position(s, mv) === 'fen ' + sau.fen(), 'gửi cho máy đúng thế'); }
    }
  }
  /* sương mù */
  const a = T.thay(new Chess('4k3/8/8/8/8/8/8/R3K3 w - - 0 1'), 'w'); dung(a.has('a8') && a.has('d2') && a.has('f2') && !a.has('e8') && !a.has('h8'), 'thấy theo tầm đánh và chung quanh'); dung(T.phaiDau(3, { captured: 'p' }) && T.phaiDau(7, { captured: 'q' }) && !T.phaiDau(7, { captured: 'p' }) && !T.phaiDau(1, { captured: 'q' }), 'khi nào phải đấu tay đôi');
  console.log(sai ? `leo tháp: ${sai} chỗ sai` : 'leo tháp: khớp hết'); process.exit(sai ? 1 : 0);
}

/* ---------- Cân độ khó ---------- */
// Người mới: đánh ngang Vịt Con, mỗi tầng hỏi Cụ Rùa ba lần, đi lại một lần, phần thưởng thì ưu tiên thêm quân. mem: cũng là người mới nhưng cẩn thận hơn
const { moMay } = await import('./may-co.mjs'), may = await moMay(), VAN = +process.argv[3] || 20, CHI = process.argv[4] && +process.argv[4] - 1;
const NGUOI = { 'mới tập': { depth: 4, mp: 14, temp: 130, wild: .16 }, 'đỡ hơn': { depth: 4, mp: 10, temp: 80, wild: .06 } }, TAY_DOI = { 'mới tập': .55, 'đỡ hơn': .8 };
// Thử số khác mà khỏi sửa thap.js: THU='{"5":{"may":{"temp":120}}}' node kiem-thu/thap.mjs can 40 5
for (const [i, o] of Object.entries(JSON.parse(process.env.THU || '{}'))) for (const k in o) T.TANG[i - 1][k] = { ...T.TANG[i - 1][k], ...o[k] };
// Giữ một bàn cờ đi tới dần thay vì dựng lại từ đầu mỗi nước như trong game, nên nhanh hơn chừng mười lần; luật thắng thua vẫn hỏi hetTang()
async function van(i, run, ai) {
  const s = T.mo(run, i), L = T.TANG[i].luat, bien = T.luatCua(i).bien, c = new Chess(s), mv = [], gap = {}, chieu = [0, 0], thang = [0, 0]; let hoi = run.hoi, lui = run.lui, nen = s, cuoi = [];
  const the = () => { const f = c.fen().split(' '); if (L === 'ba') f.splice(4, 0, `${3 - chieu[0]}+${3 - chieu[1]}`); return 'fen ' + f.join(' '); }, v = x => x.mate !== undefined ? Math.sign(x.mate) * 3000 : x.cp;
  for (;;) {
    const k = c.fen().split(' ').slice(0, 4).join(' '), h = L === 'ba' && Math.max(...chieu) > 2 ? { ai: chieu[0] > 2 ? 'w' : 'b', why: 'ba' } : L === 'dau' && Math.max(...thang) >= T.TRAN ? { ai: thang[0] >= T.TRAN ? 'w' : 'b', why: 'tran' } : T.hetTang(i, nen, cuoi) || T.coHan(i) && mv.length >= T.HAN * 2 && T.hetHan(c); if (h) return [h, mv.length]; if ((gap[k] = (gap[k] || 0) + 1) > 2) return [{ ai: null, why: 'rep' }, mv.length]; if (mv.length > 240) return [{ ai: null, why: 'dài' }, 240];
    const toi = c.turn() === 'w', pos = the(), day = c.fen(); let m;
    if (toi) {
      const kho = L === 'mu' ? .08 : L === 'gio' ? .05 : 0, l = hoi || lui ? await may.go(pos, { mp: 3, depth: 6, bien }) : null; m = await botMove(may, { ...NGUOI[ai], wild: NGUOI[ai].wild + kho }, day, [], { pos, bien });
      if (hoi && l?.length > 1 && v(l[0]) - v(l[1]) > 120 && Math.random() < .6) { hoi--; m = l[0].pv[0]; }   // thấy có chuyện thì hỏi
      else if (lui && l?.length) { const x = (await may.go(pos, { mp: 1, depth: 6, bien, only: [m] }))?.[0]; if (x && v(l[0]) - v(x) > 250) { lui--; m = l[0].pv[0]; } }
    } else m = await botMove(may, T.TANG[i].may, day, [], { pos, bien });
    const x = new Chess(day).move(m); if (T.phaiDau(i, x) && duels(day, x)) { const an = Math.random() < (toi ? TAY_DOI[ai] : 1 - TAY_DOI[ai]); if (!an) m += HUT; thang[an === toi ? 0 : 1]++; }
    mv.push(m); if (L === 'vien' && mv.length % (T.VIEN * 2) === 0) { m += T.vienBinh(s, mv); mv[mv.length - 1] = m; } nen = day; cuoi = [m]; step(c, m); if (c.isCheck()) chieu[toi ? 0 : 1]++;
  }
}
for (const ai of Object.keys(NGUOI).filter(a => !process.argv[5] || a.startsWith(process.argv[5]))) {
  // đội quân trung bình ở từng tầng: leo thử, tầng nào cũng coi như thắng, chọn thưởng thêm quân
  const tb = []; for (let i = 0, r = T.moiLeo(); i < 8; i++) { tb.push(r); r = { ...r, tang: i }; const s = T.xongTang(r, 'w'); if (s.het) break; r = T.layThuong(s, s.chon.find(x => x[0] === 'quan') || s.chon[0]); }
  let len = 1; for (let i = 0; i < 8; i++) {
    if (CHI !== undefined && CHI !== i) continue; const d = { w: 0, b: 0, hoa: 0, n: 0, why: {} };
    for (let v = 0; v < VAN; v++) { let r = T.moiLeo(); for (let j = 0; j < i; j++) { const s = T.xongTang({ ...r, tang: j }, 'w'); r = T.layThuong(s, s.chon.find(x => x[0] === 'quan') || s.chon[0]); } const [h, n] = await van(i, r, ai); d[h.ai || 'hoa']++; d.n += n; d.why[h.why] = (d.why[h.why] || 0) + 1; }
    const p = d.w / Math.max(1, d.w + d.b); len *= 1 - (1 - p) ** 2; console.log(ai.padEnd(8), `tầng ${i + 1}`, T.TANG[i].luat.padEnd(5), `thắng ${d.w} thua ${d.b} hòa ${d.hoa}`, `= ${(p * 100).toFixed(0)}%`, `trung bình ${(d.n / VAN / 2).toFixed(0)} nước`, JSON.stringify(d.why));
  }
}
may.dong();
