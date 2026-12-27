// Bộ quân nhân vật: thay cho bộ quân gỗ khi người chơi bật "Nhân vật". stage.js gọi tick() mỗi khung, put() cho từng quân rồi flush(); capture() và burst() cùng kiểu với fx.js.
//   khoi.js số liệu do mo-hinh/nhanvat.py ghi ra, chat.js màu và vật liệu, dang.js tư thế, danh.js các kiểu ăn quân
import { THREE } from '../js/gl.js';
import { KHOI } from './khoi.js';
import { HANG, COT, vatLieu, vatLieuBong, toMau, taiKhoi } from './chat.js';
import { dang } from './dang.js';
import { anQuan } from './danh.js';

const CAP = 14, PI = Math.PI, SAI = { p: 11, r: 9, n: 8.5, b: 9.5, q: 9, k: 10 };   // SAI: đi một ô thì nhịp chân chạy bao nhiêu radian
const toi = (dt, r) => 1 - Math.exp(-dt * r), gon = a => Math.atan2(Math.sin(a), Math.cos(a)), UP = new THREE.Vector3(0, 1, 0);
const KHUNG = { p: [.42, .46], r: [.50, .56], n: [.64, .44], b: [.52, .50], q: [.86, .37], k: [.92, .42] };   // chân dung: tâm cao bao nhiêu, nửa cạnh khung bao nhiêu
const LUONG = { di: 11, chon: 10, so: 7, mung: 6, nga: 5, treo: 9, nhin: 5, nguoc: 5 };   // các lượng tự đuổi theo đích, kèm tốc độ
const moi = p => ({ x: p.x, z: p.z, h: null, buoc: 0, lan: 0, tc: 9, pha: p.seed * 2 * PI, t: 0, nham: 0, thu: 0, dam: 0, bep: 0, nem: 0, vung: 0, trong: 0, che: 0, di: 0, chon: 0, so: 0, mung: 0, nga: 0, treo: 0, nhin: 0, nguoc: .2 });

export class DoiQuan {
  static async load(o) { return new DoiQuan(o, await taiKhoi()); }
  // S: trạng thái của stage; fx: bụi và hoa giấy dùng chung; sfx(tên, to)
  constructor({ play, S, fx, sfx }, khoi) {
    Object.assign(this, { S, fx, sfx, play, bay: [], sel: null, bad: new Set(), ket: null, tro: null, im: false });   // sel, bad: ô đang cầm, các ô bị dọa; ket: {thang, den} hết ván ai thắng, mừng tới lúc nào; tro: con trỏ đang ở đâu trên bàn; im: đang đấu tay đôi, thôi tiếng chân
    this.xuong = new Float32Array(HANG * COT * 4); const a = this.anh = new THREE.DataTexture(this.xuong, COT, HANG, THREE.RGBAFormat, THREE.FloatType); a.needsUpdate = true;
    this.mat = { w: vatLieu(a), b: vatLieu(a) }; const bong = vatLieuBong(a); this.inst = {};
    for (const c of 'wb') for (const t in khoi) {
      const g = khoi[t].clone(); for (const k in khoi[t].attributes) g.setAttribute(k, khoi[t].attributes[k]); g.setIndex(khoi[t].index); g.setAttribute('aHang', new THREE.InstancedBufferAttribute(new Float32Array(CAP * 2), 2));
      const m = this.inst[c + t] = new THREE.InstancedMesh(g, this.mat[c], CAP); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = bong; play.add(m);
    }
  }
  mau(k) { toMau(this.mat.w, 'trang', k); toMau(this.mat.b, k); }
  cao(t) { return KHOI[t].h; }

  /* ---------- Mỗi khung hình ---------- */
  // Trả true khi có quân đang cử động thật (đi, run, nhảy...). Thở, chớp mắt, vẫy tai là chuyển động nền, không tính.
  tick(dt, P) {
    let song = this.bay.length > 0; const gan = Math.cos(this.S.turn) > 0 ? 'w' : 'b';
    for (const p of P) if (this.buoc(p, dt, gan)) song = true;
    this.bay = this.bay.filter(g => { g.bay(dt); this.buoc(g, dt, gan); return g.con > 0; });
    return song;
  }
  buoc(p, dt, gan) {
    const a = p.nv ||= moi(p), { S } = this, dx = p.x - a.x, dz = p.z - a.z, xa = Math.hypot(dx, dz), d = xa > 1.2 ? 0 : xa, v = d / Math.max(dt, .001), ket = this.ket; a.x = p.x; a.z = p.z; a.t = S.t;
    // quay mặt: theo lệnh, theo hướng đang đi, còn đứng yên thì quay về phía người chơi, hơi nghiêng cho thấy cả dáng
    const di = v > .25 && !p.treo, dich = p.huong ?? (di ? Math.atan2(dx, dz) : (p.c === gan ? .52 : -.30) - S.turn), lech = a.h === null ? (a.h = dich, 0) : gon(dich - a.h); a.h += lech * toi(dt, di || p.huong != null ? 13 : 6);
    const nhip = Math.floor(a.buoc / PI); a.buoc += d * SAI[p.t]; if (di && !this.im && Math.floor(a.buoc / PI) !== nhip) this.sfx('b_' + p.t, .55); a.lan += d / .092 * (Math.cos(Math.atan2(dx, dz) - a.h) < -.2 ? -1 : 1); a.tc = p.sq === this.sel ? a.chon < .02 ? 0 : a.tc + dt : 9;
    // đầu nhìn theo con trỏ khi con trỏ ở gần, không thì ngó quanh
    let nhin = .30 * Math.sin(S.t * .43 + a.pha * 3), nguoc = .20; const t = this.tro; if (t && S.t - t.t < 2.5) { const x = t.x - p.x, z = t.z - p.z, r = Math.hypot(x, z); if (r > .3 && r < 3.2) { nhin = Math.max(-.9, Math.min(.9, gon(Math.atan2(x, z) - a.h))); nguoc = -.05; } }
    const DICH = { di: p.treo ? 0 : Math.min(1, v / 1.1), chon: p.sq === this.sel && !p.bong ? 1 : 0, so: p.so ?? (!ket && this.bad.has(p.sq) ? 1 : 0), mung: p.mung ?? (ket?.thang === p.c && S.t < ket.den ? 1 : 0), nga: ket && ket.thang && ket.thang !== p.c && p.t === 'k' ? 1 : 0, treo: p.treo ? 1 : 0, nhin: di || p.huong != null ? 0 : nhin, nguoc: di ? 0 : nguoc };
    let song = Math.abs(lech) > .02; for (const k in LUONG) { const e = DICH[k] - a[k]; a[k] += e * toi(dt, LUONG[k]); if (k[0] !== 'n' || k === 'nga') { if (Math.abs(e) > .004) song = true; else a[k] = DICH[k]; } }
    return song || a.chon + a.so + a.mung + a.treo > .01;
  }
  dau() { this.n = 0; for (const k in this.inst) this.inst[k].count = 0; }
  // Xếp một quân vào lượt vẽ; s: co chiều cao khi bàn đang chuyển sang nhìn từ trên
  put(p, s = 1) {
    const m = this.inst[p.c + p.t], i = m.count, a = p.nv; if (!a || i >= CAP || this.n >= HANG - 1) return; m.count++;
    m.setMatrixAt(i, M.compose(v1.set(p.x, p.y, p.z), q1.copy(p.q).multiply(q2.setFromAxisAngle(UP, a.h)), v2.set(p.sx, p.sy * s, p.sx))); m.geometry.attributes.aHang.setX(i, this.n); dang(p.t, a, this.xuong, this.n++ * COT * 4);
  }
  flush() { for (const g of this.bay) this.put(g); for (const k in this.inst) { const m = this.inst[k]; m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = m.geometry.attributes.aHang.needsUpdate = true; } this.anh.needsUpdate = true; }

  /* ---------- Chân dung ---------- */
  // Dịch sẵn shader cho cả bàn cờ lẫn phòng chụp chân dung, để lúc đổi quân không bị khựng
  async dichSan(R, scene, cam) {
    const canh = new THREE.Scene(), may = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 9), rt = new THREE.WebGLRenderTarget(192, 192, { samples: 4, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8' }), nen = new THREE.DirectionalLight('#fff6ea', 2.6), phu = new THREE.DirectionalLight('#dfeaff', .9);
    rt.isXRRenderTarget = true;   // cờ này khiến three.js ép sáng và đổi sang sRGB như khi vẽ ra màn hình
    canh.environment = scene.environment; canh.environmentIntensity = .7; nen.position.set(-2, 3, 3); phu.position.set(3, 1, 2); canh.add(nen, phu); this.phong = { canh, may, rt };
    const m = this.mau1('wp'), cu = R.getRenderTarget(); canh.add(m); R.setRenderTarget(rt); const xong = [R.compileAsync(canh, may)]; R.setRenderTarget(cu); xong.push(R.compileAsync(scene, cam)); try { await Promise.all(xong); } catch { } canh.remove(m); m.dispose();
  }
  // Một quân đứng riêng để chụp, tư thế nằm ở hàng cuối của ảnh xương
  mau1(k) {
    const m = new THREE.InstancedMesh(this.inst[k].geometry, this.mat[k[0]], 1), hang = m.geometry.attributes.aHang; m.setMatrixAt(0, M.makeRotationY(.42)); m.frustumCulled = false; hang.setX(0, HANG - 1); hang.needsUpdate = true;
    dang(k[1], { ...moi({ x: 0, z: 0, seed: .3 }), t: 1.2, nguoc: .04, nhin: -.10 }, this.xuong, (HANG - 1) * COT * 4); this.anh.needsUpdate = true; return m;
  }
  // Chụp 12 quân thành ảnh nhỏ nền trong suốt cho sổ, hộp thoại và mặt quân dẹt. Chụp bằng chính vật liệu trên bàn nên luôn đúng màu phe đang chọn. Trả về {wp: canvas, ...}
  chanDung(R) {
    const { canh, may, rt } = this.phong, px = rt.width, b = new Uint8Array(px * px * 4), ra = {}, cu = R.getRenderTarget(), bong = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
    for (const k in this.inst) {
      const [y, r] = KHUNG[k[1]], m = this.mau1(k); canh.add(m); Object.assign(may, { left: -r, right: r, top: r, bottom: -r }); may.position.set(0, y + .9, 4); may.lookAt(0, y, 0); may.updateProjectionMatrix();
      R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(canh, may); R.readRenderTargetPixels(rt, 0, 0, px, px, b); canh.remove(m); m.dispose();
      const c = ra[k] = document.createElement('canvas'), x = (c.width = c.height = px, c.getContext('2d')), d = x.createImageData(px, px); for (let i = 0; i < px; i++) d.data.set(b.subarray(i * px * 4, (i + 1) * px * 4), (px - 1 - i) * px * 4);   // ảnh đọc về bị lộn ngược
      for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i + 3] / 255; if (a > 0 && a < 1) for (let j = 0; j < 3; j++) d.data[i + j] = Math.min(255, d.data[i + j] / a); } x.putImageData(d, 0, 0);
    }
    R.setRenderTarget(cu); R.shadowMap.needsUpdate = bong; return ra;
  }

  /* ---------- Ăn quân, bị đánh bật ---------- */
  capture(A, V, o, from) { A.nv ||= moi(A); V.nv ||= moi(V); return anQuan(this, A, V, o, from); }
  // Hất một quân đi: bay vòng cung, lộn mấy vòng, nhỏ dần rồi tan thành cụm khói. v: vận tốc
  hat(p, v, con = .95) {
    const truc = new THREE.Vector3(v.z, 0, -v.x).normalize(), xoay = 7 + Math.random() * 5, g = { ...p, q: p.q.clone(), sx: 1, sy: 1, gone: false, bong: true, so: 0, mung: 0, nv: { ...(p.nv || moi(p)), nham: 1 }, con, dai: con, vx: v.x, vy: v.y, vz: v.z, huong: p.nv?.h ?? 0,
      bay: dt => { g.con -= dt; g.vy -= 7.5 * dt; g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt; if (g.y < 0) { g.y = 0; g.vy = Math.abs(g.vy) * .45; } g.q.premultiply(q2.setFromAxisAngle(truc, xoay * dt)); g.nv.treo = 1; g.sx = g.sy = Math.max(.001, Math.min(1, g.con / dai * 1.8)); if (g.con <= 0) { this.fx.puff(g.x, g.z, 9, .8, g.y + .1); this.sfx('bup', .7); } } }, dai = con; this.bay.push(g);
  }
  burst(p, d, pow, up) { this.hat(p, { x: d[0] * pow * 1.2, y: up * 1.15, z: d[1] * pow * 1.2 }, 1.1); }
  clear() { this.bay = []; }
  hien(on) { for (const k in this.inst) if (!on) this.inst[k].visible = false; if (!on) this.clear(); }
}
const M = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
