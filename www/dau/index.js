// Đấu tay đôi: ráp các phần lại thành một trận. Gọi duel({...}) và chờ kết quả {attWins, mine, dice}.
//   luat.js số liệu, tran.js mô phỏng, may.js đối thủ, canh.js hình, bang.js chữ, phim.js điều khiển
import { Duel, places } from './tran.js';
import { Brain, SKILL } from './may.js';
import { View, loadWeapons } from './canh.js';
import { Controls, lockPointer } from './phim.js';
import { Hud, card, pauseCard, goiChieu } from './bang.js';
import { odds } from './luat.js';
import { dau } from '../manh.js';
import { t } from '../lang.js';

const xz = s => ({ x: 'abcdefgh'.indexOf(s[0]) - 3.5, z: 4.5 - s[1] }), wait = ms => new Promise(r => setTimeout(r, ms)), ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
// Bấm nhãn giấy nào thì trả tên nhãn đó. now(tên) chạy ngay trong cú bấm, chỗ duy nhất được xin khóa con trỏ:
// xin sớm hơn, lúc vừa ấn chuột xuống, thì cú nhả rơi vào phần tử giữ khóa và trình duyệt không còn báo là đã bấm nút.
const pick = (el, now) => new Promise(ok => { const f = e => { const b = e.target.closest('[data-act]'); if (!b) return; el.removeEventListener('click', f); now?.(b.dataset.act); ok(b.dataset.act); }; el.addEventListener('click', f); });

// stage: bàn 3D (null nếu máy không vẽ được); el: lớp phủ #dau; m: nước ăn quân; me: phe người chơi; level: cấp đối thủ; sound(tên, to); keys: có nhắc phím không; dark: màu quân đi sau; do: đồ nghề ở Leo tháp {kiem: mài vũ khí mấy lần, giap: mấy lớp áo giáp, tay: đối thủ khéo tay cỡ cấp nào}
export async function duel({ stage, el, m, me, level, sound, keys, dark, speed, do: nghe }) {
  const { kiem = 0, giap = 0, tay = level.id } = nghe || {};
  const isAtt = m.color === me, mine = isAtt ? 'att' : 'def', from = m.from, to = m.isEnPassant() ? m.to[0] + m.from[1] : m.to, att = { k: m.piece, c: m.color }, def = { k: m.captured, c: m.color === 'w' ? 'b' : 'w' }, chance = Math.max(10, Math.min(92, odds(att.k, def.k) + (isAtt ? 8 : -8) * (kiem + giap)));
  const ready = stage ? loadWeapons().catch(() => null) : Promise.resolve(null); el.hidden = false; el.innerHTML = card({ att, def, mine, nick: level.nick, chance, keys });
  const done = r => { el.hidden = true; el.innerHTML = ''; return r; };
  const roll = async () => {
    const win = Math.random() * 100 < chance, ok = win === isAtt, h = el.querySelector('.ghi'); h.innerHTML = `<div class="xuc-xac">${'<i></i>'.repeat(9)}</div>`; h.closest('.so').querySelector('.hang-nhan')?.remove(); const x = h.firstElementChild; sound('dat', .8);
    const mat = n => { x.className = 'xuc-xac so' + n; }; for (let i = 0; i < 11; i++) { mat(1 + Math.floor(Math.random() * 6)); await wait(50 + i * 9); } mat(ok ? 6 : 1); sound(ok ? 'vang' : 'do', .8); x.insertAdjacentHTML('afterend', `<div class="cho-dau"><span class="moi-dong">${dau(ok ? t('Thắng', 'You win') : t('Thua', 'You lose'), ok ? 'dung' : 'khoan')}</span></div>`); await wait(1150); return done({ attWins: win, mine: ok, dice: true });
  };
  const choice = await pick(el, act => act === 'vao' && lockPointer(el)); if (choice === 'xucxac') return roll();
  const parts = await ready; if (!parts || !stage) return roll();

  /* ---------- Vào trận ---------- */
  el.innerHTML = ''; stage.finish(); const A = stage.piece(from), V = stage.piece(to), blocks = [...'abcdefgh'].flatMap(f => [1, 2, 3, 4, 5, 6, 7, 8].map(r => stage.piece(f + r))).filter(p => p && p !== A && p !== V).map(p => ({ type: p.t, ...xz(p.sq) }));
  const at = places(blocks, xz(from), xz(to)), a = { type: att.k, ...at.att }, v = { type: def.k, ...at.def }, d = new Duel({ me: { ...(isAtt ? a : v), manh: 1 + .3 * kiem, khoe: 1 + .3 * giap }, foe: isAtt ? v : a, blocks, attacker: isAtt ? 'me' : 'foe', assist: SKILL[tay].assist }), meP = isAtt ? A : V, foeP = isAtt ? V : A;
  const brain = new Brain(d, d.foe, SKILL[tay]), view = new View({ stage, duel: d, parts, meP, foeP, dark }), hud = new Hud(el, { duel: d, att, def, mine, nick: level.nick, level: level.id });
  let paused = false, phase = 'xuong', k = 0, slow = 1, after = 0, result = null; const start = { m: { ...xz(meP.sq) }, f: { ...xz(foeP.sq) } };
  if (globalThis.__STILL) globalThis.T_dau = { d, view, hud };   // cho bộ kiểm thử
  const pause = () => { if (paused || phase !== 'danh') return; paused = true; con.stop(); if (document.pointerLockElement) document.exitPointerLock(); const w = document.createElement('div'); w.innerHTML = pauseCard(); el.append(w); pick(w, c => c === 'tiep' && lockPointer(el)).then(c => { w.remove(); if (c === 'thua') { d.finish(false, 'bo'); } paused = false; con.start(); }); };
  const con = new Controls(el, d.me, { speed, onPause: pause }); if (document.pointerLockElement === el) con.mode = 'khoa';
  const events = () => { for (const e of d.events.splice(0)) {
    view.event(e, sound); if (e.k === 'trung') { if (e.who === 'foe') { const s = stage.project(e.at.x, e.at.y, e.at.z); hud.hit(e, s[0], s[1]); } else hud.hurt(e.n); } const dau_ = () => stage.project(d.foe.x, d.foe.y + d.foe.h * .9, d.foe.z);
    if (e.k === 'chieu') { if (e.who === 'foe') { const s = dau_(); hud.chu(s[0], s[1], goiChieu(e.ten) + '!'); } else if (e.ten === 'luot' || e.ten === 'huc') hud.vut(); }
    if (e.k === 'bien' && e.who === 'me') hud.loe(); if (e.k === 'do') { if (e.who === 'foe') { const s = dau_(); hud.chu(s[0], s[1], t('Bị khiên đỡ', 'Blocked')); } else hud.chu(innerWidth / 2, innerHeight * .60, t('Đỡ được!', 'Blocked!')); }
    if (e.k === 'batdau') { hud.go(); sound('vaotran', .8); }
    if (e.k === 'het') { phase = 'xong'; after = 0; view.shatter(e.win); sound('vo', 1); if (e.win) sound('vang', .7); else sound('do', .9); hud.end(e.win, isAtt, d.me.type, d.foe.type); }
  } };
  await new Promise(ok => {
    result = ok;
    stage.firstPerson(dt => {
      if (phase === 'xuong') {   // máy quay bay từ trên xuống ngang tầm mắt, hai quân nhảy về chỗ đứng
        k = Math.min(1, k + dt / 1.05); const u = ease(k); for (const [p, s, e] of [[meP, start.m, d.me], [foeP, start.f, d.foe]]) { p.x = s.x + (e.x - s.x) * u; p.z = s.z + (e.z - s.z) * u; p.y = Math.sin(Math.PI * u) * .5; }
        if (k > .84) meP.sx = meP.sy = .0005; if (k > .5) view.update(dt); if (k >= 1) { phase = 'danh'; con.start(); hud.ready(); }
      } else if (phase === 'danh') { if (!paused) { con.update(dt, view.eye(1).fov); d.advance(dt, q => brain.think(q)); } events(); view.update(paused ? 0 : dt); }
      else if (phase === 'xong') { after += dt; slow = after < .9 ? .3 : 1; if (!d.over.win) view.fall = Math.min(1, view.fall + dt * 1.8); con.on && con.stop(); view.update(dt * slow); if (after > 1.45) { phase = 'len'; hud.h.remove(); con.dispose(); meP.gone || (meP.sx = meP.sy = 1, meP.x = d.me.x, meP.z = d.me.z, meP.y = 0); view.his.g.visible = false; } }
      else {   // bay lên; quân giữ được ô thì nhảy về đúng ô của nó
        k = Math.max(0, k - dt / .85); const w = d.over.win ? meP : foeP, e = d.over.win ? d.me : d.foe, back = (w === V); w.q.identity(); w.spin = 0; if (back) { const s = xz(to), u = 1 - k; w.x = e.x + (s.x - e.x) * u; w.z = e.z + (s.z - e.z) * u; w.y = Math.sin(Math.PI * u) * .5; } if (k <= 0) { result(); }
      }
      view.k = k; const o = view.eye(phase === 'xuong' || phase === 'len' ? ease(k) : 1);
      return o;
    });
    stage.S.onEye = () => { if (phase !== 'danh') return; const o = view.eye(1), f = d.foe, s = stage.project(f.x, f.y + f.h + .16, f.z), dx = f.x - d.me.x, dz = f.z - d.me.z, side = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - d.me.yaw), Math.cos(Math.atan2(-dx, -dz) - d.me.yaw)), see = Math.abs(side) < o.fov * Math.PI / 360 * innerWidth / innerHeight * .92; hud.update([s[0], s[1], see, -side], con.cross, view.zoom, con.mode === 'cham'); };
  });
  stage.S.onEye = null; stage.firstPerson(null); view.dispose(); const attWins = d.over.win === isAtt; stage.drop(attWins ? V : A); for (const p of [A, V]) { p.gone = false; p.sx = p.sy = 1; p.q.identity(); p.spin = 0; p.huong = null; } if (!attWins) Object.assign(V, xz(to), { y: 0 });
  return done({ attWins, mine: d.over.win, dice: false });
}
