// Đấu tay đôi, phần mô phỏng: di chuyển, va chạm, đạn, máu, giờ. Không đụng tới hình ảnh nên chạy được trong Node để cân bằng (kiem-thu/dau.mjs).
// Trục x sang phải, z về phía quân Trắng, y lên trên. yaw = 0 nhìn về -z; hướng trước mặt là (-sin yaw, -cos yaw).
import { BODY, FIGHTER, WEAPON, CHIEU, TIME, READY, HEAD, HEAD_AT, EDGE } from './luat.js';

const LIMIT = 4.42, FOOT = .17, SLIM = .86, STEP = 1 / 120;   // mép sàn đấu; bán kính chân khi lách; quân chắn đường tính hẹp lại một chút cho dễ lách
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Đoạn thẳng a->b cắt trụ đứng tâm (x, z), bán kính r, cao h: trả về tỉ lệ t nhỏ nhất trên đoạn, hoặc -1
export function hitColumn(a, b, x, z, r, h) {
  const dx = b.x - a.x, dz = b.z - a.z, fx = a.x - x, fz = a.z - z, A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - r * r; let t;
  if (C <= 0) t = 0; else { if (A < 1e-9) return -1; const D = B * B - 4 * A * C; if (D < 0) return -1; t = (-B - Math.sqrt(D)) / (2 * A); if (t < 0 || t > 1) return -1; }
  const y = a.y + (b.y - a.y) * t; if (y >= 0 && y <= h) return t;
  if (y > h && b.y < h) { const u = (a.y - h) / (a.y - b.y); return u <= 1 && Math.hypot(a.x + dx * u - x, a.z + dz * u - z) < r ? u : -1; }   // rơi từ trên xuống đầu quân
  return -1;
}
const idle = () => ({ side: 0, ahead: 0, yaw: 0, pitch: 0, fire: false, jump: false, reload: false, zoom: false, chieu: false });
export const aimDir = (yaw, pitch) => ({ x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) });

// Năm chiêu. Mỗi chiêu: ra(trận, người ra chiêu, số liệu) chạy một lần lúc bấm; con(trận, người, dt) chạy mỗi bước nhỏ khi chiêu còn hiệu lực
const huongChay = e => { const c = e.ctl, s = Math.sin(e.yaw), k = Math.cos(e.yaw), x = k * c.side - s * c.ahead, z = -s * c.side - k * c.ahead, n = Math.hypot(x, z); return n > .2 ? { x: x / n, z: z / n } : { x: -s, z: -k }; };   // không bấm hướng nào thì tới trước
const LAM = {
  khien: { ra(d, e, c) { e.dang = c.dai; } },
  luot: { ra(d, e, c) { e.dang = c.dai; e.dx = huongChay(e); }, con(d, e) { e.vx = e.dx.x * e.c.v; e.vz = e.dx.z * e.c.v; if (e.dang <= 0) { e.vx *= .3; e.vz *= .3; } } },
  xuyen: { ra(d, e) { e.mag = Math.max(1, e.mag); e.load = e.cool = 0; e.sac = true; } },
  huc: {
    ra(d, e, c) { e.dang = c.dai; e.dx = { x: -Math.sin(e.yaw), z: -Math.cos(e.yaw) }; },
    con(d, e) {
      e.vx = e.dx.x * e.c.v; e.vz = e.dx.z * e.c.v; const f = e.foe, x = f.x - e.x, z = f.z - e.z, n = Math.hypot(x, z) || .001; if (e.dang <= 0) { e.vx *= .25; e.vz *= .25; }
      if (n > e.r + f.r + .10 || Math.abs(e.y - f.y) > .7 || (x * e.dx.x + z * e.dx.z) / n < .4) return;
      const dir = { x: x / n, y: 0, z: z / n }; e.dang = 0; e.vx = e.vz = 0; f.vx = dir.x * 6.5; f.vz = dir.z * 6.5; f.vy = 2.4; f.ground = false; d.emit('huc', { who: e.id }); d.damage(f, e.c.dmg, { dir, at: { x: f.x - dir.x * f.r, y: f.y + f.h * .5, z: f.z - dir.z * f.r }, w: { splash: 0 } });
    }
  },
  bien: {
    ra(d, e, c) {
      const h = huongChay(e), tu = { x: e.x, y: e.y, z: e.z }, trong = (x, z) => Math.abs(x) <= LIMIT && Math.abs(z) <= LIMIT && d.blocks.every(b => Math.hypot(b.x - x, b.z - z) > b.r * SLIM + FOOT) && Math.hypot(e.foe.x - x, e.foe.z - z) > .8;
      for (let xa = c.xa; xa > .5; xa -= .2) if (trong(e.x + h.x * xa, e.z + h.z * xa)) { e.x += h.x * xa; e.z += h.z * xa; break; }
      e.vx = e.vz = 0; d.emit('bien', { who: e.id, tu, den: { x: e.x, y: e.y, z: e.z } });
    }
  }
};

export class Duel {
  // me, foe: {type, x, z, manh, khoe: hệ số sát thương và máu, mặc định 1}; blocks: các quân còn lại [{type, x, z}]; attacker: 'me' | 'foe'; assist: đạn của người chơi được tính rộng thêm chừng này
  constructor({ me, foe, blocks, attacker, assist = 0, rnd = Math.random }) {
    this.rnd = rnd; this.blocks = blocks.map(b => ({ ...b, ...BODY[b.type] })); this.attacker = attacker; this.assist = assist;
    this.me = this.fighter('me', me); this.foe = this.fighter('foe', foe); this.me.foe = this.foe; this.foe.foe = this.me;
    this.shots = []; this.events = []; this.ready = READY; this.left = TIME; this.over = null; this.acc = 0; this.t = 0;
    for (const e of [this.me, this.foe]) e.ctl.yaw = e.yaw = Math.atan2(e.x - e.foe.x, e.z - e.foe.z);
  }
  fighter(id, { type, x, z, manh = 1, khoe = 1 }) {
    const f = FIGHTER[type], w = WEAPON[f.weapon], max = Math.round(f.hp * khoe * (this.attacker === id ? 1 + EDGE : 1));
    return { id, type, manh, ...BODY[type], f, w, c: CHIEU[type], hoi: 1, dang: 0, sac: false, x, z, y: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: max, max, mag: w.mag, cool: 0, load: 0, ctl: idle(), ground: true, hurt: 9 };
  }
  emit(k, o = {}) { this.events.push({ k, ...o }); }
  // think: hàm điều khiển đối thủ, gọi mỗi bước nhỏ
  advance(dt, think) {
    this.acc = Math.min(this.acc + dt, .1);
    while (this.acc >= STEP && !this.over) { this.acc -= STEP; this.tick(STEP, think); }
  }
  tick(dt, think) {
    this.t += dt;
    if (this.ready > 0) { this.ready -= dt; for (const e of [this.me, this.foe]) { e.yaw = e.ctl.yaw; e.pitch = e.ctl.pitch; e.zoom = !!(e.ctl.zoom && e.w.zoom); } if (this.ready <= 0) this.emit('batdau'); return; }
    think?.(dt);
    for (const e of [this.me, this.foe]) { this.special(e, dt); this.move(e, dt); this.gun(e, dt); }
    this.part(); this.fly(dt);
    if (this.over) return;
    this.left -= dt; if (this.left <= 0) { const a = this.me.hp / this.me.max, b = this.foe.hp / this.foe.max; this.finish(Math.abs(a - b) < .005 ? this.attacker !== 'me' : a > b, 'gio'); }   // hết giờ: ai còn nhiều máu hơn thắng, bằng nhau thì bên giữ ô thắng
  }
  finish(win, why) { this.over = { win, why }; this.emit('het', this.over); }

  // e.hoi: còn bao lâu mới dùng lại được chiêu; e.dang: chiêu còn hiệu lực bao lâu
  special(e, dt) {
    const { c } = e, l = LAM[c.ten]; if (e.hoi > 0 && (e.hoi -= dt) <= 0) this.emit('hoi', { who: e.id }); if (e.dang > 0) { e.dang -= dt; l.con?.(this, e); if (e.dang <= 0) this.emit('hetchieu', { who: e.id }); return; }
    if (e.ctl.chieu && e.hoi <= 0) { e.hoi = c.hoi; this.emit('chieu', { who: e.id, ten: c.ten, at: { x: e.x, y: e.y, z: e.z } }); l.ra(this, e, c); }
  }
  // Đang giơ khiên và đòn tới từ phía trước mặt
  shielded(e, dir) { return e.c.ten === 'khien' && e.dang > 0 && dir.x * Math.sin(e.yaw) + dir.z * Math.cos(e.yaw) > .30; }

  move(e, dt) {
    if (e.dang > 0 && LAM[e.c.ten].con) return this.slide(e, dt);
    const c = e.ctl, s = Math.sin(e.yaw = c.yaw), k = Math.cos(e.yaw); e.pitch = c.pitch; e.zoom = !!(c.zoom && e.w.zoom);
    let wx = k * c.side - s * c.ahead, wz = -s * c.side - k * c.ahead; const n = Math.hypot(wx, wz), v = e.f.speed * (e.zoom ? .5 : e.dang > 0 ? .62 : 1) * (c.pace || 1); if (n > 1) { wx /= n; wz /= n; }
    const dx = wx * v - e.vx, dz = wz * v - e.vz, d = Math.hypot(dx, dz), m = Math.min(1, (e.ground ? 24 : 7) * dt / (d || 1)); e.vx += dx * m; e.vz += dz * m;
    if (c.jump && e.ground) { e.vy = e.f.jump; e.ground = false; this.emit('nhay', { who: e.id }); }
    this.slide(e, dt);
  }
  // Trôi theo vận tốc đang có, rơi xuống, trượt quanh chân các quân chắn đường
  slide(e, dt) {
    e.yaw = e.ctl.yaw; e.pitch = e.ctl.pitch; if (!e.ground) { e.vy -= 10.5 * dt; e.y += e.vy * dt; if (e.y <= 0) { e.y = e.vy = 0; e.ground = true; this.emit('cham', { who: e.id }); } }
    e.x += e.vx * dt; e.z += e.vz * dt; e.hurt += dt;
    for (const b of this.blocks) { if (e.y > b.h - .03) continue; const x = e.x - b.x, z = e.z - b.z, r = b.r * SLIM + FOOT, q = Math.hypot(x, z); if (q < r) { const g = r / (q || .001); e.x = b.x + (x || .001) * g; e.z = b.z + z * g; } }
    e.x = clamp(e.x, -LIMIT, LIMIT); e.z = clamp(e.z, -LIMIT, LIMIT);
  }
  part() { const a = this.me, b = this.foe, x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z) || .001; if (d < .5 && Math.abs(a.y - b.y) < .8) { const p = (.5 - d) / 2 / d; a.x -= x * p; a.z -= z * p; b.x += x * p; b.z += z * p; } }
  gun(e, dt) {
    if (e.cool > 0) e.cool -= dt; if (e.dang > 0) return;   // hai tay đang bận với chiêu
    if (e.load > 0) { e.load -= dt; if (e.load <= 0) { e.mag = e.w.mag; this.emit('napxong', { who: e.id }); } return; }
    if (e.ctl.reload && e.mag < e.w.mag || !e.mag) { e.load = e.w.reload; this.emit('nap', { who: e.id }); return; }
    if (!e.ctl.fire || e.cool > 0) return;
    const d = aimDir(e.yaw + (e.ctl.offYaw || 0), e.pitch + (e.ctl.offPitch || 0)), w = e.w, y = e.y + e.f.eye, xuyen = e.sac, v = w.v * (xuyen ? e.c.v : 1); e.sac = false;
    this.shots.push({ who: e.id, w, x: e.x + d.x * .2, y: y + d.y * .2 - .02, z: e.z + d.z * .2, vx: d.x * v, vy: d.y * v + (w.drop ? .25 : 0), vz: d.z * v, t: 0, id: this.t, xuyen }); e.mag--; e.cool = w.every; this.emit('ban', { who: e.id, w, shot: this.shots.at(-1) });
  }
  fly(dt) {
    this.shots = this.shots.filter(p => {
      const a = { x: p.x, y: p.y, z: p.z }; p.vy -= p.w.drop * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.t += dt;
      const foe = p.who === 'me' ? this.foe : this.me; let best = 2, who = null, at = null;
      const ta = { x: a.x, y: a.y - foe.y, z: a.z }, tb = { x: p.x, y: p.y - foe.y, z: p.z }, t = hitColumn(ta, tb, foe.x, foe.z, foe.r * .86 + p.w.r + (p.who === 'me' ? this.assist : 0), foe.h + p.w.r); if (t >= 0) { best = t; who = foe; }
      if (p.xuyen) for (const b of this.blocks) { const u = hitColumn(a, p, b.x, b.z, b.r * .8, b.h); if (u > 0) this.emit('xuyen', { at: { x: a.x + (p.x - a.x) * u, y: a.y + (p.y - a.y) * u, z: a.z + (p.z - a.z) * u }, dir: { x: p.vx / p.w.v, y: 0, z: p.vz / p.w.v } }); }
      else for (const b of this.blocks) { const u = hitColumn(a, p, b.x, b.z, b.r * .8 + p.w.r, b.h); if (u >= 0 && u < best) { best = u; who = b; } }
      if (p.y < 0 && p.vy < 0) { const u = a.y / (a.y - p.y); if (u < best) { best = u; who = 'san'; } }
      if (!who) return p.t < 1.6 && Math.abs(p.x) < 14 && Math.abs(p.z) < 14;
      at = { x: a.x + (p.x - a.x) * best, y: Math.max(0, a.y + (p.y - a.y) * best), z: a.z + (p.z - a.z) * best };
      const n = Math.hypot(p.vx, p.vy, p.vz), dir = { x: p.vx / n, y: p.vy / n, z: p.vz / n };
      if (who === foe && this.shielded(foe, dir)) { this.emit('do', { who: foe.id, at, dir, w: p.w }); if (p.w.splash) this.damage(foe, p.w.dmg * .22, { dir, at, w: p.w }); }
      else if (who === foe) { const head = !p.w.splash && at.y - foe.y > foe.h * HEAD_AT; this.damage(foe, p.w.dmg * (head ? HEAD : 1) * (p.xuyen ? CHIEU.b.dmg : 1), { dir, at, head, w: p.w }); }
      else { this.emit('truot', { at, dir, w: p.w, who: p.who, on: who === 'san' ? 'san' : who.type, x: who.x, z: who.z }); if (p.w.splash) { const d = Math.hypot(at.x - foe.x, at.z - foe.z) - foe.r * .6; if (d < p.w.splash) this.damage(foe, p.w.dmg * .72 * (1 - Math.max(0, d) / p.w.splash), { dir, at, w: p.w }); } }
      return false;
    });
  }
  damage(e, n, o) {
    if (this.over) return; n *= e.foe.manh; e.hp = Math.max(0, e.hp - n); e.hurt = 0; const k = o.w.splash ? 1.6 : .35; e.vx += o.dir.x * k; e.vz += o.dir.z * k; this.emit('trung', { who: e.id, n, ...o });
    if (e.hp <= 0) this.finish(e.id === 'foe', 'guc');
  }
  // Từ a nhìn thấy b không (không vướng quân nào)
  clear(a, b) { return !this.blocks.some(q => hitColumn(a, b, q.x, q.z, q.r * .8, q.h) >= 0); }
}

/* ---------- Chỗ đứng lúc vào trận ---------- */
// Quân giữ ô đứng ngay ô của nó; quân tấn công lùi ra cách 3 tới 4 ô, gần ô xuất phát nhất có thể, để không ai bị bắn sát mặt
export function places(blocks, from, to) {
  const free = (x, z) => blocks.every(b => Math.hypot(b.x - x, b.z - z) > BODY[b.type].r + FOOT + .06); let best = null, cost = 1e9;
  for (let x = -4; x <= 4; x += .5) for (let z = -4; z <= 4; z += .5) {
    const d = Math.hypot(x - to.x, z - to.z); if (!free(x, z)) continue;
    const c = Math.hypot(x - from.x, z - from.z) + (d < 2.9 ? (2.9 - d) * 6 : d > 4.3 ? (d - 4.3) * 2 : 0); if (c < cost) { cost = c; best = { x, z }; }
  }
  return { att: best || from, def: { ...to } };
}
export const FREE = FOOT;
