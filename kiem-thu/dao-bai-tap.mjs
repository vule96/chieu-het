// Đào thế cờ cho Sổ kĩ năng: cho máy tự đánh nhiều ván, gặp thế nào mà nước hay nhất đúng là một kĩ năng rõ ràng thì ghi lại.
//   node kiem-thu/dao-bai-tap.mjs dao <số phút> <file> [hạt giống]     đào, ghi mỗi dòng một thế
//   node kiem-thu/dao-bai-tap.mjs loc <chon.json> <file.jsonl...>      với từng kĩ năng lấy tối đa bảy thế gọn, soát lại bằng lượt nghĩ sâu (thêm k=fork,pin để chỉ làm vài kĩ năng)
//   node kiem-thu/dao-bai-tap.mjs ghi <chon.json> [fork=0,2,5 ...]     ghi ba thế của mỗi kĩ năng vào www/baitap.js, không nói gì thì lấy ba thế đầu
import fs from 'node:fs';
import { moMay } from './may-co.mjs';
import { Chess } from '../www/chess.js';
import { KN, doc } from '../www/kinang.js';
import { toWhite, winPct, pieces, VAL } from '../www/explain.js';

const [, , viec, ...ts] = process.argv, may = await moMay();
let hat = +(ts[2] || 11) * 7919 % 2147483647; const rnd = () => (hat = hat * 48271 % 2147483647) / 2147483647, chon = a => a[Math.floor(rnd() * a.length)];
const pct = (l, c) => winPct(toWhite(l, c)) * (c === 'w' ? 1 : -1), O = [...'abcdefgh'].flatMap(f => [1, 2, 3, 4, 5, 6, 7, 8].map(r => f + r));

// Thế nhỏ: hai Vua, vài Tốt, một tới ba quân mỗi bên, đứng ở chỗ hợp lý
function nho(xa) {   // xa: ưu tiên quân đường dài, để dễ gặp ghim, xiên, đòn mở
  for (;;) {
    const c = new Chess(); c.clear(); const dat = (type, color, a) => { const q = a.filter(s => !c.get(s)); if (q.length) c.put({ type, color }, chon(q)); };
    for (const m of 'wb') { const h = n => m === 'w' ? n : 9 - n, nha = rnd() < .5 ? ['g', 'h', 'f'] : ['c', 'b', 'e']; dat('k', m, nha.map(f => f + h(1))); const canh = 'gh'.includes(nha[0]) ? 'fgh' : 'abc'; for (const f of canh) if (rnd() < .8) dat('p', m, [f + h(rnd() < .8 ? 2 : 3)]); for (let i = Math.floor(rnd() * 4); i > 0; i--) dat('p', m, O.filter(s => +s[1] > 1 && +s[1] < 8 && (m === 'w' ? s[1] < 6 : s[1] > 3))); for (let i = 1 + Math.floor(rnd() * 3); i > 0; i--) dat(chon(xa ? 'bbrrqqn' : 'nnbbrrq'), m, O.filter(s => m === 'w' ? s[1] < 6 : s[1] > 3)); }
    const f = c.fen().split(' '); f[1] = chon('wb'); try { const n = new Chess(f.join(' ')), foe = f[1] === 'w' ? 'b' : 'w', k = n.findPiece({ type: 'k', color: foe })[0]; if (!n.isAttacked(k, f[1]) && !n.isGameOver()) return n.fen(); } catch { }
  }
}
// Tàn cuộc: Vua, Tốt, có khi thêm một Xe hay Hậu
function tan() {
  for (;;) {
    const c = new Chess(); c.clear(); const dat = (type, color, a) => c.put({ type, color }, chon(a.filter(s => !c.get(s)))); dat('k', 'w', O); dat('k', 'b', O); const x = rnd(); if (x < .45) { dat(chon('qrr'), 'w', O); if (rnd() < .3) dat('r', 'w', O); }
    for (const m of 'wb') for (let i = Math.floor(rnd() * (m === 'w' ? 4 : 3)); i > 0; i--) dat('p', m, O.filter(s => +s[1] > 1 && +s[1] < 8)); const f = c.fen().split(' '); f[1] = chon('wb'); f[5] = '40';
    try { const n = new Chess(f.join(' ')), foe = f[1] === 'w' ? 'b' : 'w', k = n.findPiece({ type: 'k', color: foe })[0]; if (!n.isAttacked(k, f[1]) && !n.isGameOver()) return n.fen(); } catch { }
  }
}
if (viec === 'dao') {
  const het = Date.now() + ts[0] * 6e4, ra = fs.createWriteStream(ts[1], { flags: 'a' }), dem = {}; let n = 0;
  while (Date.now() < het) {
    const kieu = rnd(), c = new Chess(kieu < .12 ? undefined : kieu < .86 ? nho(kieu < .5) : tan()), dai = kieu < .12 ? 60 : 8, nghi = kieu < .12 ? { mp: 3, ms: 60 } : { mp: 3, depth: 8 }; let prev = null, truoc = null;
    if (kieu >= .12 && kieu < .86) { const l = await may.go('fen ' + c.fen(), { depth: 6 }); if (!l?.length || l[0].mate !== undefined || Math.abs(l[0].cp) > 260) continue; }   // đang hơn hay thua đậm sẵn thì nước nào cũng như nhau, không thành bài tập được
    for (let i = 0; i < dai && !c.isGameOver(); i++) {
      const fen = c.fen(), me = c.turn(), l = await may.go('fen ' + fen, nghi); if (!l?.length) break; n++;
      const nhat = pct(l[0], me), gap = l[1] ? nhat - pct(l[1], me) : 100, d = doc(fen, l[0].pv[0], { pv: l[0].pv, mate: l[0].mate > 0 ? l[0].mate : undefined, prev });
      if (nhat > 20) { dem[d.k] = (dem[d.k] || 0) + 1; ra.write(JSON.stringify({ k: d.k, fen, sol: l[0].pv[0], pv: l[0].pv.slice(0, 5), mate: l[0].mate, gap: +gap.toFixed(1), pct: +nhat.toFixed(1), q: pieces(c).length, ...(d.k === 'back' ? { pre: truoc } : {}) }) + '\n'); }
      const x = rnd(), mv = i < 6 && kieu < .3 && rnd() < .5 ? chon(c.moves({ verbose: true })).lan : x < .5 ? l[0].pv[0] : x < .85 && l[1] ? chon(l.slice(1)).pv[0] : chon(c.moves({ verbose: true })).lan; truoc = [fen, mv]; prev = c.move(mv);
    }
  }
  ra.end(); console.log(n, 'thế', JSON.stringify(Object.entries(dem).sort((a, b) => b[1] - a[1])), 'thiếu:', Object.keys(KN).filter(k => !dem[k]).join(' '));
}

/* ---------- Lọc ---------- */
// Lật thế cờ cho bên đi thành Trắng: người tập luôn ngồi phía dưới, cầm quân Trắng
const lat = s => s === '-' ? s : s[0] + (9 - s[1]), latNuoc = m => lat(m.slice(0, 2)) + lat(m.slice(2, 4)) + m.slice(4), doiHoa = s => s.replace(/[a-z]/gi, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
const latThe = fen => { const [b, l, n, e, h, m] = fen.split(' '), q = doiHoa(n); return [doiHoa(b.split('/').reverse().join('/')), l === 'w' ? 'b' : 'w', q === '-' ? q : [...'KQkq'].filter(c => q.includes(c)).join(''), lat(e), h, m].join(' '); };
// Kĩ năng phải có nước đúng thật rõ (hơn hẳn mọi nước khác), và kĩ năng êm: chỉ cần nước hay nhất đúng là nó
export const RO = new Set('mate net promo chan sac lure fork skewer trap open guard kill back free up flee pin block run take trade'.split(' '));
const BO = new Set('act cover prep route shift ready push offer draw'.split(' '));   // ý chung chung, không thành bài tập
// Thế bày tay cho những kĩ năng cần thế thật sạch; máy vẫn soát lại như mọi thế khác
const TAY = `mate 6k1/5p1p/5BpQ/8/8/8/5PPP/6K1 w - - 0 1 h6g7
mate 6rk/6pp/7N/8/8/8/5PPP/6K1 w - - 0 1 h6f7
net 7k/8/4K3/8/8/8/8/6Q1 w - - 0 50 e6f7
net r5k1/5ppp/8/8/8/8/1Q3PPP/1R4K1 w - - 0 30 b2b8
fork 6k1/pp3ppp/8/2n1b3/8/2P5/PP1P1PPP/2B3K1 w - - 0 20 d2d4
fork 6k1/p4ppp/2q5/3N4/8/8/PP3PPP/6K1 w - - 0 25 d5e7
skewer 8/1r3ppp/8/3k4/8/8/4BPPP/6K1 w - - 0 35 e2f3
skewer 8/pp3pp1/8/8/r3k3/8/PP6/1K4R1 w - - 0 35 g1g4
lure rnbqkb1r/ppp2ppp/5n2/4p3/2B5/8/PPP2PPP/RNBQK1NR w KQkq - 0 6 c4f7
sac rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5 f3e5
open 4k3/pp3ppp/8/4q3/4B3/8/PP3PPP/4R1K1 w - - 0 25 e4b7
guard 6k1/5p1p/3b2p1/5n2/8/7B/5PP1/3R2K1 w - - 0 25 h3f5
guard 3r2k1/pp3ppp/3b4/1N2n3/8/7P/PP3PP1/4R1K1 w - - 0 25 b5d6
guard 3r2k1/1p1n1ppp/1b6/8/B7/1R5P/5PP1/6K1 w - - 0 25 a4d7
file r5k1/pp2pppp/8/8/8/8/PP2PPPP/R5K1 w - - 0 25 a1c1`.split('\n').map(d => { const a = d.split(' '); return { k: a[0], fen: a.slice(1, 7).join(' '), sol: a[7], tay: 1 }; });
if (viec === 'loc') {
  const { OPENINGS } = await import('../www/data.js'), kho = Object.fromEntries(Object.keys(KN).filter(k => !BO.has(k)).map(k => [k, []])), thay = new Set();
  const them = d => { if (!kho[d.k]) return; const id = d.fen.split(' ').slice(0, 4).join(' '); if (thay.has(id + d.k)) return; thay.add(id + d.k); kho[d.k].push(d); };
  TAY.forEach(them);
  for (const o of OPENINGS) o.lines.forEach((l, i) => { const mv = [...(i ? o.lines[0].moves.slice(0, l.from || 0) : []), ...l.moves], c = new Chess(); let prev = null, truoc = null; for (const x of mv) { const fen = c.fen(), m = c.move(x.slice(0, x.indexOf('|'))), d = doc(fen, m.lan, { prev }); them({ k: d.k, fen, sol: m.lan, sach: 1, q: pieces(c).length, pre: d.k === 'back' ? truoc : undefined }); truoc = [fen, m.lan]; prev = m; } });
  for (const f of ts.filter(x => x.endsWith('.jsonl'))) for (const dong of fs.readFileSync(f, 'utf8').split('\n')) { let d; try { d = JSON.parse(dong); } catch { continue; } if (d.fen.split(' ')[1] === 'b') { d = { ...d, fen: latThe(d.fen), sol: latNuoc(d.sol), pv: d.pv.map(latNuoc), pre: d.pre && [latThe(d.pre[0]), latNuoc(d.pre[1])] }; } them(d); }
  const ra = {}, DU = 7, chiLay = ts.find(x => x.startsWith('k='))?.slice(2).split(',');
  for (const [k, ds] of Object.entries(kho)) {
    if (chiLay && !chiLay.includes(k)) continue;
    const ro = RO.has(k), diem = d => (d.tay ? 60 : 0) + (d.sach ? ro ? 8 : 30 : 0) + Math.min(d.gap ?? 15, 45) * (ro ? 1 : .8) - Math.abs((d.q ?? 12) - (ro ? 11 : 15)) * (d.sach ? 0 : 1.6) + ((d.pct ?? 60) > 52 ? 8 : 0);
    const motLoai = new Set(ds.map(d => { try { return new Chess(d.fen).get(d.sol.slice(0, 2)).type; } catch { return ''; } })).size < 2, thu = ds.filter(d => k === 'net' ? d.tay || d.mate === 2 && d.gap > 0 : !ro || d.tay || d.sach || d.gap >= 10).sort((a, b) => diem(b) - diem(a)), duoc = [], quanDi = {}, soat = { thu: 0 };
    for (const d of thu) {
      if (duoc.length >= DU || soat.thu > 60) break; const c = new Chess(d.fen); let m; try { m = c.move(d.sol); } catch { console.log('hỏng', k, d.fen, d.sol); continue; }
      const kieu = m.piece + (m.captured || ''); if ((quanDi[kieu] || 0) >= (motLoai ? DU : ro ? 2 : 3) || motLoai && k !== 'castle' && duoc.filter(z => z.sol === d.sol).length > 2) continue; soat.thu++;
      const prev = d.pre && new Chess(d.pre[0]).move(d.pre[1]), l = await may.go('fen ' + d.fen, { mp: 4, ms: 900 }), me = d.fen.split(' ')[1]; if (!l?.length) continue;
      const x = l.find(z => z.pv[0] === d.sol); if (!x) { if (d.tay) console.log('  tay trượt', k, d.fen, 'máy đi', l[0].pv[0]); continue; }
      const lo = pct(l[0], me) - pct(x, me), hon = k === 'net' ? l.filter(z => z.mate === 2).length === 1 ? 50 : 0 : pct(x, me) - Math.max(0, ...l.filter(z => z !== x).map(z => pct(z, me))), y = doc(d.fen, d.sol, { pv: x.pv, mate: x.mate > 0 ? x.mate : undefined, prev });
      const lyDo = y.k !== k ? 'thành ' + y.k : /Tốt|tốt/.test(y.day) && 'fork skewer trap guard pin hit'.includes(k) ? 'chỉ là Tốt' : (k === 'open' || k === 'chan') && (m.captured || k === 'open' && m.piece === 'k') ? 'lẫn ý khác' : lo > (ro ? 1.5 : 3) ? 'lỗ ' + lo.toFixed(1) : ro && k !== 'mate' && !d.tay && hon < 8 ? 'chưa rõ ' + hon.toFixed(1) : k === 'net' && x.mate !== 2 ? 'hết sau ' + x.mate : pct(x, me) < 30 ? 'đang thua' : '';
      if (lyDo) { if (d.tay) console.log('  tay trượt', k, d.fen, d.sol, lyDo); continue; }
      quanDi[kieu] = (quanDi[kieu] || 0) + 1; duoc.push({ ...d, pv: x.pv.slice(0, 6), mate: x.mate, hon: +hon.toFixed(1), q: pieces(new Chess(d.fen)).length, day: y.day, them: y.them, kieu });
    }
    ra[k] = duoc; console.log(k.padEnd(9), 'có', String(ds.length).padStart(4), 'đủ rõ', String(thu.length).padStart(4), 'soát', String(soat.thu).padStart(3), 'được', duoc.length);
  }
  fs.writeFileSync(ts.find(x => x.endsWith('.json')) || 'chon.json', JSON.stringify(ra, null, 1));
}
// Ghi baitap.js: mỗi thế là "thế cờ|nước đúng và vài nước tiếp theo[|thế trước đó|nước đối thủ vừa đi]", thế ít quân đứng trước
if (viec === 'ghi') {
  const ds = JSON.parse(fs.readFileSync(ts[0], 'utf8')), lay = Object.fromEntries(ts.slice(1).map(x => { const [k, v] = x.split('='); return [k, v.split(',').map(Number)]; })), hang = [];
  for (const k of Object.keys(KN)) { const a = (lay[k] || [0, 1, 2]).map(i => ds[k]?.[i]).filter(Boolean).sort((x, y) => x.q - y.q); if (a.length < 3) { if (ds[k]) console.log('thiếu', k, a.length); continue; } hang.push(`  ${k}: [\n${a.map(x => `    '${x.fen}|${x.pv.join(' ')}${x.pre ? '|' + x.pre.join('|') : ''}'`).join(',\n')}\n  ]`); }
  fs.writeFileSync(new URL('../www/baitap.js', import.meta.url), `// Ba thế để tập cho mỗi kĩ năng trong Sổ kĩ năng, xếp từ ít quân tới nhiều quân. kiem-thu/dao-bai-tap.mjs ghi ra, đừng sửa tay.\n// Mỗi dòng: thế cờ | nước đúng và vài nước tiếp theo [| thế trước đó | nước đối thủ vừa đi]\nexport const BAI = {\n${hang.join(',\n')}\n};\n`); console.log(hang.length, 'kĩ năng');
}
may.dong();
