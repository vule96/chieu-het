// Thao tác trên bàn cờ: chạm, kéo thả, xoay góc nhìn, phím mũi tên, phong cấp. Vẽ 3D do js/stage.js lo.
import { Chess } from './chess.js';
import { ten } from './explain.js';
import { t as tt, phe } from './lang.js';
import { quan, quanTo, hinh } from './manh.js';
const $ = id => document.getElementById(id), F = 'abcdefgh';

let G = null, S = { fen: '', flip: false, who: null, onMove: null }, chess = null, sel = null, legal = [], cursor = 'e2', drag = null, keys = false, over = null;
const el = $('stage'), grid = $('grid'), badge = $('badge');
const xy = sq => { const x = F.indexOf(sq[0]), y = 8 - sq[1]; return S.flip ? [7 - x, 7 - y] : [x, y]; }, sqAt = (x, y) => S.flip ? F[7 - x] + (y + 1) : F[x] + (8 - y);
export function attach(stage) { G = stage; G.S.onDraw = placeBadge; const f = S.fen; S = { ...S, fen: '' }; if (f) setBoard({ ...S, fen: f, animate: false }); }

// khuat: các ô bị sương che (Leo tháp), quân địch đứng đó coi như không thấy; doi: viền bốn ô giữa
// sach: không tô đỏ Vua bị chiếu, cho phim trận đấu
// o: {khuat, doi, sach, fen, flip, last: [từ, đến], who: 'w' | 'b' | null, onMove(lan), arrows: [{m, w, c}], marks: {from, to, look, bad}, badge: {sq, kind: 'dung' | 'tam' | 'khoan'}, animate}
export function setBoard(o) {
  const old = S.fen, changed = o.fen !== old, turned = o.flip !== S.flip; S = o; chess = new Chess(o.fen);
  if (changed) { sel = null; over = null; drag = null; $('promo')?.remove(); }
  legal = o.who && o.who === chess.turn() ? chess.moves({ verbose: true }) : []; if (!legal.length) sel = null;
  if (turned || changed) G?.flip(!!o.flip, !old);
  if (changed) {
    let step = false; if (old && o.last) try { step = new Chess(old).moves({ verbose: true }).some(m => m.from === o.last[0] && m.to === o.last[1] && m.after === o.fen); } catch { }
    G?.setPieces(chess.board().flat().filter(Boolean).map(p => ({ t: p.type, c: p.color, sq: p.square })), { last: o.last, animate: o.animate && !!old, step, khuat: o.khuat });
  }
  G?.luatLa(o.khuat || null, !!o.doi);
  paint();
}
let luoi = '';
function paint() {
  const king = chess.isCheck() && !S.sach ? chess.findPiece({ type: 'k', color: chess.turn() })[0] : null, to = legal.filter(m => m.from === sel);
  const m = S.marks || {}, look = m.look || [];   // đang cầm một quân thì ô sáng của gợi ý nhường chỗ cho các ô đi được
  G?.setMarks({ last: S.last, cam: sel, sel: sel || (look.length ? null : m.from), soft: sel ? [] : look.length ? look : [m.to], to: [...new Map(to.map(m => [m.to, { sq: m.to, cap: !!m.captured }])).values()], bad: [...(m.bad || []), king], cursor: keys ? cursor : null, over });
  G?.setArrows(S.arrows || []);
  // Lưới 64 nút: dành cho bàn phím và trình đọc màn hình; cũng là bàn cờ phẳng khi máy không có WebGL
  const focus = grid.contains(document.activeElement); let h = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = sqAt(x, y), p = S.khuat?.has(q) ? null : chess.get(q), t = to.find(m => m.to === q); h += `<button class="sq${(x + y) % 2 ? ' d' : ''}${S.last?.includes(q) ? ' last' : ''}${q === sel ? ' sel' : ''}${q === king ? ' chk' : ''}${t ? ' to' : ''}" data-sq="${q}" aria-label="${q}${p ? ', ' + tt(ten(p.type) + ' ' + phe(p.color).toLowerCase(), phe(p.color) + ' ' + ten(p.type).toLowerCase()) : ''}${t ? tt(', đi được', ', can move here') : ''}">${p ? quan(p.type, p.color) : ''}</button>`; }
  const moi = h !== luoi; if (moi) grid.innerHTML = luoi = h;   // không đổi thì để yên: thay nút giữa lúc đang bấm là mất cú bấm
  for (const b of grid.children) b.tabIndex = b.dataset.sq === cursor ? 0 : -1;
  if (moi && focus) grid.querySelector(`[data-sq=${cursor}]`).focus({ preventScroll: true });
  badge.hidden = !S.badge; if (S.badge) { badge.className = S.badge.kind; badge.innerHTML = hinh({ dung: 'xong', tam: 'truoc', khoan: 'canh' }[S.badge.kind]); placeBadge(); }
}
function placeBadge() { if (badge.hidden || !S.badge || !G) return; const [x, y] = G.screen(S.badge.sq, G.S.flat > .5 ? .2 : .1), [x2] = G.screen(S.badge.sq === 'h8' ? 'g8' : S.badge.sq, 0); const w = Math.abs(G.screen('e4')[0] - G.screen('d4')[0]); badge.style.transform = `translate(${x + w * .42}px,${y - w * .30}px) translate(-50%,-50%)`; }

function tryMove(from, to) {
  const c = legal.filter(m => m.from === from && m.to === to); if (!c.length) return false;
  if (c.length === 1) { sel = null; S.onMove(c[0].lan); return true; }
  const d = document.createElement('div'); d.id = 'promo'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', tt('Chọn quân phong cấp', 'Choose a piece to promote to'));
  d.className = 'khay'; d.innerHTML = `<p>${tt('Tốt thành quân gì?', 'Promote to?')}</p>` + 'qrbn'.split('').map(t => `<button class="nut" data-p="${t}"><i>${quanTo(t, chess.turn())}</i><span>${ten(t)}</span></button>`).join('');
  d.onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-p]'); d.remove(); sel = null; if (b) S.onMove(from + to + b.dataset.p); else { G?.lift(from); paint(); } };
  d.onpointerdown = e => e.stopPropagation(); el.append(d); d.querySelector('button').focus(); return true;
}
const mine = q => q && legal.some(m => m.from === q), goes = q => q && sel && legal.some(m => m.from === sel && m.to === q);

/* ---------- Chuột và chạm ---------- */
const canvas = $('gl'), ptr = new Map(); let pinch = 0, spin = null;
canvas.addEventListener('pointerdown', e => {
  if (!G || e.button) return; keys = false; ptr.set(e.pointerId, e); $('promo')?.remove(); try { canvas.setPointerCapture(e.pointerId); } catch { }
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (drag) { G.lift(drag.from); drag = null; over = null; } spin = null; paint(); return; }
  if (G.scene) { G.finish(); return; }          // đang diễn hoạt cảnh: chạm để bỏ qua
  if (G.busy) G.finish();
  const h = G.hit(e.clientX, e.clientY), t = goes(h.piece) ? h.piece : goes(h.sq) ? h.sq : null, from = mine(h.piece) ? h.piece : mine(h.sq) ? h.sq : null;
  if (t && !(from && from !== sel && h.piece === from)) { drag = { tap: t, x: e.clientX, y: e.clientY }; return; }
  if (from) { drag = { from, was: sel === from, x: e.clientX, y: e.clientY, on: false }; sel = from; cursor = from; paint(); return; }
  spin = { x: e.clientX, y: e.clientY, on: false };
});
canvas.addEventListener('pointermove', e => {
  if (!G) return;
  if (!ptr.has(e.pointerId)) { if (e.pointerType === 'mouse') { const h = G.hit(e.clientX, e.clientY); canvas.style.cursor = goes(h.piece) || goes(h.sq) || mine(h.piece) || mine(h.sq) ? 'pointer' : 'grab'; } return; }
  ptr.set(e.pointerId, e);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) G.zoom(d / pinch); pinch = d; return; }
  if (spin) { const dx = e.clientX - spin.x, dy = e.clientY - spin.y; if (!spin.on && Math.hypot(dx, dy) < 7) return; spin = { x: e.clientX, y: e.clientY, on: true }; canvas.style.cursor = 'grabbing'; G.orbit(dx, dy); return; }
  if (!drag?.from) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
  drag.on = true; const h = G.hit(e.clientX, e.clientY - (e.pointerType === 'touch' ? 26 : 0)); G.lift(drag.from, { x: Math.max(-5.2, Math.min(5.2, h.x)), z: Math.max(-5.2, Math.min(5.2, h.z)) });
  const o = goes(h.sq) ? h.sq : null; if (o !== over) { over = o; paint(); }
});
const up = e => {
  ptr.delete(e.pointerId); pinch = 0; if (!G) return; if (spin) { if (!spin.on && sel) { sel = null; paint(); } spin = null; canvas.style.cursor = ''; return; }
  const d = drag, o = over; drag = null; over = null; if (!d) return;
  if (d.tap) { if (e.type === 'pointerup' && sel) tryMove(sel, d.tap); return; }
  if (d.on) { if (o && e.type === 'pointerup' && tryMove(d.from, o)) return; G.lift(d.from); paint(); return; }
  if (d.was) sel = null; paint();
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { if (!G || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); G.zoom(Math.exp(-e.deltaY * .004)); }, { passive: false });

/* ---------- Bàn phím, trình đọc màn hình, bàn phẳng ---------- */
grid.addEventListener('click', e => { const b = e.target.closest('.sq'); if (!b) return; G?.finish(); cursor = b.dataset.sq; if (goes(cursor) && tryMove(sel, cursor)) return; sel = mine(cursor) && sel !== cursor ? cursor : null; paint(); });
grid.addEventListener('pointerdown', () => { keys = false; });   // bấm chuột thì đừng vẽ lại lưới lúc nhận tiêu điểm: nút bị thay giữa chừng là mất cú bấm
grid.addEventListener('focusin', e => {
  const q = e.target.dataset?.sq; if (!q) return; const moved = q !== cursor; cursor = q;
  if (!keys && e.target.matches(':focus-visible')) keys = true; else if (!moved || !keys) return; queueMicrotask(paint);
});
grid.addEventListener('focusout', e => { if (!grid.contains(e.relatedTarget) && keys && e.relatedTarget) { keys = false; paint(); } });
grid.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Escape' && sel) { sel = null; paint(); } if (!d) return;
  e.preventDefault(); e.stopPropagation(); const [x, y] = xy(cursor), nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx > 7 || ny > 7) return; cursor = sqAt(nx, ny); keys = true; paint(); grid.querySelector(`[data-sq=${cursor}]`).focus({ preventScroll: true });
});
