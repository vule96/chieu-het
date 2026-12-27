// Đấu tay đôi, phần hình: vũ khí trước mặt, đối thủ nhún nhảy, đạn bay, mảnh vụn. Chỉ đọc trạng thái từ Duel, không quyết định gì về thắng thua.
import { THREE, decode, plankMat, WOODS } from '../js/gl.js';
import { VUKHI } from './vukhi.js';
import { WEAPON } from './luat.js';
import { aimDir } from './tran.js';
const { Vector3, Quaternion, Group, Mesh } = THREE, UP = new Vector3(0, 1, 0), Y = new Vector3(0, 0, -1), PI = Math.PI;
const mix = (a, b, k) => a + (b - a) * k, near = (dt, r) => 1 - Math.exp(-dt * r), rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Kho vũ khí ---------- */
let kho = null, chat = null;
const vatLieu = () => chat ||= {
  go: plankMat({ key: 'vukhi', a: '#80573f', b: '#573a2b', c: '#2e1e18', freq: 11, rough: .40, scale: 1.2, axis: 'xzy', ao: true, extra: 'diffuseColor.rgb *= mix(.35, 1.05, vAo);' }),
  thep: new THREE.MeshStandardMaterial({ color: '#d2dade', metalness: 1, roughness: .27, vertexColors: true }), toi: new THREE.MeshStandardMaterial({ color: '#33393d', metalness: .75, roughness: .42, vertexColors: true }),
  long: new THREE.MeshStandardMaterial({ color: '#e8ece9', roughness: .8, vertexColors: true, side: THREE.DoubleSide }), vai: new THREE.MeshStandardMaterial({ color: '#b23a2c', roughness: .9, vertexColors: true }), kinh: new THREE.MeshPhysicalMaterial({ color: '#0d2a26', roughness: .06, clearcoat: 1, emissive: '#1d6a59', emissiveIntensity: .55 }),
  ngoc: new THREE.MeshPhysicalMaterial({ color: '#49dca4', emissive: '#17a472', emissiveIntensity: 1.1, roughness: .12, clearcoat: 1, flatShading: true }), day: new THREE.MeshStandardMaterial({ color: '#e9ece8', roughness: .7 })
};
export const loadWeapons = () => kho ||= (async () => {
  const t = atob(await (await fetch(new URL('../assets/vukhi.json', import.meta.url))).json()), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i);
  return Object.fromEntries(Object.entries(VUKHI).map(([k, v]) => { const g = decode(a.buffer, v, 1.6); for (const q of Object.values(g)) { const n = q.attributes.ao, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) c.fill(.28 + .72 * n.getX(i), i * 3, i * 3 + 3); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); } return [k, g]; }));
})().catch(e => { kho = null; throw e; });
const model = (parts, bong) => { const g = new Group(), m = vatLieu(); for (const [k, q] of Object.entries(parts)) { const o = new Mesh(q, m[k]); o.castShadow = bong; o.receiveShadow = bong; o.frustumCulled = false; g.add(o); } return g; };
// Khiên tròn của Tốt: mặt gỗ hơi vồng, vành và núm thép. Chỉ là mấy khối tròn xoay nên dựng thẳng bằng mã; mặt khiên quay về -z
let khuon = null;
const lamKhien = bong => {
  khuon ||= Object.entries({ go: [[.001, .004], [.10, .000], [.196, -.012], [.196, .004], [.14, .020], [.07, .031], [.001, .034]], thep: [[.188, -.016], [.206, -.018], [.214, -.006], [.212, .012], [.198, .018], [.188, .010], [.188, -.016]], nut: [[.064, .022], [.062, .030], [.050, .034], [.040, .055], [.022, .071], [.001, .076]] }).map(([k, d]) => {
    const g = new THREE.LatheGeometry(d.map(([x, y]) => new THREE.Vector2(x, y)), 40).rotateX(-PI / 2), n = g.attributes.position.count; g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return [k === 'nut' ? 'thep' : k, g];
  }).concat([[.052, .385, 0], [.385, .044, .010]].map(([w, h, z]) => { const g = new THREE.BoxGeometry(w, h, .012).translate(0, 0, .012 + z), n = g.attributes.position.count; g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); return ['go', g]; }));   // hai thanh giằng ở mặt sau, chỉ người cầm mới thấy
  const g = new Group(), m = vatLieu(); for (const [k, q] of khuon) { const o = new Mesh(q, m[k]); o.castShadow = o.receiveShadow = bong; o.frustumCulled = false; g.add(o); } return g;
};
// Dây nỏ: hai đoạn từ đầu cánh tới lẫy. [nửa sải cánh, z đầu cánh, z lúc căng]
const DAY = { ngam: [.44, -.742, -.152] };
// Món ném rời tay thật. tay: mỗi tay một chiếc [x, y, z, xoay x, y, z] so với chỗ cầm; co: cỡ lúc bay; mui: từ tâm tới chỗ cắm vào quân; vong: khi bay quay bao nhiêu radian một giây
export const NEM = { lao: { tay: [[0, 0, 0, 0, 0, .9]], co: .62, mui: .56, vong: 0 }, riu: { tay: [[.44, 0, 0, -.42, .62, .10], [-.44, 0, 0, -.42, -.62, -.10]], co: .62, mui: .11, vong: 17 } };
const TEN = new Map(Object.entries(WEAPON).map(([k, w]) => [w, k])), BAN = { ngam: 'no' };   // tên vũ khí của một viên đạn; tiếng bắn, không ghi thì trùng tên vũ khí
class Weapon {
  // rong: hai tay cách nhau gấp mấy lần so với góc nhìn thứ nhất
  constructor(name, parts, bong = false, rong = 1) {
    this.name = name; this.nem = NEM[name]; this.g = new Group(); this.tay = (this.nem?.tay || [[0, 0, 0, 0, 0, 0]]).map(([x, ...h]) => { const m = model(parts[name], bong); this.g.add(m); return { m, h: [x * rong, ...h], co: 1 }; }); this.rut(0);
    if (DAY[name]) { this.day = [0, 1].map(() => { const o = new Mesh(new THREE.CylinderGeometry(.0042, .0042, 1, 6), vatLieu().day); o.frustumCulled = false; this.g.add(o); return o; }); this.ten = model(parts.ten, bong); this.g.add(this.ten); this.string(1, true); }
  }
  // Tay nào vừa ném thì trống ngay, lát sau rút chiếc khác từ dưới lên. e: người đang cầm; xong: hết trận, cầm đủ lại
  rut(dt, e, xong) {
    const n = this.tay.length; this.tay.forEach((o, i) => {
      if (this.nem && e) o.co = xong || e.mag > n - 1 - i && (n > 1 || e.cool < e.w.every * .75) || e.load > 0 && e.load < e.w.reload * .5 ? Math.min(1, o.co + dt * 4.5) : 0;
      const k = 1 - (1 - o.co) ** 3, [x, y, z, a, b, c] = o.h; o.m.visible = o.co > .01; o.m.position.set(x, y - (1 - k) * .55, z + (1 - k) * .10); o.m.rotation.set(a - (1 - k) * .9, b, c);
    });
  }
  // k = 1: dây căng, tên nằm trên ray; k = 0: vừa bắn xong
  string(k, co) {
    if (!this.day) return; const [w, zt, zc] = DAY[this.name], z = mix(zt - .01, zc, k); this.day.forEach((o, i) => { const e = i ? 1 : -1, d = new Vector3(-e * w, .052, z - zt), n = d.length(); o.position.set(e * w / 2, .026, (z + zt) / 2); o.quaternion.setFromUnitVectors(UP, d.divideScalar(n)); o.scale.set(1, n, 1); });
    this.ten.visible = co; this.ten.position.set(0, .058, z - .31);
  }
}
// Chỗ cầm vũ khí trong khung hình: [vị trí, xoay, cỡ]; ngam: lúc đưa ống ngắm lên mắt
const GRIP = { lao: [[.235, -.150, -.42], [.10, .17, 0], .74], riu: [[0, -.125, -.50], [0, 0, 0], .52], ngam: [[.155, -.185, -.27], [0, .03, 0], .74], phao: [[.185, -.195, -.36], [0, .05, 0], .80], truong: [[.215, -.185, -.52], [-.62, .05, .16], .80] }, SCOPE = [0, -.0875, -.20];
// Lính và Hậu nhân vật đã cầm sẵn giáo và quyền trượng thì đánh bằng chính món đó, không có món thứ hai bay kè kè bên cạnh. [x, y, z] của món đang cầm so với chân quân, mặt quay về +z
const CAM = { p: [-.18, .46, .06], q: [-.17, .90, .10] };

export const NGAM = .6;   // từ mức này trở lên coi như đã ghé mắt vào ống ngắm

/* ---------- Mảnh vụn, chớp sáng ---------- */
class Bits {
  constructor(parent, n = 110) { this.n = n; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .55, 1.7), new THREE.MeshStandardMaterial({ roughness: .75 }), n); this.m.count = 0; this.m.frustumCulled = false; this.m.castShadow = true; parent.add(this.m); this.a = []; this.o = new THREE.Object3D(); this.c = new THREE.Color(); }
  add(at, dir, col, n, pow = 1, size = .022) { for (let i = 0; i < n && this.a.length < this.n; i++) this.a.push({ p: new Vector3(at.x, at.y, at.z), v: new Vector3(-dir.x * rand(.3, 1.4) + rand(-1, 1), rand(.4, 2.2), -dir.z * rand(.3, 1.4) + rand(-1, 1)).multiplyScalar(pow), r: new Vector3(rand(0, 6), rand(0, 6), rand(0, 6)), w: rand(5, 14), s: size * rand(.5, 1.3), t: 0, life: rand(.5, 1), c: col }); }
  tick(dt) {
    this.a = this.a.filter(b => { b.t += dt; b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .012) { b.p.y = .012; b.v.y *= -.3; b.v.x *= .6; b.v.z *= .6; b.w *= .4; } return b.t < b.life; }); this.m.count = this.a.length;
    this.a.forEach((b, i) => { const { o } = this; o.position.copy(b.p); o.rotation.set(b.r.x + b.t * b.w, b.r.y + b.t * b.w, b.r.z); o.scale.setScalar(b.s * Math.min(1, (b.life - b.t) * 5)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.m.setColorAt(i, this.c.set(b.c)); }); this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}
// Quay một vật cho mũi (-z) chỉ theo hướng d mà không nghiêng sang bên
const E = new THREE.Euler(), chi = (q, d) => q.setFromEuler(E.set(Math.asin(Math.max(-1, Math.min(1, d.y))), Math.atan2(-d.x, -d.z), 0, 'YXZ'));
const glowTex = () => { const c = document.createElement('canvas'), x = c.getContext('2d'), g = (c.width = c.height = 64, x.createRadialGradient(32, 32, 0, 32, 32, 32)); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffff88'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
class Glows {
  constructor(parent) { this.p = parent; this.tex = glowTex(); this.a = []; }
  add(at, color, size, life, up = 0, add = true) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.position.set(at.x, at.y, at.z); this.p.add(m); this.a.push({ m, t: 0, life, size, up }); return m; }
  tick(dt) { this.a = this.a.filter(g => { g.t += dt; const k = g.t / g.life; if (k >= 1) { this.p.remove(g.m); g.m.material.dispose(); return false; } g.m.scale.setScalar(g.size * (.4 + .6 * Math.min(1, k * 3)) * (1 + k * .5)); g.m.material.opacity = 1 - k; g.m.position.y += g.up * dt; return true; }); }
  clear() { this.a.forEach(g => { this.p.remove(g.m); g.m.material.dispose(); }); this.a = []; this.tex.dispose(); }
}

const SANG = '#d9fff0';   // màu mũi tên sáng của Tượng
const quang = (tex, co, k = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: SANG, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: k })); m.scale.setScalar(co); return m; };

/* ---------- Khung hình ---------- */
export class View {
  // meP, foeP: hai quân trên bàn (đối tượng của stage); colors: màu gỗ của mỗi bên để mảnh vụn đúng màu
  constructor({ stage, duel, parts, meP, foeP, dark }) {
    Object.assign(this, { stage, duel, parts, meP, foeP }); this.root = new Group(); stage.play.add(this.root);
    this.wood = { w: WOODS.trang.b, b: WOODS[dark].a }; this.bits = new Bits(this.root); this.glow = new Glows(this.root); this.shots = new Map(); this.stuck = [];
    // cảnh riêng cho vũ khí đang cầm: vẽ sau cùng nên không bao giờ đâm xuyên quân cờ
    const S = stage.S, m = S.map, gs = new THREE.Scene(), sun = new THREE.DirectionalLight(m.sun.c, m.sun.i * .8), hemi = new THREE.HemisphereLight(m.hemi[0], m.hemi[1], m.hemi[2]); gs.environment = stage.scene3.environment; gs.environmentIntensity = m.sky.i; gs.add(sun, hemi); if (m.den) { const l = new THREE.DirectionalLight(m.den.c, 2.4); l.position.set(-.5, 1, .35); gs.add(l); } this.sun = sun; this.sunDir = new Vector3(...m.sun.p).normalize();
    this.gun = { scene: gs, cam: new THREE.PerspectiveCamera(48, 1, .01, 10) }; this.mine = new Weapon(duel.me.f.weapon, parts); this.hold = new Group(); this.hold.add(this.mine.g); gs.add(this.hold);
    const co = duel.foe.f.weapon === 'riu' ? .62 : .82; this.his = new Weapon(duel.foe.f.weapon, parts, true, duel.foe.f.weapon === 'riu' ? (duel.foe.r + .15) / co / .44 : 1); this.his.g.scale.setScalar(co); this.root.add(this.his.g); this.tayCam = stage.S.nv && CAM[duel.foe.type];
    if (duel.me.c.ten === 'khien') { this.khien = lamKhien(false); gs.add(this.khien); } if (duel.foe.c.ten === 'khien' && !this.tayCam) { this.khienDich = lamKhien(true); this.khienDich.visible = false; this.root.add(this.khienDich); }
    for (const w of [this.mine, this.his]) if (w.ten) { w.sang = quang(this.glow.tex, .34); w.sang.position.z = -.16; w.sang.visible = false; w.ten.add(w.sang); }
    this.ball = new THREE.SphereGeometry(.085, 24, 16); this.orb = new THREE.SphereGeometry(.05, 16, 12);
    Object.assign(this, { k: 0, kick: 0, dip: 0, bob: 0, land: 0, swayX: 0, swayY: 0, lastYaw: 0, lastPitch: 0, zoom: 0, hop: 0, jerk: 0, jerkDir: [0, 1], fall: 0, t: 0, che: 0, giat: 0, cheDich: 0, giatDich: 0, hien: 1, meString: 1, foeString: 1, fovKick: 0 });
    meP.save = foeP.save = null; for (const p of [meP, foeP]) p.save = { x: p.x, z: p.z }; this.foeYaw = duel.foe.yaw;
  }
  // Vị trí mắt cho stage; k: 0 trên cao, 1 dưới mặt bàn
  eye(k) {
    const m = this.duel.me, a = this.fall, s = Math.sin(this.bob * 2) * .012, z = this.zoom, b = 1 - (1 - a) ** 3;   // thua thì máy quay lùi ra sau lưng, nhìn quân mình vỡ
    return { x: m.x + Math.sin(m.yaw) * b * 1.9, y: mix(m.y + m.f.eye + s - this.land * .06, 2.15, b), z: m.z + Math.cos(m.yaw) * b * 1.9, yaw: m.yaw, pitch: mix(m.pitch, -.62, b) + this.kick * .012, roll: (this.tilt || 0) * .02, fov: mix(66 + this.fovKick, 66 / (m.w.zoom || 1), z * (1 - b)), k, gun: a > 0 || z > NGAM ? null : this.gun };   // ghé mắt vào ống ngắm rồi thì chỉ còn vòng kính của Hud
  }
  update(dt, look) {
    const { duel: d, stage } = this, me = d.me, foe = d.foe; this.t += dt;
    /* tay cầm vũ khí */
    const sp = Math.hypot(me.vx, me.vz) / me.f.speed, right = me.vx * Math.cos(me.yaw) - me.vz * Math.sin(me.yaw); this.bob += dt * 8.5 * sp * (me.ground ? 1 : 0); this.tilt = mix(this.tilt || 0, -right / me.f.speed, near(dt, 8));
    this.kick = Math.max(0, this.kick - dt * 5.5); this.land = Math.max(0, this.land - dt * 5); this.fovKick *= 1 - near(dt, 9); this.dip = mix(this.dip, me.dang > 0 && me.c.ten !== 'luot' ? .75 : me.load > 0 && !this.mine.nem ? Math.sin(PI * Math.min(1, 1 - me.load / me.w.reload)) : 0, near(dt, 14)); this.zoom = mix(this.zoom, me.zoom ? 1 : 0, near(dt, 13));
    this.swayX = mix(this.swayX, Math.max(-1, Math.min(1, (me.yaw - this.lastYaw) / dt * .06)) || 0, near(dt, 9)); this.swayY = mix(this.swayY, Math.max(-1, Math.min(1, (me.pitch - this.lastPitch) / dt * .06)) || 0, near(dt, 9)); this.lastYaw = me.yaw; this.lastPitch = me.pitch;
    const nem = this.mine.nem, [p, r, s] = GRIP[me.f.weapon], h = this.hold, z = this.zoom, q = 1 - z * .85, k2 = nem ? 0 : this.kick * this.kick; this.mine.rut(dt, me, d.over);
    h.position.set(mix(p[0], SCOPE[0], z) + (this.swayX * .03 + Math.cos(this.bob) * .007 * sp) * q, mix(p[1], SCOPE[1], z) + (-this.swayY * .03 - Math.abs(Math.sin(this.bob)) * .008 * sp) * q - this.dip * .12 - this.land * .03, mix(p[2], SCOPE[2], z) + k2 * .10);
    h.rotation.set(r[0] * (1 - z) + k2 * (me.f.weapon === 'truong' ? -.35 : .16) - this.dip * .55, r[1] * (1 - z) + this.swayX * .10 * q, r[2] + this.tilt * .05 * q + this.dip * .25); h.scale.setScalar(s); this.gun.cam.aspect = stage.S.w / stage.S.h; this.gun.cam.updateProjectionMatrix();
    this.sun.position.copy(this.sunDir).applyAxisAngle(UP, -(me.yaw + stage.S.turn)); const co = me.mag > 0 && !(me.load > 0); this.meString = co ? Math.min(1, this.meString + dt * 9) : me.load > 0 && me.load < me.w.reload * .5 ? Math.min(1, this.meString + dt * 4) : Math.max(0, this.meString - dt * 22); this.mine.string(this.meString, co && this.meString > .9 && !(me.cool > me.w.every * .5));
    /* chiêu của người chơi: khiên giơ lên từ góc trái, mũi tên sáng nằm trên nỏ */
    this.giat = Math.max(0, this.giat - dt * 5); this.giatDich = Math.max(0, this.giatDich - dt * 5); if (this.khien) { const c = this.che = mix(this.che, me.dang > 0 && !d.over ? 1 : 0, near(dt, 16)); this.khien.visible = c > .01; this.khien.position.set(-.205 + this.swayX * .02, -.62 + c * .455 - Math.abs(Math.sin(this.bob)) * .008, -.47 + this.giat * .09); this.khien.rotation.set(.20 - c * .12 + this.giat * .22, .20 + (1 - c) * .5, this.tilt * .06); this.khien.scale.setScalar(.80); }
    for (const [w, e] of [[this.mine, me], [this.his, foe]]) if (w.sang) { w.sang.visible = e.sac; w.sang.scale.setScalar(.30 + .05 * Math.sin(this.t * 19)); }
    /* đối thủ: nhún theo bước chạy, nghiêng theo hướng đi, luôn quay mặt về phía người chơi */
    const f = this.foeP, v = Math.hypot(foe.vx, foe.vz) / foe.f.speed; this.hop += dt * (5 + 7 * v); this.jerk = Math.max(0, this.jerk - dt * 4); this.foeYaw += Math.atan2(Math.sin(foe.yaw - this.foeYaw), Math.cos(foe.yaw - this.foeYaw)) * near(dt, 12);
    if (!f.gone) { f.x = foe.x; f.z = foe.z; f.y = foe.y + (foe.ground ? Math.abs(Math.sin(this.hop)) * .075 * v : 0); f.sy = 1 + (foe.ground ? Math.sin(this.hop * 2) * .02 * v : .04); const lx = foe.vx * .055 + this.jerkDir[0] * this.jerk * .30, lz = foe.vz * .055 + this.jerkDir[1] * this.jerk * .30, l = Math.hypot(lx, lz); f.q.setFromAxisAngle(this.ax ||= new Vector3(), 0); if (l > .001) f.q.setFromAxisAngle(this.ax.set(lz / l, 0, -lx / l), l); f.spin = this.foeYaw - ('nb'.includes(f.t) ? f.c === 'w' ? .28 : .28 + PI : 0); f.huong = this.foeYaw + PI; this.meP.huong = me.yaw + PI; if (this.hien < 1) { this.hien = Math.min(1, this.hien + dt * 6.5); const u = 1 - (1 - this.hien) ** 3; f.sx = u; f.sy *= 2.2 - 1.2 * u; } else f.sx = 1; }
    const g = this.his.g, a = this.foeYaw, ne = this.his.nem, H = foe.h * (ne ? .64 : .52), fs = this.foeKick = Math.max(0, (this.foeKick || 0) - dt * (ne ? 2.6 : 5)); this.his.rut(dt, foe, d.over); g.visible = !f.gone && !this.tayCam && this.k > .3 && this.hien > .5; if (this.khienDich) { const c = this.cheDich = mix(this.cheDich, foe.dang > 0 && !d.over ? 1 : 0, near(dt, 15)), xa = foe.r + .16 - this.giatDich * .10, k = this.khienDich; k.visible = c > .03 && !f.gone; k.scale.setScalar(1.12 * c); k.position.set(f.x - Math.sin(a) * xa, f.y + foe.h * (.30 + .24 * c), f.z - Math.cos(a) * xa); k.rotation.set(-this.giatDich * .3, a, 0, 'YXZ'); } if (f.nv && (this.tayCam || foe.c.ten === 'huc')) this.dien(dt, f.nv, fs); const cx = Math.cos(a), sx = Math.sin(a), off = this.his.tay.length > 1 ? 0 : foe.r + .10, fw = .10 - (ne ? 0 : fs * .08); g.position.set(f.x + cx * off - sx * fw, f.y + H, f.z - sx * off - cx * fw); g.rotation.set(foe.f.weapon === 'truong' ? -.35 : ne ? foe.f.weapon === 'lao' ? .95 : 0 : foe.pitch + fs * .15, a, 0, 'YXZ');
    const fc = foe.mag > 0 && !(foe.load > 0); this.foeString = fc ? Math.min(1, this.foeString + dt * 9) : Math.max(0, this.foeString - dt * 20); this.his.string(this.foeString, fc);
    /* đạn */
    const live = new Set(d.shots); for (const [s, o] of this.shots) if (!live.has(s)) { this.shots.delete(s); this.root.remove(o.m); }
    for (const s of d.shots) { let o = this.shots.get(s); if (!o) o = this.spawn(s); const u = Math.max(0, 1 - s.t / .16); o.m.position.set(s.x + o.off.x * u, s.y + o.off.y * u, s.z + o.off.z * u); chi(o.m.quaternion, this.tmp.set(s.vx, s.vy, s.vz).normalize()); if (o.nem?.vong) o.m.children[0].rotation.x = -.4 - s.t * o.nem.vong; if (s.w === WEAPON.truong && Math.random() < dt * 60) this.glow.add(o.m.position, '#3fe0a4', .12, .22); if (s.xuyen) for (let i = 0; i < 2; i++) this.glow.add({ x: o.m.position.x - s.vx * dt * i / 2, y: o.m.position.y - s.vy * dt * i / 2, z: o.m.position.z - s.vz * dt * i / 2 }, SANG, .20, .30); if (s.w === WEAPON.phao && Math.random() < dt * 45) this.glow.add(o.m.position, '#8a8f8c', .16, .45, .2, false); }
    this.stuck = this.stuck.filter(s => { s.t += dt; if (s.v) { const p = s.m.position; s.v.y -= 9 * dt; p.addScaledVector(s.v, dt); if (p.y < .03) { p.y = .03; s.v.y *= -.4; s.v.x *= .6; s.v.z *= .6; s.w *= .5; } s.m.quaternion.premultiply(this.q.setFromAxisAngle(s.truc, s.w * dt)); s.m.scale.setScalar(s.co * Math.max(.001, Math.min(1, (s.life - s.t) * 5))); } else if (s.on === 'foe') { const b = a - s.yaw, c = Math.cos(b), n = Math.sin(b); s.m.position.set(f.x + s.rel.x * c + s.rel.z * n, f.y + s.rel.y, f.z - s.rel.x * n + s.rel.z * c); s.m.quaternion.setFromAxisAngle(UP, b).multiply(s.q); s.m.visible = !f.gone; } if (s.t < s.life) return true; this.root.remove(s.m); return false; });
    this.bits.tick(dt); this.glow.tick(dt);
  }
  tmp = new Vector3(); q = new Quaternion();
  // Nhân vật tự đánh bằng món đang cầm: lính giơ giáo rồi vung tay ném, Hậu giơ quyền trượng rồi phất. fs: 1 lúc vừa ra đòn, về 0
  dien(dt, nv, fs) {
    const vao = this.k > .3 && !this.duel.over ? 1 : 0, r = near(dt, 9), vung = Math.sin(PI * fs ** .6);
    if (this.duel.foe.c.ten === 'huc') { nv.dam = mix(nv.dam, this.duel.foe.dang > 0 ? 1 : 0, near(dt, 14)); return; }
    if (this.foeP.t === 'p') { nv.nem = mix(nv.nem, vao, r); nv.vung = vung * nv.nem; nv.trong = 1 - this.his.tay[0].co; nv.che = mix(nv.che, this.duel.foe.dang > 0 && vao ? 1 : 0, near(dt, 15)); } else { nv.thu = mix(nv.thu, vao * .5, r); nv.dam = vung * .9; }
  }
  // Chỗ viên đạn rời tay trong tọa độ bàn, để đạn trông như bay ra từ vũ khí
  muzzle(e) {
    const c = Math.cos(e.yaw), s = Math.sin(e.yaw), d = aimDir(e.yaw, e.pitch), foe = e === this.duel.foe, w = foe ? this.his : this.mine, n = w.tay.length, tay = w.tay[n - 1 - Math.min(n - 1, e.mag)].h[0];   // tay nào vừa ném
    if (foe) { if (this.tayCam) { const [x, y, z] = this.tayCam, f = this.foeP; return { x: f.x - x * c - z * s, y: f.y + y, z: f.z + x * s - z * c }; } const g = w.g.position, x = tay * w.g.scale.x, u = w.nem ? .1 : .5; return { x: g.x + c * x + d.x * u, y: g.y + .04, z: g.z - s * x + d.z * u }; }
    const z = this.zoom, [p, , k] = GRIP[e.f.weapon], r = w.nem ? p[0] + tay * k : mix(.14, 0, z), y = w.nem ? -.09 : -.13; return { x: e.x + c * r + d.x * .42, y: e.y + e.f.eye + y + d.y * .42, z: e.z - s * r + d.z * .42 };
  }
  spawn(s) {
    const e = s.who === 'me' ? this.duel.me : this.duel.foe, q = this.muzzle(e), n = TEN.get(s.w), nem = NEM[n]; let m;
    if (s.w === WEAPON.phao) { m = new Mesh(this.ball, vatLieu().toi); m.geometry.attributes.color || m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 3).fill(1), 3)); m.castShadow = true; }
    else if (s.w === WEAPON.truong) { m = new Mesh(this.orb, vatLieu().ngoc); m.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow.tex, color: '#3fe0a4', blending: THREE.AdditiveBlending, depthWrite: false }))); m.children[0].scale.setScalar(.34); }
    else if (nem) { const c = model(this.parts[n], true); c.scale.setScalar(nem.co); c.position.z = nem.vong ? 0 : nem.mui * nem.co; m = new Group().add(c); }
    else { m = model(this.parts.ten, true); if (s.xuyen) m.add(quang(this.glow.tex, .42)); }
    this.root.add(m); const o = { m, nem, off: { x: q.x - s.x, y: q.y - s.y, z: q.z - s.z } }; this.shots.set(s, o); return o;
  }
  // Cắm lại món vừa trúng vào mặt quân p, hay xuống sàn nếu không có p. Lao cắm rồi trĩu đuôi xuống; rìu bập lưỡi vào quân, còn xuống sàn thì lưỡi cắm thẳng, cán chổng về phía người ném
  stick(at, dir, p, life, n) {
    if (this.stuck.length > 14) this.root.remove(this.stuck.shift().m); const nem = NEM[n], m = model(this.parts[nem ? n : 'ten'], true), f = this.foeP, on = p === f ? 'foe' : 'ban';
    if (p) { const x = p.x - at.x, z = p.z - at.z, d = Math.hypot(x, z) || 1; at = this.stage.cham(p, at, dir) || this.stage.cham(p, at, { x: x / d, y: 0, z: z / d }) || at; }
    if (nem) m.scale.setScalar(nem.co); chi(m.quaternion, dir); if (nem && (p || nem.vong)) m.quaternion.multiply(this.q.setFromEuler(E.set(nem.vong ? p ? rand(-.4, .1) : rand(-1.9, -1.6) : rand(.22, .42), p ? rand(-.35, .35) : 0, 0)));
    m.position.set(at.x, at.y, at.z).addScaledVector(this.tmp.copy(Y).applyQuaternion(m.quaternion), nem ? -nem.mui * nem.co : -.16); this.root.add(m);
    this.stuck.push({ m, on, t: 0, life, yaw: this.foeYaw, q: m.quaternion.clone(), rel: { x: m.position.x - f.x, y: m.position.y - f.y, z: m.position.z - f.z } });
  }
  // Nhân vật không bị cắm gì vào người: lao, rìu, tên chạm vào là văng ra, lộn mấy vòng rồi biến mất
  vang(at, dir, n) {
    const nem = NEM[n], m = model(this.parts[nem ? n : 'ten'], true); m.position.set(at.x, at.y, at.z); chi(m.quaternion, dir); if (nem) m.scale.setScalar(nem.co); this.root.add(m);
    this.stuck.push({ m, t: 0, life: .8, co: m.scale.x, v: new Vector3(-dir.x * rand(.8, 1.5) + rand(-.6, .6), rand(1.9, 2.7), -dir.z * rand(.8, 1.5) + rand(-.6, .6)), truc: new Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), w: rand(9, 14) });
  }
  event(e, sound) {
    const { duel: d, stage } = this, S = stage.S, n = TEN.get(e.w), nem = n in NEM, cam = nem || n === 'ngam', nv = !!S.nv, tay = this.mine.nem;   // cam: trúng gỗ thì cắm lại đó
    if (e.k === 'ban') {
      const mine = e.who === 'me'; sound(BAN[n] || n, mine ? 1 : .55); if (mine) { this.kick = 1; this.fovKick = e.w === WEAPON.phao ? 5 : 1.5; if (e.w === WEAPON.phao) S.shake = .02; } else this.foeKick = 1;
      if (e.w === WEAPON.phao) { const q = this.muzzle(mine ? d.me : d.foe); if (!mine) this.glow.add(q, '#ffc27a', .7, .12); for (let i = 0; i < 4; i++) this.glow.add({ x: q.x + rand(-.05, .05), y: q.y, z: q.z + rand(-.05, .05) }, '#a8aca8', .35, .6, .35, false); }
    } else if (e.k === 'trung') {
      const foe = e.who === 'foe'; if (foe) { const l = Math.hypot(e.dir.x, e.dir.z) || 1; this.jerk = Math.min(1, .45 + e.n / 60); this.jerkDir = [e.dir.x / l, e.dir.z / l]; this.bits.add(e.at, e.dir, this.wood[this.foeP.c], e.head ? 14 : 9, 1); if (cam) nv ? this.vang(e.at, e.dir, n) : this.stick(e.at, e.dir, this.foeP, 9, n); sound(e.head ? 'dau' : 'trung', 1); if (nem) sound(nv ? 'coc' : 'phap', .8); } else { S.shake = Math.max(S.shake, .02 + e.n / 1200); sound('dinh', 1); }
      if (e.w.splash) this.boom(e.at, sound); if (e.w === WEAPON.truong) this.glow.add(e.at, '#3fe0a4', .5, .2);
    } else if (e.k === 'chieu') {
      const toi = e.who === 'me'; sound(e.ten, toi ? 1 : .6); if (e.ten === 'luot' || e.ten === 'huc') { if (toi) this.fovKick = 14; stage.puff(e.at.x, e.at.z, 9, 1.4); }
    } else if (e.k === 'do') {   // đòn đập vào khiên: tóe lửa, món ném văng ra
      const toi = e.who === 'me'; sound('keng', toi ? 1 : .75); this.glow.add(e.at, '#fff3dc', .55, .13); this.bits.add(e.at, e.dir, '#ffe6bd', 8, 1.25, .012); if (cam) this.vang(e.at, e.dir, n); if (e.w.splash) this.boom(e.at, sound); if (toi) { this.giat = 1; S.shake = Math.max(S.shake, .02); } else this.giatDich = 1;
    } else if (e.k === 'huc') { sound('hum', 1); S.shake = .11; stage.puff(d.foe.x, d.foe.z, 12, 1.8);
    } else if (e.k === 'xuyen') { this.bits.add(e.at, e.dir, '#c9b8a8', 7, .9, .018); this.glow.add(e.at, SANG, .5, .16); sound('go2', .5);
    } else if (e.k === 'bien') {   // tan thành hoa giấy ở chỗ cũ, hiện ra ở chỗ mới
      const h = e.who === 'me' ? d.me.h : d.foe.h; for (const q of [e.tu, e.den]) { this.glow.add({ x: q.x, y: q.y + h * .5, z: q.z }, '#8ff0cd', 1.5, .22); for (let i = 0; i < 22; i++) { const a = rand(0, 2 * PI), r = rand(.05, .3); stage.flake(q.x + Math.cos(a) * r, q.y + rand(.1, h), q.z + Math.sin(a) * r, Math.cos(a) * rand(.3, 1.4), rand(-.1, 1.3), Math.sin(a) * rand(.3, 1.4), rand(.6, 1.1), 1.6); } }
      if (e.who === 'me') this.fovKick = 26; else this.hien = 0;
    } else if (e.k === 'truot') {
      this.bits.add(e.at, e.dir, e.on === 'san' ? '#cfd6d2' : '#a08d80', 5, .7, .016); if (cam) nv && e.on !== 'san' ? this.vang(e.at, e.dir, n) : this.stick(e.at, e.dir, e.on === 'san' ? null : stage.piece('abcdefgh'[e.x + 3.5] + (4.5 - e.z)), 5, n); if (e.w.splash) this.boom(e.at, sound); else sound(nem && !nv && e.on !== 'san' ? 'phap' : 'go2', .35); if (e.w === WEAPON.truong) this.glow.add(e.at, '#3fe0a4', .35, .18);
    } else if (e.k === 'nap' && e.who === 'me') sound(tay ? 'vut' : 'nap', tay ? .35 : .7); else if (e.k === 'hoi' && e.who === 'me') sound('hoi', .7); else if (e.k === 'napxong' && e.who === 'me') sound(tay ? 'go' : 'napxong', .8); else if (e.k === 'cham' && e.who === 'me') { this.land = 1; sound('cham', .4); }
  }
  boom(at, sound) { sound('no2', 1); this.glow.add(at, '#ffb25e', 1.3, .16); for (let i = 0; i < 7; i++) this.glow.add({ x: at.x + rand(-.2, .2), y: at.y + .08, z: at.z + rand(-.2, .2) }, '#b9b6ae', rand(.4, .8), rand(.5, .9), .5, false); this.bits.add(at, { x: 0, z: 0 }, '#5b4a42', 12, 1.3); this.stage.S.shake = Math.max(this.stage.S.shake, .05); }
  // Quân thua vỡ vụn
  shatter(win) {
    const { duel: d, stage } = this, p = win ? this.foeP : this.meP, e = win ? d.foe : d.me, dir = d.over.why === 'guc' ? Math.atan2(e.x - e.foe.x, e.z - e.foe.z) : 0; p.x = e.x; p.z = e.z; p.y = e.y; p.sx = p.sy = 1; stage.burst(p, [Math.sin(dir), Math.cos(dir)], 1.6, 2.4, 1.5); p.gone = true; p.sx = p.sy = .0005; stage.S.shake = .10;
  }
  dispose() { for (const p of [this.meP, this.foeP]) if (p.nv) Object.assign(p.nv, { nem: 0, vung: 0, trong: 0, che: 0, thu: 0, dam: 0 }); this.stage.play.remove(this.root); this.bits.m.geometry.dispose(); this.bits.m.material.dispose(); this.bits.m.dispose(); this.glow.clear(); this.ball.dispose(); this.orb.dispose(); }
}
