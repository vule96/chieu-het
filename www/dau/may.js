// Đấu tay đôi, phần đầu óc của đối thủ: ngắm, bắn, né, tìm đường ra chỗ thấy nhau. Độ khó chỉ nằm ở con số trong SKILL;
// đổi xong chạy node kiem-thu/dau.mjs để xem người lần đầu chơi và người đã quen tay thắng được bao nhiêu phần trăm.
import { BODY } from './luat.js';
import { FREE } from './tran.js';
// miss: độ lệch tay (rad); react: phản xạ (giây); pace: nhịp bắn; dodge: tỉ lệ né đạn; lead: đón đầu; run: tốc độ chạy; chieu: thấy dịp tốt thì bao nhiêu phần nhớ ra mà tung chiêu
export const SKILL = {
  de: { miss: .130, react: .85, pace: .36, dodge: 0, lead: .2, run: .72, chieu: .25, assist: .08 },
  vua: { miss: .110, react: .60, pace: .52, dodge: .06, lead: .35, run: .80, chieu: .45, assist: .06 },
  kho: { miss: .092, react: .50, pace: .62, dodge: .14, lead: .5, run: .88, chieu: .65, assist: .045 },
  gm: { miss: .076, react: .42, pace: .72, dodge: .24, lead: .7, run: .95, chieu: .85, assist: .03 }
};
const NEAR = { lao: 2.9, riu: 1.9, ngam: 4.2, phao: 2.7, truong: 2.3 }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const N = 17, cell = v => Math.max(0, Math.min(N - 1, Math.round((v + 4) * 2))), pos = i => i / 2 - 4;

export class Brain {
  constructor(duel, me, skill) { Object.assign(this, { d: duel, e: me, s: skill, seen: 0, side: duel.rnd() < .5 ? -1 : 1, turn: 0, wait: .4, path: [], plan: 0, off: [0, 0], nho: 0 }); this.grid = this.map(); }
  gauss() { let u = 0; for (let i = 0; i < 4; i++) u += this.d.rnd(); return (u - 2) * 1.73; }
  map() { const g = new Uint8Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (this.d.blocks.some(b => Math.hypot(b.x - pos(i), b.z - pos(j)) < BODY[b.type].r * .86 + FREE + .02)) g[j * N + i] = 1; return g; }
  eye(e, x = e.x, z = e.z) { return { x, y: e.y + e.f.eye, z }; }
  // Tìm ô gần nhất nhìn thấy đối phương rồi lần ngược đường đi
  route() {
    const { e, d } = this, from = new Int16Array(N * N).fill(-2), s = cell(e.z) * N + cell(e.x), q = [s]; from[s] = -1; const goal = this.eye(e.foe);
    for (let h = 0; h < q.length; h++) {
      const c = q[h], x = c % N, z = (c - x) / N; if (h && d.clear({ x: pos(x), y: e.f.eye, z: pos(z) }, goal)) { const p = []; for (let k = c; k >= 0 && k !== s; k = from[k]) p.unshift([pos(k % N), pos((k - k % N) / N)]); return p; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const i = x + a, j = z + b, k = j * N + i; if (i < 0 || j < 0 || i >= N || j >= N || from[k] !== -2 || this.grid[k] || a && b && (this.grid[z * N + i] || this.grid[j * N + x])) continue; from[k] = c; q.push(k); }
    }
    return [];
  }
  // Dịp nào nên tung chiêu, mỗi loại một cách nghĩ. toi: có đạn sắp trúng mình; trả về hướng muốn đi kèm chiêu, hoặc null
  dip(see, dist, lech) {
    const { e, d } = this, toi = d.shots.some(p => { if (p.who === e.id) return false; const x = e.x - p.x, z = e.z - p.z, v = Math.hypot(p.vx, p.vz) || 1, xa = (x * p.vx + z * p.vz) / v; return xa > 0 && xa / v < .34 && Math.abs(x * p.vz - z * p.vx) / v < .55; }), ne = { side: this.side, ahead: 0 };
    return { khien: () => toi || see && e.load > 0 && dist < 3.4 ? {} : null, luot: () => toi ? ne : see && dist > 3.6 ? { side: 0, ahead: 1 } : null, xuyen: () => e.load > .5 || !see && this.seen < 0 ? {} : null, huc: () => see && dist > .9 && dist < 2.9 && lech < .16 ? {} : null, bien: () => toi || see && e.hp < e.foe.hp * .6 ? ne : !see ? { side: 0, ahead: 1 } : null }[e.c.ten]();
  }
  think(dt) {
    const { e, d, s } = this, f = e.foe, c = e.ctl, w = e.w, dx = f.x - e.x, dz = f.z - e.z, dist = Math.hypot(dx, dz), see = d.clear(this.eye(e), { x: f.x, y: f.y + f.h * .55, z: f.z });
    this.seen = see ? Math.max(0, this.seen) + dt : this.seen > 0 ? 0 : this.seen - dt; c.fire = c.jump = c.chieu = false; c.pace = s.run;
    // ngắm: đón đầu theo tốc độ đạn, quay người có giới hạn
    const lead = s.lead * dist / w.v, tx = dx + f.vx * lead, tz = dz + f.vz * lead, ty = f.y + f.h * .5 - e.y - e.f.eye + (w.drop ? .5 * w.drop * (dist / w.v) ** 2 - .25 * dist / w.v : 0);
    const yaw = Math.atan2(-tx, -tz), pitch = Math.atan2(ty, Math.hypot(tx, tz)), rate = (see ? 5 : 3.2) * dt * (.6 + s.pace); c.yaw += Math.max(-rate, Math.min(rate, wrap(yaw - c.yaw))); c.pitch += Math.max(-rate, Math.min(rate, pitch - c.pitch));
    if ((this.nho -= dt) <= 0) { this.nho = .22; const m = e.hoi <= 0 && !(e.dang > 0) && this.dip(see, dist, Math.abs(wrap(yaw - c.yaw))); if (m && d.rnd() < s.chieu) { c.chieu = true; Object.assign(c, m); return; } }
    if (see) {
      // lượn ngang, giữ khoảng cách hợp với vũ khí
      if ((this.turn -= dt) <= 0) { this.turn = .45 + d.rnd() * 1.1; if (d.rnd() < .7) this.side *= -1; if (d.rnd() < s.dodge * .5) c.jump = true; }
      const gap = dist - NEAR[e.f.weapon]; c.side = this.side * (e.load > 0 ? 1 : .8); c.ahead = Math.abs(gap) < .5 ? 0 : Math.sign(gap) * .7; this.path = [];
      if (Math.abs(e.x) > 4.2 || Math.abs(e.z) > 4.2) this.side = -this.side, this.turn = .5;
      // né: đạn đang bay tới thì đổi hướng hoặc nhảy
      const p = d.shots.find(p => p.who !== e.id && !p.know); if (p) { p.know = true; if (d.rnd() < s.dodge) { if (d.rnd() < .45) c.jump = true; else this.side *= -1; } }
      if ((this.wait -= dt) <= 0 && this.seen > s.react && !(e.dang > 0) && !(e.load > 0) && e.cool <= 0 && Math.abs(wrap(yaw - c.yaw)) < .12) {
        c.offYaw = this.gauss() * s.miss; c.offPitch = this.gauss() * s.miss * .55; c.fire = true; this.wait = w.every + (1 / s.pace - 1) * (.25 + d.rnd() * .5);
      }
    } else {
      if ((this.plan -= dt) <= 0) { this.plan = .4; this.path = this.route(); }
      let n = this.path[0]; if (n && Math.hypot(n[0] - e.x, n[1] - e.z) < .2) { this.path.shift(); n = this.path[0]; }
      if (n) { const a = Math.atan2(-(n[0] - e.x), -(n[1] - e.z)), r = wrap(a - c.yaw); c.ahead = Math.cos(r); c.side = -Math.sin(r); } else { c.ahead = .6; c.side = this.side * .6; }
      if (e.mag < w.mag * .5) c.reload = true; else c.reload = false;
    }
  }
}
