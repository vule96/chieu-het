// Thợ xây: gom khối nhà vào vài lưới theo chất liệu; gạch, đá, ngói, cửa sổ vẽ bằng shader nên nhẹ mà vẫn nhiều chi tiết.
import { THREE, patch, col, rnd } from './gl.js';
const { Color, Vector2, Vector3 } = THREE, PI = Math.PI;
const T = {}, tp = (k, f) => T[k] || (T[k] = f());
const flat = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
const raw = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return flat(g); };
// Khuôn đơn vị: đáy ở y = 0, cao 1
export const K = {
  hop: () => tp('hop', () => new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)),
  tru: (n = 16, t = 1) => tp('tru' + n + '/' + t, () => { const g = new THREE.CylinderGeometry(t || .0001, 1, 1, n, 1, false).translate(0, .5, 0); return n < 11 ? flat(g.rotateY(PI / n)) : g; }),
  doc: () => tp('doc', () => raw([-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5, -.5, 1, 0, .5, 1, 0], [0, 4, 5, 0, 5, 1, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2])),   // mái dốc hai bên, nóc chạy theo x
  chop: (tx = 0, tz = tx) => tp('chop' + tx + '/' + tz, () => { const a = tx / 2, b = tz / 2; return raw([-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5, -a, 1, -b, a, 1, -b, a, 1, b, -a, 1, b], [0, 5, 1, 0, 4, 5, 1, 6, 2, 1, 5, 6, 2, 7, 3, 2, 6, 7, 3, 4, 0, 3, 7, 4, 4, 7, 6, 4, 6, 5]); }),
  vom: (n = 24) => tp('vom' + n, () => new THREE.SphereGeometry(1, n, 10, 0, 2 * PI, 0, PI / 2)),
  tien: (k, pts, n = 24) => tp('tien' + k, () => new THREE.LatheGeometry(pts.map(a => new Vector2(...a)), n)),
  cong: (k, shape, d) => tp('cong' + k, () => { const s = shape(); return flat(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -d / 2)); })
};
const HV = /* glsl */`vec3 an = abs(vWN); vec2 q = an.y > .8 ? vW.xz : vec2(dot(vW.xz, normalize(vec2(-vWN.z, vWN.x) + 1e-4)), vW.y / max(.3, sqrt(max(0., 1. - vWN.y * vWN.y))));`;
const SN = 'if (uSnow > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .96), uSnow * smoothstep(.42, .72, vWN.y + (vn3(vW * 2.3) - .5) * .35));';
const V = {
  da: `q *= uS; float r = floor(q.y); q.x = q.x * .55 + mod(r, 2.) * .5; vec2 f = fract(q), id = vec2(floor(q.x), r); vec2 w = fwidth(q); float lod = 1. - smoothstep(.12, .5, max(w.x, w.y)), h = h31(vec3(id, 3.)); float j = smoothstep(.0, .05 + w.x, min(f.x, 1. - f.x)) * smoothstep(.0, .09 + w.y, min(f.y, 1. - f.y)); diffuseColor.rgb *= mix(.93, mix(.70, 1., j) * (.86 + .24 * h), lod) * (.90 + .2 * fbm3(vW * .55));`,
  gach: `q *= uS * vec2(1., 2.4); float r = floor(q.y); q.x += mod(r, 2.) * .5; vec2 f = fract(q), w = fwidth(q); float lod = 1. - smoothstep(.12, .5, max(w.x, w.y)), h = h31(vec3(floor(q.x), r, 5.)), j = smoothstep(.0, .06 + w.x, min(f.x, 1. - f.x)) * smoothstep(.0, .12 + w.y, min(f.y, 1. - f.y)); diffuseColor.rgb = mix(diffuseColor.rgb * .97, mix(diffuseColor.rgb * .5 + vec3(.30, .29, .29), diffuseColor.rgb * (.78 + .42 * h), j), lod * .9) * (.92 + .16 * fbm3(vW * .5));`,
  vua: `float n = fbm3(vW * uS * .8); diffuseColor.rgb *= .90 + .20 * n; diffuseColor.rgb *= mix(1., .93, smoothstep(.55, .8, vn3(vec3(q.x * 3., vW.y * .35, 2.))));`,
  ngoi: `q *= uS * vec2(1.7, 1.25); float r = floor(q.y); q.x += mod(r, 2.) * .5; vec2 f = fract(q), w = fwidth(q); float lod = 1. - smoothstep(.12, .55, max(w.x, w.y)), h = h31(vec3(floor(q.x), r, 7.)); float e = f.y - .34 * (1. - sqrt(max(0., 1. - pow(abs(f.x * 2. - 1.), 2.)))); diffuseColor.rgb *= mix(.88, (.74 + .40 * h) * mix(.55, 1.12, smoothstep(-.05, .55, e)) * mix(.75, 1., smoothstep(0., .10 + w.x, min(f.x, 1. - f.x))), lod);`,
  kem: `q *= uS; vec2 f = fract(q * vec2(1.15, .28)), w = fwidth(q); float lod = 1. - smoothstep(.2, .7, max(w.x, w.y)); diffuseColor.rgb *= mix(.95, (.88 + .2 * h31(vec3(floor(q * vec2(1.15, .28)), 2.))) * mix(.62, 1., smoothstep(0., .08 + w.x, min(f.x, 1. - f.x))), lod);`,
  go: `q *= uS * vec2(1.4, .22); vec2 w = fwidth(q); float lod = 1. - smoothstep(.2, .7, w.x), f = fract(q.x), h = h31(vec3(floor(q.x), 4., 2.)); diffuseColor.rgb *= mix(.93, (.78 + .36 * h) * mix(.5, 1., smoothstep(0., .07 + w.x, min(f, 1. - f))) * (.88 + .24 * vn3(vec3(q.x * 9., q.y * 6., h * 9.))), lod);`,
  tron: ''
};
export function chat(kind, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .86, metalness: o.metal ?? 0, side: o.hai ? THREE.DoubleSide : THREE.FrontSide });
  return patch(m, { key: 'xay-' + kind, noAo: true, u: { uS: { value: o.s ?? 1 }, uSnow: { value: o.snow ?? 0 } }, color: HV + (V[kind] || '') + SN });
}
const m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3(), eu = new THREE.Euler(), qt = new THREE.Quaternion(), v = new Vector3(), pv = new Vector3(), sv = new Vector3(), ca = new Color(), cb = new Color();
export class Xay {
  constructor(o = {}) { this.o = o; this.L = {}; this.w = []; this.base = null; }
  at(x, y, z, ry = 0, s = 1) { this.base = new THREE.Matrix4().compose(new Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new Vector3(s, s, s)); this.bry = ry; this.bs = s; return this; }
  // khối: chất liệu, khuôn, vị trí [x, y, z], kích thước [rộng, cao, sâu], màu, {ry, rx, rz, c2: màu ở chân}
  add(mat, g, p, s, c, o = {}) {
    const B = this.L[mat] || (this.L[mat] = { P: [], N: [], C: [] }); s = Array.isArray(s) ? s : [s, s, s];
    m4.compose(pv.set(...p), qt.setFromEuler(eu.set(o.rx || 0, o.ry || 0, o.rz || 0)), sv.set(...s)); if (this.base) m4.premultiply(this.base); m3.getNormalMatrix(m4);
    const a = g.attributes.position, n = g.attributes.normal, ix = g.index, N = ix ? ix.count : a.count; ca.set(c); cb.set(o.c2 || c);
    for (let i = 0; i < N; i++) { const j = ix ? ix.getX(i) : i, y = Math.max(0, Math.min(1, a.getY(j))); v.fromBufferAttribute(a, j).applyMatrix4(m4); B.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, j).applyMatrix3(m3).normalize(); B.N.push(v.x, v.y, v.z); B.C.push(cb.r + (ca.r - cb.r) * y, cb.g + (ca.g - cb.g) * y, cb.b + (ca.b - cb.b) * y); }
    return this;
  }
  // tam giác, tứ giác lẻ (vải, mái lều): màu phẳng
  tri(mat, a, b, c, m) { const B = this.L[mat] || (this.L[mat] = { P: [], N: [], C: [] }), p = [a, b, c].map(q => { const w = new Vector3(...q); return this.base ? w.applyMatrix4(this.base) : w; }), n = new Vector3().subVectors(p[1], p[0]).cross(v.subVectors(p[2], p[0])).normalize(); ca.set(m); for (const q of p) { B.P.push(q.x, q.y, q.z); B.N.push(n.x, n.y, n.z); B.C.push(ca.r, ca.g, ca.b); } return this; }
  tu(mat, a, b, c, d, m) { return this.tri(mat, a, b, c, m).tri(mat, a, c, d, m); }
  // lều tròn sọc: bán kính r, tường cao hw, mái cao hr
  leu(x, y, z, r, hw, hr, c1, c2, o = {}) {
    const n = o.n || 16, P = (q, h, i) => { const a = i / n * 2 * PI; return [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q]; };
    for (let i = 0; i < n; i++) { const c = i % 2 ? c1 : c2, e = i % 2 ? c2 : c1, R = r * 1.10, a = P(r, 0, i), b = P(r, 0, i + 1); this.tu('vua', b, a, P(r, hw, i), P(r, hw, i + 1), c); this.tu('vua', P(R, hw, i + 1), P(R, hw, i), P(r * .50, hw + hr * .48, i), P(r * .50, hw + hr * .48, i + 1), c); this.tri('vua', P(r * .50, hw + hr * .48, i + 1), P(r * .50, hw + hr * .48, i), [x, y + hw + hr, z], c); this.tu('vua', P(R * 1.01, hw - .14, i + 1), P(R * 1.01, hw - .14, i), P(R, hw + .02, i), P(R, hw + .02, i + 1), e); this.tri('vua', P(R * 1.01, hw - .14, i + 1), P(R * 1.01, hw - .32, i + .5), P(R * 1.01, hw - .14, i), e); }
    this.add('tron', tp('cau', () => new THREE.IcosahedronGeometry(1, 2)), [x, y + hw + hr + .06, z], r * .07, '#d8e2ec'); this.tru('tron', x, y + hw + hr, z, r * .018, r * .62, '#e6edf4', { n: 6 }); return this;
  }
  hop(mat, x, y, z, w, h, d, c, o) { return this.add(mat, K.hop(), [x, y, z], [w, h, d], c, o); }
  tru(mat, x, y, z, r, h, c, o = {}) { return this.add(mat, K.tru(o.n || 16, o.t ?? 1), [x, y, z], [r, h, r], c, o); }
  non(mat, x, y, z, r, h, c, o = {}) { return this.add(mat, K.tru(o.n || 16, 0), [x, y, z], [r, h, r], c, o); }
  // cửa sổ: tọa độ tâm, hướng nhìn ra ry, rộng, cao, kiểu 0 vuông 1 vòm tròn 2 vòm nhọn, màu khung, sáng đèn 0..1
  cua(x, y, z, ry, w, h, k = 0, c = '#f4f7fa', lit = 0) { const p = v.set(x, y, z); if (this.base) p.applyMatrix4(this.base); const s = this.base ? this.bs : 1; this.w.push({ p: [p.x, p.y, p.z], ry: ry + (this.base ? this.bry : 0), w: w * s, h: h * s, k, c, lit }); return this; }
  // hàng cửa sổ trên một mặt tường: tâm mặt (x, z), rộng W, n cột, các cao độ
  hang(x, z, ry, W, n, ys, w, h, k, c, lit = 0, out = .03) { const cx = Math.cos(ry), sx = -Math.sin(ry), ox = Math.sin(ry) * out, oz = Math.cos(ry) * out; for (const y of ys) for (let i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * W; this.cua(x + cx * t + ox, y, z + sx * t + oz, ry, w, h, k, c, typeof lit === 'function' ? lit() : lit); } return this; }
  // răng cưa tường thành chạy từ a tới b
  rang(mat, a, b, y, c, o = {}) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), st = o.st || .62, n = Math.max(1, Math.round(L / st)), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (o.duoi) for (const s of [-1, 1]) this.add(mat, K.chop(.35, 1), [x + Math.cos(ry) * s * st * .17, y, z - Math.sin(ry) * s * st * .17], [st * .34, o.h || .5, o.d || .3], c, { ry, rz: 0 }); this.hop(mat, x, y, z, st * (o.w || .56), (o.h || .42) * (o.duoi ? .6 : 1), o.d || .3, c, { ry }); } return this; }
  xong(g, mats = {}) {
    for (const k in this.L) { const B = this.L[k], q = new THREE.BufferGeometry(); for (const [n, a] of [['position', B.P], ['normal', B.N], ['color', B.C]]) q.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(q, mats[k] || chat(k, this.o[k] || this.o)); m.castShadow = !!this.o.cast; m.receiveShadow = true; g.add(m); }
    if (this.w.length) g.add(cuaSo(this.w, this.o)); return this;
  }
}
function cuaSo(L, o) {
  const g = new THREE.PlaneGeometry(1, 1), a = new Float32Array(L.length * 4), d = new THREE.Object3D(), c = new Color();
  const m = patch(new THREE.MeshStandardMaterial({ roughness: .35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), {
    key: 'cua', noAo: true, u: { uG1: col(o.kinh1 || '#31475f'), uG2: col(o.kinh2 || '#a9c6de'), uLit: col(o.den || '#fff3d8') }, vPars: 'attribute vec4 aK; varying vec4 vK; varying vec2 vQ;', vert: 'vK = aK; vQ = uv;', pars: 'varying vec4 vK; varying vec2 vQ; float kinh_ = 0.;',
    color: `vec2 p = (vQ - .5) * vK.xy, H = vK.xy * .5; float d; if (vK.z < .5) { vec2 e = abs(p) - H; d = max(e.x, e.y); } else if (vK.z < 1.5) { float ys = H.y - H.x; d = p.y > ys ? length(vec2(p.x, p.y - ys)) - H.x : max(abs(p.x) - H.x, -p.y - H.y); } else { float w = vK.x, ys = H.y - w * .866; d = p.y > ys ? max(length(vec2(p.x - H.x, p.y - ys)), length(vec2(p.x + H.x, p.y - ys))) - w : max(abs(p.x) - H.x, -p.y - H.y); }
      if (d > 0.) discard; float f = max(vK.x * .085, .018), wd = fwidth(p.x) + .001; float bar = min(abs(p.x), abs(fract((p.y + H.y) / max(vK.x * .62, .05)) - .5) * vK.x * .62 * 2.); bar = min(abs(p.x), abs(mod(p.y + H.y, vK.x * .72) - vK.x * .36)); float fr = max(1. - smoothstep(f, f + wd, -d), 1. - smoothstep(f * .42, f * .42 + wd, bar)); kinh_ = 1. - fr;
      vec3 k = mix(uG1, uG2, clamp(vQ.y * .8 + .35 * (vn3(vW * 1.7) - .3), 0., 1.) * .75); diffuseColor.rgb = mix(k, diffuseColor.rgb, fr);`,
    rough: 'roughnessFactor = mix(.8, .18, kinh_);', emit: 'totalEmissiveRadiance += uLit * kinh_ * vK.w;'
  });
  const q = new THREE.InstancedMesh(g, m, L.length); L.forEach((e, i) => { d.position.set(...e.p); d.rotation.set(0, e.ry, 0); d.scale.set(e.w, e.h, 1); d.updateMatrix(); q.setMatrixAt(i, d.matrix); q.setColorAt(i, c.set(e.c)); a.set([e.w, e.h, e.k, e.lit], i * 4); });
  g.setAttribute('aK', new THREE.InstancedBufferAttribute(a, 4)); q.frustumCulled = false; q.receiveShadow = true; return q;
}
/* ---------- Cây nhìn từ xa ---------- */
const jit = (g, a, seed, tron) => { const r = rnd(seed), p = g.attributes.position, mm = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join(); if (!mm.has(k)) mm.set(k, [r() - .5, r() - .5, r() - .5]); const e = mm.get(k); p.setXYZ(i, p.getX(i) + e[0] * a, p.getY(i) + e[1] * a, p.getZ(i) + e[2] * a); } if (!tron) { g.computeVertexNormals(); return g; } const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const L = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) || 1; n.setXYZ(i, p.getX(i) / L, p.getY(i) / L + .18, p.getZ(i) / L); } return g; };
const son = (g, lo, hi) => { const p = g.attributes.position, C = []; g.computeBoundingBox(); const b = g.boundingBox, A = new Color(lo), Z = new Color(hi); for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); C.push(A.r + (Z.r - A.r) * t, A.g + (Z.g - A.g) * t, A.b + (Z.b - A.b) * t); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
const gop = L => { const P = [], N = [], C = []; for (const g0 of L) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return q; };
export const CAY = {
  tron: (lo = '#3c6b2c', hi = '#8fc04e') => gop([son(new THREE.CylinderGeometry(.05, .08, .5, 6).translate(0, .25, 0), '#5a4636', '#6b5542'), ...[[0, .86, 0, .44], [.24, .68, .1, .32], [-.22, .72, -.08, .33], [.02, .66, -.26, .30], [-.04, .64, .25, .30]].map(([x, y, z, s], i) => son(jit(new THREE.IcosahedronGeometry(s, 2), .05, i + 3, 1).translate(x, y, z), lo, hi))]),
  bach: (lo = '#23432c', hi = '#4f7a45') => gop([son(new THREE.CylinderGeometry(.04, .05, .3, 5).translate(0, .15, 0), '#5a4636', '#6b5542'), son(jit(new THREE.LatheGeometry([[0, .15], [.15, .3], [.20, .62], [.17, 1.05], [.10, 1.5], [0, 1.9]].map(a => new Vector2(...a)), 9), .05, 5), lo, hi)]),
  sam: (lo = '#1f3d2f', hi = '#4d7a58', snow = null) => gop([son(new THREE.CylinderGeometry(.05, .07, .35, 5).translate(0, .17, 0), '#4d3b2c', '#5e4937'), ...[0, 1, 2, 3].map(i => { const g = new THREE.ConeGeometry(.52 - i * .115, .62, 9, 1).translate(0, .52 + i * .36, 0), p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < .3 + i * .36) { const a = Math.atan2(p.getZ(j), p.getX(j)), f = Math.round(a / (2 * PI) * 9) % 2 ? 1 : .8; p.setXYZ(j, p.getX(j) * f, p.getY(j) - (1 - f) * .15, p.getZ(j) * f); } const q = flat(g); return snow ? son(q, hi, snow) : son(q, lo, hi); })])
};
export const cayM = (o = {}) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, ...o }), { key: 'cayxa', noAo: true, color: 'float lf = vn3(vW * 9.) * .6 + vn3(vW * 21.) * .4; diffuseColor.rgb *= mix(.55, 1.28, smoothstep(.22, .80, lf));', normal: 'vec3 dn = vec3(vn3(vW * 9. + 5.), vn3(vW * 9. + 11.), vn3(vW * 9. + 23.)) - .5; normal = normalize(normal + dn * .9);', light: 'outgoingLight += diffuseColor.rgb * .08;' });
// Người xem: dùng chính khối quân tốt, mỗi người một màu áo
const TOT = () => new THREE.LatheGeometry([[0, 0], [.26, 0], [.27, .05], [.22, .11], [.14, .2], [.10, .36], [.10, .46], [.17, .50], [.10, .53], [.15, .60], [.165, .68], [.13, .76], [.06, .80], [0, .805]].map(a => new Vector2(...a)), 14);
export const nguoi = (k, L) => { const g = TOT(); const o = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .8 }), { key: 'nguoi', noAo: true, color: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .66, .54), smoothstep(.50, .56, vO.y));' }), L.length), d = new THREE.Object3D(), c = new Color(); L.forEach((e, i) => { d.position.set(...e.p); d.rotation.set(0, e.ry || 0, 0); d.scale.setScalar(e.s || 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, c.set(e.c)); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
// Vải: cờ và phướn. Trả về lưới phẳng có nếp, lay động nhẹ theo gió
export function vai(k, L) {
  const U = { value: 0 }, m = patch(new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }), { key: 'vaico', noAo: true, u: { uT: U }, vPars: 'attribute vec4 aV; attribute vec3 aC1; attribute vec3 aC2; varying vec2 vQ; varying vec4 vV; varying vec3 vC1; varying vec3 vC2;', pars: 'varying vec2 vQ; varying vec4 vV; varying vec3 vC1; varying vec3 vC2;', move: 'vQ = uv; vV = aV; vC1 = aC1; vC2 = aC2; { float t = aV.x < .5 ? uv.x : 1. - uv.y; transformed.z += sin(t * 7. - uT * 3.2 + aV.w * 6.) * .10 * t * aV.z; transformed.y += aV.x < .5 ? sin(t * 5. - uT * 2.6 + aV.w * 4.) * .04 * t * aV.z : 0.; }',
    color: 'vec2 q = vQ; float t = vV.x < .5 ? q.x : 1. - q.y, s = vV.x < .5 ? q.y : q.x; if (t > 1. - .22 * (1. - abs(s * 2. - 1.))) discard; vec3 c = vC1; if (vV.y > .5 && vV.y < 1.5) c = mix(vC1, vC2, step(.5, s)); else if (vV.y > 1.5 && vV.y < 2.5) c = mix(vC1, vC2, step(.5, fract(t * 3.))); else if (vV.y > 2.5) c = mix(vC1, vC2, step(abs(s - .5), .17)); float e = min(min(s, 1. - s), t); c = mix(vC2, c, smoothstep(.03, .05, e) * 1.); diffuseColor.rgb = c * (.86 + .22 * sin(t * 9. - uT * 3.2 + vV.w * 6.));' });
  const g = new THREE.PlaneGeometry(1, 1, 14, 4), o = new THREE.InstancedMesh(g, m, L.length), d = new THREE.Object3D(), a = [], c1 = [], c2 = [], c = new Color();
  L.forEach((e, i) => { d.position.set(...e.p); d.rotation.set(0, e.ry || 0, 0); d.scale.set(e.w, e.h, 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); a.push(e.doc ? 1 : 0, e.k ?? 0, e.gio ?? 1, (i * .618) % 1); c.set(e.c1 || '#2459b8'); c1.push(c.r, c.g, c.b); c.set(e.c2 || '#f2f5f8'); c2.push(c.r, c.g, c.b); });
  g.setAttribute('aV', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aC1', new THREE.InstancedBufferAttribute(new Float32Array(c1), 3)); g.setAttribute('aC2', new THREE.InstancedBufferAttribute(new Float32Array(c2), 3)); o.frustumCulled = false; o.castShadow = true; k.g.add(o); k.up(t => { U.value = t; }); return o;
}
