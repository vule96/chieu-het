// Đấu tay đôi, phần điều khiển: bàn phím và chuột khóa con trỏ; máy không cho khóa con trỏ thì ngắm theo vị trí chuột; màn chạm có cần ảo và nút bắn.
const KEY = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', Space: 'jump', KeyR: 'reload', ShiftLeft: 'zoom', KeyE: 'chieu', KeyF: 'chieu' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Phải gọi ngay trong lúc xử lý cú bấm của người chơi; trình duyệt từ chối thì thôi, đã có cách ngắm theo chuột
export async function lockPointer(el) { try { await el.requestPointerLock?.(); } catch { } }

export class Controls {
  // el: lớp phủ nhận chuột; ctl: bảng lệnh của người chơi trong Duel; onPause: gọi khi người chơi thoát khóa con trỏ hoặc rời cửa sổ
  constructor(el, me, { speed = 1, onPause }) {
    Object.assign(this, { el, me, ctl: me.ctl, speed, onPause, down: {}, mode: 'chuot', x: 0, y: 0, stick: null, look: null, on: false }); this.off = new AbortController();
    const add = (t, n, f, o = {}) => t.addEventListener(n, f, { signal: this.off.signal, ...o });
    add(window, 'keydown', e => { if (!this.on) return; if (e.code === 'Escape') { if (this.mode !== 'khoa') this.onPause(); return; } const k = KEY[e.code]; if (k) { this.down[k] = true; e.preventDefault(); e.stopPropagation(); } }, { capture: true });
    add(window, 'keyup', e => { const k = KEY[e.code]; if (k) this.down[k] = false; }, { capture: true });
    add(el, 'pointerdown', e => this.press(e)); add(window, 'pointerup', e => this.lift(e)); add(window, 'pointercancel', e => this.lift(e)); add(el, 'contextmenu', e => e.preventDefault());
    add(window, 'pointermove', e => this.drag(e)); add(window, 'blur', () => this.on && this.onPause()); add(document, 'visibilitychange', () => document.hidden && this.on && this.onPause());
    add(document, 'pointerlockchange', () => { const l = document.pointerLockElement === el; if (l) this.mode = 'khoa'; else if (this.mode === 'khoa') { this.mode = 'chuot'; this.x = this.y = 0; if (this.on) this.onPause(); } });
  }
  start() { this.on = true; this.release(); }
  stop() { this.on = false; this.release(); }
  release() { this.down = {}; this.stick = this.look = null; Object.assign(this.ctl, { side: 0, ahead: 0, fire: false, jump: false, reload: false, zoom: false, chieu: false, offYaw: 0, offPitch: 0 }); }
  press(e) {
    if (!this.on) return;
    if (e.pointerType === 'touch') {
      const b = e.target.closest('[data-cham]')?.dataset.cham; this.mode = 'cham'; if (b) { this.down[b] = e.pointerId; return; }
      if (e.clientX < innerWidth * .45) this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; else this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; return;
    }
    if (this.mode !== 'khoa') lockPointer(this.el); if (e.button === 2) this.down.zoom = true; else this.down.fire = true;
  }
  lift(e) {
    if (e.pointerType === 'touch') { for (const k of ['fire', 'jump', 'zoom', 'chieu']) if (this.down[k] === e.pointerId) this.down[k] = false; if (this.stick?.id === e.pointerId) this.stick = null; if (this.look?.id === e.pointerId) this.look = null; return; }
    if (e.button === 2) this.down.zoom = false; else this.down.fire = false;
  }
  turn(dx, dy, k) { const c = this.ctl, z = this.me.zoom ? 1 / this.me.w.zoom : 1; c.yaw -= dx * k * this.speed * z; c.pitch = clamp(c.pitch - dy * k * this.speed * z, -1.2, 1.2); }
  drag(e) {
    if (!this.on) return;
    if (e.pointerType === 'touch') { const s = this.stick, l = this.look; if (s?.id === e.pointerId) { s.dx = clamp((e.clientX - s.x) / 52, -1, 1); s.dy = clamp((e.clientY - s.y) / 52, -1, 1); } if (l?.id === e.pointerId) { this.turn(e.clientX - l.x, e.clientY - l.y, .0062); l.x = e.clientX; l.y = e.clientY; } return; }
    if (this.mode === 'khoa') this.turn(e.movementX, e.movementY, .0021); else { this.x = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); this.y = clamp(e.clientY / innerHeight * 2 - 1, -1, 1); }
  }
  // fov: góc nhìn dọc (độ), để khi không khóa được con trỏ thì đạn bay đúng chỗ dấu ngắm
  update(dt, fov) {
    const d = this.down, c = this.ctl, s = this.stick; if (!this.on) return;
    c.side = (d.d ? 1 : 0) - (d.a ? 1 : 0) + (s?.dx || 0); c.ahead = (d.w ? 1 : 0) - (d.s ? 1 : 0) - (s?.dy || 0); c.fire = !!d.fire; c.jump = !!d.jump; c.reload = !!d.reload; c.chieu = !!d.chieu; c.zoom = !!d.zoom; c.offYaw = c.offPitch = 0;
    if (this.mode !== 'chuot') return;
    const edge = v => Math.sign(v) * Math.max(0, Math.abs(v) - .16) ** 1.4, t = Math.tan(fov * Math.PI / 360); c.yaw -= edge(this.x) * 3.4 * this.speed * dt; c.pitch += (-this.y * .32 - c.pitch) * (1 - Math.exp(-dt * 10));
    c.offYaw = -Math.atan(this.x * t * innerWidth / innerHeight); c.offPitch = -Math.atan(this.y * t * Math.cos(c.offYaw));
  }
  // Chỗ vẽ dấu ngắm, tính từ giữa màn hình (điểm ảnh)
  get cross() { return this.mode === 'chuot' ? [this.x * innerWidth / 2, this.y * innerHeight / 2] : [0, 0]; }
  dispose() { this.stop(); this.off.abort(); if (document.pointerLockElement === this.el) document.exitPointerLock(); }
}
