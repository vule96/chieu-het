// Lớp bọc quanh Stockfish (worker, giao thức UCI) và cách chọn nước của từng cấp độ.
import { Chess } from './chess.js';
import { OPENINGS } from './data.js';
import { t } from './lang.js';
import { chessAt, position } from './nuoc.js';

export const LEVELS = [
  { id: 'de', get nick() { return t('Vịt Con', 'Duckling'); }, get short() { return t('Vịt', 'Duckling'); }, get name() { return t('Dễ', 'Easy'); }, get note() { return t('hay đi nhầm, bỏ quân', 'slips often, drops pieces'); }, elo: 800, depth: 4, mp: 14, temp: 130, wild: 0.16, book: 0.6 },
  { id: 'vua', get nick() { return t('Cáo Lém', 'Sly Fox'); }, get short() { return t('Cáo', 'Fox'); }, get name() { return t('Vừa', 'Medium'); }, get note() { return t('biết ăn quân, đôi lúc sơ hở', 'grabs pieces, still careless'); }, elo: 1300, depth: 5, mp: 8, temp: 45, wild: 0.03, book: 0.85 },
  { id: 'kho', get nick() { return t('Sói Xám', 'Grey Wolf'); }, get short() { return t('Sói', 'Wolf'); }, get name() { return t('Khó', 'Hard'); }, get note() { return t('ít sai, phạt lỗi rất nhanh', 'few errors, punishes yours'); }, elo: 1900, depth: 8, mp: 4, temp: 12, wild: 0, book: 1 },
  { id: 'gm', get nick() { return t('Sư Tử', 'The Lion'); }, get short() { return t('Sư Tử', 'Lion'); }, name: 'Grand Master', get note() { return t('đánh hết sức, không nhường ai', 'full strength, no mercy'); }, elo: 2600, ms: 1500, mp: 1, temp: 0, wild: 0, book: 1 }
];

export class Engine {
  constructor(worker) {
    this.w = worker; this.queue = []; this.cur = null; this.bien = 'chess';
    worker.onmessage = e => this.read(String(e.data));
    this.ready = new Promise(ok => { this.ok = ok; });
    for (const c of ['uci', 'setoption name Contempt value 0', 'setoption name Analysis Contempt value Off', 'isready']) worker.postMessage(c);
  }
  read(s) {
    if (s === 'readyok') return this.ok();
    const j = this.cur;
    if (!j) return;
    if (s.startsWith('info')) {
      const m = /\bdepth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+)( \w+bound)?.*? pv (.+)/.exec(s);
      if (m && !m[5]) j.lines[m[2] - 1] = { [m[3]]: +m[4], pv: m[6].trim().split(' ') };
    } else if (s.startsWith('bestmove')) {
      this.cur = null;
      const v = l => l.mate !== undefined ? (l.mate > 0 ? 1e5 - l.mate : -1e5 - l.mate) : l.cp;
      // Máy dừng giữa chừng có thể để lại cùng một nước ở hai độ sâu: giữ một dòng cho mỗi nước
      const seen = new Set();
      j.done(j.dead ? null : j.lines.filter(Boolean).sort((a, b) => v(b) - v(a)).filter(l => !seen.has(l.pv[0]) && seen.add(l.pv[0])));
      this.next();
    }
  }
  next() {
    if (this.cur || !this.queue.length) return;
    const j = this.cur = this.queue.shift();
    if (j.bien !== this.bien) this.w.postMessage('setoption name UCI_Variant value ' + (this.bien = j.bien));
    this.w.postMessage('setoption name MultiPV value ' + j.mp);
    this.w.postMessage('position ' + j.pos);
    this.w.postMessage((j.depth ? 'go depth ' + j.depth : 'go movetime ' + j.ms) + (j.only ? ' searchmoves ' + j.only.join(' ') : ''));
  }
  // pos: "fen ..." (có thể kèm "moves ..."). Trả về mảng dòng {cp|mate, pv}, hoặc null nếu bị hủy.
  // only: chỉ xét những nước này. bien: luật khác cờ thường mà Stockfish này biết chơi ('3check', 'kingofthehill'), xem thap.js
  go(pos, { mp = 1, ms = 500, depth = 0, only = null, bien = 'chess' } = {}) {
    return new Promise(done => { this.queue.push({ pos, mp, ms, depth, only, bien, done, lines: [] }); this.next(); });
  }
  clear() {
    for (const j of this.queue.splice(0)) j.done(null);
    if (this.cur && !this.cur.dead) { this.cur.dead = true; this.w.postMessage('stop'); }
  }
}

export const key = fen => fen.split(' ').slice(0, 4).join(' ');

// Sách khai cuộc lấy từ chính các bài học (bỏ các dòng bẫy).
export const BOOK = new Map(), NAMES = new Map();
for (const o of OPENINGS) o.lines.forEach((l, li) => {
  const c = new Chess(), all = [...o.lines[0].moves.slice(0, l.from || 0), ...l.moves];
  all.forEach((s, i) => {
    const k = key(c.fen()), m = c.move(s.split('|')[0]);
    if (l.trap || l.sharp) return;
    if (!BOOK.has(k)) BOOK.set(k, new Set());
    BOOK.get(k).add(m.lan);
    if (i > 2 && !NAMES.has(key(c.fen()))) NAMES.set(key(c.fen()), { id: o.id, line: li });
  });
});

// pos, bien: vị trí và luật gửi cho máy khi ván có luật lạ
export async function botMove(engine, level, start, moves, { pos, bien } = {}) {
  const c = chessAt(start, moves);
  const book = BOOK.get(key(c.fen()));
  if (book && Math.random() < level.book) { const a = [...book]; return a[Math.floor(Math.random() * a.length)]; }
  if (Math.random() < level.wild) { const a = c.moves({ verbose: true }); return a[Math.floor(Math.random() * a.length)].lan; }
  const lines = await engine.go(pos || position(start, moves), { ...level, bien });
  if (!lines || !lines.length) return null;
  if (!level.temp) return lines[0].pv[0];
  const val = l => l.mate !== undefined ? (l.mate > 0 ? 3000 : -3000) : l.cp;
  const top = val(lines[0]), w = lines.map(l => Math.exp((val(l) - top) / level.temp));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return lines[i].pv[0];
  return lines[0].pv[0];
}

// Elo: tính lại từ lịch sử ván nên gộp dữ liệu nhiều máy vẫn đúng.
export const START_ELO = 800;
export const expect = (me, opp) => 1 / (1 + 10 ** ((opp - me) / 400));
export const eloDelta = (me, opp, res, n) => Math.round((n < 10 ? 40 : 20) * (res - expect(me, opp)));
export function replayElo(games) {
  let e = START_ELO;
  return [...games].sort((a, b) => a.t - b.t).map((g, i) => {
    const d = Math.max(100 - e, eloDelta(e, g.opp, g.res, i));
    e += d;
    return { ...g, d, elo: e };
  });
}
