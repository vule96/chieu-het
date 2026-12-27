// Chạy đúng bản Stockfish của game trong Node, để soát bài tập và cân bằng Leo tháp. Dùng: const may = await moMay(); ...; may.dong();
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
globalThis.document ||= { documentElement: {} };   // lang.js đụng tới trang web khi đổi ngôn ngữ
const { Engine } = await import('../www/engine.js');
const RUOT = `const { parentPort: p, workerData: f } = require('node:worker_threads'), ma = require('fs').readFileSync(f, 'utf8');
globalThis.self = globalThis; globalThis.importScripts = () => {}; globalThis.location = { href: 'http://x/stockfish.js', hash: '' }; globalThis.postMessage = m => p.postMessage(m); delete globalThis.process;
require('vm').runInThisContext(ma, { filename: 'stockfish.js' }); p.on('message', m => globalThis.onmessage({ data: m }));`;   // xóa process để máy cờ tưởng mình đang ở trong trình duyệt
export async function moMay() {
  const w = new Worker(RUOT, { eval: true, workerData: fileURLToPath(new URL('../www/stockfish.js', import.meta.url)) }), boc = { postMessage: m => w.postMessage(m) };
  w.on('message', d => boc.onmessage?.({ data: d })); const e = new Engine(boc); await e.ready; e.dong = () => w.terminate(); return e;
}
