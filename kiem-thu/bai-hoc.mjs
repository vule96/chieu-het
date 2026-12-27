// Soát bài học: mọi nước đi phải hợp lệ, bản tiếng Anh phải đủ và khớp thứ tự với bản tiếng Việt. Chạy: node kiem-thu/bai-hoc.mjs
import { Chess } from '../www/chess.js';
import { OPENINGS, TACTICS, PRINCIPLES } from '../www/data.js';
import { EN } from '../www/data.en.js';
const loi = []; let nuoc = 0, dong = 0;
for (const o of OPENINGS) {
  const e = EN.openings[o.id]; if (!e) { loi.push(`${o.id}: thiếu bản tiếng Anh`); continue; }
  for (const k of ['name', 'style', 'intro', 'ideas']) if (!e[k]?.length) loi.push(`${o.id}: thiếu ${k} tiếng Anh`);
  if (e.ideas?.length !== o.ideas.length) loi.push(`${o.id}: số ý chính lệch`);
  if (e.lines?.length !== o.lines.length) loi.push(`${o.id}: số dòng lệch`);
  o.lines.forEach((l, i) => {
    dong++; const c = new Chess(), ten = `${o.id}/${i} ${l.name}`, a = e.lines?.[i]?.[1] || [];
    if (a.length !== l.moves.length) loi.push(`${ten}: ${l.moves.length} nước, ${a.length} câu tiếng Anh`);
    for (const m of [...o.lines[0].moves.slice(0, l.from || 0), ...l.moves]) try { c.move(m.split('|')[0]); nuoc++; } catch { loi.push(`${ten}: nước sai ${m.split('|')[0]}`); break; }
    l.moves.forEach((m, k) => { if (!m.split('|')[1]) loi.push(`${ten}: nước ${k + 1} chưa có lời giải thích`); });
  });
}
for (const x of TACTICS) {
  if (EN.tactics[x.id]?.filter(Boolean).length !== 5) loi.push(`thế cờ ${x.id}: bản tiếng Anh cần đủ 5 phần`);
  const thu = L => { const c = new Chess(x.fen); for (const m of L) try { c.move(m); } catch { loi.push(`thế cờ ${x.id}: nước sai ${m}`); return; } };
  thu(x.sol); for (const m of x.alt || []) thu([m]);
}
if (EN.principles.length !== PRINCIPLES.length) loi.push('nguyên tắc: số mục lệch');
console.log(`${OPENINGS.length} khai cuộc, ${dong} dòng, ${nuoc} nước, ${TACTICS.length} thế cờ, ${PRINCIPLES.length} nguyên tắc`);
console.log(loi.length ? loi.join('\n') : 'khớp hết'); process.exit(loi.length ? 1 : 0);
