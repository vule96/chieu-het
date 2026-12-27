// Chiếu Hết: luồng chơi, phân tích, bài học và các màn. Bàn 3D ở js/stage.js, thao tác trên bàn ở board.js, mảnh ghép giao diện ở manh.js.
import { Chess } from './chess.js';
import { OPENINGS, TACTICS, PRINCIPLES, tiengBai } from './data.js';
import { t, lang, setLang, setDark, phe, mau } from './lang.js';
import { Engine, LEVELS, BOOK, NAMES, key, botMove, START_ELO, eloDelta, replayElo } from './engine.js';
import { reasons, ten, moveName, title, nho, toWhite, winPct, judge, accuracy, ideas, danger, VAL } from './explain.js';
import { plan, natural, hint, rank as rankMoves, verdict, story, outcome, LIMIT } from './coach.js';
import { KN, doc } from './kinang.js';
import { tenVan, nhanh } from './khaicuoc.js';
import { chessAt, step as step_, duels, HUT } from './nuoc.js';
import { draw as drawArmies } from './boc.js';
import { MUC, tenKn, laKn, hinhKn, baiCua, baiHut, soDau, dauMoi, giuHut, boHut, cham, trangSo, trangTap } from './so-tay.js';
import { TANG, NGHI, luatCua, tenLuat, moiLeo, mo, hetTang, vienBinh, thay, O64, viTri, phaiDau, layThuong, xongTang } from './thap.js';
import { mang, trangThap, trangVan, loiKet } from './thap-hinh.js';
import { setBoard, attach } from './board.js';
import { UI, KHO_HINH, hinh, net, quan, quanTo, datChanDung, nut, the, nhan, so, bien, vong, mat, dau, thanh, oTich, chon, bieuNho, muc } from './manh.js';
import { sfx, tiengMua } from './js/fx.js';
import { troi, coMua } from './js/troi.js';

const $ = id => document.getElementById(id);
const START = new Chess().fen();
const tall = matchMedia('(max-width:760px) and (max-aspect-ratio:1/1),(max-aspect-ratio:9/10)'), low = matchMedia('(max-height:540px) and (min-aspect-ratio:1/1)');   // màn dọc, màn thấp: khớp với hai phần cuối giao-dien.css

/* ---------- Lưu trữ: trình duyệt trước, rồi đồng bộ theo tài khoản nếu có ---------- */
const LS = 'covua3d.v1';
// hints: hiện gợi ý; warn: tô đỏ quân bị dọa và giữ lại khi đi hớ; duel: thành tích hai kiểu chơi mới; thu: thứ gì đã mở thử thì thôi đeo nhãn MỚI
let D = { games: [], done: [], cur: null, hints: true, warn: true, duel: {}, thu: {}, set: {} };
const SET = { map: 'bango', fx: true, amb: true, ref: true, snd: true, troi: 'that', kp: false, nhay: 1, view: 'cao', quan: 'den', hinh: 'co', lang: /^vi/i.test(navigator.language || '') ? 'vi' : 'en' };
try { D = { ...D, ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch { }
const opt = D.set = { ...SET, ...D.set };
if (opt.ban !== 3) { opt.ban = 3; opt.map = SET.map; opt.quan = SET.quan; }   // bản 3 đổi hẳn giao diện: mở đầu ở bàn gỗ, quân gỗ óc chó
const dungTieng = () => { setLang(opt.lang); setDark(opt.quan); tiengBai(opt.lang); document.title = t('Chiếu Hết', 'Checkmate'); };
const save = () => { try { localStorage.setItem(LS, JSON.stringify(D)); } catch { } };
let cloud = null;
const cleanGame = g => g && Number.isFinite(g.t) && Number.isFinite(g.opp) && [0, .5, 1].includes(g.res) && typeof g.m === 'string'
  ? { t: g.t, lv: LEVELS.some(l => l.id === g.lv) ? g.lv : 'de', opp: g.opp, res: g.res, me: g.me === 'b' ? 'b' : 'w', m: g.m } : null;
async function sync() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
    if (!db || !user) return;
    const base = 'data/users/' + await user.id(), snap = await db.collection(base).get();
    const have = new Set(); let done = [];
    for (const d of snap.docs) {
      const v = d.data();
      if (v.kind === 'game') { const g = cleanGame(v); if (g) { have.add(g.t); if (!D.games.some(x => x.t === g.t)) D.games.push(g); } }
      else if (Array.isArray(v.done)) done = v.done.filter(x => typeof x === 'string');
    }
    const more = D.done.some(x => !done.includes(x));
    D.done = [...new Set([...D.done, ...done])]; save();
    cloud = { game: g => db.doc(`${base}/g${g.t}`).set({ kind: 'game', ...g }).catch(() => { }), done: () => db.doc(`${base}/lessons`).set({ kind: 'lessons', done: D.done }).catch(() => { }) };
    if (!snap.metadata?.fromCache) { for (const g of D.games) if (!have.has(g.t)) await cloud.game(g); if (more) await cloud.done(); }
    render();
  } catch { }
}
const myElo = () => { const r = replayElo(D.games); return r.length ? r.at(-1).elo : START_ELO; };
function markDone(id) { if (!D.done.includes(id)) { D.done.push(id); save(); cloud?.done(); } }
// Hạng theo Elo: tốt đi hết bàn thì thành vua
const RANKS = [['p', 0], ['n', 1000], ['b', 1250], ['r', 1500], ['q', 1800], ['k', 2100]].map(([a, b]) => [a, a, b]);
function rank(e) { let i = 0; while (i < 5 && e >= RANKS[i + 1][2]) i++; const lo = i ? RANKS[i][2] : 600, hi = RANKS[i + 1]?.[2]; return { t: RANKS[i][0], name: ten(RANKS[i][0]), next: RANKS[i + 1], pct: hi ? Math.max(3, Math.min(100, (e - lo) / (hi - lo) * 100)) : 100 }; }

/* ---------- Máy cờ ---------- */
let engine = null, engineErr = false;
async function boot() {
  const wait = e => Promise.race([e.ready.then(() => e), new Promise((_, no) => setTimeout(no, 25000))]);
  const attempt = make => new Promise((ok, no) => { let w; try { w = make(); } catch (e) { return no(e); } w.onerror = no; wait(new Engine(w)).then(ok, no); });
  const viaBlob = async url => { const t = await (await fetch(url)).text(); return attempt(() => new Worker(URL.createObjectURL(new Blob([t], { type: 'text/javascript' })))); };
  const tries = [
    () => attempt(() => new Worker('stockfish.js')),
    () => viaBlob('stockfish.js'),
    () => attempt(() => new Worker(URL.createObjectURL(new Blob(["importScripts('https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js')"], { type: 'text/javascript' }))))
  ];
  for (const t of tries) try { engine = await t(); break; } catch { }
  engineErr = !engine; render(); kick();
}
const cache = new Map();
// Phân tích một thế: {lines, score(theo Trắng)}
async function evaluate(fen, ms = 600, mp = 3) {
  const c = new Chess(fen);
  if (c.isGameOver()) return { lines: [], score: { end: c.isCheckmate() ? (c.turn() === 'w' ? -1 : 1) : 0 } };
  const k = key(fen), old = cache.get(k);
  if (old && old.ms >= ms) return old;
  if (!engine) return null;
  // Đang trong sách khai cuộc: xem thêm hướng và ưu tiên nước có trong bài học nếu điểm ngang nhau
  const bk = BOOK.get(k), lines = await engine.go('fen ' + fen, { mp: bk ? 6 : mp, ms });
  if (!lines || !lines.length) return null;
  if (bk && lines.every(l => l.cp !== undefined)) lines.sort((a, b) => b.cp + (bk.has(b.pv[0]) ? 40 : 0) - a.cp - (bk.has(a.pv[0]) ? 40 : 0));
  const r = { lines, score: toWhite(lines[0], c.turn()), ms }, has = new Set(lines.map(l => l.pv[0])), only = mp > 3 ? natural(c).filter(m => !has.has(m)) : [];
  if (only.length) r.lines = [...lines, ...(await engine.go('fen ' + fen, { mp: Math.min(3, only.length), ms: 250, only }) || []).map(l => ({ ...l, phu: true }))];   // chấm thêm vài nước dễ hiểu cho người mới
  cache.set(k, r); return r;
}
// Chấm nước mv ở thế fen. Điểm của nó và của nước tốt nhất phải lấy từ cùng một lượt nghĩ: máy nghĩ nông luôn thiên về bên sắp đi,
// nên đem điểm trước so với điểm sau thì nước hiền lành cũng bị chê oan. Trả về null nếu bị hủy giữa chừng.
async function mark(fen, mv, e, ms) {
  const side = new Chess(fen).turn(), pct = l => winPct(toWhite(l, side)) * (side === 'w' ? 1 : -1), top = a => a.sort((a, b) => pct(b) - pct(a)); let l = top(e.lines.filter(x => !x.phu));
  if (!l.some(x => x.pv[0] === mv)) l = top(await engine.go('fen ' + fen, { mp: 2, ms, only: [l[0].pv[0], mv] }) || []);
  const x = l.find(x => x.pv[0] === mv); if (!x) return null;
  const c = new Chess(fen); c.move(mv); let pv = x.pv.slice(1);
  if (pct(l[0]) - pct(x) >= 5 && pv.length < 5 && !c.isGameOver()) { const b = await evaluate(c.fen(), 300, 1); if (!b) return null; pv = b.lines[0].pv; }   // nước có vấn đề thì cần biết rõ đối thủ sẽ đáp ra sao
  if (!cache.has(key(c.fen())) && !c.isGameOver()) cache.set(key(c.fen()), { lines: pv.length ? [{ ...(x.mate === undefined ? { cp: -x.cp } : { mate: -x.mate }), pv }] : [], score: toWhite(x, side), ms: 1 });   // đủ cho thanh thế trận; cần kỹ hơn thì evaluate() tính lại
  return judge({ fen, mv, before: toWhite(l[0], side), after: toWhite(x, side), best: l[0], reply: pv.length ? { pv } : null, inBook: BOOK.get(key(fen))?.has(mv) });
}

/* ---------- Trạng thái ---------- */
// scr: sanh, doithu, ban (chọn bàn), tran (trong trận), khai (danh sách khai cuộc), bai (một bài), the (danh sách thế cờ), giai (một thế), tich
let stage = null, scr = 'sanh', back = 'sanh', dlg = null, fresh = true, flip = false, G = null, setup = null, L = null, T = null, preview = null, after = null;
const inGame = () => scr === 'tran';
// G: {kind, start, moves[lan], me, lv, rated, over:{res,why}|null, ply, info[], rev, wait: chờ bấm Bắt đầu, pass: số nước lúc bấm "Cứ đi", alt: đang xem gợi ý thứ mấy, look: việc đang soi}
const lvl = id => LEVELS.find(l => l.id === id);
function newGame({ lv, me, rated, moves = [], start = START, kind = 'thuong', them }) {
  engine?.clear(); preview = null; dlg = null; level = null;
  if (me === 'r') me = Math.random() < .5 ? 'w' : 'b';
  G = { kind, start, moves: [...moves], me, lv, rated: rated && kind === 'thuong', over: null, ply: moves.length, info: [], rev: null, wait: ['ngau', 'dau'].includes(kind) && !moves.length, alt: 0, ...them };
  flip = me === 'b'; persist(); go_('tran'); ui('ken', .8); kick();
}
const GIU = ['kind', 'start', 'moves', 'me', 'lv', 'rated', 'over', 'info', 'wait', 'pass', 'nhac', 'dau', 'hut', 'id', 'ghi', 'tang', 'hoi', 'lui'];   // phần của G được lưu lại
function persist() { D.cur = Object.fromEntries(GIU.map(k => [k, G[k]])); save(); }
// Bốc hai đội hình rồi nhờ máy cờ chọn thế cân nhất; đối thủ dễ thì để người chơi nhỉnh hơn một chút
let dealing = false;
async function deal(lv, me) {
  const want = { de: 120, vua: 50 }[lv] || 0; let best = null; dealing = true; render();
  try {
    for (let i = 0; i < 8; i++) {
      const fen = drawArmies(), l = engine && (await engine.go('fen ' + fen, { ms: 120 }))?.[0]; if (!l) { best ||= { fen }; break; }
      const d = Math.abs((l.mate !== undefined ? Math.sign(l.mate) * 3000 : l.cp) - (me === 'b' ? -want : want)); if (!best || d < best.d) best = { fen, d }; if (d < 45) break;
    }
  } finally { dealing = false; }
  return best.fen;
}
async function startGame(o) {
  if (dealing) return; if (o.me === 'r') o = { ...o, me: Math.random() < .5 ? 'w' : 'b' };
  if (o.kind !== 'ngau') return newGame(o);
  const from = scr, start = await deal(o.lv, o.me); if (scr === from) newGame({ ...o, start }); else render();
}
const WHY = { tran: ['Đủ năm trận tay đôi', 'Five duels won'], hang: ['Địch đầu hàng', 'They gave up'], han: ['Hết nước, tính điểm quân', 'Out of moves, pieces counted'], tot: ['Tốt về đích', 'A pawn got home'], ba: ['Đủ ba lần chiếu', 'Three checks'], doi: ['Vua lên tới đồi', 'King on the hill'], mate: ['Chiếu hết', 'Checkmate'], stale: ['Hết nước đi', 'Stalemate'], few: ['Không đủ quân để chiếu hết', 'Not enough pieces to mate'], rep: ['Lặp lại thế cờ ba lần', 'Threefold repetition'], fifty: ['Hòa theo luật 50 nước', 'Fifty-move rule'], quit: ['Bỏ dở ván', 'Game abandoned'], resign: ['Bạn xin thua', 'You resigned'], early: ['Ván kết thúc sớm', 'Ended early'] };
const whyText = w => WHY[w] ? t(...WHY[w]) : w;
function whyOver(c, me) {
  if (c.isCheckmate()) return { res: c.turn() === me ? 0 : 1, why: 'mate' };
  if (c.isStalemate()) return { res: .5, why: 'stale' };
  if (c.isInsufficientMaterial()) return { res: .5, why: 'few' };
  if (c.isThreefoldRepetition()) return { res: .5, why: 'rep' };
  if (c.isDraw()) return { res: .5, why: 'fifty' };
  return null;
}
function finish(over, quiet) {
  G.over = over; G.wait = false; engine?.clear(); if (over.res === 1 && G.kind === 'ngau') D.duel.ngau = (D.duel.ngau || 0) + 1;
  if (G.rated) {
    const before = myElo(), g = { t: Date.now(), lv: G.lv, opp: lvl(G.lv).elo, res: over.res, me: G.me, m: G.moves.join(' ') };
    D.games.push(g); G.id = g.t; over.d = myElo() - before; cloud?.game(g);
  }
  if (G.kind === 'thap') tinhThap(G); persist(); if (quiet) return; render();
  (stage?.idle() || Promise.resolve()).then(() => { setTimeout(() => G.over === over && stage?.ketThuc(over.res === 1 ? G.me : over.res ? null : other(G.me), over.res === 1), 250); setTimeout(() => { if (G.over !== over || !inGame() || dlg) return; dlg = 'ketqua'; ui(over.res === 1 ? 'mung' : 'do', over.res === 1 ? 1 : .8); render(); }, 1100); });
}
// Chế độ Đấu tay đôi: nước ăn quân phải qua một trận đấu; thua thì ghi thành nước ăn hụt
async function play(lan) {
  if (fighting) return; const g = G, n = g.moves.length, fen = chessAt(g.start, g.moves).fen(), m = new Chess(fen).move(lan), same = () => G === g && g.moves.length === n && inGame();
  g.wait = false; if (m.color === g.me) g.nhac = D.hints && !g.rated && advice(new Chess(fen))?.lan === m.lan ? n : -1;
  if ((g.kind === 'dau' || g.kind === 'thap' && phaiDau(g.tang, m)) && duels(fen, m)) { const win = await fight(m); if (win === null || !same()) return; if (!win) lan += HUT; }
  g.moves.push(lan); g.ply = n + 1; g.alt = 0; g.look = null; preview = null; if (g.kind === 'thap') sauNuoc(g);
  const over = g.kind === 'thap' ? ketThap(g) : whyOver(chessAt(g.start, g.moves), g.me);
  if (m.color !== g.me) $('say').textContent = `${lvl(g.lv).nick}: ${moveName(m)}`;
  if (over) finish(over); else { persist(); render(); }
  kick();
}
// Vòng xử lý: chấm nước của người chơi, cho máy đi, gợi ý hướng đi
let running = false, again = false;
async function kick() {
  if (running) { again = true; return; }
  running = true;
  do { again = false; try { await step(); } catch (e) { console.error(e); } } while (again);
  running = false;
}
async function step() {
  if (!engine) return;
  if (inGame() && G && !G.rev) {
    const g = G, n = g.moves.length, c = chessAt(g.start, g.moves), same = () => G === g && g.moves.length === n && inGame();
    if (g.wait || fighting) return;
    const goi = !g.rated && g.kind !== 'thap', cham_ = goi && g.kind !== 'dau';   // Leo tháp: tự nghĩ, bí thì xin. Đấu tay đôi: có gợi ý nhưng không chấm, vì thắng thua còn tùy trận đấu
    if (cham_ && n && !g.info[n - 1]) {
      const p = chessAt(g.start, g.moves, n - 1), fen = p.fen();
      if (p.turn() === g.me) {
        const e = await evaluate(fen), j = e && await mark(fen, g.moves[n - 1], e, 500);
        if (!same()) return; if (!j) { again = true; return; }
        g.info[n - 1] = j; ghiSo(g, n - 1, j, g.nhac !== n - 1);
        g.stamp = Date.now(); persist(); render(); ui('moc', .7); if (held()) ui('do', .5);
      }
    }
    if (g.over || held()) return;
    if (c.turn() !== g.me) {
      const t = Date.now(), m = g.kind === 'thap' ? await botMove(engine, TANG[g.tang].may, g.start, g.moves, hoiMay(g)) : await botMove(engine, lvl(g.lv), g.start, g.moves);
      if (!same()) return; if (!m) { again = true; return; }
      await new Promise(r => setTimeout(r, Math.max(0, 700 - (Date.now() - t), 1500 - (Date.now() - (g.stamp || 0))))); await stage?.idle();   // để con dấu kịp đọc rồi máy mới đi
      if (same() && !g.over && !g.wait) await play(m);
    } else if (goi && !cache.has(key(c.fen()))) { await evaluate(c.fen(), 900, 5); if (same()) render(); }
  } else if ((scr === 'bai' && L?.ask) || (inGame() && G?.rev && !G.rev.busy)) {
    const f = curFen(); if ((cache.get(key(f))?.ms || 0) < 600 && !new Chess(f).isGameOver()) { await evaluate(f); if (curFen() === f) render(); else again = true; }
  }
}
/* ---------- Phân tích cả ván ---------- */
async function review() {
  const g = G, r = g.rev = { busy: true, at: 0, ev: [], info: [] }; dlg = null; render();
  const c = new Chess(g.start), fens = [c.fen()]; for (const m of g.moves) { step_(c, m); fens.push(c.fen()); }
  for (let i = 0; i < fens.length; i++) {
    let e = null;
    for (let k = 0; k < 4 && !e; k++) { e = await evaluate(fens[i], 300, 3); if (G !== g) return; }
    if (!e) { g.rev = null; render(); return; }
    r.ev.push(e); r.at = i;
    if (i) {
      const m = g.moves[i - 1]; let j = m.endsWith(HUT) ? { cls: 'good', loss: 0, d: null } : null;
      for (let k = 0; k < 4 && !j; k++) { j = await mark(fens[i - 1], m, r.ev[i - 1], 250); if (G !== g) return; }
      if (!j) { g.rev = null; render(); return; } r.info.push(j);
    }
    $('tien')?.style.setProperty('--w', i / g.moves.length * 100 + '%');
  }
  r.busy = false; g.info = r.info; const goc = D.games.find(x => x.t === g.id) || g;
  if ((g.rated || g.kind === 'dau') && !goc.ghi) { goc.ghi = 1; r.info.forEach((j, i) => { if (j.d && sideOf(g, i) === g.me) ghiSo(g, i, j, true); }); }   // ván không có gợi ý thì tới lúc xem lại mới đóng dấu vào sổ kĩ năng
  persist();
  const mine = r.info.map((x, i) => ({ ...x, i })).filter(x => sideOf(g, x.i) === g.me);
  r.acc = mine.length ? mine.reduce((s, x) => s + accuracy(x.loss), 0) / mine.length : 100;
  r.key = mine.filter(x => phan(x).kind === 'khoan').sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.i - b.i);
  if (r.key.length) g.ply = r.key[0].i;
  render(); kick();
}
const sideOf = (g, i) => (new Chess(g.start).turn() === 'w') === (i % 2 === 0) ? 'w' : 'b';

/* ---------- Bài khai cuộc ---------- */
const lineMoves = (o, i) => { const l = o.lines[i]; return [...o.lines[0].moves.slice(0, l.from || 0), ...l.moves].map(s => { const k = s.indexOf('|'); return [s.slice(0, k), s.slice(k + 1)]; }); };
function openLesson(id, line = 0) {
  const o = OPENINGS.find(x => x.id === id), c = new Chess();
  const mv = lineMoves(o, line).map(([san, t]) => { const m = c.move(san); return { san, t, lan: m.lan }; });
  L = { o, line, mv, ply: 0, train: false, msg: null, ask: false, miss: 0 }; flip = o.side === 'b'; preview = null; engine?.clear();
}
function lessonMove(lan) {
  const want = L.mv[L.ply]; if (!want) return;
  if (want.lan === lan) { L.ply++; L.msg = null; lessonAuto(); }
  else {
    const f = curFen(), other = BOOK.get(key(f))?.has(lan); L.miss++;
    const san = new Chess(f).move(lan).san, n = L.miss;
    L.msg = () => (other ? t(`${san} cũng là nước hay, nhưng thuộc biến khác. `, `${san} is a good move too, but it belongs to another line. `) : t(`${san} không phải nước của bài này. `, `${san} is not the move of this line. `)) + (n > 1 ? t(`Nước đúng là ${want.san}.`, `The move is ${want.san}.`) : `${t('Gợi ý', 'Hint')}: ${reasons(f, want.lan)[0]}.`);
  }
  render();
}
function lessonAuto() {
  if (L.ply >= L.mv.length) { const id = L.o.id + '/' + L.line; if (!D.done.includes(id)) ui('vang', .8); markDone(id); return; }
  if (L.train && (L.ply % 2 ? 'b' : 'w') !== L.o.side) { const l = L, n = l.ply; setTimeout(() => { if (L === l && l.train && l.ply === n && scr === 'bai') { l.ply++; l.miss = 0; lessonAuto(); render(); } }, 650); }
}
/* ---------- Thế cờ ---------- */
function openTactic(i) { const t = TACTICS[i]; T = { i, t, moves: [], step: 0, ok: false, msg: null, hint: false, n: 0 }; flip = t.fen.split(' ')[1] === 'b'; preview = null; }
function tacticMove(lan) {
  const f = curFen(), m = new Chess(f).move(lan), q = T.t, strip = s => s.replace(/[+#]/g, '');
  const alt = !T.step && (q.alt || []).some(s => strip(s) === strip(m.san));
  if (strip(m.san) !== strip(q.sol[T.step]) && !alt) { T.msg = () => t(`${m.san} chưa phải nước mạnh nhất. Thử lại nhé.`, `${m.san} is not the strongest move. Try again.`); T.n++; if (T.n > 1) T.hint = true; render(); return; }
  T.moves.push(lan); T.step++; T.msg = null;
  const won = () => { T.ok = true; markDone('tac/' + q.id); stage?.idle().then(() => ui('vang')); };
  if (alt || T.step >= q.sol.length) won();
  else { const me = T; setTimeout(() => { if (T !== me) return; T.moves.push(new Chess(curFen()).move(q.sol[T.step]).lan); T.step++; if (T.step >= q.sol.length) won(); render(); }, 700); }
  render();
}

/* ---------- Leo tháp: luật ở thap.js, chữ và hình ở thap-hinh.js ---------- */
const TH = () => D.thap ||= moiLeo(), luat = g => g?.kind === 'thap' ? TANG[g.tang].luat : null, hoiMay = g => ({ pos: viTri(g.tang, g.start, g.moves), bien: luatCua(g.tang).bien });
let loiThap = null, cat = null;   // loiThap: lời khuyên đã xin {g, n: ở nước thứ mấy, l: dòng máy, null khi còn đang nghĩ}. cat: đồng hồ cát {g, n, con: còn mấy giây}
const thapDo = () => G.kind === 'thap' && !G.over && G.moves.length > 0 && G.tang === TH().tang && !TH().chon && !TH().het;   // đang đánh dở tầng này
function vaoTang() { const r = TH(), i = r.tang; if (r.chon || r.het) return; newGame({ lv: TANG[i].lv, me: 'w', kind: 'thap', start: mo(r, i), them: { tang: i, hoi: r.hoi, lui: r.lui } }); }
const ketThap = g => { const h = hetTang(g.tang, g.start, g.moves); return h && { res: h.ai ? +(h.ai === g.me) : .5, why: h.why }; };
// Vừa đi xong một nước: tới lúc thì viện binh vào bàn, lời khuyên cũ bỏ đi
function sauNuoc(g) { loiThap = null; g.bao = ''; if (luat(g) === 'vien' && !ketThap(g)) { const v = vienBinh(g.start, g.moves); if (v) { g.moves[g.moves.length - 1] += v; g.bao = t('Viện binh tới rồi! Mỗi bên thêm một quân.', 'Reinforcements! One new piece each.'); } } }
function tinhThap(g) {
  const r = TH(), ai = g.over.res === 1 ? 'w' : g.over.res ? null : 'b'; D.thap = xongTang(r, ai); const k = D.thapKy || { cao: 0, dinh: 0 };
  D.thapKy = { cao: Math.max(k.cao, D.thap.tang + 1), dinh: k.dinh + (D.thap.het === 'dinh' ? 1 : 0) };
}
async function xinLoi() {
  const g = G, n = g.moves.length; if (!g.hoi || !engine || loiThap?.n === n && loiThap.g === g) return; g.hoi--; persist(); const x = loiThap = { g, n, l: null }; render();
  const l = await engine.go(hoiMay(g).pos, { mp: 1, ms: 900, bien: hoiMay(g).bien }); if (loiThap !== x) return; if (!l?.length) { g.hoi++; loiThap = null; } else x.l = l[0]; render();
}
const khuyen = () => inGame() && loiThap?.g === G && loiThap.n === G.moves.length && live() ? loiThap : null;
// Đồng hồ cát: chỉ chạy khi thật sự tới lượt người chơi; nước đầu tiên không tính giờ
function xemCat() { const g = G, on = inGame() && luat(g) === 'gio' && live() && g.moves.length > 1 && sideOf(g, g.moves.length) === g.me; if (!on) cat = null; else if (cat?.g !== g || cat.n !== g.moves.length) cat = { g, n: g.moves.length, con: NGHI, keu: 6 }; }
setInterval(() => {
  if (!cat || dlg || fighting || document.hidden || stage?.busy) return; cat.con -= .1; const e = $('cat'), s = Math.ceil(cat.con); if (e) { e.style.setProperty('--k', Math.max(0, cat.con / NGHI)); e.lastElementChild.textContent = Math.max(0, s); e.classList.toggle('gap', s <= 5); }
  if (s <= 5 && s < cat.keu && s > 0) { cat.keu = s; ui('go', .8); } if (cat.con <= 0) hetGio();
}, 100);
async function hetGio() {
  const g = cat.g, n = cat.n; cat = null; const m = await botMove(engine, { depth: 3, mp: 14, temp: 220, wild: .4, book: 0 }, g.start, g.moves, hoiMay(g)); if (!m || G !== g || g.moves.length !== n || !inGame() || dlg) return;
  await play(m); g.bao = t('Hết giờ, quân tự chạy mất rồi!', 'Time ran out and a piece wandered off!'); render();
}
function thapMan() {
  const r = TH(), [h, tabs, k] = trangThap(r, D.thapKy || {}, lvl(TANG[r.tang].lv).nick, thapDo());
  return `<div data-k="thap"><div class="goctrai">${veLai()}</div><div class="tua lech">${bien(t('Leo tháp', 'Tower climb'), t(`Tầng ${r.tang + 1} trên ${TANG.length}`, `Floor ${r.tang + 1} of ${TANG.length}`))}</div>${so(h, { cls: 'trang-lon', key: k, tabs })}</div>`;
}

/* ---------- Sổ kĩ năng: xem so-tay.js ---------- */
const nhomKn = k => KN[k].n, dauKn = n => MUC.filter(k => nhomKn(k) === n).find(k => !D.done.includes('kn/' + k)) || MUC.find(k => nhomKn(k) === n);
let kng = { nhom: 'danh', xem: null }, B = null;   // kng: danh sách đang mở nhóm nào, bàn đang bày ví dụ của kĩ năng nào. B: bài đang tập
// Nước của người chơi vừa chấm xong: đúng thì đóng dấu kĩ năng, hụt thì giữ thế đó thành bài tập. tu: tự nghĩ ra, không đi theo mũi tên
function ghiSo(g, i, j, tu) {
  const v = phan(j); if (v.kind === 'dung') { const m = v.k ? dauMoi(D, v.k, tu) : []; if (m.length) { m.forEach(markDone); j.moi = m.some(x => x.endsWith('/tu')) && m.length === 1 ? 'tu' : 'dau'; g.dau = [...(g.dau || []), v.k]; } }
  else if (v.kind === 'khoan' && giuHut(D, j.d)) { g.hut = (g.hut || 0) + 1; save(); }
}
function moTap(k) {
  const ds = k === 'hut' ? baiHut(D) : baiCua(k); if (!ds.length) return; const i = k === 'hut' ? 0 : ds.findIndex(x => !D.done.includes(`kn/${k}/${x.i}`));
  B = { k, ds }; toiBai(Math.max(0, i)); go_('tap');
}
function toiBai(i) { const x = B.ds[i]; if (!x) return; Object.assign(B, { i, moves: [], buoc: 0, sai: 0, tro: 0, ok: false, nghi: false, msg: '', y: null, het: '', daDi: x.mv ? nho(tenNuoc(x.fen, x.mv)) : '' }); flip = x.fen.split(' ')[1] === 'b'; preview = null; engine?.clear(); }
async function tapDi(lan) {
  const b = B, x = b.ds[b.i], con = () => B === b && b.ds[b.i] === x && scr === 'tap', sai = (...h) => { b.sai++; b.msg = `<p class="xau">${h[0]}</p>${h[1] ? `<p>${h[1]}</p>` : ''}`; if (b.sai > 1 && !b.tro) b.tro = 1; render(); };
  if (b.nghi) return; const ten_ = tenNuoc(curFen(), lan);
  if (b.buoc) { const c = chessAt(x.fen, b.moves); c.move(lan); if (!c.isCheckmate()) return sai(t(`${ten_}: chưa hết.`, `${ten_}: not mate yet.`), t('Vua vẫn còn chỗ chạy hoặc có quân đỡ. Thử lại nhé.', 'The king can still run or be saved. Try again.')); b.moves.push(lan); return xongBai(); }
  b.nghi = true; b.msg = ''; render(); const r = await cham(x, lan, engine); if (!con()) return; b.nghi = false; if (!r) return render();
  if (r.r === 'khac') { b.msg = `<p>${t(`Nước này cũng tốt, là <b class="kn">${r.y.ten}</b>. Bài này tìm <b class="kn">${tenKn(b.k)}</b> nhé.`, `Good too: <b class="kn">${r.y.ten}</b>. This one is about <b class="kn">${tenKn(b.k)}</b>.`)}</p>`; return render(); }
  if (r.r === 'sai') { const j = r.l && await mark(x.fen, lan, { lines: [r.hay, r.l] }, 400); if (!con()) return; const v = j && verdict(j, t('đối thủ', 'your opponent')); return sai(t(`${ten_}: chưa đúng.`, `${ten_}: not quite.`), v?.text || t('Thử nước khác nhé.', 'Try another move.')); }
  b.moves = [lan]; b.y = r.y; if (b.k !== 'net') return xongBai();
  b.tro = 0; render(); await stage?.idle(); await new Promise(f => setTimeout(f, 450)); if (!con()) return; b.moves.push((lan === x.sol ? x.pv : r.l.pv)[1]); b.buoc = 1; render();   // dồn Vua: đối thủ đỡ một nước rồi mới chiếu hết được
}
function xongBai() {
  const b = B, x = b.ds[b.i]; b.ok = true; if (b.k === 'hut') { boHut(D, x.fen); save(); } else { const cu = b.ds.every(z => D.done.includes(`kn/${b.k}/${z.i}`)); markDone(`kn/${b.k}/${x.i}`); if (!cu && b.ds.every(z => D.done.includes(`kn/${b.k}/${z.i}`))) b.het = t(`Bạn đã giải hết ba thế ${nho(tenKn(b.k))}.`, `All three ${nho(tenKn(b.k))} puzzles solved.`); }
  render(); stage?.idle().then(() => B === b && ui('vang'));
}

/* ---------- Ván mẫu tự diễn ở sảnh: Morphy đánh trong nhà hát Opera, Paris 1858 ---------- */
const OPERA = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'.split(' ');
const demo = { c: new Chess(), i: 0, last: null, t: 0 };
const showDemo = () => ['sanh', 'doithu', 'ban', 'tich'].includes(scr);
function demoStep() {
  clearTimeout(demo.t); if (!showDemo()) return;
  const calm = !opt.amb || matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (calm) { while (demo.i < 20) demo.last = demo.c.move(OPERA[demo.i++]).lan; return; }
  demo.t = setTimeout(async () => {
    if (!showDemo() || document.hidden) return demoStep();
    await stage?.idle(); if (!showDemo()) return;
    if (demo.i >= OPERA.length) { demo.c = new Chess(); demo.i = 0; demo.last = null; } else demo.last = demo.c.move(OPERA[demo.i++]).lan;
    drawBoard(); demoStep();
  }, demo.i >= OPERA.length ? 4200 : demo.i ? 1500 : 2200);
}

/* ---------- Thế đang bày ---------- */
let peek = null, peekT = null;
const peekAt = o => { const c = new Chess(); lineMoves(o, 0).slice(0, 10).forEach(m => c.move(m[0])); return c; };
function cur() {
  if (scr === 'bai') return { c: chessAt(START, L.mv.map(m => m.lan), L.ply), last: L.mv[L.ply - 1]?.lan };
  if (scr === 'khai') return { c: peekAt(peek), last: null };
  if (scr === 'giai') return { c: chessAt(T.t.fen, T.moves), last: T.moves.at(-1) };
  if (scr === 'the') return { c: new Chess(peekT.fen), last: null };
  if (scr === 'thap') return { c: new Chess(mo(TH())), last: null };
  if (scr === 'kn') return { c: new Chess(baiCua(kng.xem)[0].fen), last: null };
  if (scr === 'tap') { const x = B.ds[B.i]; return { c: chessAt(x.fen, B.moves), last: B.moves.at(-1) || x.prev?.lan }; }
  if (inGame()) return { c: chessAt(G.start, G.moves, G.ply), last: G.moves[G.ply - 1] };
  return { c: demo.c, last: demo.last };
}
const curFen = () => cur().c.fen();
const live = () => G.ply === G.moves.length && !G.over;

// Nhớ kết quả của lần gọi gần nhất: khóa không đổi thì khỏi tính lại
const once = f => { let k, v; return (id, ...a) => id === k ? v : (v = f(...a), k = id, v); };

/* ---------- Mảnh ghép riêng của game (mảnh dùng chung nằm ở manh.js) ---------- */
const sign = d => (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d), other = c => c === 'w' ? 'b' : 'w';
const CU = () => t('Cụ Rùa', 'Old Tortoise'), foeName = () => lvl(G.lv).short;
const veLai = label => nut('ve', 've', label || t('Quay lại', 'Back')), banDo = () => stage?.maps.find(x => x.id === opt.map), tenBan = m => m ? t(m.name, m.en) : '';
const am = () => nut('sound', opt.snd ? 'loa' : 'cam', opt.snd ? t('Tắt âm thanh', 'Sound off') : t('Bật âm thanh', 'Sound on'));
const KIND = {   // ba kiểu chơi
  thuong: { icon: 'kiem', get name() { return t('Cờ thường', 'Classic chess'); }, get sub() { return t('4 đối thủ', '4 opponents'); } },
  ngau: { icon: 'xucxac', get name() { return t('Quân ngẫu nhiên', 'Random pieces'); }, get sub() { return t('bốc thăm', 'lucky draw'); }, get rule() { return t('Vua đứng yên, 15 quân còn lại bốc thăm. Luật cờ giữ nguyên.', 'The king stays, the other 15 pieces are drawn at random. Normal rules.'); } },
  dau: { icon: 'dich', get name() { return t('Đấu tay đôi', 'Duel mode'); }, get sub() { return t('góc nhìn thứ nhất', 'first person'); }, get rule() { return t('Muốn ăn quân thì phải thắng một trận tay đôi. Thua thì mất quân đang ăn.', 'To take a piece you must win a duel. Lose it and your piece is gone.'); } }
};

/* ---------- Sảnh ---------- */
function sanh() {
  const e = myElo(), r = rank(e), on = G.moves.length && !G.over, tac = D.done.filter(x => x.startsWith('tac/')).length, lines = OPENINGS.reduce((s, o) => s + o.lines.length, 0), hoc = OPENINGS.reduce((s, o) => s + o.lines.filter((_, i) => D.done.includes(o.id + '/' + i)).length, 0), MOI = k => D.thu[k] ? '' : t('MỚI', 'NEW');
  const l = lvl(G.lv), nuoc = Math.ceil(G.moves.length / 2);
  return `<div data-k="sanh"><div class="logo"><img src="${UI}logo-${lang()}.webp" alt="${t('Chiếu Hết', 'Checkmate')}" width="1156" height="493"></div>
  ${so(`<h2>${t('Hôm nay chơi gì?', 'What shall we play?')}</h2>${Object.entries(KIND).map(([k, v]) => muc('kieu', v.icon, v.name, v.sub, k, k !== 'thuong' && MOI(k))).join('')}${muc('thap', 'thap', t('Leo tháp', 'Tower climb'), t(`tầng ${TH().tang + 1}/${TANG.length}`, `floor ${TH().tang + 1}/${TANG.length}`), undefined, MOI('thap'))}${muc('hinh', 'nguoi', t('Quân nhân vật', 'Character pieces'), opt.hinh === 'nv' ? t('đang bật', 'on') : t('đang tắt', 'off'), undefined, MOI('hinh'))}<hr>
    ${muc('khai', 'sach', t('Khai cuộc', 'Openings'), `${hoc}/${lines}`)}${muc('the', 'set', t('Thế cờ', 'Puzzles'), `${tac}/${TACTICS.length}`)}${muc('kn', 'but', t('Sổ kĩ năng', 'Skill book'), t(`${soDau(D)}/${MUC.length} dấu`, `${soDau(D)}/${MUC.length} stamps`), undefined, MOI('kn'))}${stage ? muc('chonban', 'nui', t('Bàn cờ', 'Boards'), tenBan(banDo())) : ''}`, { cls: 'mucluc', tag: 'nav', label: t('Sảnh chính', 'Main menu'), key: 'muc' + lang() })}
  <div class="vaochoi">${on ? the('tiep', t('Chơi tiếp', 'Continue'), { chinh: 1, icon: 'sau', sub: G.kind === 'thap' ? t(`Leo tháp, tầng ${G.tang + 1}`, `Tower, floor ${G.tang + 1}`) : t(`${l.nick}, nước ${nuoc}`, `${l.nick}, move ${nuoc}`) }) : the('kieu', t('Vào chơi', 'Play'), { chinh: 1, icon: 'sau', arg: 'thuong' })}</div>
  <button class="hang-toi" data-act="tich" aria-label="${t(`Hạng ${r.name}, ${e} Elo. Xem thành tích`, `${r.name} rank, ${e} Elo. View achievements`)}">${mat('toi')}<span class="bien"><b>${t('Hạng ' + r.name, r.name + ' rank')}, ${e}</b>${thanh(r.pct)}</span></button>
  <div class="gocphai">${nut('lang', '', t('Switch to English', 'Chuyển sang tiếng Việt'), { arg: t('en', 'vi'), chu: t('VI', 'EN') })}${am()}${nut('dlg', 'caidat', t('Cài đặt', 'Settings'), { arg: 'caidat' })}</div></div>`;
}

/* ---------- Chọn đối thủ ---------- */
function doithu() {
  const s = setup, e = myElo(), n = D.games.length, l = lvl(s.lv), k = KIND[s.kind], f = r => sign(eloDelta(e, l.elo, r, n)), cam_ = [['w', phe('w')], ['b', phe('b')], ['r', t('Ngẫu nhiên', 'Random')]];
  const dong = (act, arg, icon, text, on, chu) => nut(act, icon, text, { arg, text, on, chu });
  return `<div class="man" data-k="doithu"><div class="goctrai">${veLai()}</div><div class="tua">${bien(s.kind === 'thuong' ? t('Chọn đối thủ', 'Choose an opponent') : k.name)}</div>
  <div class="day-anh" role="radiogroup" aria-label="${t('Đối thủ', 'Opponent')}">${LEVELS.map((v, i) => `<button class="the-anh" role="radio" aria-checked="${s.lv === v.id}" data-act="s-lv" data-arg="${v.id}" style="--d:${i}"><span class="nen mat-${v.id}"><img src="${UI}nv-${v.id}.webp" alt=""></span><img src="${UI}anhthe.webp" alt=""><span class="chu">${net('khoanh')}<b>${v.nick}</b><small>${v.name}, ${v.elo}</small></span></button>`).join('')}</div>
  <p class="manh-giay loi-nhan kieu-${s.kind}">${k.rule || `${l.nick}: ${l.note}`}</p>
  <div class="khay day${s.kind === 'thuong' ? '' : ' gon'}"><div class="nhom" role="group" aria-label="${t('Bạn cầm quân', 'Your side')}">${cam_.map(([a, x]) => `<button class="nut" role="radio" aria-checked="${s.me === a}" data-act="s-me" data-arg="${a}"><i>${a === 'r' ? hinh('xucxac') : quanTo('k', a)}</i><span>${x}</span></button>`).join('')}</div>
  ${s.kind === 'thuong' ? `<div class="nhom" role="group" aria-label="${t('Kiểu ván', 'Game type')}">${dong('s-rated', 0, 'goiy', t('Có Cụ Rùa chỉ', 'With hints'), !s.rated)}${dong('s-rated', 1, 'cup', s.rated ? t(`Thắng ${f(1)}, thua ${f(0)}`, `Win ${f(1)}, lose ${f(0)}`) : t('Tính Elo', 'Rated'), s.rated)}</div>` : ''}
  <div class="nhom" role="group" aria-label="${t('Hình quân cờ', 'Piece style')}">${nut('hinh', 'nguoi', t('Quân nhân vật', 'Character pieces'), { text: t('Quân nhân vật', 'Characters'), on: opt.hinh === 'nv' })}</div>
  <button class="buu" data-act="chonban"${stage ? '' : ' hidden'} aria-label="${t(`Bàn cờ: ${tenBan(banDo())}. Đổi bàn`, `Board: ${tenBan(banDo())}. Change`)}"><img src="assets/thumb-${opt.map}.webp" alt=""><span>${tenBan(banDo())}</span></button>
  ${the('start', dealing ? t('Đang bốc quân', 'Drawing pieces') : t('Vào trận', 'Start'), { chinh: 1, off: dealing })}</div></div>`;
}

/* ---------- Chọn bàn ---------- */
const TROI = { that: ['gio', 'Giờ thật', 'Real time'], sang: ['nang', 'Sáng', 'Morning'], chieu: ['lan', 'Chiều', 'Sunset'], toi: ['trang', 'Tối', 'Evening'], mua: ['mua', 'Mưa', 'Rain'] };   // ánh sáng bàn gỗ: theo đồng hồ hay cố định một buổi
function ban() {
  const m = banDo(); if (!stage) return `<div data-k="ban"><div class="goctrai">${veLai()}</div></div>`;
  return `<div data-k="ban"><div class="goctrai">${veLai()}</div>${m.theo ? `<div class="khay buoi" role="radiogroup" aria-label="${t('Ánh sáng', 'Light')}">${Object.entries(TROI).map(([k, [ic, v, e]]) => `<button class="nut" role="radio" aria-checked="${opt.troi === k}" data-act="troi" data-arg="${k}"><i>${hinh(ic)}</i><span>${t(v, e)}</span></button>`).join('')}</div>` : ''}
  <div class="tenban">${bien(tenBan(m), t(m.desc, m.enDesc))}${the('ve', t('Xong', 'Done'), { chinh: 1 })}</div>
  <div class="ke" role="radiogroup" aria-label="${t('Bàn cờ', 'Boards')}">${stage.maps.map(x => `<button class="buu" role="radio" aria-checked="${opt.map === x.id}" data-act="map" data-arg="${x.id}"><img src="assets/thumb-${x.id}.webp" alt="" width="360" height="240"><span>${tenBan(x)}</span></button>`).join('')}</div></div>`;
}

/* ---------- Trong trận: đồng hồ cờ phía trên ---------- */
// Quân đã ăn được của một phe, suy ra từ thế ban đầu, kèm phần hơn điểm nếu có
const count = (c, side) => { const k = {}; for (const p of c.board().flat()) if (p && p.color === side) k[p.type] = (k[p.type] || 0) + 1; return k; };
function took(c, side) {
  const foe = other(side), a = count(new Chess(G.start), foe), b = count(c, foe), mine = count(c, side), sum = k => Object.entries(k).reduce((s, [p, n]) => s + (p === 'k' ? 0 : VAL[p] * n), 0), hon = sum(mine) - sum(count(c, foe)); let h = '';
  for (const k of 'qrbn') b.p = (b.p || 0) + Math.max(0, (b[k] || 0) - (a[k] || 0));   // tốt đã phong cấp thì không tính là bị ăn
  for (const k of 'qrbnp') for (let i = (a[k] || 0) - (b[k] || 0); i > 0; i--) h += quan(k, foe);
  return `<div class="bat" aria-hidden="true">${h}${hon > 0 && h ? `<em>+${hon}</em>` : ''}</div>`;
}
// Tên khai cuộc của ván, kèm bài học gần nhất nếu có
const openingName = () => G.start !== START || G.kind === 'dau' ? null : tenMo(G.moves.slice(0, Math.min(24, G.ply)).join() + lang()), tenMo = once(function () { const c = new Chess(), f = []; let r = null; for (const m of G.moves.slice(0, Math.min(24, G.ply))) { c.move(m); f.push(c.fen()); r = NAMES.get(key(c.fen())) || r; } const v = tenVan(f); return v || r ? { ...r, name: v?.ten || OPENINGS.find(o => o.id === r.id).name } : null; });
let level = null;   // điểm thế trận lần chấm gần nhất: chưa chấm xong thế mới thì giữ, bọt nước không nhảy về giữa
function levelText(s, me) {
  const v = (s.end !== undefined ? s.end * 1e4 : s.mate !== undefined ? Math.sign(s.mate) * 1e4 : s.cp) * (me === 'w' ? 1 : -1), a = Math.abs(v), who = v > 0 ? t('Bạn', 'You') : foeName(), be = v > 0 ? 'are' : 'is';
  if (s.mate !== undefined && s.mate) return t(`${v > 0 ? 'Bạn' : foeName()} thắng sau ${Math.abs(s.mate)} nước`, `Mate in ${Math.abs(s.mate)} for ${v > 0 ? 'you' : foeName()}`);
  return a < 50 ? t('Cân bằng', 'Level') : a < 150 ? t(`${who} nhỉnh hơn`, `${who} ${be} slightly up`) : a < 400 ? t(`${who} đang hơn`, `${who} ${be} ahead`) : t(`${who} sắp thắng`, `${who} ${be} winning`);
}
function dongho(c) {
  const g = G, foe = other(g.me), l = lvl(g.lv), turn = live() ? c.turn() : null, show = (!g.rated || g.rev) && g.kind !== 'thap';
  level = c.isCheckmate() ? { end: c.turn() === 'w' ? -1 : 1 } : cache.get(key(c.fen()))?.score || level;
  const w = level ? (g.me === 'w' ? winPct(level) : 100 - winPct(level)) : 50, nghi = who => turn === who && !g.wait ? '<i class="nghi"></i>' : '';
  const msg = g.over ? g.kind === 'thap' ? g.over.res === 1 ? t('Qua tầng', 'Floor cleared') : g.over.res ? t('Hòa', 'Draw') : t('Thua rồi', 'Floor lost') : whyText(g.over.why) : !live() ? t('Xem lại nước cũ', 'Looking back') : g.wait ? t('Sẵn sàng?', 'Ready?') : held() ? t('Nghĩ lại nhé', 'Think again') : c.isCheck() ? (turn === g.me ? t('Bạn bị chiếu!', 'In check!') : t('Chiếu!', 'Check!')) : turn === g.me ? t('Đến lượt bạn', 'Your move') : engine ? t(`${l.short} đang nghĩ`, 'Thinking...') : engineErr ? t('Máy cờ chưa chạy', 'Engine not running') : t('Đang khởi động', 'Starting up');
  return `<div class="dongho${turn === g.me ? ' toi' : turn ? ' may' : ''}"><div class="than"><div class="ten"><b>${t('Bạn', 'You')}</b><small>${tall.matches ? '' : phe(g.me) + ', '}${myElo()}</small>${took(c, g.me)}</div>
  <div class="matso"><b${c.isCheck() && live() ? ' class="gap"' : ''}>${msg}</b>${show ? `<span class="thuy" aria-hidden="true"><i style="--x:${Math.max(11, Math.min(89, w)).toFixed(1)}%"></i></span><small>${level ? levelText(level, g.me) : t('Cân bằng', 'Level')}</small>` : g.kind === 'thap' ? `${mang(g.over ? TH().mang : D.thap.mang)}<small>${t(`Tầng ${g.tang + 1}`, `Floor ${g.tang + 1}`)}</small>` : `<small>${t('Ván tính Elo', 'Rated game')}</small>`}</div>
  <div class="ten phai"><b>${tall.matches ? l.short : l.nick}</b><small>${tall.matches ? '' : (l.id === 'gm' ? 'GM' : l.name) + ', '}${l.elo}</small>${took(c, foe)}</div></div>${mat('toi', 'trai', nghi(g.me))}${mat(g.lv, 'phai', nghi(foe))}</div>`;
}

/* ---------- Trong trận: sổ của Cụ Rùa ---------- */
const curua = (inner, tabs, k) => `<aside class="curua" aria-label="${CU()}"><img class="con" src="${UI}rua.webp" alt=""><b class="bang-ten">${CU()}</b>${so(mau(inner), { tabs, key: k + lang(), tag: 'div' })}</aside>`;
function planHtml(p, now) {
  const icon = (r, i) => quan(i.t, i.c, p.id === 'chieu' ? '' : r.state === 'xau' || r.state === 'duoc' ? r.state : p.id === 'giua' ? '' : i.on ? 'co' : 'chua');
  return `<h2${p.id === 'chieu' ? ' class="xau"' : ''}>${p.title}</h2>` + p.rows.map(r => `<button class="viec ${r.state}${r.k === now ? ' nay' : ''}${G.look === r.k ? ' soi' : ''}" data-act="look" data-arg="${r.k}" aria-pressed="${G.look === r.k}"${r.at.length ? '' : ' disabled'}><b class="ky">${net('vong', 'vongtron')}${r.k}${r.state === 'xong' ? net('tich', 'tichxanh') : ''}</b><span>${r.text}</span><span class="phai">${r.icons.map(i => icon(r, i)).join('') || (p.id === 'giua' ? `<span class="ko">${t('không có', 'none')}</span>` : '')}</span></button>`).join('');
}
const adviceHtml = h => `<div class="goiy"><span class="o">${quanTo(h.piece, h.color)}</span><div><strong>${h.title}</strong><p>${h.why}</p></div></div>`;
const ledgerHtml = (s, c) => { const cot = (cls, ten_, a, col, d) => `<div class="${cls}"><span class="hang">${a.length ? a.slice(0, 3).map(k => quanTo(k, col)).join('') : ''}</span><span>${ten_}<big>${d}</big></span></div>`, sum = a => a.reduce((x, k) => x + VAL[k], 0); return `<div class="sotien">${cot('duoc', t('Được', 'Win'), s.duoc, other(c), s.duoc.length ? '+' + sum(s.duoc) : '0')}${cot('mat', t('Mất', 'Lose'), s.mat, c, '−' + sum(s.mat))}</div>`; };
// Nút Vì sao mở hai trang: lời giải (kĩ năng gì, bản chất ra sao, khai cuộc nào) rồi mới diễn thử từng nước
const kyNang = (icon, cls, nhan_, ten_, them = '', k) => `<div class="ky-nang"><i class="${cls}">${icon ? hinh(icon) : hinhKn(k)}</i><span><small>${nhan_}</small><b>${ten_}</b>${them}</span></div>`;
function khaiHtml({ van, moi, re }) {
  if (!van && !re.length) return ''; const pc = x => x ? `<em>${x}</em>` : '';
  return `<hr><div class="khai-cuoc">${van ? kyNang('sach', 'sach', t('Khai cuộc', 'Opening'), van.ten, pc(van.pc)) : ''}${re.length ? `<p class="mo">${inGame() ? t(`Tùy ${foeName()} đáp mà thành:`, `It depends on ${foeName()}’s reply:`) : t('Tùy nước đáp mà thành:', 'It depends on the reply:')}</p><ul>${re.map(r => `<li>${quan(r.m.piece, r.m.color)}<span>${r.m.to}</span><b>${r.ten}</b>${pc(r.pc)}</li>`).join('')}</ul>` : van && moi ? `<p>${van.la}</p>` : ''}</div>`;
}
const whyHtml = p => { const d = p.story[0]; return `<h2>${t(`Vì sao ${nho(d.title)}?`, `Why ${nho(d.title)}?`)}</h2>${kyNang(null, d.nhom, t('Kĩ năng', 'Skill'), d.ten, '', d.k)}<p>${d.day}</p><p class="chot"><b class="kn">${t('Bản chất:', 'The idea:')}</b> ${d.la}</p>${khaiHtml(p.khai)}`; };
const playHtml = p => { const d = p.story[p.i - 1]; return `<h2>${t(`Diễn thử ${p.story.length} nước`, `Next ${p.story.length} moves`)}</h2><ol class="ke-tiep">${p.story.map((s, i) => `<li class="${i < p.i ? 'roi' : ''}${i === p.i - 1 ? ' nay' : ''}"><button data-act="toi" data-arg="${i + 1}"><span>${i + 1}.</span>${quanTo(s.p, s.c)}<span>${s.title}<small>${s.ten}</small></span></button></li>`).join('')}</ol><hr><p class="loi-nuoc">${p.het ? `<b class="kn">${t('Được gì?', 'So what?')}</b> ${p.ket}` : `<b class="kn">${d.ten}.</b> ${d.day}`}</p>`; };
const storyHtml = () => preview.dien ? playHtml(preview) : whyHtml(preview), storyKey = () => preview.dien ? 'dien' : 'vi' + preview.pv[0];
const veVan = () => scr === 'tap' ? t('Về bài tập', 'Back to puzzle') : t('Về ván cờ', 'Back to game'), storyTabs = () => preview.dien ? nhan('back', veVan(), { chinh: 1 }) + nhan('docLai', t('Đọc lại', 'Read again')) : nhan('dien', t('Diễn thử', 'Show me'), { chinh: 1 }) + nhan('back', veVan());
const storyKhay = () => preview.dien ? nut('toi', 'truoc', t('Lùi một nước', 'Back one move'), { arg: preview.i - 1, off: preview.i < 2 }) + nut('toi', 'sau', t('Tiến một nước', 'Forward one move'), { arg: preview.i + 1, off: preview.i >= preview.story.length && preview.het }) + nut('dien', 'lai', t('Diễn lại', 'Play again')) : '';
const tenNuoc = (fen, lan) => title(new Chess(fen).move(lan), 1);
// Vài hướng đi cho bài học và lúc phân tích ván
function options(fen) {
  const e = cache.get(key(fen)); if (new Chess(fen).isGameOver()) return '';
  if (!e) return `<p class="mo">${t('Để lão xem đã...', 'Let me look...')}</p>`;
  return `<div class="dsnuoc">${e.lines.slice(0, 3).map((l, i) => { const h = hint(fen, l.pv, null); return `<button data-act="pv" data-arg="${i}">${quanTo(h.piece, h.color)}<span>${tenNuoc(fen, l.pv[0])}<small>${h.why}</small></span></button>`; }).join('')}</div>`;
}
function graph(r) {
  const n = r.ev.length - 1 || 1, p = r.ev.map((e, i) => `${(i / n * 100).toFixed(2)},${(100 - (G.me === 'w' ? winPct(e.score) : 100 - winPct(e.score))).toFixed(1)}`);
  return `<svg id="graph" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${t('Biểu đồ thế trận qua từng nước, phần sáng là của bạn', 'Position graph move by move, the light part is yours')}"><polygon fill="#a9d6c1" points="0,100 ${p.join(' ')} 100,100"/><path d="M0 50H100" stroke="#ffffff55" vector-effect="non-scaling-stroke"/><path d="M${G.ply / n * 100} 0V100" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`;
}
// Mỗi lần vẽ, sổ và bàn cờ đều cần kế hoạch và gợi ý của cùng một thế: nhớ kết quả gần nhất, thế đổi mới tính lại
const planOf = once(plan), planNow = c => planOf([c.fen(), G.me, lang()].join(), c, G.me, G.start);
// Gợi ý đang hiện: nước dễ hiểu nhất trong các nước gần ngang nhau; bấm "Nước khác" thì xoay vòng
const advice = c => { const e = cache.get(key(c.fen())); return e?.lines.length ? adviceOf([c.fen(), G.me, G.alt, e.ms, lang()].join(), c, e) : null; }, adviceOf = once((c, e) => {
  const p = planNow(c), pool = rankMoves(c.fen(), e.lines, p, BOOK.get(key(c.fen()))).filter(x => x.loss < LIMIT), x = pool[(G.alt || 0) % pool.length];
  return { ...hint(c.fen(), x.l.pv, p), line: x.l, more: pool.length > 1, plan: p };
});
// Lời chấm một nước, giữ lại để khỏi tính nhiều lần trong một lượt vẽ
const daCham = new WeakMap(), phan = j => { const khoa = lang() + G.lv; let v = daCham.get(j); if (v?.khoa !== khoa) daCham.set(j, v = { ...verdict(j, foeName()), khoa }); return v; };
const lastInfo = () => { const n = G.ply; return n && sideOf(G, n - 1) === G.me ? G.info[n - 1] : null; };
// Đang giữ lại vì nước vừa đi hớ: chờ người chơi chọn Đi lại hay Cứ đi
const held = () => { const n = G.moves.length; return !!(inGame() && !G.rated && !G.rev && !G.over && D.warn && live() && G.pass !== n && lastInfo() && phan(lastInfo()).kind === 'khoan'); };
// Nội dung sổ trong trận: [chữ, nhãn giấy, khóa]; null khi ván không cho trợ giúp
function page(c) {
  const g = G, r = g.rev, n = g.ply, mineLast = n > 0 && sideOf(g, n - 1) === g.me, j = lastInfo();
  if (engineErr) return [`<h2>${t('Máy cờ chưa chạy', 'Engine not running')}</h2><p>${t('Khai cuộc và thế cờ vẫn học được.', 'Openings and puzzles still work.')}</p>`, nhan('retry', t('Thử lại', 'Try again'), { chinh: 1 }), 'loi'];
  if (r?.busy) return [`<h2>${t('Đang xem lại ván...', 'Reviewing...')}</h2><p class="mo">${t('Lão soát từng nước một.', 'I am checking every move.')}</p><span class="thanh" style="margin-top:.6em"><i id="tien" style="--w:0%"></i></span>`, '', 'ban'];
  if (preview) return [storyHtml(), storyTabs(), storyKey()];
  if (g.kind === 'thap' && !r) { const x = khuyen(), h = x?.l && hint(c.fen(), x.l.pv, null); return trangVan(g, c, foeName(), { loi: h && adviceHtml(h), dang: !!x && !x.l }); }
  if (g.rated && !r) return null;
  if (r) return reviewPage(c, r);
  if (g.over) return [`<h2>${g.over.res === 1 ? t('Đánh hay lắm!', 'Well played!') : g.over.res ? t('Ngang sức', 'Evenly matched') : t('Thua keo này...', 'Next time!')}</h2><p>${g.over.res === 1 ? t('Xem lại để biết nước nào đã giúp bạn thắng.', 'Look back to see which moves won it.') : t('Xem lại một chút sẽ học được nhiều.', 'A quick look back teaches a lot.')}</p>`, nhan('review', t('Xem lại ván', 'Review game'), { chinh: 1, off: !engine || !g.moves.length }) + nhan('doithu', t('Ván mới', 'New game')), 'het'];
  if (!live()) return [`<h2>${t('Đang xem nước cũ', 'Looking back')}</h2>${j ? `<p>${phan(j).text}</p>` : ''}`, nhan('go', t('Về hiện tại', 'Back to now'), { arg: g.moves.length, chinh: 1 }), 'cu' + n];
  if (g.wait) return waitPage();
  if (mineLast) {
    const v = j && phan(j);
    if (held()) return [`<h2 class="xau">${v.title}</h2><p>${v.text}</p>${v.so ? ledgerHtml(v.so, g.me) : ''}<div class="cho-dau"><span class="moi-dong">${dau(t('Khoan đã', 'Hold on'), 'khoan')}</span></div>`, nhan('undo', t('Đi lại', 'Take back'), { chinh: 1 }) + nhan('pass', t('Cứ đi', 'Keep it')), 'khoan' + n];
    const p = planNow(c);
    return [planHtml(p) + (v ? `<div class="cho-dau"><span class="moi-dong">${dau(v.kind === 'khoan' ? t('Khoan đã', 'Hold on') : v.title, v.kind)}</span></div><p class="duoi-dau">${v.ten ? `<b>${v.ten}</b>` : ''}<span>${v.text}</span></p>${j.moi ? `<p class="moi-so">${hinhKn(v.k)}${j.moi === 'tu' ? t('Tự nghĩ ra, ghi thêm vào sổ', 'Found on your own, noted') : t('Dấu mới trong sổ kĩ năng', 'New stamp in your skill book')}</p>` : ''}` : g.moves[n - 1].endsWith(HUT) ? `<hr><p>${t('Thua trận tay đôi, mất quân vừa lao vào.', 'You lost the duel, so the attacker is gone.')}</p>` : `<hr><p class="mo">${g.kind === 'dau' ? t(`Tới lượt ${foeName()}. Coi chừng bị thách đấu!`, `${foeName()} is up. A duel may be coming!`) : t('Để lão xem nước này...', 'Let me look at that...')}</p>`), '', 'xong' + n + !!v];
  }
  const h = c.turn() === g.me && D.hints ? advice(c) : null, p = h?.plan || planNow(c);
  if (c.turn() !== g.me) return [planHtml(p) + `<hr><p class="mo">${t(`${foeName()} đi trước. Chờ một chút.`, `${foeName()} moves first. One moment.`)}</p>`, '', 'dau' + n];
  const tail = D.hints ? h ? adviceHtml(h) : `<p class="mo">${t('Lão đang nghĩ giúp bạn...', 'Thinking for you...')}</p>` : `<p class="mo">${t('Bạn tự nghĩ nhé. Bí thì bấm Gợi ý.', 'Think for yourself. Press Hint if stuck.')}</p>`;
  return [planHtml(p, h?.job) + '<hr>' + tail, h ? nhan('why', t('Vì sao?', 'Why?'), { chinh: 1 }) + (h.more ? nhan('alt', t('Nước khác', 'Another move')) : '') : '', 'di' + n + (h ? h.lan : '')];
}
function waitPage() {
  const g = G, k = KIND[g.kind], go_ = nhan('begin', t('Bắt đầu', 'Start'), { chinh: 1 });
  if (g.kind === 'ngau') { const row = (name, side) => { const a = count(new Chess(g.start), side); return `<p>${name}</p><div class="doi-hinh">${'qrbnp'.split('').filter(x => a[x]).map(x => `<span>${quanTo(x, side)}${a[x]}</span>`).join('')}</div>`; }; return [`<h2>${t('Đội hình ván này', 'Your armies')}</h2>${row(t('Quân bạn', 'Yours'), g.me)}${row(t(`Quân ${foeName()}`, `${foeName()}'s`), other(g.me))}<hr><p class="mo">${t('Cách đi quân không đổi.', 'Pieces move as usual.')}</p>`, go_ + nhan('deal', t('Bốc lại', 'Draw again'), { off: dealing }), 'cho' + g.start]; }
  return [`<h2>${k.name}</h2><p>${t('Ăn quân nào là phải xuống bàn đánh nhau với quân đó.', 'Take a piece and you have to fight it.')}</p><p class="tot">${t('Thắng: ăn được quân.', 'Win: you take it.')}</p><p class="xau">${t('Thua: mất quân vừa lao vào.', 'Lose: your attacker is gone.')}</p><hr><p class="mo">${t('Vua không phải đánh. Chiếu hết vẫn là thắng ván.', 'Kings never fight. Checkmate still wins.')}</p>`, go_, 'cho'];
}
// Xem lại ván: ở thế ngay trước nước hớ thì đặt cạnh nhau nước đã đi (đỏ) và nước nên đi (xanh)
const slip = () => { const g = G, j = g.info[g.ply]; return g.rev && !g.rev.busy && g.ply < g.moves.length && sideOf(g, g.ply) === g.me && j?.d?.be && phan(j).kind === 'khoan' ? j : null; };
const docMoi = once(doc), docNuoc = (fen, lan) => docMoi([fen, lan, lang()].join(), fen, lan);
function reviewPage(c, r) {
  const g = G, j = slip(), last = g.ply && g.info[g.ply - 1], mine = g.ply && sideOf(g, g.ply - 1) === g.me; let h = `<h2>${t('Đi đúng', 'Accuracy')} ${r.acc.toFixed(0)}%</h2>${graph(r)}`;
  h += r.key.length ? `<p class="mo">${t('Mấy nước nên xem lại:', 'Worth a second look:')}</p><div class="cham-diem">${r.key.map(k => `<button data-act="go" data-arg="${k.i}" aria-current="${g.ply === k.i}">${t('Nước', 'Move')} ${Math.floor(k.i / 2) + 1}</button>`).join('')}</div>` : `<p class="tot">${t('Không có nước nào hớ nặng.', 'No serious mistakes.')}</p>`;
  if (j) { const fen = c.fen(), v = phan(j), b = docNuoc(fen, j.d.be); h += `<hr><p class="xau">${t('Đã đi', 'You played')}: ${tenNuoc(fen, j.d.mv)}</p><p>${v.text}</p><p class="tot">${t('Nên đi', 'Better')}: ${tenNuoc(fen, j.d.be)}</p><p><b class="kn">${b.ten}.</b> ${b.day}</p>`; }
  else if (last && mine) h += `<hr><p>${phan(last).text}</p>`; else if (g.ply) { const f = chessAt(g.start, g.moves, g.ply - 1).fen(), m = g.moves[g.ply - 1]; if (!m.endsWith(HUT)) { const d = docNuoc(f, m); h += `<hr><p>${foeName()}: ${nho(tenNuoc(f, m))}.</p><p><b class="kn">${d.ten}.</b> ${d.day}</p>`; } }
  if (g.ply === (r.key[0]?.i ?? g.moves.length)) h += vaoSo(g);   // chỉ ở trang mở đầu
  return [h, r.key.length ? nhan('nextSlip', t('Nước hớ kế tiếp', 'Next mistake'), { chinh: 1 }) : '', 'xem' + g.ply];
}

/* ---------- Trong trận: biên bản, khay nút ---------- */
function movesHtml(g) {
  const c = new Chess(g.start); let h = '';
  g.moves.forEach((m, i) => { if (c.turn() === 'w') h += `<span>${c.moveNumber()}</span>`; else if (!i) h += `<span>${c.moveNumber()}</span><span>…</span>`; const j = g.info[i], k = j && phan(j).kind, bad = k === 'khoan' ? j.loss < 20 ? '?' : '??' : k === 'tam' ? '?!' : '', s = step_(c, m); h += `<button data-act="go" data-arg="${i + 1}" aria-current="${g.ply === i + 1}"${s.miss ? ' class="hut"' : ''}>${s.san}${bad ? ` <i class="sai">${bad}</i>` : ''}</button>`; });
  return h || `<span style="grid-column:1/-1;text-align:center;padding:.5em">${t('Chưa có nước nào', 'No moves yet')}</span>`;
}
const KP = () => t('Biên bản', 'Moves');
const phieu = () => { const o = openingName(); return `<aside class="phieu cham" aria-label="${KP()}"><h3>${o ? o.name : KP()}${o?.id ? `<button data-act="lesson" data-arg="${o.id}/${o.line}">${t('Xem bài học', 'Open lesson')}</button>` : ''}</h3><div class="giay"><div class="nuocdi" id="moves">${movesHtml(G)}</div></div></aside>`; };
const NHIN = { cao: ['Góc cao', 'High'], ngoi: ['Sát bàn', 'Close'], tren: ['Từ trên', 'Top'] }, nhinT = v => t(...NHIN[v]);
const nhinNut = x => nut('nhin', 'nhin', t('Đổi góc nhìn', 'Change view'), x ? {} : { text: nhinT(opt.view) }), latNut = x => nut('flip', 'lat', t('Xoay bàn', 'Turn board'), x ? {} : { text: t('Xoay bàn', 'Turn') });
const buoc = (n, max, gon) => (gon ? '' : nut('go', 'dau', t('Về đầu', 'To start'), { arg: 0, off: n < 1 })) + nut('go', 'truoc', t('Lùi một nước', 'Back one move'), { arg: n - 1, off: n < 1 }) + nut('go', 'sau', t('Tiến một nước', 'Forward one move'), { arg: n + 1, off: n >= max }) + (gon ? '' : nut('go', 'cuoi', t('Tới cuối', 'To end'), { arg: max, off: n >= max }));
function tran() {
  const g = G, c = cur().c, r = g.rev, pg = page(c), d = tall.matches, dung = nut('dlg', 'dung', t('Tạm dừng', 'Pause'), { arg: 'dung', text: t('Dừng', 'Pause') }), kp = d ? nut('dlg', 'kypho', KP(), { arg: 'kypho', text: KP() }) : '';
  const k = preview ? storyKhay() : r?.busy ? '' : r || (g.over && g.moves.length) || !live() && !g.over ? buoc(g.ply, g.moves.length) + (g.over ? (coPhim(g) ? nut('phim', 'phim', t('Phim trận đấu', 'Match film')) : '') + (g.kind === 'thap' ? nut('thap', 'thap', t('Về tháp', 'To the tower')) : nut('doithu', 'lai', t('Ván mới', 'New game'))) : '') + nut('dlg', 'dung', t('Tạm dừng', 'Pause'), { arg: 'dung' })
    : g.kind === 'thap' ? nut('undo', 'lui', t('Đi lại', 'Undo'), { text: t(`Đi lại (${g.lui})`, `Undo (${g.lui})`), off: !g.lui || g.moves.length < 2 }) + nut('warn', 'canh', t('Cảnh báo', 'Warnings'), { text: t('Cảnh báo', 'Warnings'), on: D.warn }) + latNut() + (d ? '' : nhinNut()) + dung
    : (g.rated ? '' : nut('undo', 'lui', t('Đi lại', 'Undo'), { text: t('Đi lại', 'Undo'), off: !g.moves.some((_, i) => sideOf(g, i) === g.me) }) + nut('hints', 'goiy', t('Gợi ý', 'Hints'), { text: t('Gợi ý', 'Hints'), on: D.hints }) + nut('warn', 'canh', t('Cảnh báo', 'Warnings'), { text: t('Cảnh báo', 'Warnings'), on: D.warn })) + (g.rated || opt.view !== 'cao' ? nhinNut() : '') + (d ? '' : latNut()) + kp + (g.rated && !d ? nut('dlg', 'co', t('Xin thua', 'Resign'), { arg: 'xinthua', text: t('Xin thua', 'Resign'), off: !g.moves.length }) : '') + dung;
  return `<div class="${pg ? 'co-so' : ''}" data-k="tran">${dongho(c)}${pg ? curua(...pg) : ''}${!d && (opt.kp || r && !r.busy) ? phieu() : ''}${k ? `<div class="chinh-khay"><div class="khay${r || !live() ? ' nhieu' : ''}">${k}</div></div>` : ''}</div>`;
}

/* ---------- Khai cuộc ---------- */
const oDau = (n, ok, label) => `<span class="odau" role="img" aria-label="${label}">${Array.from({ length: n }, (_, i) => `<i class="${ok(i) ? 'co' : ''}"></i>`).join('')}</span>`;
function khai() {
  const row = o => { const has = i => D.done.includes(o.id + '/' + i), n = o.lines.filter((_, i) => has(i)).length; return `<button class="bai" data-act="lesson" data-arg="${o.id}/0" data-peek="${o.id}">${bieuNho(peekAt(o).board(), o.side === 'b')}<span><b>${o.name}</b><small>${o.style}</small>${oDau(o.lines.length, has, t(`Đã học ${n} trên ${o.lines.length} bài`, `${n} of ${o.lines.length} lines learned`))}</span></button>`; };
  return `<div data-k="khai"><div class="goctrai">${veLai()}</div><div class="tua lech">${bien(t('Khai cuộc', 'Openings'))}</div><div class="gocphai">${nut('dlg', 'hoi', t('Năm nguyên tắc khai cuộc', 'Five opening principles'), { arg: 'nguyentac' })}</div>
  ${so(['w', 'b'].map(s => `<div class="muc-lon">${quan('k', s)}<h2>${t('Khi bạn cầm ', 'When you play ')}${phe(s)}</h2></div><div class="bon">${OPENINGS.filter(o => o.side === s).map(row).join('')}</div>`).join(''), { cls: 'trang-lon', key: 'khai' + lang() })}</div>`;
}
const cam = s => t('bạn cầm ', 'you play ') + phe(s);
function bai() {
  const { o, mv, ply } = L, end = ply >= mv.length, m = mv[ply - 1], l = o.lines[L.line], fen = curFen(), mine = (ply % 2 ? 'b' : 'w') === o.side; let h = `<h2>${o.name}</h2>`, tabs = '';
  if (preview) { h = storyHtml(); tabs = storyTabs(); }
  else {
    h += !ply ? `<p>${o.intro}</p>` : `<p><b class="tot">${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'} ${m.san}</b> ${m.t}</p>`;
    if (L.msg) h += `<p class="xau">${L.msg()}</p>`;
    if (end) h += `<div class="cho-dau"><span class="moi-dong">${dau(L.train ? t('Thuộc bài', 'Learned') : t('Hết bài', 'The end'), 'dung')}</span></div>${l.trap ? `<p>${t('Đây là cái bẫy để nhận ra và tránh, đừng bắt chước.', 'This is a trap to recognise and avoid, not to copy.')}</p>` : ''}`; else if (L.train && mine) h += `<hr><p>${t('Đến lượt bạn. Đi nước tiếp theo của bài.', 'Your move. Play the next move of the line.')}</p>`;
    if (L.ask && !L.train) h += `<hr>${options(fen)}`;
    tabs = L.train ? nhan('study', t('Xem lại bài', 'Review line')) + (end ? nhan('train', t('Luyện lại', 'Again'), { chinh: 1 }) : '') : end ? (l.trap ? '' : nhan('train', t('Tự luyện', 'Practise'), { chinh: 1 }) + nhan('fromhere', t('Đánh với máy', 'Play from here'))) : nhan('go', ply ? t('Nước tiếp', 'Next move') : t('Bắt đầu', 'Begin'), { arg: ply + 1, chinh: 1 });
  }
  const cb = t('Các biến', 'Lines');
  return `<div class="co-so" data-k="bai"><div class="tua lech">${bien(mau(l.name), cam(o.side))}</div>${curua(h, tabs, preview ? 'pv' : `l${L.line}-${ply}-${L.train}-${L.miss}-${L.ask}`)}
  <aside class="phieu cham" aria-label="${cb}"><h3>${cb}</h3><div class="giay"><div class="nuocdi mot">${o.lines.map((x, i) => `<button data-act="line" data-arg="${i}" aria-current="${i === L.line}">${mau(x.name)}${D.done.includes(o.id + '/' + i) ? ' ✓' : ''}</button>`).join('')}</div>${L.train ? '' : `<div class="nuocdi" id="moves">${mv.map((x, i) => `${i % 2 ? '' : `<span>${i / 2 + 1}</span>`}<button data-act="go" data-arg="${i + 1}" aria-current="${ply === i + 1}">${x.san}</button>`).join('')}</div>`}</div></aside>
  <div class="chinh-khay"><div class="khay nhieu">${preview?.dien ? storyKhay() : L.train ? nut('study', 'sach', t('Xem lại bài', 'Review line'), { text: t('Xem bài', 'Review') }) : buoc(ply, mv.length, 1) + (l.trap ? '' : nut('train', 'but', t('Tự luyện', 'Practise'))) + nut('ask', 'goiy', t('Hỏi hướng đi khác', 'Ask for other moves'), { on: L.ask })}${nut('dlg', 'hoi', t('Ý tưởng cần nhớ', 'Key ideas'), { arg: 'ytuong' })}${tall.matches ? nut('dlg', 'kypho', cb, { arg: 'cacbien' }) : latNut(1)}${veLai(t('Danh sách khai cuộc', 'All openings'))}</div></div></div>`;
}

/* ---------- Thế cờ ---------- */
function theco() {
  return `<div data-k="the"><div class="goctrai">${veLai()}</div><div class="tua lech">${bien(t('Thế cờ', 'Puzzles'))}</div>${so(`<div class="cap-the">${TACTICS.map((x, i) => { const ok = D.done.includes('tac/' + x.id); return `<button class="cua${ok ? ' xong' : ''}" data-act="tac" data-arg="${i}" data-the="${i}"${ok ? ` aria-label="${x.name}, ${t('đã giải', 'solved')}"` : ''}><span class="so-the">${net('vong')}${i + 1}${ok ? net('tich', 'tichxanh') : ''}</span><span>${x.name}<small>${x.group}</small></span></button>`; }).join('')}</div>`, { cls: 'trang-lon', key: 'the' + lang() })}</div>`;
}
function giai() {
  const x = T.t, N = TACTICS.length; let h = `<h2>${x.name}</h2><p>${x.ask}</p>`, tabs = T.hint || T.ok ? '' : nhan('hint', t('Gợi ý', 'Hint'), { chinh: 1 });
  if (T.msg) h += `<p class="xau">${T.msg()}</p>`; if (T.hint && !T.ok) h += `<hr><p>${x.hint}</p>`;
  if (T.ok) { h = `<h2>${x.name}</h2><div class="cho-dau"><span class="moi-dong">${dau(t('Chính xác', 'Correct'), 'dung')}</span></div><p>${x.why}</p>`; tabs = nhan('tac', t('Thế tiếp theo', 'Next puzzle'), { arg: (T.i + 1) % N, chinh: 1 }); }
  return `<div class="co-so" data-k="giai"><div class="tua lech">${bien(`${t('Thế', 'Puzzle')} ${T.i + 1}`, cam(x.fen.split(' ')[1]))}</div>${curua(h, tabs, `t${T.i}-${T.step}-${T.n}-${T.hint}-${T.ok}`)}
  <div class="chinh-khay"><div class="khay">${nut('tac', 'truoc', t('Thế trước', 'Previous puzzle'), { arg: (T.i + N - 1) % N, text: t('Trước', 'Previous') })}${nut('tac', 'lai', t('Làm lại', 'Restart'), { arg: T.i, text: t('Làm lại', 'Restart') })}${latNut()}${nut('tac', 'sau', t('Thế sau', 'Next puzzle'), { arg: (T.i + 1) % N, text: t('Sau', 'Next') })}${nut('ve', 've', t('Danh sách thế cờ', 'All puzzles'), { text: t('Danh sách', 'List') })}</div></div></div>`;
}

/* ---------- Sổ kĩ năng: danh sách và bài tập ---------- */
function soKn() {
  const k = kng.xem; return `<div data-k="kn"><div class="goctrai">${veLai()}</div><div class="tua lech">${bien(t('Sổ kĩ năng', 'Skill book'), t(`${soDau(D)} trên ${MUC.length} dấu`, `${soDau(D)} of ${MUC.length} stamps`))}</div>${so(trangSo(D, kng.nhom), { cls: 'trang-lon', key: 'kn' + kng.nhom + lang() })}
  <p class="manh-giay nghia"><b>${tenKn(k)}</b>${laKn(k)}</p></div>`;
}
function tap() {
  const b = B, [h, tabs, k] = preview ? [storyHtml(), storyTabs(), storyKey()] : trangTap(b);
  return `<div class="co-so" data-k="tap"><div class="tua lech">${bien(b.k === 'hut' ? t('Chỗ đi hụt', 'Your slips') : tenKn(b.k), cam(b.ds[b.i].fen.split(' ')[1]))}</div>${curua(h, tabs, 'tap' + b.k + k)}
  <div class="chinh-khay"><div class="khay">${preview?.dien ? storyKhay() : nut('tapToi', 'truoc', t('Thế trước', 'Previous puzzle'), { arg: b.i - 1, off: !b.i, text: t('Trước', 'Previous') }) + nut('tapToi', 'lai', t('Làm lại', 'Restart'), { arg: b.i, text: t('Làm lại', 'Restart') }) + latNut() + nut('tapToi', 'sau', t('Thế sau', 'Next puzzle'), { arg: b.i + 1, off: b.i >= b.ds.length - 1, text: t('Sau', 'Next') }) + nut('ve', 'but', t('Sổ kĩ năng', 'Skill book'), { text: t('Về sổ', 'Skill book') })}</div></div></div>`;
}

/* ---------- Thành tích ---------- */
function medals() {
  const a = [...D.games].sort((x, y) => x.t - y.t), won = f => a.some(g => g.res === 1 && f(g)), all = o => o.lines.every((_, i) => D.done.includes(o.id + '/' + i)), tac = TACTICS.filter(x => D.done.includes('tac/' + x.id)).length, beat = l => t(`Hạ ${l.nick}`, `Beat ${l.short}`); let run = 0, best = 0; for (const g of a) { run = g.res === 1 ? run + 1 : 0; best = Math.max(best, run); }
  return [[t('Ra quân', 'First game'), a.length, 'co'], [t('Trận thắng đầu', 'First win'), won(() => 1), 'cup'], ...LEVELS.map((l, i) => [beat(l), won(g => g.lv === l.id), 'qpnrq'[i + 1], 1]), [t('Thắng ba ván liền', 'Three wins in a row'), best > 2, 'lua'], [t('Thắng khi cầm ', 'Win as ') + phe('b'), won(g => g.me === 'b'), 'k', 1], [t('Thuộc một khai cuộc', 'Master one opening'), OPENINGS.some(all), 'sach'], [t('Thuộc cả tám', 'Master all eight'), OPENINGS.every(all), 'mien'], [t('Phá thế đầu tiên', 'First puzzle solved'), tac, 'set'], [t('Phá hết thế cờ', 'All puzzles solved'), tac === TACTICS.length, 'sao'], [t('Thắng trận tay đôi', 'Win a duel'), D.duel.won, 'dich'], [t('Thắng ván Quân ngẫu nhiên', 'Win with random pieces'), D.duel.ngau, 'xucxac'], [t('Mười dấu kĩ năng', 'Ten skill stamps'), soDau(D) >= 10, 'but'], [t('Lên tới đỉnh tháp', 'Reach the top of the tower'), D.thapKy?.dinh, 'thap']];
}
function tich() {
  const r = replayElo(D.games), n = r.length, e = myElo(), k = rank(e), M = medals(), h2 = x => `<div class="muc-lon"><h2>${x}</h2></div>`;
  return `<div class="man" data-k="tich"><div class="goctrai">${veLai()}</div><div class="tua">${bien(t('Thành tích', 'Achievements'))}</div>${so(`<div class="hai"><div class="hang-lon">${vong(`<span class="anh">${quan(k.t, 'w')}</span>`)}<b>${t('Hạng ' + k.name, k.name + ' rank')}</b><b class="diem">${e}</b>${thanh(k.pct)}<small>${k.next ? t(`Còn ${k.next[2] - e} Elo nữa lên hạng ${ten(k.next[0])}`, `${k.next[2] - e} Elo to the ${ten(k.next[0])} rank`) : t('Hạng cao nhất', 'Top rank')}</small></div>
  <div>${n ? `${h2(t('Elo qua từng ván', 'Elo over time'))}<svg id="eg" role="img" aria-label="${t('Biểu đồ Elo', 'Elo graph')}"></svg>` : `${h2(t('Chưa có ván tính Elo', 'No rated games yet'))}<p>${t('Chọn "Tính Elo" ở màn chọn đối thủ để bắt đầu ghi điểm.', 'Pick “Rated” when choosing an opponent to start scoring.')}</p>`}
  <div class="doi" style="margin-top:.6em">${LEVELS.map(l => { const g = D.games.filter(x => x.lv === l.id), w = g.filter(x => x.res === 1).length; return `<div>${mat(l.id)}<span>${l.nick}</span><small>${g.length ? t(`thắng ${w}/${g.length}`, `won ${w}/${g.length}`) : t('chưa đấu', 'not played')}</small></div>`; }).join('')}</div></div></div>
  ${h2(t('Con dấu', 'Stamps'))}<div class="huys">${M.map(([x, ok, ic, p]) => `<div class="${ok ? '' : 'khoa'}"><i>${p ? quan(ic, 'w') : hinh(ic)}</i>${x}</div>`).join('')}</div>
  ${n ? `${h2(t('Ván gần đây', 'Recent games'))}${r.slice(-12).reverse().map(g => `<div class="van">${quan('k', g.me)}<span><b class="${g.res ? '' : 'thua'}">${g.res === 1 ? t('Thắng', 'Won') : g.res ? t('Hòa', 'Drew') : t('Thua', 'Lost')}</b> ${lvl(g.lv).nick}, ${sign(g.d)} Elo, ${new Date(g.t).toLocaleDateString(t('vi-VN', 'en-GB'))}</span>${stage ? nut('phim', 'phim', t('Phim trận đấu', 'Match film'), { arg: g.t, off: g.m.split(' ').length < 6 }) : ''}${nut('replay', 'sau', t('Xem lại ván', 'Replay game'), { arg: g.t, off: !g.m })}</div>`).join('')}` : ''}
  <p class="nhonho" style="margin-top:1.4em">${t('Thắng đối thủ mạnh hơn được nhiều điểm, thua đối thủ yếu hơn mất nhiều điểm. Mười ván đầu điểm đổi mạnh để tìm đúng trình độ. Elo của máy là mức ước lượng, không tương đương Elo FIDE. Quân ngẫu nhiên và Đấu tay đôi không tính Elo.', 'Beating a stronger opponent earns more, losing to a weaker one costs more. Points swing harder in your first ten games to find your level. The bots’ Elo is an estimate, not a FIDE rating. Random pieces and Duel mode are not rated.')}</p>`, { cls: 'trang-lon giuam', key: 'tich' + lang() })}</div>`;
}
function drawElo() {
  const s = $('eg'); if (!s) return; const v = [START_ELO, ...replayElo(D.games).map(g => g.elo)], W = s.clientWidth, H = s.clientHeight, f = parseFloat(getComputedStyle(s).fontSize) * .8, lo = Math.min(...v) - 20, hi = Math.max(...v) + 20, X = i => f * 3 + i / (v.length - 1) * (W - f * 4), Y = e => f * 1.1 + (hi - e) / (hi - lo) * (H - f * 2.2);
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = [lo + 20, hi - 20].map(e => `<path d="M${f * 2.8} ${Y(e)}H${W}" stroke="#22313b38" stroke-dasharray="4 5"/><text x="0" y="${Y(e) + f * .35}" font-size="${f}" fill="#5b6b74">${e}</text>`).join('') + `<polyline fill="none" stroke="#2c7a5b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${v.map((e, i) => X(i) + ',' + Y(e)).join(' ')}"/><circle cx="${X(v.length - 1)}" cy="${Y(v.at(-1))}" r="${f * .3}" fill="#c4372b"/>`;
}
const eloRo = new ResizeObserver(drawElo);

/* ---------- Hộp thoại ---------- */
const APP = '__TAURI_INTERNALS__' in window, FULL = document.fullscreenEnabled || document.webkitFullscreenEnabled, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const link = (u, x) => APP ? x : `<a href="${u}" target="_blank" rel="noopener">${x}</a>`;   // trong app thì không để liên kết đẩy cửa sổ game sang trang khác
let install = null, desk = null;
// Mở trong app Claude trên máy tính thì trang này cài được thành app riêng
async function desktop() {
  try {
    desk = await window.claude?.use?.('desktop'); if (!desk) return;
    if (desk.app?.dock) { const b = await (await fetch('assets/icon.png')).blob(), r = new FileReader(); r.onload = () => desk.app.dock.setIcon(r.result).catch(() => { }); r.readAsDataURL(b); }
    else { install = await desk.install?.state(); render(); }
  } catch { }
}
const phu = (name, inner, lenh = '', cls = '') => `<div class="phu ${cls}" data-k="${dlg}" role="dialog" aria-modal="true" aria-label="${name}">${so(`${cls === 'kq' ? '' : `<h2>${name}</h2>`}${inner}${lenh ? `<div class="lenh">${lenh}</div>` : ''}`, { cls: 'hop' + (cls === 'rong' ? ' rong' : ''), key: dlg + lang(), tag: 'div' })}</div>`;
const cong = (k, x) => oTich('opt', k, x, opt[k]), lua = (act, arg, x, on) => `<button class="lc" role="radio" aria-checked="${!!on}" data-act="${act}" data-arg="${arg}">${x}${net('khoanh')}</button>`;
const giua = x => `<p class="giua">${x}</p>`, tiep = () => the('dong', t('Chơi tiếp', 'Resume'), { chinh: 1 }), hieu = () => the('dong', t('Đã hiểu', 'Got it'), { chinh: 1 });
// Ván này ghi thêm gì vào Sổ kĩ năng: dấu mới, thế đi hụt để tập lại
const vaoSo = g => { const a = [...new Set(g.dau || [])], n = g.hut || 0; return a.length + n ? `<button class="vao-so" data-act="kn">${a.slice(0, 3).map(k => `<i class="${nhomKn(k)}">${hinhKn(k)}</i>`).join('') || `<i class="sach">${hinh('but')}</i>`}<span>${t('Sổ kĩ năng thêm', 'Skill book')}: ${[a.length && t(`${a.length} dấu`, `${a.length} new stamp${a.length > 1 ? 's' : ''}`), n && t(`${n} bài tập`, `${n} exercise${n > 1 ? 's' : ''}`)].filter(Boolean).join(', ')}</span></button>` : ''; };
const DLG = {
  dung: () => phu(t('Tạm dừng', 'Paused'), '', `${tiep()}${G.kind === 'thap' ? the('thap', t('Về tháp', 'To the tower')) : the('doithu', t('Ván mới', 'New game'))}${stage ? the('chonban', t('Đổi bàn cờ', 'Change board')) : ''}${the('dlg', t('Cài đặt', 'Settings'), { arg: 'caidat' })}${G.over || !G.moves.length ? '' : the('dlg', t('Xin thua', 'Resign'), { arg: 'xinthua' })}${the('sanh', t('Về sảnh', 'Main menu'))}`),
  caidat: () => phu(t('Cài đặt', 'Settings'), `${chon(t('Ngôn ngữ', 'Language'), lua('lang', 'vi', 'Tiếng Việt', lang() === 'vi') + lua('lang', 'en', 'English', lang() === 'en'))}
    ${chon(t('Hình quân', 'Pieces'), [['co', 'Cổ điển', 'Classic'], ['nv', 'Nhân vật', 'Characters']].map(([k, v, e]) => lua('hinh', k, t(v, e), opt.hinh === k)).join(''))}
    ${chon(t('Quân đi sau', 'Second army'), [['den', 'Đen', 'Black'], ['do', 'Đỏ', 'Red'], ['xanh', 'Xanh', 'Blue']].map(([k, v, e]) => lua('quan', k, t(v, e), opt.quan === k)).join(''))}
    ${chon(t('Góc nhìn', 'View'), Object.keys(NHIN).map(a => lua('view', a, nhinT(a), opt.view === a)).join(''))}<hr>
    ${cong('fx', t('Hoạt cảnh ăn quân', 'Capture animations'))}${cong('kp', t('Hiện biên bản ván cờ', 'Show the move list'))}${cong('amb', t('Chuyển động nền', 'Living backdrop'))}${cong('ref', t('Quân soi bóng mặt bàn', 'Board reflections'))}${cong('snd', t('Âm thanh', 'Sound'))}${FULL ? oTich('full', undefined, t('Toàn màn hình', 'Full screen'), isFull()) : ''}
    <label class="keo"><span>${t('Độ nhạy chuột khi đấu', 'Mouse speed in duels')}</span><input type="range" min="0.4" max="2.2" step="0.1" value="${opt.nhay}" data-set="nhay"></label>`,
    `${install === 'available' ? the('install', t('Cài thành app trên máy', 'Install as an app')) : ''}${the('dong', t('Xong', 'Done'), { chinh: 1 })}<p class="nhonho">${t('Máy cờ', 'Engine')} ${link('https://github.com/niklasf/stockfish.js', 'Stockfish.js')} (GPL v3), ${t('luật cờ', 'rules')} ${link('https://github.com/jhlywa/chess.js', 'chess.js')} (BSD), ${t('dựng hình', 'graphics')} ${link('https://threejs.org', 'Three.js')} (MIT).</p>`),
  xinthua: () => phu(t('Xin thua ván này?', 'Resign this game?'), giua(G.kind === 'thap' ? t('Bạn sẽ mất một mạng rồi đánh lại tầng này.', 'You will lose a life and play this floor again.') : G.rated ? t('Ván này tính Elo nên bạn sẽ bị trừ điểm.', 'This game is rated, so you will lose points.') : t('Ván này không ảnh hưởng tới Elo.', 'This game does not affect your Elo.')), tiep() + the('resign', t('Xin thua', 'Resign'))),
  bovan: () => phu(t('Bỏ ván đang dở?', 'Leave this game?'), giua(G.kind === 'thap' ? t('Ván Leo tháp đang dở sẽ tính là thua và mất một mạng.', 'Leaving a tower game counts as a loss and costs a life.') : t('Ván tính Elo đang dở sẽ bị xử thua.', 'An unfinished rated game counts as a loss.')), the('dong', t('Chơi tiếp ván cũ', 'Keep playing'), { chinh: 1 }) + the('bo', t('Bỏ ván', 'Leave game'))),
  leolai: () => phu(t('Leo lại từ tầng một?', 'Start over from floor one?'), giua(t('Đội quân và phần thưởng đang có sẽ mất.', 'You will lose your army and rewards.')), the('dong', t('Leo tiếp', 'Keep climbing'), { chinh: 1 }) + the('thapMoi', t('Leo lại', 'Start over'), { arg: 1 })),
  nguyentac: () => phu(t('Năm nguyên tắc khai cuộc', 'Five opening principles'), `<dl>${PRINCIPLES.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, hieu(), 'rong'),
  ytuong: () => phu(t('Ý tưởng cần nhớ', 'Key ideas'), `<ul>${L.o.ideas.map(x => `<li>${mau(x)}</li>`).join('')}</ul>`, hieu(), 'rong'),
  kypho: () => { const o = openingName(); return phu(KP(), `<div class="giay" style="max-height:40vh"><div class="nuocdi">${movesHtml(G)}</div></div>`, `${o?.id ? the('lesson', o.name, { arg: o.id + '/' + o.line }) : ''}${the('dong', t('Đóng', 'Close'), { chinh: 1 })}`); },
  cacbien: () => phu(t('Các biến', 'Lines'), '', L.o.lines.map((x, i) => the('line', mau(x.name), { arg: i, chinh: i === L.line })).join('')),
  ketqua: () => {
    if (G.kind === 'thap') { const o = G.over, r = TH(), x = o.res === 1 ? r.het === 'dinh' ? t('Tới đỉnh!', 'The top!') : t('Qua tầng!', 'Cleared!') : o.res ? t('Hòa cờ', 'A draw') : t('Thua rồi', 'Floor lost'); return phu(x, `<span class="moi-dong">${dau(x, o.res === 1 ? 'dung' : o.res ? 'tam' : 'khoan')}</span><p>${whyText(o.why)}. ${loiKet(G, r, lvl(G.lv).nick)}</p><p class="giua">${mang(r.mang)}</p>`, `${the('thap', o.res === 1 && !r.het ? t('Chọn thưởng', 'Pick a reward') : t('Về tháp', 'To the tower'), { chinh: 1 })}${coPhim(G) ? the('phim', t('Xem phim', 'Watch the film'), { icon: 'phim' }) : ''}${the('sanh', t('Về sảnh', 'Main menu'))}`, 'kq'); }
    const o = G.over, e = myElo(), k = rank(e), [x, cls] = o.res === 1 ? [o.why === 'mate' ? t('Chiếu hết!', 'Checkmate!') : t('Thắng rồi!', 'You won!'), 'dung'] : o.res ? [t('Hòa cờ', 'A draw'), 'tam'] : [t('Thua ván này', 'You lost'), 'khoan'];
    return phu(x, `<span class="moi-dong">${dau(x, cls)}</span><p>${o.res === 1 ? t(`Bạn đã hạ ${lvl(G.lv).nick}.`, `You beat ${lvl(G.lv).nick}.`) : o.res ? whyText(o.why) + '.' : t(`${whyText(o.why)}. ${lvl(G.lv).nick} thắng ván này.`, `${whyText(o.why)}. ${lvl(G.lv).nick} wins this one.`)}</p>${o.d !== undefined ? `<div class="elo">${vong(`<span class="anh">${quan(k.t, 'w')}</span>`)}<b>${e}</b><em class="${o.d < 0 ? 'xau' : 'tot'}">${sign(o.d)} Elo</em></div>${thanh(k.pct)}` : ''}${vaoSo(G)}`, `${the('rematch', t('Đấu lại', 'Rematch'), { chinh: 1 })}${coPhim(G) ? the('phim', t('Xem phim', 'Watch the film'), { icon: 'phim' }) : ''}${the('review', t('Xem lại ván', 'Review game'), { off: !engine || !G.moves.length })}${the('sanh', t('Về sảnh', 'Main menu'))}`, 'kq');
  }
};
/* ---------- Vẽ: so khung cũ và mới rồi chỉ sửa chỗ khác, để hoạt cảnh và tiêu điểm không bị ngắt ---------- */
function morph(a, b) {
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  kids(a, b);
}
function kids(a, b) {
  const nb = [...b.childNodes]; nb.forEach((n, i) => {
    const o = a.childNodes[i];
    if (!o) a.append(n);
    else if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || o.dataset?.k !== n.dataset?.k || o.nodeType === 1 && o.classList[0] !== n.classList[0]) o.replaceWith(n);
    else if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; }
    else if (o.id === 'eg') return;
    else if (!o.isEqualNode(n)) morph(o, n);
  });
  while (a.childNodes.length > nb.length) a.lastChild.remove();
}
const tpl = document.createElement('template');
const put = (el, h) => { tpl.innerHTML = h.replace(/>\s+</g, '><'); kids(el, tpl.content); };
const SCR = { thap: thapMan, sanh, doithu, ban, tran, khai, bai, the: theco, giai, kn: soKn, tap, tich };
let lastPly = '', hover = null, focusTo = null;
function render() {
  if (!G) return; const ui_ = $('ui'), had = document.activeElement?.closest?.('#ui,#over') ? { ...document.activeElement.dataset } : null;
  document.body.classList.toggle('doc', tall.matches); document.body.classList.toggle('danh', !!fighting); document.body.classList.toggle('nhoe', scr === 'doithu' || scr === 'tich'); if (stage) stage.S.nghi = scr === 'doithu' || scr === 'tich';
  if (fresh) { fresh = false; ui_.classList.add('moi'); clearTimeout(render.t); render.t = setTimeout(() => ui_.classList.remove('moi'), 1300); }
  put(ui_, SCR[scr]()); const was = $('over').firstChild; put($('over'), dlg ? DLG[dlg]() : ''); ui_.inert = !!dlg; $('stage').inert = !!dlg;
  if (dlg && $('over').firstChild !== was) $('over').querySelector(dlg === 'ketqua' ? '.lenh button' : 'button')?.focus({ preventScroll: true });
  else if (had?.act && !document.activeElement?.closest?.('#ui,#over')) (dlg ? $('over') : ui_).querySelector(`[data-act="${had.act}"]${had.arg !== undefined ? `[data-arg="${had.arg}"]` : ''}`)?.focus({ preventScroll: true });
  if ($('eg')) { eloRo.disconnect(); eloRo.observe($('eg')); }
  const mv = $('moves'); if (mv) { const box = mv.closest('.giay'), k = scr + (inGame() ? G.ply : L?.ply); if (k !== lastPly) { lastPly = k; const b = mv.querySelector('[aria-current=true]'); if (b) box.scrollTop = b.offsetTop - box.offsetTop - box.clientHeight / 2; } }
  document.querySelector('.ke-tiep .nay')?.scrollIntoView({ block: 'nearest' });   // sổ thấp thì dòng đang diễn luôn nằm trong tầm mắt
  if (scr === 'ban' && tall.matches) { const k = document.querySelector('.ke'), b = k?.querySelector('[aria-checked=true]'); if (b && render.map !== opt.map + dlg) { render.map = opt.map + dlg; k.scrollTo({ left: b.offsetLeft - (k.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); } } else render.map = '';
  hover = null; xemCat(); insets(); drawBoard();
}
const split = m => [m.slice(0, 2), m.slice(2, 4)];
const HIT = new Set(['hit', 'fork', 'pin']), hitAt = (fen, mv) => ideas(fen, mv).flatMap(i => HIT.has(i.k) ? i.at.filter(p => p.type !== 'k').map(p => p.square) : []);
// marks: from, to (ô sáng của gợi ý), look (ô đang soi), bad (quân sắp bị ăn). arrows: [{m, c: 'lam' | 'xanh' | 'do'}]
function drawBoard() {
  if (!G || fighting) return; const { c, last: lm } = cur(), last = lm && split(lm), fen = c.fen(), e = cache.get(key(fen)); let who = null, onMove = null, arrows = [], badge = null, fl = flip, marks = {};
  if (stage) stage.S.sound = opt.snd && ['tran', 'bai', 'giai', 'tap'].includes(scr);
  if (preview) { const p = preview, s = p.story[p.i - 1], ta = s.c === p.story[0].c; return setBoard({ fen: p.fens[p.i], last: split(p.pv[p.i - 1]), flip, who: null, arrows: s.ve.map(({ m, c }) => ({ m, c: (c === 'xanh') === ta ? 'xanh' : 'do' })), animate: true }); }   // xanh: bên đang được chỉ bài, đỏ: đối thủ
  const three = () => e.lines.slice(0, 3).map((l, i) => ({ m: l.pv[0], w: hover === null ? [.95, .5, .5][i] : i === hover ? .95 : 0 })).filter(a => a.w);
  if (inGame() && G.kind === 'thap' && !G.rev) {
    const g = G, mine = c.turn() === g.me, x = khuyen(); if (live() && mine && !dlg) { who = g.me; onMove = play; }
    if (x?.l) { arrows = [{ m: x.l.pv[0] }]; Object.assign(marks, { from: x.l.pv[0].slice(0, 2), to: x.l.pv[0].slice(2, 4) }); }
    let khuat = null; if (luat(g) === 'mu' && !g.over) { const nhin = thay(c, g.me); for (const q of c.isCheck() ? c.attackers(c.findPiece({ type: 'k', color: c.turn() })[0], other(c.turn())) : []) nhin.add(q); khuat = new Set(O64.filter(q => !nhin.has(q))); }
    if (D.warn && live()) marks.bad = danger(c, g.me).map(p => p.square).filter(() => !khuat);
    return setBoard({ fen, last: khuat ? last?.filter(q => !khuat.has(q)) : last, flip, who, onMove, arrows, marks, khuat, doi: luat(g) === 'doi', animate: true });
  } else if (inGame()) {
    const g = G, mine = c.turn() === g.me, j = lastInfo(), s = slip();
    if (live() && mine && !dlg) { who = g.me; onMove = play; }
    if (s) { arrows = [{ m: s.d.mv, c: 'do' }, { m: s.d.be }]; }
    else if (held()) { const v = phan(j); if (v.re) arrows = [{ m: v.re, c: 'do' }]; else if (v.be) arrows = [{ m: v.be }]; marks.bad = [v.at || (v.re && v.re.slice(2, 4))].filter(Boolean); }
    else if (!g.rated && !g.rev && !g.wait && live()) {
      const h = mine && D.hints && advice(c); if (D.warn) marks.bad = danger(c, g.me).map(p => p.square);
      if (h) { arrows = [{ m: h.lan }]; Object.assign(marks, { from: h.from, to: h.to, bad: [...(marks.bad || []), ...h.hit] }); }
      if (!mine && j?.d && phan(j).kind === 'dung') { const a = hitAt(j.d.fen, j.d.mv), sq = j.d.mv.slice(2, 4); arrows = a.slice(0, 2).map(q => ({ m: sq + q, c: 'xanh' })); marks.bad = [...(marks.bad || []), ...a]; }
      if (g.look) marks.look = planNow(c).rows.find(r => r.k === g.look)?.at;
    }
    if (j?.d && last && !s && (!g.rated || g.rev) && (c.turn() !== g.me || g.rev)) badge = { sq: last[1], kind: phan(j).kind };
  } else if (scr === 'bai') {
    const mine = L.ply % 2 ? 'b' : 'w'; if (L.ply < L.mv.length && (!L.train || mine === L.o.side)) { who = mine; onMove = lessonMove; }
    if (L.ask && !L.train && e) arrows = three(); else if (L.mv[L.ply] && (!L.train || L.miss > 1)) arrows = [{ m: L.mv[L.ply].lan }];
  } else if (scr === 'giai') { if (!T.ok && T.step % 2 === 0) { who = c.turn(); onMove = tacticMove; } }
  else if (scr === 'tap') {
    const b = B, x = b.ds[b.i], dung = b.buoc ? b.moves[0] === x.sol && x.pv[2] : x.sol; if (!b.ok && !b.nghi && !(b.moves.length % 2)) { who = c.turn(); onMove = tapDi; }
    if (b.ok) arrows = (b.k === 'net' ? [] : b.y?.ve || []).map(a => ({ m: a.m, c: a.c })); else if (b.tro && dung && !(b.moves.length % 2)) { Object.assign(marks, { from: dung.slice(0, 2), to: b.tro > 1 ? dung.slice(2, 4) : null }); if (b.tro > 1) arrows = [{ m: dung }]; }
  } else if (scr === 'kn') { arrows = [{ m: baiCua(kng.xem)[0].sol }]; fl = c.turn() === 'b'; }
  else fl = scr === 'khai' ? peek.side === 'b' : scr === 'the' ? c.turn() === 'b' : false;
  setBoard({ fen, last, flip: fl, who, onMove, arrows, badge, marks, animate: true });
}

/* ---------- Góc máy và khoảng chừa cho từng màn ---------- */
const POSE = { sanh: { yaw: .56, pitch: .44, fit: 1.12, drift: .20 }, doithu: { yaw: -.50, pitch: .40, fit: 1.3 }, tich: { yaw: -.50, pitch: .40, fit: 1.3 }, ban: { yaw: .42, pitch: .46, fit: 1.12, drift: .26 }, khai: { yaw: .20, pitch: .98, fit: 1.2 }, the: { yaw: .20, pitch: .98, fit: 1.2 }, kn: { yaw: .20, pitch: .98, fit: 1.2 }, thap: { yaw: .20, pitch: .98, fit: 1.2 } };
let posed = '';
function insets(now) {
  const u = parseFloat(getComputedStyle($('ui')).fontSize), d = tall.matches, has = s => !!document.querySelector('#ui ' + s); let i;
  if (fighting) i = { t: 1, b: 1, l: 0, r: 0 }; else if (['tran', 'bai', 'giai', 'tap'].includes(scr)) i = d ? { t: has('.curua') ? scr === 'tran' ? 6.2 : 5 : 13, b: has('.curua') ? 24.4 : 16, l: .3, r: .3 } : low.matches ? { t: 5.4, b: 5, l: has('.curua') ? 21.6 : 2, r: has('.phieu') ? 12.6 : 2 } : { t: scr === 'tran' ? 8.2 : 6, b: 8.2, l: has('.curua') ? 26 : 4, r: has('.phieu') ? 16 : 4 };
  else i = { sanh: d ? { t: 11.5, b: 33, l: 0, r: 0 } : { t: 2, b: 5, l: low.matches ? 22 : 27, r: 1 }, doithu: { t: 4, b: 4, l: 0, r: 0 }, tich: { t: 4, b: 4, l: 0, r: 0 }, ban: d ? { t: 6, b: 18, l: 0, r: 0 } : low.matches ? { t: 5, b: 13, l: 6, r: 6 } : { t: banDo()?.theo ? 8 : 4.5, b: 18, l: 6, r: 6 }, khai: d ? { t: 6, b: 6, l: 0, r: 0 } : { t: 3, b: 2, l: 47, r: 2 }, the: d ? { t: 6, b: 6, l: 0, r: 0 } : { t: 3, b: 2, l: 47, r: 2 }, kn: d ? { t: 6, b: 6, l: 0, r: 0 } : { t: 2, b: 9, l: 47, r: 2 }, thap: d ? { t: 6, b: 6, l: 0, r: 0 } : { t: 3, b: 2, l: 47, r: 2 } }[scr];
  $('ui').style.setProperty('--giua', `calc(50% + ${(i.l - i.r) / 2}em)`); for (const k in i) i[k] *= u; stage?.insets(i, now);
  const p = POSE[scr] ? scr : 'tran', id = (p === 'tran' ? scr : p + opt.map) + d + opt.amb; if (!stage || posed === id) return; posed = id;
  const least = Math.max(POSE[p]?.pitch || 0, { codien: .70, bango: .40 }[opt.map] || 0);   // hai cảnh trong nhà không nhìn quá thấp: lộ mép phông
  stage.pose(POSE[scr] ? { ...POSE[scr], ...(d && ['sanh', 'doithu'].includes(scr) ? { fit: 1.05 } : {}), pitch: least } : null, d ? 1 : 1.02); if (now) Object.assign(stage.S, { pitch: stage.S.pitchTo, yaw: stage.S.yawTo, flat: stage.S.flatTo, fit: stage.S.fitTo });
}

/* ---------- Trận tay đôi ---------- */
// Trả true nếu quân ăn thắng, false nếu thua, null nếu bỏ ngang (rời màn, mất bàn 3D)
let fighting = null;
async function fight(m) {
  const { c } = cur(); setBoard({ fen: c.fen(), last: null, flip, who: null, animate: false });   // dẹp gợi ý, ô sáng; bàn chỉ còn quân
  fighting = m; render(); let r = null;
  try {
    const { duel } = await import('./dau/index.js');
    r = await duel({ stage, el: $('dau'), m, me: G.me, level: lvl(G.lv), sound: (n, v) => opt.snd && sfx(n, v), keys: (D.duel.played || 0) < 4, dark: opt.quan, speed: opt.nhay, do: G.kind === 'thap' ? { kiem: TH().kiem, giap: TH().giap, tay: G.lv === 'gm' ? 'kho' : 'vua' } : null });
    D.duel.played = (D.duel.played || 0) + 1; if (r.mine && !r.dice) D.duel.won = (D.duel.won || 0) + 1; save();
  } catch (e) { console.error(e); stage?.firstPerson(null); $('dau').hidden = true; } finally { fighting = null; insets(); }
  return r && r.attWins;
}

/* ---------- Phim trận đấu: xem chieu-phim.js ---------- */
const coPhim = g => !!stage && g.moves.length > 5 && coAn(g.start + g.moves.length + g.moves.at(-1), g), coAn = once(g => { const c = new Chess(g.start); return g.moves.some(m => { const v = step_(c, m); return !m.includes(HUT) && (v.captured || c.isCheckmate()); }); });   // có pha ăn quân nào để quay không
async function xemPhim(g = G) {
  if (!stage || fighting) return; engine?.clear(); dlg = null; preview = null; fighting = { phim: true }; render(); const o = g.over, so_ = Math.ceil(g.moves.length / 2), why = o && WHY[o.why] ? whyText(o.why) : '';
  try {
    const { chieuPhim } = await import('./chieu-phim.js'); await stage.idle();
    if (window.claude?.use) khungTai();   // hỏi trước, lúc phim hết là có sẵn
    await chieuPhim({ stage, el: $('phim'), am: opt.snd, luu: luuPhim, van: { start: g.start, moves: g.moves, me: g.me, flip: g.me === 'b', lv: g.lv, toi: t('Bạn', 'You'), dich: lvl(g.lv).nick, ket: { chu: o?.res === 1 ? t('Thắng', 'You win') : o?.res === .5 ? t('Hòa', 'A draw') : o ? t('Thua', 'Defeat') : t('Còn tiếp', 'To be continued'), kieu: o?.res === 1 ? 'dung' : o?.res === 0 ? 'khoan' : 'tam', nho: why ? t(`${why}, sau ${so_} nước`, `${why}, after ${so_} moves`) : t(`${so_} nước`, `${so_} moves`) } } });
  } catch (e) { console.error(e); stage.firstPerson(null); stage.quayPhim(null); stage.S.onEye = null; $('phim').hidden = true; }
  finally { fighting = null; posed = ''; flip = inGame() ? G.me === 'b' : flip; insets(); render(); kick(); }
}
// Trang chơi thử trên claude.ai không cho tự tải file, phải nhờ khung trang hỏi người xem. Trả null khi trang đang mở không lưu được
const khungTai = () => window.claude.use('downloads').catch(() => null);
// Trong app thì ghi thẳng vào thư mục Video (lệnh luu_phim trong src-tauri/src/main.rs); trên trình duyệt thì tải về. Trả câu báo cho người xem
async function luuPhim(blob, duoi) {
  const d = new Date(), h = x => String(x).padStart(2, '0'), ten = `Chieu Het ${d.getFullYear()}-${h(d.getMonth() + 1)}-${h(d.getDate())} ${h(d.getHours())}h${h(d.getMinutes())}.${duoi}`;
  if (APP) try { const p = await window.__TAURI_INTERNALS__.invoke('luu_phim', new Uint8Array(await blob.arrayBuffer()), { headers: { ten } }); window.__TAURI_INTERNALS__.invoke('mo_phim', { ten }).catch(() => { }); return t(`Đã lưu vào ${p}`, `Saved to ${p}`); } catch (e) { console.error(e); return t('Không ghi được file. Thử chụp màn hình bằng Win + G nhé.', 'Could not write the file. Try recording with Win + G.'); }
  if (window.claude?.use) try { await (await khungTai()).save({ filename: ten, data: blob }); return t('Đã lưu video.', 'Video saved.'); } catch (e) { return e?.code === 'declined' ? '' : t('Trang này không cho lưu video. Bản cài trên Windows thì lưu được.', 'This page cannot save videos. The Windows app can.'); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return t('Đang tải về, xem trong thư mục Tải xuống.', 'Downloading. Look in your downloads folder.');
}

/* ---------- Sự kiện ---------- */
const ui = (n = 'go', v = .55) => opt.snd && sfx(n, v);
function go_(s) { if (s !== scr) { fresh = true; preview = null; } scr = s; dlg = null; const h = s === 'bai' ? L.o.id : { khai: 'khai-cuoc', the: 'the-co', tich: 'thanh-tich', ban: 'ban-co', doithu: 'doi-thu', tran: 'tran', giai: 'the-co', kn: 'so-ki-nang', tap: 'so-ki-nang', thap: 'leo-thap' }[s] || ''; selfHash = h ? '#' + h : ''; if (location.hash !== selfHash) { if (h) location.hash = h; else history.replaceState(null, '', location.pathname + location.search); } render(); kick(); demoStep(); }
function go(n) {
  preview = null;
  if (scr === 'bai') { L.ply = Math.max(0, Math.min(L.mv.length, n)); L.msg = null; L.miss = 0; if (L.ply === L.mv.length) lessonAuto(); } else if (inGame()) { G.ply = Math.max(0, Math.min(G.moves.length, n)); G.look = null; if (dlg === 'kypho') dlg = null; }
  render(); kick();
}
/* ---------- Vì sao: đọc lời giải trước, diễn thử sau ---------- */
const DIEN = 5, goiPhe = c => inGame() ? c === G.me ? t('bạn', 'you') : foeName() : phe(c);
// preview: {fen, l: dòng máy, i: đang ở nước thứ mấy, dien: đang diễn hay đang đọc, het: diễn xong rồi, story, fens, pv, ket: được gì, khai: khai cuộc quanh nước này}
function giaiThich(p) {
  const c = new Chess(p.fen); p.story = story(p.fen, p.l.pv, { n: DIEN, mate: p.l.mate, prev: p.prev }); p.pv = p.story.map(s => s.lan); p.fens = [p.fen, ...p.pv.map(m => (c.move(m), c.fen()))]; p.ket = outcome(p.fen, p.l, DIEN, goiPhe, p.prev);
}
async function openWhy(l, c = cur().c, truoc) {
  const h = c.history({ verbose: true }), p = { fen: c.fen(), l: { ...l, pv: [...l.pv] }, i: 1, dien: false, het: false, luot: 0, prev: h.at(-1) || truoc }; giaiThich(p);
  const van = h.map(m => m.after), co = van.length < 20 && (scr === 'bai' || G.start === START && G.kind !== 'ngau'), v = co ? tenVan([...van, p.fens[1]]) : null;
  p.khai = { van: v, moi: van.length < 10 || v?.ten !== tenVan(van)?.ten, re: co ? nhanh(p.fens[1]) : [] }; preview = p; render();
  while (preview === p && p.l.pv.length < DIEN) {   // máy tính ngắn quá thì nghĩ tiếp từ cuối dòng, cho đủ nước để diễn
    const n = new Chess(p.fen); p.l.pv.forEach(m => n.move(m)); const e = n.isGameOver() ? null : await evaluate(n.fen(), 250, 1); if (!e?.lines.length || preview !== p) return;
    p.l.pv.push(...e.lines[0].pv); giaiThich(p); render();
  }
}
// Tự lật từng nước, đủ chậm để kịp đọc; bấm vào nước nào hay nút lùi, tiến thì thôi tự lật
async function dien(p) {
  Object.assign(p, { dien: true, i: 1, het: false }); const luot = ++p.luot, con = () => preview === p && p.luot === luot; render();
  while (con() && !p.het) { await stage?.idle(); await new Promise(r => setTimeout(r, 1300 + p.story[p.i - 1].day.length * 24)); if (!con()) return; if (p.i < p.story.length) p.i++; else p.het = true; render(); }
}
const dangdo = () => (G.rated || G.kind === 'thap') && !G.over && G.moves.length > 1;
// Bỏ dở ván tính điểm hay ván Leo tháp = thua; hỏi trước rồi mới làm việc tiếp theo
function safe(f) { if (dangdo()) { after = f; dlg = 'bovan'; } else f(); }
const kieuCua = g => KIND[g.kind] ? g.kind : 'thuong';   // Leo tháp có trang riêng, không đi qua màn chọn đối thủ
const toSetup = (o = {}) => { setup = { kind: kieuCua(G), lv: G.lv, me: setup?.me || G.me, rated: G.rated, ...o }; go_('doithu'); };
const ACT = {
  go: a => go(+a), pv: a => { const l = cache.get(key(curFen()))?.lines[+a]; if (l) openWhy(l); }, back: () => { preview = null; }, why: () => { const h = advice(cur().c); if (h) openWhy(h.line); },
  dien: () => dien(preview), docLai: () => Object.assign(preview, { dien: false, i: 1, luot: preview.luot + 1 }), toi: a => { const p = preview, n = p.story.length; Object.assign(p, { i: Math.max(1, Math.min(n, +a)), het: +a > n, luot: p.luot + 1 }); }, alt: () => { G.alt++; }, look: a => { G.look = G.look === a ? null : a; },
  hinh: a => { opt.hinh = a || (opt.hinh === 'nv' ? 'co' : 'nv'); D.thu = { ...D.thu, hinh: 1 }; save(); applyHinh(); },
  kieu: a => (D.thu = { ...D.thu, [a]: 1 }, save(), toSetup({ kind: a, rated: a === 'thuong' && G.rated })), begin: () => { G.wait = false; persist(); ui('ken', .8); kick(); }, deal: async () => { const g = G, start = await deal(g.lv, g.me); if (G !== g || !g.wait) return; Object.assign(g, { start, moves: [], info: [], ply: 0 }); persist(); render(); kick(); }, pass: () => { G.pass = G.moves.length; persist(); kick(); }, warn: () => { D.warn = !D.warn; save(); kick(); },
  nextSlip: () => { const k = G.rev.key, x = k.find(q => q.i > G.ply) || k[0]; go(x.i); }, sanh: () => go_('sanh'), tiep: () => { flip = G.me === 'b'; go_('tran'); }, doithu: () => toSetup(), khai: () => go_('khai'), the: () => go_('the'), tich: () => go_('tich'),
  thap: () => { D.thu = { ...D.thu, thap: 1 }; save(); go_('thap'); }, thapVao: () => safe(vaoTang), thapMoi: a => { const r = TH(); if (!a && !r.het && r.van + r.tang) { dlg = 'leolai'; return; } dlg = null; if (G.kind === 'thap' && !G.over) { G.over = { res: 0, why: 'quit' }; persist(); } D.thap = moiLeo(); save(); }, thuong: a => { const r = TH(); if (r.chon) { D.thap = layThuong(r, r.chon[+a]); save(); ui('vang', .7); } }, thapHoi: () => xinLoi(),
  kn: () => { D.thu = { ...D.thu, kn: 1 }; save(); go_('kn'); }, knPhan: a => { kng = { nhom: a, xem: dauKn(a) }; }, tap: a => moTap(a), tapToi: a => toiBai(+a), tapTro: () => { B.tro++; },
  tapDien: () => { const x = B.ds[B.i]; openWhy({ pv: B.moves[0] === x.sol && x.pv.length > 1 ? x.pv : [...B.moves], ...(B.k === 'net' ? { mate: 2 } : { cp: 0 }) }, new Chess(x.fen), x.prev); },
  chonban: () => { back = scr; go_('ban'); }, ve: () => ({ doithu: () => go_('sanh'), ban: () => { if (back === 'tran') flip = G.me === 'b'; go_(back); }, khai: () => go_('sanh'), bai: () => { L = null; go_('khai'); }, the: () => go_('sanh'), giai: () => go_('the'), thap: () => go_('sanh'), kn: () => go_('sanh'), tap: () => { if (B.k !== 'hut') kng = { nhom: nhomKn(B.k), xem: B.k }; go_('kn'); }, tich: () => go_('sanh') })[scr]?.(),
  dlg: a => { dlg = a; }, dong: () => { dlg = null; after = null; }, bo: () => { finish({ res: 0, why: 'quit' }, true); const f = after; after = null; dlg = null; f?.(); },
  flip: () => { flip = !flip; }, hints: () => { D.hints = !D.hints; save(); }, ask: () => { L.ask = !L.ask; kick(); },
  nhin: () => { const k = Object.keys(NHIN); ACT.view(k[(k.indexOf(opt.view) + 1) % 3]); }, view: a => { opt.view = a; save(); stage?.view(a); }, lang: a => { opt.lang = a; save(); dungTieng(); if (L) { const { ply, train, ask, miss } = L; openLesson(L.o.id, L.line); Object.assign(L, { ply, train, ask, miss }); } }, quan: a => { opt.quan = a; save(); dungTieng(); applyOpts(); datChanDung(stage?.chanDung()); }, sound: () => { opt.snd = !opt.snd; save(); applyOpts(); ui(); }, opt: k => { opt[k] = !opt[k]; save(); applyOpts(); },
  full: () => { const d = document, r = d.documentElement; try { (isFull() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (r.requestFullscreen || r.webkitRequestFullscreen).call(r))?.catch?.(() => { }); } catch { } },
  troi: a => { opt.troi = a; save(); doiBuoi(); },
  map: a => { if (a === opt.map) return; opt.map = a; save(); changeMap(); insets(); },
  's-lv': a => { setup.lv = a; }, 's-me': a => { setup.me = a; }, 's-rated': a => { setup.rated = a === '1'; }, start: () => safe(() => startGame(setup)), rematch: () => { dlg = null; startGame({ kind: G.kind, lv: G.lv, me: other(G.me), rated: G.rated }); },
  undo: () => { if (G.kind === 'thap') { if (!G.lui) return; G.lui--; loiThap = null; G.bao = ''; } let n = G.moves.length; do n--; while (n > 0 && sideOf(G, n) !== G.me); if (sideOf(G, n) !== G.me) return; engine?.clear(); G.moves.length = n; G.info.length = Math.min(G.info.length, n); G.ply = n; G.alt = 0; G.look = null; preview = null; persist(); kick(); },
  phim: a => { const x = a && D.games.find(q => q.t === +a); xemPhim(x ? { start: START, moves: x.m.split(' '), me: x.me, lv: x.lv, over: whyOver(chessAt(START, x.m.split(' ')), x.me) || { res: x.res, why: 'early' } } : G); },
  resign: () => { dlg = null; if (!G.over) { G.ply = G.moves.length; finish({ res: 0, why: 'resign' }); } }, review: () => { review(); }, retry: () => { engineErr = false; boot(); },
  lesson: a => { const [id, l] = a.split('/'); openLesson(id, +l); go_('bai'); }, line: a => { openLesson(L.o.id, +a); dlg = null; }, train: () => { L.train = true; L.ply = 0; L.msg = null; L.miss = 0; L.ask = false; lessonAuto(); }, study: () => { L.train = false; L.ply = 0; L.msg = null; L.miss = 0; },
  fromhere: () => { const o = L.o, mv = L.mv.map(m => m.lan); safe(() => newGame({ lv: G.lv, me: o.side, rated: false, moves: mv })); },
  tac: a => { openTactic(+a); go_('giai'); }, hint: () => { T.hint = true; },
  replay: a => { const g = D.games.find(x => x.t === +a); if (!g) return; safe(() => { newGame({ lv: g.lv, me: g.me, rated: true, moves: g.m.split(' ') }); G.over = whyOver(chessAt(G.start, G.moves), G.me) || { res: g.res, why: 'early' }; engine?.clear(); persist(); G.id = +a; if (engine) review(); else render(); }); },
  install: () => { desk.install.request().then(s => { if (s === 'installed') install = s; render(); }, () => { }); }, rated1: () => toSetup({ kind: 'thuong', lv: 'de', me: 'w', rated: true })
};
document.addEventListener('pointerdown', () => ngheMua(), { once: true });   // trình duyệt chỉ cho phát tiếng sau cú bấm đầu tiên
document.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && !b.disabled && !b.closest('#stage') && b.dataset.act !== 'start') ui(); });
document.addEventListener('click', e => {
  const g = e.target.closest('#graph'); if (g) { const r = g.getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * G.moves.length)); return; }
  if (e.target.classList?.contains('phu') && dlg !== 'ketqua') { dlg = null; after = null; render(); return; }
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  ACT[b.dataset.act]?.(b.dataset.arg); if (!['go', 'pv', 'why', 'dien', 'nextSlip', 'tapDien', 'phim'].includes(b.dataset.act)) render();
});
// Rê chuột qua một hướng đi thì bàn chỉ hiện mũi tên của hướng đó; rê qua khai cuộc hay thế cờ thì bàn bày thế đó
$('ui').addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return; const c = e.target.closest('.dsnuoc button'), h = c ? +c.dataset.arg : null; if (h !== hover) { hover = h; drawBoard(); } peekFrom(e.target);
});
$('ui').addEventListener('focusin', e => peekFrom(e.target));
function peekFrom(t) { const p = t.closest('[data-peek]'), q = t.closest('[data-the]'); if (p && p.dataset.peek !== peek.id) { peek = OPENINGS.find(o => o.id === p.dataset.peek); drawBoard(); } if (q && TACTICS[+q.dataset.the] !== peekT) { peekT = TACTICS[+q.dataset.the]; drawBoard(); } const k = t.closest('[data-kn]')?.dataset.kn; if (k && k !== kng.xem) { kng.xem = k; render(); } }
addEventListener('keydown', e => {
  if (fighting) return;
  if (e.key === 'Escape') { if (preview && !dlg) { preview = null; render(); } else if (dlg && dlg !== 'ketqua') { dlg = null; after = null; render(); } else if (!dlg && inGame()) { dlg = 'dung'; render(); } else if (!dlg && scr !== 'sanh') { ACT.ve(); render(); } return; }
  if (dlg || e.target.closest?.('.sq,[role=radio]') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const d = e.key === 'ArrowLeft' ? -1 : 1;
  if (preview) { e.preventDefault(); if (!preview.dien) { if (d > 0) dien(preview); } else { ACT.toi(preview.i + d); render(); } return; }
  if (inGame()) { e.preventDefault(); go(G.ply + d); } else if (scr === 'bai' && !L.train) { e.preventDefault(); go(L.ply + d); }
});
document.addEventListener('input', e => { const k = e.target.dataset?.set; if (k) { opt[k] = +e.target.value; save(); } });
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { render(); });
if (APP) addEventListener('contextmenu', e => e.preventDefault());
let selfHash = '';
function route() {
  const h = location.hash.slice(1); if (location.hash === selfHash) return; const o = OPENINGS.find(x => x.id === h);
  if (o) { openLesson(h); go_('bai'); } else { L = null; const s = { 'khai-cuoc': 'khai', 'the-co': 'the', 'chien-thuat': 'the', 'thanh-tich': 'tich', 'so-ki-nang': 'kn', 'leo-thap': 'thap', 'ban-co': 'ban', canh: 'ban', 'doi-thu': 'doithu', tran: 'tran', choi: 'tran' }[h] || 'sanh'; if (s === 'doithu') return toSetup(); if (s === 'ban') back = 'sanh'; if (s === 'tran') flip = G.me === 'b'; go_(s); }
}
addEventListener('hashchange', route); tall.addEventListener('change', () => render()); addEventListener('resize', () => insets());

/* ---------- Sân khấu 3D ---------- */
function applyOpts() { ngheMua(); if (!stage) return; const S = stage.S; S.fx = opt.fx; S.ambient = opt.amb; stage.ref(!!opt.ref); stage.quan(opt.quan); insets(); drawBoard(); demoStep(); stage.poke(); }
async function applyHinh() {
  if (!stage) return; try { await stage.hinh(opt.hinh); } catch (e) { console.error(e); opt.hinh = 'co'; save(); }   // không tải được thì ở lại với quân gỗ
  datChanDung(stage.chanDung()); render();
}
function applyMap() { const m = stage?.setMap(opt.map, troi(opt.troi)), s = document.documentElement.style; if (m) { s.setProperty('--ground', m.ground); } ngheMua(); }
const ngheMua = () => tiengMua(opt.snd && !document.hidden && coMua(stage?.S.map?.buoi) ? .16 : 0);
// Buổi đã đổi (qua giờ, hay người chơi vừa chọn buổi khác) thì thay ánh sáng; đang đánh tay đôi thì đợi xong trận
function doiBuoi() { const b = stage?.S.map?.buoi; if (b && !fighting && b !== troi(opt.troi)) changeMap(); }
setInterval(doiBuoi, 3e4); document.addEventListener('visibilitychange', () => { ngheMua(); doiBuoi(); });
// Đổi cảnh sau tấm rèm: dựng cảnh mới tốn vài trăm mili giây, kéo rèm che để không thấy khựng
let veilN = 0;
async function changeMap() {
  if (!stage) return; if (globalThis.__STILL) return applyMap(); const n = ++veilN, r = $('rem'); r.classList.add('kin'); await new Promise(f => setTimeout(f, 210)); if (n !== veilN) return;
  applyMap(); insets(true); await stage.warm(); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))); if (n === veilN) r.classList.remove('kin');
}
async function stageUp() {
  const l = lang(), bar = $('loadp'), art = ['logo-' + l, 'so', 'go', 'men', 'men-xanh', 'xu', 'xu-xanh', 'vong', 'num', 'anhthe', 'muc', 'rua', 'nv-toi', ...LEVELS.map(l => 'nv-' + l.id)].map(n => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = UI + n + '.webp'; stageUp.keep = [...(stageUp.keep || []), i]; }));
  const gone = () => { $('load').style.opacity = 0; setTimeout(() => $('load')?.remove(), 500); fresh = true; render(); };
  try {
    const { createStage } = await import('./js/stage.js'); stage = await createStage($('gl'), t => { bar.style.setProperty('--w', t * 100 + '%'); });
    applyMap(); stage.view(opt.view); insets(true); applyOpts(); await applyHinh(); attach(stage); await Promise.race([Promise.all(art), new Promise(r => setTimeout(r, 6000))]); document.fonts?.ready.then(() => stage.S.redrawGlyphs()); render(); insets(true); await Promise.race([stage.warm(), new Promise(r => setTimeout(r, 5000))]);
    requestAnimationFrame(() => requestAnimationFrame(gone));
  } catch (e) { console.error(e); stage = null; document.body.classList.add('flat'); gone(); }
  if (globalThis.__STILL) globalThis.stage = stage;
}

/* ---------- Khởi động ---------- */
function start(d) {
  document.body.insertAdjacentHTML('afterbegin', KHO_HINH); dungTieng();
  if (d?.cur) D.cur = d.cur;
  peek = OPENINGS.find(o => o.lines.some((_, i) => !D.done.includes(o.id + '/' + i))) || OPENINGS[0]; peekT = TACTICS.find(t => !D.done.includes('tac/' + t.id)) || TACTICS[0]; openTactic(TACTICS.indexOf(peekT)); flip = false; kng.xem = dauKn('danh');
  try { const c = D.cur; if (c && lvl(c.lv)) { chessAt(c.start, c.moves); G = { kind: 'thuong', alt: 0, ...c, info: (c.info || []).map(x => x || undefined), ply: c.moves.length, rev: null }; } } catch { }
  if (!G) G = { kind: 'thuong', alt: 0, start: START, moves: [], me: 'w', lv: 'de', rated: false, over: null, ply: 0, info: [], rev: null };
  setup = { kind: kieuCua(G), lv: G.lv, me: G.me, rated: G.rated }; for (let i = 0; i < 6; i++) demo.last = demo.c.move(OPERA[demo.i++]).lan;
  selfHash = null; route(); stageUp(); boot(); sync(); desktop();
}
if (globalThis.__STILL) globalThis.T_ = { go_, act: (a, b) => { ACT[a](b); render(); }, get G() { return G; }, D, cache, set dlg(v) { dlg = v; render(); }, demo, finish, get L() { return L; }, get B() { return B; }, tap: tapDi, cur: () => cur().c, KN: k => tenKn(k), get preview() { return preview; }, choi: m => { play(m); }, goiy: () => advice(cur().c)?.lan, van: g => { G = { alt: 0, over: null, info: [], rev: null, ...g, start: g.start || START, ply: g.moves.length }; preview = null; dlg = null; flip = G.me === 'b'; level = null; go_('tran'); } };
const hot = globalThis.claude?.hot; hot?.snapshot?.(() => ({ cur: D.cur })); hot?.ready ? hot.ready(start) : start(hot?.data);
