// Bàn gỗ bên cửa sổ: bàn mặc định. Nắng xiên qua khung cửa, bóng lá đổ trên mặt bàn, tách trà, bút chì, phía xa là căn phòng nhòe.
// Cảnh đổi theo buổi (xem troi.js): sáng, trưa, chiều thì nắng đổi màu và độ xiên; tối và ngày mưa thì bật đèn bàn. Số liệu từng buổi ở bảng BUOI cuối file.
// Mặt bàn cờ ở y = 0, mặt bàn gỗ ở y = B.
import { THREE, rnd, plankMat } from './gl.js';
import { M, inst, std, tube, clump } from './maps.js';
const { Vector2, Vector3 } = THREE, PI = Math.PI, B = -.42;

// Tấm ván nằm ngang, bốn cạnh vát nhẹ
function vanGo(w, h, d, b) {
  const s = new THREE.Shape(), x = w / 2 - b, z = d / 2 - b;
  s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3 }).translate(0, 0, -h / 2 + b).rotateX(-PI / 2);
}
const tien = (L, n = 72) => new THREE.LatheGeometry(L.map(a => new Vector2(...a)), n);

function tachTra(g, x, z) {
  const men = new THREE.MeshPhysicalMaterial({ color: '#e8edee', roughness: .28, clearcoat: .8, clearcoatRoughness: .12, side: THREE.DoubleSide }), y = B + .10;
  g.add(
    M(tien([[0, .05], [.62, .05], [.66, 0], [.80, 0], [.84, .05], [1.30, .16], [1.36, .20], [1.31, .215], [.80, .11], [0, .10]]), men, [x, B, z]),
    M(tien([[0, .07], [.46, .07], [.50, .0], [.56, .0], [.60, .07], [.78, .34], [.86, .80], [.87, 1.22], [.845, 1.25], [.80, 1.22], [.79, .82], [.70, .40], [.42, .18], [0, .16]]), men, [x, y, z]),
    M(tube([[.80, 1.0, 0], [1.22, 1.06, 0], [1.34, .72, 0], [1.10, .42, 0], [.76, .40, 0]], [.075, .085, .085, .08, .07], 14), men, [x, y, z], [0, -.7, 0]),
    M(new THREE.CircleGeometry(.80, 48).rotateX(-PI / 2), new THREE.MeshPhysicalMaterial({ color: '#7b4a22', roughness: .05, clearcoat: 1 }), [x, y + .98, z], undefined, 1, false)
  );
}
function butChi(g, x, z, xoay, mau) {
  const h = new THREE.Group(), ngang = q => q.rotateZ(PI / 2);
  h.add(
    M(ngang(new THREE.CylinderGeometry(.095, .095, 3.3, 6)), new THREE.MeshPhysicalMaterial({ color: mau, roughness: .35, clearcoat: .6, flatShading: true })),
    M(ngang(new THREE.CylinderGeometry(.018, .095, .42, 12)), std('#d8b996'), [-1.86, 0, 0]),
    M(ngang(new THREE.CylinderGeometry(.004, .03, .12, 8)), std('#23272e'), [-2.03, 0, 0]),
    M(ngang(new THREE.CylinderGeometry(.10, .10, .26, 16)), std('#c3ccd4', { metalness: 1, roughness: .3 }), [1.76, 0, 0])
  );
  h.position.set(x, B + .09, z); h.rotation.y = xoay; g.add(h);
}
// Khung cửa sổ và tán lá nằm ngoài tầm mắt, không vẽ ra màn hình, chỉ để đổ bóng xuống bàn
function bongCua(g, r, nang) {
  const an = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), O = new Vector3(...nang).normalize().multiplyScalar(12.5), w = new THREE.Group();
  w.position.copy(O); w.lookAt(0, 0, 0); g.add(w);
  const thanh = (x, y, a, b) => { const o = M(new THREE.BoxGeometry(a, b, .2), an, [x, y, 0]); o.receiveShadow = false; w.add(o); };
  for (const x of [-7.7, 7.3]) thanh(x, 0, .5, 40);
  for (const y of [-5.3, 5.1]) thanh(0, y, 60, .42);
  thanh(0, 16, 60, 9); thanh(-24.5, 0, 18, 60); thanh(23.4, 0, 18, 60);
  const la = [], ngang = new Vector3(1, 0, 0).applyQuaternion(w.quaternion), doc = new Vector3(0, 1, 0).applyQuaternion(w.quaternion);
  for (const [cx, cy, n, R] of [[-7.4, 6.6, 54, 3.2], [8.6, -4.0, 60, 2.6], [1.4, 7.6, 34, 2.4], [-9.4, -3.0, 40, 2.6]]) for (let i = 0; i < n; i++) {
    const a = r() * 6.28, q = Math.sqrt(r()) * R, P = O.clone().multiplyScalar(.80 + r() * .12).addScaledVector(ngang, cx + Math.cos(a) * q * 1.3).addScaledVector(doc, cy + Math.sin(a) * q * .8);
    la.push({ p: [P.x, P.y, P.z], r: [r() * 6, r() * 6, r() * 6], s: .42 + r() * .42 });
  }
  const o = inst(clump(5, 1.0, .20, 21, .1), an, la); o.receiveShadow = false; g.add(o);
}
// Đèn bàn chụp men xanh, cần đồng. Trả về đèn thật đặt trong chụp, rọi xuống giữa bàn cờ
function denBan(g, den, x, z, { c, i }) {
  const men = new THREE.MeshPhysicalMaterial({ color: '#2f6b55', roughness: .30, clearcoat: .8, clearcoatRoughness: .15 }), dong = std('#c9a468', { metalness: 1, roughness: .28 }), sang = new THREE.MeshBasicMaterial({ color: '#fff3da', side: THREE.BackSide, toneMapped: false });
  const h = new THREE.Group(), dau = new THREE.Group(), L = [[.20, 1.02], [.34, .98], [.70, .80], [1.02, .44], [1.16, .04], [1.18, 0]]; h.position.set(x, B, z); dau.position.set(2.30, 4.75, 1.55); g.add(h); h.add(dau);
  h.add(M(tien([[0, 0], [1.10, 0], [1.16, .05], [1.12, .13], [.50, .20], [.17, .32], [.13, .44], [0, .44]]), men), M(tube([[0, .4, 0], [-.22, 2.0, -.15], [-.05, 3.9, -.03], [.85, 5.45, .58], [1.95, 6.05, 1.30], [2.34, 5.72, 1.56]], [.075, .075, .075, .07, .07, .07], 14), dong));
  dau.add(M(tien([...L].reverse()), men, undefined, undefined, 1, false), M(tien(L.map(([a, b]) => [a - .03, b - .02]).reverse()), sang, undefined, undefined, 1, false), M(tien([[0, 1.20], [.16, 1.18], [.22, 1.0], [.20, .9]], 32), dong, undefined, undefined, 1, false), M(new THREE.SphereGeometry(.24, 24, 16), new THREE.MeshBasicMaterial({ color: '#fffaf0', toneMapped: false }), [0, .42, 0], undefined, 1, false));
  dau.rotation.set(.30, 0, -.34); const d = new THREE.SpotLight(c, i, 0, 1.12, .75, 1.1); d.position.set(x + 2.30, B + 5.1, z + 1.55); d.target.position.set(.4, 0, .6); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.radius = 2.2; d.shadow.bias = -.0012; d.shadow.normalBias = .02; Object.assign(d.shadow.camera, { near: 1, far: 26 }); den(d, d.target);
}
// Căn phòng nhòe phía xa: hai ô cửa sổ, hai kệ sách, một ngọn đèn. Vẽ một lần lên tấm phông trụ. p: màu của buổi đó
function canPhong(g, p) {
  const W = 2048, H = 512, c = document.createElement('canvas'), x = c.getContext('2d'), r = rnd(4); c.width = W; c.height = H; x.scale(.5, .5);
  const doc = (m, y0, y1) => { const q = x.createLinearGradient(0, y0, 0, y1); m.forEach((v, i) => q.addColorStop(i / (m.length - 1), v)); return q; }, dom = (a, b, R, m) => { const q = x.createRadialGradient(a, b, 0, a, b, R); q.addColorStop(0, m); q.addColorStop(1, m.slice(0, 7) + '00'); x.fillStyle = q; x.fillRect(a - R, b - R, R * 2, R * 2); };
  const nen = x.createLinearGradient(0, 0, 0, 1024); [0, .60, .80, 1].forEach((k, i) => nen.addColorStop(k, p.tuong[i])); x.fillStyle = nen; x.fillRect(0, 0, 4096, 1024);
  const cua = (X, Y, w, h) => {
    x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = doc(p.troi, Y, Y + h); x.fillRect(X, Y, w, h);
    for (let i = 0; i < 60; i++) { x.fillStyle = p.cay[i % p.cay.length]; x.beginPath(); x.arc(X + r() * w, Y + h * .42 + r() * h * .58, 20 + r() * 44, 0, 7); x.fill(); }
    if (p.pho) for (let i = 0; i < 26; i++) { x.fillStyle = ['#ffd28ae0', '#ffb765d0', '#fff0c8d8', '#8fd0ffb0'][i % 4]; x.beginPath(); x.arc(X + r() * w, Y + h * (.52 + r() * .42), 6 + r() * 11, 0, 7); x.fill(); }   // ánh đèn thành phố
    x.restore(); x.fillStyle = p.khung; for (const a of [0, .5, 1]) x.fillRect(X + w * a - 12, Y - 10, 24, h + 20); for (const b of [0, .5, 1]) x.fillRect(X - 14, Y + h * b - 11, w + 28, 22);
  };
  const ke = (X, w) => {
    x.fillStyle = p.ke; x.fillRect(X, 60, w, 700);
    for (let k = 0; k < 4; k++) for (let a = X + 20; a < X + w - 40;) { const v = 18 + r() * 26, h = 96 + r() * 44; x.fillStyle = ['#7d3f36', '#35584d', '#c9c2b4', '#3f5268', '#8b6a4c', '#a9b3ad'][Math.floor(r() * 6)]; x.fillRect(a, 78 + k * 170 + 146 - h, v - 3, h); a += v; }
    if (p.toi) { x.fillStyle = p.toi; x.fillRect(X, 60, w, 700); }
  };
  cua(1500, 60, 460, 560); cua(2060, 60, 460, 560); ke(2680, 620); ke(700, 560); if (p.trang) { dom(2330, 170, 120, '#dfe9ffaa'); x.fillStyle = '#f4f7ff'; x.beginPath(); x.arc(2330, 170, 40, 0, 7); x.fill(); }
  if (p.quang) { dom(3480, 330, 620, p.quang); dom(3480, 330, 260, p.quang); } x.fillStyle = '#ffe6bd'; x.beginPath(); x.arc(3480, 330, 62, 0, 7); x.fill();
  // Nhòe bằng cách thu nhỏ rồi phóng to nhiều lần: Safari không có ctx.filter
  const n = document.createElement('canvas'), y = n.getContext('2d'); n.width = 256; n.height = 64; y.imageSmoothingQuality = x.imageSmoothingQuality = 'high'; x.setTransform(1, 0, 0, 1, 0, 0);
  y.drawImage(c, 0, 0, 256, 64); x.drawImage(n, 0, 0, W, H); x.globalAlpha = .5; for (const d of [-6, 6]) { x.drawImage(c, d, 0); x.drawImage(c, 0, d); }
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = THREE.RepeatWrapping; T.repeat.x = -1;
  const o = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 46, 96, 1, true), new THREE.MeshBasicMaterial({ map: T, side: THREE.BackSide, fog: false, toneMapped: false })); o.position.y = 1; g.add(o);
  const tran = new THREE.Mesh(new THREE.CircleGeometry(58, 48).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: p.tuong[0], fog: false, toneMapped: false })); tran.position.y = 23.9; g.add(tran);   // trần nhà, chỉ thấy khi nhìn từ mặt bàn lên
}
// Mưa ngoài kính: vệt mưa trôi xuống trên hai ô cửa sổ, hai lớp nhanh chậm khác nhau
function mua(g, up, mau) {
  const r = rnd(9), lop = [[190, 1.15, .34], [90, 1.9, .52]].map(([n, v, o]) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 512; x.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = r() * 512, b = r() * 512, d = 14 + r() * 44; x.strokeStyle = mau + Math.floor(70 + r() * 150).toString(16); x.lineWidth = 1 + r() * 1.7; for (const k of [0, -512]) { x.beginPath(); x.moveTo(a, b + k); x.lineTo(a - d * .10, b + d + k); x.stroke(); } }
    const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.repeat.set(3, 1.6); T.colorSpace = THREE.SRGBColorSpace; return { T, v, o };
  });
  for (const X of [1500, 2060]) for (const { T, o } of lop) {   // cùng chỗ với hai ô cửa vẽ trên phông: 4096 điểm là một vòng, ảnh lật ngang
    const rong = 460 / 4096 * 2 * PI, giua = (4096 - X - 230) / 4096 * 2 * PI, m = new THREE.Mesh(new THREE.CylinderGeometry(57, 57, 560 / 1024 * 46, 16, 1, true, giua - rong / 2, rong), new THREE.MeshBasicMaterial({ map: T, transparent: true, opacity: o, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })); m.position.y = 1 + 23 - (60 + 280) / 1024 * 46; m.renderOrder = -1; g.add(m);
  }
  up((t, dt) => { for (const { T, v } of lop) T.offset.y = (T.offset.y + v * dt) % 1; });
}

const banGo = b => ({ g, up, den }) => {
  const r = rnd(7), van = plankMat({ key: 'matban', a: '#66554b', b: '#4d4039', c: '#2b2325', freq: 6.4, rough: .50, scale: .30, axis: 'yxz', tam: [2.52, -14.46], extra: 'diffuseColor.rgb *= .90 + .16 * vn3(vec3(vW.x * .35, 1., vW.z * 1.4));' });
  g.add(M(vanGo(70, .5, 35.28, .035), van, [0, B - .25, 3.18]));
  tachTra(g, 7.15, -4.9); butChi(g, 6.75, 2.6, 1.22, '#3f7d63'); if (b.nang) bongCua(g, r, b.sun.p); if (b.den) denBan(g, den, -7.7, -4.3, b.den); canPhong(g, b.phong); if (b.mua) mua(g, up, b.mua);
};

/* ---------- Từng buổi ---------- */
// nang: có khung cửa và tán lá đổ bóng; den: đèn bàn {c màu, i độ sáng}; loang: độ nhòe của vệt đèn soi trên mặt bàn, để thấp thì nó thành một chấm chói; mua: màu vệt mưa; phong: màu căn phòng phía xa. Phần còn lại cùng kiểu với các bàn khác trong MAPS
const CAY = ['#8fb873d0', '#c6dba2d0', '#6f9d63c0', '#e9f3dcd0'], NANG = [-9, 12, -8.5], cuaSo = (c, i) => ({ p: [-14, 10, -13], w: 9, h: 10, c, i }), hat = (c, i) => ({ p: [16, 9, 7], w: 12, h: 6, c, i });
const PHONG = { tuong: ['#59655f', '#7b867e', '#6f6a62', '#4b413c'], troi: ['#f4faff', '#f4faff'], cay: CAY, khung: '#e9edec', ke: '#3e2e28' };
const SANG = { nang: true, phong: PHONG, sun: { c: '#fff8ee', i: 4.4, p: NANG, r: 1.7 }, hemi: ['#dbe6f0', '#75645b', 1.35], fog: ['#8d857f', 26, 90], sky: { top: '#dbe6ee', mid: '#aab4b8', bot: '#54463f', i: .62, panels: [cuaSo('#ffffff', 9), hat('#cfe0ea', 1.4)] }, exp: 1.02, lum: .85, ground: '#5b4a42' };
const TOI = { den: { c: '#ffd29a', i: 27 }, loang: .34, phong: { tuong: ['#23262d', '#33343a', '#2c2826', '#1d1817'], troi: ['#101a33', '#1d2c4e', '#2f4066'], cay: ['#0d1720f0', '#13212bf0', '#0b1218f0'], khung: '#5d6470', ke: '#2a1f1b', toi: '#14141c99', pho: true, trang: true, quang: '#ffb765' }, sun: { c: '#b9c8e6', i: .75, p: [5, 12, 9], r: 2.4, bong: false }, hemi: ['#a9a6b0', '#54402f', 1.05], fog: ['#2a2523', 26, 90], sky: { top: '#26304a', mid: '#2b2a30', bot: '#1c1512', i: .40, panels: [cuaSo('#7f9fe0', 1.5), { p: [-6, 9, -6], w: 3, h: 3, c: '#ffd9a6', i: 13 }, hat('#ffb765', .8)] }, exp: 1.08, lum: .80, ground: '#33291f' };
const BUOI = {
  sang: SANG,
  trua: { ...SANG, sun: { c: '#ffffff', i: 4.7, p: [-5.5, 14, -5.0], r: 1.5 }, hemi: ['#e4edf4', '#7d6d64', 1.45], sky: { ...SANG.sky, top: '#e8f1f8', i: .68 }, phong: { ...PHONG, troi: ['#d9ecfb', '#f7fbff'] } },
  chieu: { ...SANG, sun: { c: '#ffc59b', i: 4.7, p: [-12.5, 7.6, -7.4], r: 2.0 }, hemi: ['#d5cfe0', '#6f5a52', 1.35], fog: ['#7d6554', 26, 90], sky: { top: '#dcc6c0', mid: '#a99a98', bot: '#4b3b35', i: .60, panels: [cuaSo('#ffd0ab', 9), hat('#c9bfd6', 1.3)] }, exp: 1.02, ground: '#54402f', phong: { tuong: ['#6a5549', '#94755f', '#775c4c', '#4a372e'], troi: ['#f7a75f', '#ffd39b', '#ffe9c8'], cay: ['#6b5a34d8', '#8c7038d0', '#4f4a2ed8', '#c98f4cc0'], khung: '#dcc7b2', ke: '#43302a' } },
  toi: TOI,
  mua: { ...SANG, nang: false, den: { c: '#ffdcae', i: 19 }, loang: .34, mua: '#e8f2f8', sun: { c: '#dfe9f2', i: 1.25, p: NANG, r: 4.5, bong: false }, hemi: ['#cfdbe4', '#6d6059', 1.45], fog: ['#6f7477', 26, 90], sky: { top: '#b9c6cf', mid: '#8d989d', bot: '#453b36', i: .60, panels: [cuaSo('#dbe7f0', 4.5), hat('#b7c8d3', 1.2)] }, exp: 1.02, ground: '#4d4642', phong: { tuong: ['#4d565b', '#667075', '#5c5a57', '#3f3a37'], troi: ['#9fb0bb', '#b9c7cf', '#ccd7dc'], cay: ['#5b7463d8', '#6f8874d0', '#48604fd8', '#8fa396c0'], khung: '#c9d1d3', ke: '#352a26', toi: '#2a323833', quang: '#ffcf8f' } },
  toimua: { ...TOI, mua: '#a9c0e6', phong: { ...TOI.phong, trang: false } }
};
const GOC = { id: 'bango', name: 'Bàn gỗ', desc: 'Bên cửa sổ, sáng tối theo giờ thật', en: 'Wooden Desk', enDesc: 'By the window, lit by the real time of day', indoor: true, room: .84, pitch: .80, ink: '#ffffff', bong: { r: 17, far: 70, px: 4096 },
  board: { uS1: '#eceeea', uS2: '#e2e4de', uCr: '#d2d5cc', uD0: '#33584c', uD1: '#3d6658', uD2: '#4a7565', uF0: '#3a2a25', uF1: '#4a362e', uAu: '#cfd8d4', uSide: '#4a362e', uSel: '#2f9be8', chu: '#dfe6e2', go: true } };
const kho = {}, theo = k => kho[k] ||= { ...GOC, ...BUOI[k], buoi: k, moving: !!BUOI[k].mua, build: banGo(BUOI[k]), theo };   // theo(buổi): cùng một bàn vào buổi khác; cùng buổi thì trả về cùng một vật
export const BANGO = theo('sang');
