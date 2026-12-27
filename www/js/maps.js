// Sáu cảnh thiên nhiên. Bàn cờ luôn ở gốc tọa độ, mặt bàn y = 0, đáy bàn y = -0.42; máy quay nhìn từ phía +z.
import { THREE, patch, col, plankMat, rockMat, rnd } from './gl.js';
import { CHAUAU } from './chauau.js';
import { BANGO } from './bango.js';
const { Color, Vector2, Vector3 } = THREE, PI = Math.PI, B = -.42;
export const M = (g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.castShadow = cast; o.receiveShadow = true; return o; };
export const inst = (g, m, L, cast = true) => { const o = new THREE.InstancedMesh(g, m, L.length), d = new THREE.Object3D(), c = new Color(); L.forEach((e, i) => { d.position.set(...e.p); d.rotation.set(...(e.r || [0, 0, 0])); Array.isArray(e.s) ? d.scale.set(...e.s) : d.scale.setScalar(e.s ?? 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (e.c) o.setColorAt(i, c.set(e.c)); }); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; return o; };
export const geo = (P, I, N, C) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); N ? g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)) : g.computeVertexNormals(); return g; };
const lin = h => { const c = new Color(h); return [c.r, c.g, c.b]; }, mixc = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
export const leafM = (o = {}) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .72, ...o }), { key: 'leaf', noAo: true, light: 'outgoingLight += diffuseColor.rgb * .10;' });

/* ---------- Cây cỏ ---------- */
// Chùm lá: n lá tỏa từ tâm, gốc sẫm ngọn sáng
export function clump(n, len, wid, seed, up = .15, a = '#2f4a1e', b = '#86a444', droop = .25) {
  const r = rnd(seed), P = [], N = [], I = [], C = [], A = lin(a), Z = lin(b);
  for (let i = 0; i < n; i++) {
    const t = i * 2.39996 + r(), y = up + (1 - up) * ((i + .5) / n) * (.55 + .45 * r()), q = Math.sqrt(1 - y * y), d = new Vector3(Math.cos(t) * q, y, Math.sin(t) * q), s = new Vector3(-Math.sin(t), 0, Math.cos(t)), L = len * (.7 + .5 * r()), k = P.length / 3;
    const pt = (u, w) => [d.x * L * u + s.x * w, d.y * L * u - droop * L * u * u, d.z * L * u + s.z * w];
    P.push(...pt(.05, 0), ...pt(.5, wid), ...pt(.5, -wid), ...pt(1, 0)); const nn = d.clone().multiplyScalar(.6).add(new Vector3(0, .9, 0)).normalize(); for (let j = 0; j < 4; j++) N.push(nn.x, nn.y, nn.z);
    const v = .75 + .5 * r(); C.push(...A, ...mixc(A, Z, .55 * v), ...mixc(A, Z, .65 * v), ...mixc(A, Z, v)); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  return geo(P, I, N, C);
}
export function fern(seed) {
  const r = rnd(seed), P = [], I = [], C = [], A = lin('#2c4a1c'), Z = lin('#7fa040');
  for (let f = 0; f < 9; f++) {
    const a = f * 2.4 + r() * .5, L = .85 + .4 * r(), h = .55 + .35 * r(), ca = Math.cos(a), sa = Math.sin(a), at = t => [L * t, h * Math.sin(PI * .62 * t) * 1.05 - .12 * t * t];
    for (let j = 2; j < 15; j++) { const t = j / 15, [x, y] = at(t), w = .27 * Math.sin(PI * (t * .86 + .10)), c = mixc(A, Z, t * .8 + .2 * r()); for (const s of [-1, 1]) { const k = P.length / 3, q = (u, v, e) => [(x + u) * ca - v * s * sa, y + e, (x + u) * sa + v * s * ca]; P.push(...q(-.022, 0, 0), ...q(.03, 0, 0), ...q(.09, w, -.05)); I.push(k, k + 1, k + 2); C.push(...A, ...A, ...c); } }
  }
  return geo(P, I, null, C);
}
export function tube(pts, rad, seg = 8) {
  const P = [], I = [], c = new THREE.CatmullRomCurve3(pts.map(p => new Vector3(...p))), n = pts.length * 5, fr = c.computeFrenetFrames(n);
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), k = Math.min(rad.length - 1.001, t * (rad.length - 1)), j = Math.floor(k), r = rad[j] + (rad[j + 1] - rad[j]) * (k - j); for (let s = 0; s < seg; s++) { const a = s / seg * 2 * PI, q = p.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); P.push(q.x, q.y, q.z); } }
  for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const a = i * seg + s, b = i * seg + (s + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  return geo(P, I);
}
export const merge = L => { const P = [], N = [], I = []; for (const g of L) { const k = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); I.push(...Array.from(g.index.array, i => i + k)); } return geo(P, I, N); };
// Thông thế: thân uốn, tán xếp tầng. Trả về thân (lưới) và vị trí các búi kim.
export function pine(seed, H = 2.2, lean = .8) {
  const r = rnd(seed), T = [[0, -.3, 0], [.1 * lean, H * .22, .05], [.42 * lean, H * .45, -.06], [.36 * lean, H * .7, .05], [.62 * lean, H, 0]], g = [tube(T, [.15, .11, .085, .06, .03])], tufts = [];
  const pad = (x, y, z, R) => { for (let i = 0; i < R * 85; i++) { const a = r() * 2 * PI, q = Math.sqrt(r()) * R; tufts.push([x + Math.cos(a) * q, y + (1 - (q / R) ** 2) * R * .30 + r() * .05, z + Math.sin(a) * q * .85, .8 + r() * .5]); } };
  for (const [t, a, L, R] of [[.34, 2.8, .85, .50], [.50, .2, .95, .58], [.66, 3.4, .70, .50], [.80, 1.0, .52, .44]]) { const k = t * 4, j = Math.min(3, Math.floor(k)), p = T[j].map((v, i) => v + (T[j + 1][i] - v) * (k - j)), e = [p[0] + Math.cos(a) * L * lean, p[1] + .16, p[2] + Math.sin(a) * L * .8]; g.push(tube([p, [(p[0] + e[0]) / 2, p[1] - .02, (p[2] + e[2]) / 2], e], [.05, .035, .015], 5)); pad(e[0], e[1] + .02, e[2], R); }
  pad(T[4][0], T[4][1], T[4][2], .46); return { g: merge(g), tufts };
}
export const NEEDLE = () => clump(13, .19, .012, 9, .12, '#1f3a24', '#5d8a4e', 0);
// Rải cây bụi lên những chỗ đá thoải
export function green(o, n, ny, s, out, r, cs, y0 = -99) {
  o.updateMatrixWorld(true); const p = o.geometry.attributes.position, q = o.geometry.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), v = new Vector3(), w = new Vector3();
  for (let i = 0, k = 0; k < n && i < n * 40; i++) { const j = Math.floor(r() * p.count); w.fromBufferAttribute(q, j).applyMatrix3(nm).normalize(); if (w.y < ny) continue; v.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld); if (v.y < y0) continue; k++; out.push({ p: [v.x, v.y - .03, v.z], r: [w.z * .5, r() * 6.3, -w.x * .5], s: s * (.6 + .8 * r()), c: cs[Math.floor(r() * cs.length)] }); }
}
export const LEAF_C = ['#ffffff', '#dfe8b8', '#c4d69a', '#f2efc0', '#b5cba0'];
export const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#ffffffb0'); g.addColorStop(.45, '#ffffff38'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };

/* ---------- Nước ---------- */
export function water(k, { y, deep, shal, foam = '#ffffff', rocks = [], wave = .55, amp = .16, size = 130, rough = .07, flow = [0, .25], foamy = .8 }) {
  const T = { value: 0 }, fo = Array.from({ length: 10 }, (_, i) => new Vector3(...(rocks[i] || [0, 0, -99])));
  const m = patch(new THREE.MeshStandardMaterial({ roughness: rough }), {
    key: 'water', noAo: true, u: { uT: T, uD: col(deep), uS: col(shal), uFo: { value: fo, type: 'vec3', arr: 10 }, uFc: col(foam), uWv: { value: new Vector2(wave, amp) }, uFl: { value: new Vector2(...flow) }, uFa: { value: foamy } },
    pars: 'float hw(vec2 p){vec2 f=uFl*uT;return vn3(vec3(p*uWv.x+f,uT*.35))*.62+vn3(vec3(p*uWv.x*2.7-f.yx*1.4,uT*.55+9.))*.26+vn3(vec3(p*uWv.x*6.1+f*2.,uT*.8+3.))*.12;}\nfloat fo=0.;',
    color: `float big = fbm3(vec3(vW.xz * .10, uT * .05)); vec3 q = mix(uD, uS, smoothstep(.30, .72, big));
      for (int i = 0; i < 10; i++) { float d = length(vW.xz - uFo[i].xy) - uFo[i].z; if (d > 3.) continue; float nn = vn3(vec3(vW.xz * 1.9, uT * .7)); q = mix(q, uS, .55 * exp(-max(d, 0.) * 1.3)); fo = max(fo, (1. - smoothstep(.02, .50, abs(d + (nn - .5) * .75))) * smoothstep(.30, .62, vn3(vec3(vW.xz * 4.6, uT * .9)))); fo = max(fo, .30 * smoothstep(.75, 1., sin(d * 7.5 - uT * 2.1 + nn * 4.)) * exp(-max(d, 0.) * 1.5) * step(0., d)); }
      fo *= uFa; diffuseColor.rgb = mix(q, uFc, fo);`,
    rough: 'roughnessFactor = mix(roughnessFactor, .65, fo);',
    normal: 'float hh = hw(vW.xz), ee = .07; normal = normalize((viewMatrix * vec4(normalize(vec3((hh - hw(vW.xz + vec2(ee, 0.))) / ee * uWv.y, 1., (hh - hw(vW.xz + vec2(0., ee))) / ee * uWv.y)), 0.)).xyz);'
  });
  k.g.add(M(new THREE.PlaneGeometry(size, size).rotateX(-PI / 2), m, [0, y, -14], undefined, 1, false)); k.up(t => { T.value = t; }); return T;
}
// Sương mù: các đám mềm trôi chậm
export function mist(k, L, color, drift = .15) {
  const t = glowTex(), S = L.map(([x, y, z, s, a]) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, opacity: a, depthWrite: false, fog: false })); o.position.set(x, y, z); o.scale.set(s * 1.7, s, 1); o.renderOrder = 6; k.g.add(o); return [o, x, y, a]; });
  k.up(T => S.forEach(([o, x, y, a], i) => { o.position.x = x + Math.sin(T * drift + i * 1.9) * .9; o.position.y = y + Math.sin(T * drift * 1.4 + i) * .14; o.material.opacity = a * (.8 + .2 * Math.sin(T * .5 + i * 2.2)); }));
}

/* ========== 1. Cổ điển ========== */
function codien(k) {
  k.g.add(M(new THREE.PlaneGeometry(90, 90).rotateX(-PI / 2), patch(std('#64928c', { roughness: .86 }), { key: 'table', noAo: true, color: 'float br = vn3(vec3(vW.x * .5, 1., vW.z * 7.)) * .5 + vn3(vec3(vW.x * 1.3, 4., vW.z * 24.)) * .5; diffuseColor.rgb *= .955 + .09 * br;' }), [0, B, 0], undefined, 1, false));
  // vạt nắng cửa sổ
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 768); x.filter = 'blur(5px)'; x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) x.fillRect(58 + i * 204, 50 + j * 170, 182, 150);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 10.5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ alphaMap: new THREE.CanvasTexture(c), color: '#fff3d6', transparent: true, opacity: .42, depthWrite: false, fog: false })); sq.position.set(-7.0, B + .006, -7.6); sq.rotation.y = -.80; k.g.add(sq);
  // chén trà men ngọc
  const cup = new THREE.LatheGeometry([[0, .06], [.30, .06], [.31, 0], [.36, 0], [.37, .08], [.58, .30], [.72, .62], [.76, .92], [.735, .94], [.70, .90], [.66, .62], [.52, .34], [.30, .16], [0, .14]].map(a => new Vector2(...a)), 48), dish = new THREE.LatheGeometry([[0, .05], [.55, .04], [.58, 0], [.66, 0], [.70, .05], [1.12, .15], [1.16, .19], [1.12, .20], [.66, .10], [0, .09]].map(a => new Vector2(...a)), 56);
  const men = new THREE.MeshPhysicalMaterial({ color: '#dfe9dc', roughness: .32, clearcoat: .9, clearcoatRoughness: .08, side: THREE.DoubleSide }), P = [6.7, B, -5.6]; k.g.add(M(dish, men, P), M(cup, men, [P[0], B + .09, P[2]]), M(new THREE.CircleGeometry(.68, 40).rotateX(-PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8f9a2e', roughness: .05, clearcoat: 1 }), [P[0], B + .09 + .70, P[2]], undefined, 1, false));
}

/* ========== 2. Khu rừng ========== */
function rung(k) {
  const r = rnd(11), g = k.g;
  const pl = new THREE.PlaneGeometry(80, 80, 80, 80).rotateX(-PI / 2), p = pl.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setY(i, -2.1 + Math.sin(x * .33 + 1) * Math.cos(z * .29) * .35 + Math.max(0, d - 14) * .09 + (r() - .5) * .12); } pl.computeVertexNormals();
  g.add(M(pl, patch(std('#fff', { roughness: 1 }), { key: 'floor', noAo: true, u: { a: col('#3d4a22'), b: col('#6d7f35'), c: col('#5a3f22'), d: col('#8a6233') }, color: 'float n = fbm3(vW * .45), n2 = vn3(vW * 5.), n3 = vn3(vW * vec3(13., 3., 13.)); vec3 q = mix(a, b, n2 * .8); q = mix(q, mix(c, d, n3), smoothstep(.46, .60, n + (n2 - .5) * .2)); diffuseColor.rgb = q * (.62 + .55 * n3);' }), [0, 0, 0], undefined, 1, false));
  // gốc cây
  const R = a => 7.0 + .26 * Math.sin(3 * a + .4) + .20 * Math.sin(5 * a + 2) + .07 * Math.sin(13 * a), n = 160, T = [], TI = [], S = [], SI = []; T.push(0, B, 0);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = R(a); T.push(Math.cos(a) * q, B - .015 * r(), Math.sin(a) * q); TI.push(0, 1 + (i + 1) % n, 1 + i); }
  g.add(M(geo(T, TI), patch(std('#fff', { roughness: .84 }), { key: 'rings', noAo: true, u: { a: col('#b99468'), b: col('#7f5835'), m1: col('#4c6425'), m2: col('#8aa243') }, color: `
    vec2 q = vW.xz + vec2(.9, -.7); float an = atan(q.y, q.x), n1 = fbm3(vec3(q * .33, 2.)), rr = length(q) * (1. + .05 * sin(an * 3. + 1.)) + (n1 - .5) * 1.1, f = fract(rr * 5.3), ring = smoothstep(.30, .86, f) * (1. - smoothstep(.90, 1., f)) * (.35 + .65 * vn3(vec3(floor(rr * 5.3) * 1.7, an * .8, 3.))); float fine = vn3(vec3(an * 60., rr * 3., 1.));
    vec3 c = mix(a, b, ring * .62 + (n1 - .5) * .5); c *= .86 + .20 * fine; float ck = 1. - smoothstep(.0, .055, abs(fract(an * 1.9 + n1 * .5) - .5) * rr * .16 - .006 * rr); c *= 1. - .62 * ck * smoothstep(3.5, 6., rr);
    float mo = smoothstep(.50, .66, fbm3(vec3(vW.xz * .8, 7.)) + smoothstep(5.4, 7.2, length(vW.xz)) * .30 - .10); c = mix(c, mix(m1, m2, smoothstep(.34, .66, fbm3(vW * 3.) * .6 + fbm3(vW * 8.) * .4)) * (.8 + .4 * vn3(vW * 24.)), mo); diffuseColor.rgb = c;` }), undefined, undefined, 1, false));
  const lv = 9; for (let j = 0; j <= lv; j++) { const t = j / lv; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 2 * PI, root = Math.max(0, Math.sin(a * 3.5 + .8)) ** 2, q = R(a) + .10 * (j > 0) + t * t * (1.0 + 2.1 * root) + (j > 0 ? .10 * Math.abs(Math.sin(a * 41 + Math.sin(t * 5 + a * 9) * 1.2)) : 0); S.push(Math.cos(a) * q, B - t * 1.95 + (j === 1 ? .10 : 0), Math.sin(a) * q); } }
  for (let j = 0; j < lv; j++) for (let i = 0; i < n * 2; i++) { const a = j * n * 2 + i, b = j * n * 2 + (i + 1) % (n * 2); SI.push(a, b, a + n * 2, b, b + n * 2, a + n * 2); }
  const bark = (key, sx) => patch(std('#fff', { roughness: 1 }), { key, noAo: true, u: { a: col('#4b3524'), b: col('#2a1c13'), c: col('#7b6148'), m1: col('#48602a'), m2: col('#7f9640') }, color: `float n = vn3(vO * vec3(${sx}, .8, ${sx})), n2 = vn3(vO * vec3(9., 2.2, 9.)), n3 = fbm3(vW * .8); vec3 q = mix(b, a, smoothstep(.25, .6, n)); q = mix(q, c, smoothstep(.62, .9, n2) * .7); q = mix(q, mix(m1, m2, n2), smoothstep(.42, .66, n3 + vWN.y * .25 + smoothstep(1.5, -2., vW.y) * .22 - .10)); diffuseColor.rgb = q;` });
  g.add(M(geo(S, SI), bark('bark', '3.4')));
  // thân cây phía sau, bụi, dương xỉ, đá rêu, nấm
  const tr = [[-11.5, -9, .85], [-6.2, -14.5, 1.1], [1.8, -17, .8], [7.6, -13, 1.2], [13.2, -8.4, .9], [-15.5, -2.5, 1], [16.6, -.6, 1.1], [-2.6, -21, 1.2], [12, -19, 1]]; const bm = bark('bark2', '4.6');
  tr.forEach(([x, z, s], i) => g.add(M(tube([[0, -1, 0], [.1, 3, .1], [.25 * (i % 2 ? 1 : -1), 8, 0], [.1, 17, .2]], [s * 1.55, s * .95, s * .82, s * .7], 14), bm, [x, -2, z], [0, i, 0])));
  const ring = (n, a, b, f) => { const L = []; for (let i = 0; i < n; i++) { const t = r() * 2 * PI, d = a + (b - a) * Math.sqrt(r()), x = Math.cos(t) * d, z = Math.sin(t) * d; if (z > 6.5) continue; L.push(f(x, z)); } return L; };
  g.add(inst(fern(3), leafM(), [...ring(46, 8.4, 15, (x, z) => ({ p: [x, -2 + Math.max(0, Math.hypot(x, z) - 14) * .09, z], r: [0, r() * 6, 0], s: 1.2 + r() * 1.3, c: LEAF_C[Math.floor(r() * 5)] })), { p: [-6.0, B, -5.6], s: .9, r: [0, 1, 0] }, { p: [6.5, B, -4.3], s: .7, r: [0, 2, 0] }]));
  g.add(inst(clump(16, .8, .16, 5), leafM(), ring(170, 9, 22, (x, z) => ({ p: [x, -2.1 + Math.max(0, Math.hypot(x, z) - 14) * .09, z], r: [0, r() * 6, 0], s: .7 + r() * 1.1, c: LEAF_C[Math.floor(r() * 5)] }))));
  const rm = rockMat({ a: '#6f7268', b: '#474a43', c: '#92948a', moss: .30, m1: '#48602a', m2: '#86a03f' }); for (const [id, x, y, z, s, ry] of [['d', -9.6, -1.6, -5.6, 1.5, 1], ['e', 9.8, -1.6, -7.2, 1.7, 2], ['d', 10.8, -1.7, 1.4, 1.1, 4], ['e', -10.4, -1.7, 2.6, 1.2, .5], ['e', 2.4, -1.6, -11.4, 1.5, 3]]) { const o = M(k.rocks[id], rm, [x, y, z], [0, ry, 0], s); o.userData.keep = true; g.add(o); }
  const cap = new THREE.LatheGeometry([[0, .36], [.10, .355], [.22, .30], [.30, .20], [.31, .16], [.24, .17], [.06, .20], [.05, .1], [.06, 0]].map(a => new Vector2(...a)), 20), ms = []; for (const [x, z] of [[5.6, -5.0], [-5.6, -4.9]]) for (let i = 0; i < 5; i++) ms.push({ p: [x + (r() - .5) * .9, B, z + (r() - .5) * .8], r: [(r() - .5) * .3, 0, (r() - .5) * .3], s: .7 + r() * .9 }); g.add(inst(cap, std('#c4643a', { roughness: .5 }), ms));
  // lá rơi
  const L = Array.from({ length: 26 }, () => ({ x: (r() - .5) * 24, z: -14 + r() * 20, h: r() * 11, v: .55 + r() * .5, a: r() * 6 })), lf = inst(geo([0, 0, -.17, .09, .02, 0, -.09, .02, 0, 0, 0, .17], [0, 2, 1, 1, 2, 3]), std('#c98f35', { side: THREE.DoubleSide, roughness: .7 }), L.map((_, i) => ({ p: [0, -9, 0], c: ['#d89a38', '#b5652a', '#a9a63c'][i % 3] }))), d = new THREE.Object3D(); g.add(lf);
  k.up(t => { L.forEach((q, i) => { const y = 9 - (q.h + t * q.v) % 11.2, on = Math.max(Math.abs(q.x), Math.abs(q.z)) < 5.4; d.position.set(q.x + Math.sin(t * .8 + q.a) * .8, on ? y + 9 * (y < 1.4) : Math.max(y, Math.hypot(q.x, q.z) < 6.9 ? B + .03 : -1.95), q.z + Math.cos(t * .6 + q.a) * .5); d.rotation.set(Math.sin(t * 1.7 + q.a) * .9, q.a + t * .6, Math.cos(t * 1.4 + q.a) * .8); if (on && y < 1.4) d.position.y = 30; d.updateMatrix(); lf.setMatrixAt(i, d.matrix); }); lf.instanceMatrix.needsUpdate = true; });
  // tán lá trên cao chỉ để lọc nắng, không vẽ ra
  const sd = [], dir = k.sunDir; for (let i = 0; i < 90; i++) { const a = r() * 2 * PI, q = 5.9 + r() * 5.5, h = 9 + r() * 2; sd.push({ p: [Math.cos(a) * q + dir[0] / dir[1] * h, h, Math.sin(a) * q + dir[2] / dir[1] * h], r: [0, r() * 6, 0], s: .8 + r() * .9 }); }
  const sh = inst(clump(12, 1, .26, 21), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), sd); sh.receiveShadow = false; g.add(sh);
}

/* ========== 3. Thác nước ========== */
function thac(k) {
  const g = k.g, r = rnd(4), rm = rockMat({ a: '#6d736f', b: '#3c4543', c: '#99a09a', moss: .50, m1: '#3f6032', m2: '#7fa148', wet: -1.1, wetH: 1.1 }), keep = o => { o.userData.keep = true; g.add(o); return o; };
  const w1 = keep(M(k.rocks.w, rm, [-.4, -1.9, -11.6], [0, 0, 0], [3.3, 1.95, 2.9])), w2 = keep(M(k.rocks.w, rm, [-12.8, -1.9, -7.6], [0, .95, 0], [2.7, 1.75, 2.6])), w3 = keep(M(k.rocks.w, rm, [12.8, -1.9, -7.8], [0, -.95, 0], [-2.7, 1.85, 2.6]));
  keep(M(k.rocks.s, rockMat({ a: '#7c817a', b: '#4a524e', c: '#a8ada2', moss: .985, amt: .8, m1: '#4b6a34', m2: '#88a653', wet: -1.25, wetH: .7 }), [0, B, .2], [0, .4, 0], [5.9, 2.2, 5.9]));
  const st = [[-9.2, -4.6, 1.5, 'd'], [8.8, -5.4, 1.7, 'e'], [9.8, 1.6, 1.2, 'd'], [-10.2, 1.8, 1.3, 'e'], [4.6, -9.3, 1.3, 'd'], [-5.6, -8.8, 1.1, 'e'], [-8.0, 5.6, .8, 'd']]; const rk = st.map(([x, z, s, id], i) => keep(M(k.rocks[id], rm, [x, -1.45, z], [0, i * 1.3, 0], s)));
  const gr = []; for (const o of [w1, w2, w3]) green(o, 90, .30, 1, gr, r, LEAF_C, 0); for (const o of rk) green(o, 9, .7, .5, gr, r, LEAF_C, -1); g.add(inst(clump(15, .62, .13, 6, .1, '#25431f', '#7fa644', .5), leafM(), gr));
  const fr = []; for (const o of [w1, w2, w3, ...rk]) green(o, 7, .5, .9, fr, r, LEAF_C, -1); g.add(inst(fern(8), leafM(), fr));
  water(k, { y: -1.45, deep: '#0f4a4c', shal: '#4fa79a', rocks: [[0, .2, 6.6], [-1.15, -8.6, 1.7], ...st.map(([x, z, s]) => [x, z, s * .82])], wave: .8, amp: .30, flow: [0, .5] });
  // dòng thác: dải nước cong đổ xuống
  const T = { value: 0 }, fall = (x, z, w, top, dz) => { const nu = 18, nv = 40, P = [], uv = [], I = []; for (let j = 0; j <= nv; j++) { const v = j / nv, s = Math.max(0, v - .10) / .90; for (let i = 0; i <= nu; i++) { const u = i / nu - .5, ww = w * (.72 + .28 * s); P.push(x + u * ww, top - (top + 1.5) * s ** 1.55 + (v < .1 ? 0 : 0), z + dz * (v < .1 ? v / .1 * .35 : .35 + .65 * s ** .5) - Math.abs(u) * .5); uv.push(u + .5, v); } } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; I.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } const q = geo(P, I); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return q; };
  const fm = patch(new THREE.MeshStandardMaterial({ color: '#eaf6f6', roughness: .35, transparent: true, side: THREE.DoubleSide, depthWrite: false }), { key: 'fall', noAo: true, u: { uT: T }, vPars: 'attribute vec2 uv2x;varying vec2 vQ;', vert: 'vQ = uv2x;', pars: 'varying vec2 vQ;', color: `float s = vQ.y * vQ.y * 5. - uT * 2.6; float a = vn3(vec3(vQ.x * 17., s * 1.1, 1.)), b = vn3(vec3(vQ.x * 46., s * 2.2, 5.)), c = vn3(vec3(vQ.x * 7., s * .6, 9.)); float e = smoothstep(0., .13, vQ.x + (b - .5) * .12) * smoothstep(1., .87, vQ.x + (a - .5) * .12); float st = a * .5 + b * .32 + c * .3; diffuseColor.rgb = mix(vec3(.30, .56, .58), vec3(.96, 1., 1.), smoothstep(.36, .66, st + vQ.y * .10)); diffuseColor.a = e * (.55 + .45 * smoothstep(.30, .55, st));`, light: 'outgoingLight += diffuseColor.rgb * .16;' });
  for (const [x, z, w, top, dz] of [[-1.22, -11.1, 3.3, 2.55, 2.4], [-1.0, -11.2, 2.3, 2.62, 2.5], [5.9, -10.7, .95, 2.75, 1.5]]) { const q = fall(x, z, w, top, dz); q.setAttribute('uv2x', q.attributes.uv); const o = M(q, fm, undefined, undefined, 1, false); o.renderOrder = 3; g.add(o); } k.up(t => { T.value = t; });
  mist(k, [[-1.2, -.9, -8.2, 3.6, .60], [-2.9, -.9, -7.8, 2.6, .42], [.6, -.9, -7.8, 2.6, .42], [-1.2, .1, -8.7, 3.2, .26], [5.9, -.9, -9.0, 1.9, .45], [-7.5, -.8, -6.4, 3.4, .16], [8, -.7, -6.6, 3.2, .14]], '#f2fbfb', .3);
}

/* ========== 4. Vách núi ========== */
function vach(k) {
  const g = k.g, r = rnd(8), FOG = '#dfe8ee', keep = o => { o.userData.keep = true; g.add(o); return o; };
  const rm = rockMat({ a: '#a39c8c', b: '#6d6a63', c: '#cdc4ae', moss: .56, m1: '#4e6638', m2: '#869a4e', f: .42, fog: FOG, y0: -7.4, y1: -3.4 });
  keep(M(k.rocks.s, rockMat({ a: '#a8a08f', b: '#77736a', c: '#cfc7b3', moss: .985, amt: .85, m1: '#5a7038', m2: '#93a555', f: .5, fog: FOG, y0: -7.6, y1: -3.6 }), [0, B, .2], [0, .4, 0], [6.1, 6.4, 6.1]));
  const pk = [['a', -10.2, -10.2, 3.1, .4], ['c', -4.9, -14.8, 3.2, 1.7], ['b', 3.4, -13.2, 3.4, 2.9], ['a', 9.8, -11.4, 3.2, 4.2], ['c', 14.6, -15, 3.3, .8], ['b', -15.8, -15, 3.9, 3.5], ['c', -13.2, -1.6, 2.6, 2.4], ['b', 13.4, -.6, 3.0, 5.2], ['a', -.6, -22.5, 3.7, 1.2], ['b', -9, -24, 4.4, 5], ['c', 8.6, -23.5, 3.6, 2.2], ['a', 17, -24, 4.2, 3], ['c', -18.5, -25, 4.2, 1]].map(([id, x, z, s, ry]) => keep(M(k.rocks[id], rm, [x, -8.4, z], [0, ry, 0], [s, s * 1.12, s])));
  const gr = []; pk.forEach((o, i) => green(o, i < 8 ? 70 : 40, .42, .62 + (i > 7) * .3, gr, r, LEAF_C, -4.6)); g.add(inst(clump(14, .55, .12, 6, .2, '#2c4726', '#7c9a48', .2), leafM(), gr));
  // thông bám vách
  const wood = [], tu = [], place = (seed, x, y, z, s, ry, lean = 1) => { const q = pine(seed, 2.1, lean), o = M(q.g, std('#5b4030', { roughness: 1 }), [x, y, z], [0, ry, 0], s); g.add(o); const c = Math.cos(ry), n = Math.sin(ry); q.tufts.forEach(t => tu.push({ p: [x + (t[0] * c + t[2] * n) * s, y + t[1] * s, z + (-t[0] * n + t[2] * c) * s], r: [0, r() * 6, 0], s: t[3] * s * 1.15, c: ['#ffffff', '#d5e6c4', '#b9d3b4'][Math.floor(r() * 3)] })); };
  place(3, -6.15, B - .05, -4.9, 1.35, 2.7); place(12, 6.35, B - .05, -4.2, 1.05, .3, 1.1); place(5, -10.4, -.55, -9.9, .95, 3.4); place(7, 9.9, -.35, -11.2, .95, .2); place(9, 3.0, -2.6, -12.9, 1.05, 1.2); g.add(inst(NEEDLE(), leafM(), tu));
  // biển mây
  const T = { value: 0 }, cm = (y, a, f, o) => { const m = patch(new THREE.MeshBasicMaterial({ transparent: a < 1, depthWrite: a >= 1, fog: true }), { key: 'cloud' + (a < 1), noAo: true, u: { uT: T, uC: col('#ffffff'), uE: col('#aebfd0'), uK: { value: new Vector2(f, o) } }, color: `vec2 q = vW.xz * uK.x + vec2(uT * .035, uT * .012) + uK.y; float n = fbm3(vec3(q, uT * .03 + uK.y)), m2 = fbm3(vec3(q * 2.3 + 4., uT * .05)); float d = n * .7 + m2 * .3; diffuseColor.rgb = mix(uE, uC, smoothstep(.32, .60, d)); ${a < 1 ? `diffuseColor.a = smoothstep(.44, .68, d) * ${a.toFixed(2)};` : ''}` }); const o2 = M(new THREE.PlaneGeometry(150, 150).rotateX(-PI / 2), m, [0, y, -24], undefined, 1, false); o2.receiveShadow = false; o2.renderOrder = a < 1 ? 4 : 0; g.add(o2); };
  cm(-6.6, 1, .16, 0); cm(-5.5, .85, .13, 3); cm(-4.5, .62, .10, 8); k.up(t => { T.value = t; });
  mist(k, [[-11, -2.6, -7, 9, .42], [9, -2.8, -6.8, 9, .40], [0, -2.4, -13, 12, .40], [-6, -1.4, -21, 14, .45], [10, -1.2, -22, 14, .45]], '#ffffff', .12);
  // đàn chim
  const bird = geo([0, 0, .10, .45, .10, -.05, .9, 0, -.16, .4, .08, -.16, -.45, .10, -.05, -.9, 0, -.16, -.4, .08, -.16, 0, 0, -.18], [0, 1, 3, 1, 2, 3, 0, 3, 7, 0, 6, 4, 4, 6, 5, 0, 7, 6]), bs = inst(bird, std('#2d3338', { side: THREE.DoubleSide }), Array.from({ length: 7 }, () => ({ p: [0, 0, 0] })), false), d = new THREE.Object3D(); g.add(bs);
  k.up(t => { for (let i = 0; i < 7; i++) { const q = t * .10 + i * .05, a = q % (2 * PI); d.position.set(Math.cos(a) * 11 + (i % 3) * .9, 2.2 + Math.sin(t * .5 + i) * .3 + (i % 2) * .5, -14 + Math.sin(a) * 5 + (i % 4) * .7); d.rotation.set(0, -a, Math.sin(t * 5 + i) * .12); d.scale.set(.62, .62 * (1 + 2.2 * Math.sin(t * 6 + i * 1.7)), .62); d.updateMatrix(); bs.setMatrixAt(i, d.matrix); } bs.instanceMatrix.needsUpdate = true; });
}

/* ========== 5. Vịnh đá vôi ========== */
function vinh(k) {
  const g = k.g, r = rnd(6), keep = o => { o.userData.keep = true; g.add(o); return o; }, W = -1.25;
  const rm = rockMat({ a: '#a49f90', b: '#6b6c66', c: '#cfc8b4', moss: .40, m1: '#3f5f33', m2: '#7f9c49', f: .45, wet: W + .05, wetH: .5 }), I = [['a', -9.8, -11.2, 1.75, .4], ['b', -15.4, -14.5, 2.7, 3.5], ['c', 2.2, -17.2, 1.9, 1.7], ['b', 13.6, -11.5, 2.2, 2.9], ['a', 12.6, -20, 2.7, 4.2], ['c', -5.0, -20.5, 2.5, .8], ['c', -13.4, -1.6, 1.3, 2.4], ['b', 4, -28, 3.8, 1.1], ['a', -14, -27, 3.6, 2], ['c', 20, -29, 3.6, 3], ['a', -3, -35, 4, .2]];
  const pk = I.map(([id, x, z, s, ry]) => keep(M(k.rocks[id], rm, [x, W - .5, z], [0, ry, 0], [s, s * .92, s]))), gr = []; pk.forEach((o, i) => green(o, i < 7 ? 80 : 44, .34, .58 + (i > 6) * .42, gr, r, LEAF_C, W + .7)); g.add(inst(clump(14, .58, .13, 6, .15, '#27451f', '#7d9d45', .25), leafM(), gr));
  water(k, { y: W, deep: '#0c5f5a', shal: '#3fae98', rocks: I.slice(0, 7).map(([id, x, z, s]) => [x, z, s * .62]), wave: .42, amp: .20, flow: [.10, .16], foamy: .55 });
  // bè tre
  const N = 21, seg = []; for (let i = 0; i < N; i++) for (let j = 0; j < 7; j++) seg.push({ p: [(i - (N - 1) / 2) * .62, B - .31, -6.3 + j * 1.95 + .9 + (i % 2) * .22], r: [0, 0, r() * .2], s: [1, 1, 1], c: ['#ffffff', '#f3e6c0', '#e5d3a0', '#d9cf9e'][Math.floor(r() * 4)] });
  const bam = new THREE.LatheGeometry([[0, -.97], [.27, -.97], [.315, -.94], [.32, -.90], [.292, -.85], [.288, 0], [.292, .85], [.32, .90], [.315, .94], [.27, .97], [0, .97]].map(a => new Vector2(...a)), 14).rotateX(PI / 2);
  g.add(inst(bam, patch(std('#cfae62', { roughness: .46 }), { key: 'bam', noAo: true, color: 'diffuseColor.rgb *= .80 + .32 * vn3(vec3(vO.xy * 30., vW.z * 1.4)); diffuseColor.rgb *= mix(.55, 1., smoothstep(.97, .84, abs(vO.z)));' }), seg));
  for (const z of [-5.6, 5.9]) { g.add(M(new THREE.CylinderGeometry(.20, .20, 13.2, 12).rotateZ(PI / 2), std('#a98545', { roughness: .6 }), [0, B + .12, z])); g.add(inst(new THREE.TorusGeometry(.30, .055, 6, 14), std('#6d5231', { roughness: 1 }), Array.from({ length: 11 }, (_, i) => ({ p: [(i - 5) * 1.24, B - .06, z], r: [0, PI / 2 + (i % 2 ? .4 : -.4), 0], s: [1, 1.25, 1] })))); }
  // thuyền buồm cánh dơi
  const boat = new THREE.Group(), HP = [], HI = [], n = 16, m = 7; for (let i = 0; i <= n; i++) { const t = i / n, w = .62 * Math.sin(PI * (.10 + .82 * t)) ** .7, sh = .30 + 1.15 * (t - .45) ** 2 * (t > .45 ? 1.5 : 1.1), x = (t - .5) * 4.6; for (let j = 0; j <= m; j++) { const a = -PI / 2 + PI * j / m; HP.push(x * (1 - .10 * Math.cos(a)), sh - (sh + .22) * Math.cos(a) ** .8, Math.sin(a) * w); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; HI.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
  boat.add(M(geo(HP, HI), std('#5a3218', { side: THREE.DoubleSide, roughness: .7 })), M(new THREE.BoxGeometry(3.4, .06, .95), std('#8c5a2c'), [0, .22, 0]), M(new THREE.BoxGeometry(1.0, .42, .72), std('#6d3f1e'), [-1.35, .48, 0]));
  const sail = (h, w, c) => { const P = [], I2 = [], C = [], A = lin(c), Z = lin('#5e2412'), u = 7, v = 24; for (let j = 0; j <= v; j++) for (let i = 0; i <= u; i++) { const y = j / v, x = i / u, f = (y * 6) % 1, sc = Math.sin(PI * f) * .05, W2 = w * (.72 + .42 * Math.sin(PI * (y * .72 + .16))) * (1 - .55 * Math.max(0, y - .72) / .28); P.push((x - .22) * W2 + (x > .5 ? -sc * 1.6 : 0) + y * .12, y * h + x * h * .10 * (1 - y * .3), Math.sin(PI * x) * .16 + sc * .6); C.push(...mixc(A, Z, f < .10 || f > .94 ? .85 : .12 * x)); } for (let j = 0; j < v; j++) for (let i = 0; i < u; i++) { const a = j * (u + 1) + i; I2.push(a, a + 1, a + u + 1, a + 1, a + u + 2, a + u + 1); } return geo(P, I2, null, C); };
  const sm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9, emissive: '#7a2d12', emissiveIntensity: .18 }); for (const [x, h, w] of [[1.25, 1.75, 1.05], [.05, 2.55, 1.5], [-1.25, 1.45, .9]]) boat.add(M(sail(h, w, '#b4512a'), sm, [x, .45, 0], [0, .30, 0]), M(new THREE.CylinderGeometry(.03, .045, h + .7, 6), std('#4a2c18'), [x, .3 + h / 2, 0]));
  boat.position.set(7.0, W + .12, -10.6); boat.rotation.y = -.35; boat.scale.setScalar(.92); g.add(boat); const b2 = boat.clone(); b2.position.set(-3.0, W + .1, -14.6); b2.rotation.y = 2.7; b2.scale.setScalar(.72); g.add(b2);
  k.up(t => { boat.position.x = 7.0 + Math.sin(t * .05) * 1.2; boat.rotation.x = Math.sin(t * .9) * .03; boat.position.y = W + .12 + Math.sin(t * .8) * .035; b2.rotation.x = Math.sin(t * .8 + 1) * .03; });
  mist(k, [[-12, -.2, -22, 12, .26], [8, 0, -25, 14, .30], [0, .3, -33, 22, .42]], '#fff0d2', .08);
}

/* ========== 6. Đêm hoa đăng ========== */
function dem(k) {
  const g = k.g, r = rnd(15), W = -1.15;
  water(k, { y: W, deep: '#0a1230', shal: '#1a2f5a', rocks: [], wave: .55, amp: .22, flow: [.12, .05], rough: .20, foamy: 0 });
  // sàn gỗ
  const pm = plankMat({ a: '#8a5a36', b: '#5a3620', c: '#2f1b10', freq: 6, rough: .62, scale: .55, axis: 'zxy' }), L = []; for (let i = 0; i < 12; i++) L.push({ p: [(r() - .5) * .25, B - .10, -6.1 + i * 1.12], r: [0, (r() - .5) * .008, 0], s: [13.6, .2, 1.06] }); g.add(inst(new THREE.BoxGeometry(1, 1, 1), patchBox(pm), L));
  for (const x of [-5.6, 5.6]) g.add(M(new THREE.BoxGeometry(.5, .5, 13.6), std('#3a2417'), [x, B - .42, .1])); for (const [x, z] of [[-6.4, -6.1], [6.4, -6.1], [-6.4, 6.1], [6.4, 6.1]]) g.add(M(new THREE.CylinderGeometry(.24, .28, 3, 12), std('#3a2417'), [x, -1.2, z]));
  // hoa đăng cánh sen
  const P = [], I = [], C = [], A = [1.0, .80, .40], Z = [.95, .20, .30]; for (const [n, r0, len, up, w, o] of [[8, .07, .40, .20, .15, 0], [8, .05, .36, .52, .13, .39]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + o, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (let j = 0; j <= 5; j++) { const t = j / 5, ww = w * Math.sin(PI * (.16 + .84 * t)) ** .8, x = r0 + len * t * Math.cos(up * 1.9 * t), y = .04 + len * Math.sin(up * 1.9 * t) * t; for (const q of [-1, 0, 1]) { P.push(x * c - q * ww * s, y + Math.abs(q) * .03, x * s + q * ww * c); const e = 1.7 - 1.25 * t; C.push(...mixc(A, Z, Math.min(1, t * 1.15)).map(v => v * e)); } } for (let j = 0; j < 5; j++) for (const q of [0, 1]) { const u = b + j * 3 + q; I.push(u, u + 1, u + 3, u + 1, u + 4, u + 3); } }
  const F = []; for (let i = 0; F.length < 58 && i < 1500; i++) { const x = (r() - .5) * 46, z = -24 + r() * 31; if (Math.abs(x) < 7.9 && z > -7.6 && z < 8) continue; if (F.some(f => Math.hypot(f.x - x, f.z - z) < 1.7)) continue; F.push({ x, z, a: r() * 6, s: 1.0 + r() * .7, c: ['#ffffff', '#ffd9a0', '#ffc6d8', '#ffe7c8'][Math.floor(r() * 4)] }); }
  const lo = inst(geo(P, I, null, C), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), F.map(f => ({ p: [f.x, W + .02, f.z], s: f.s, c: f.c })), false); lo.receiveShadow = false; g.add(lo);
  const gt = glowTex(), gm = (o, c) => new THREE.MeshBasicMaterial({ map: gt, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), hal = inst(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2), gm(.95, '#ff8a35'), F.map(f => ({ p: [f.x, W + .015, f.z], s: f.s * .8 })), false), ref = inst(new THREE.PlaneGeometry(.75, 4.2).rotateX(-PI / 2), gm(.80, '#ffb060'), F.map(f => ({ p: [f.x, W + .016, f.z + 1.5], s: f.s * .8 })), false); hal.renderOrder = 2; ref.renderOrder = 2; g.add(hal, ref);
  // đèn lụa treo trên cọc
  const lan = new THREE.LatheGeometry([[.16, -.62], [.20, -.60], [.20, -.55], [.42, -.42], [.60, -.18], [.64, .05], [.56, .28], [.36, .48], [.20, .56], [.20, .62], [.16, .64]].map(a => new Vector2(...a)), 40), spr = [], bam = std('#4a2d1a'), D = new THREE.Object3D();
  const lm = c => patch(new THREE.MeshBasicMaterial({ color: c }), { key: 'lan', noAo: true, color: 'float an = atan(vO.z, vO.x) * 12. / 6.2832; float rib = smoothstep(.42, .5, abs(fract(an) - .5)); float cap = step(.54, abs(vO.y - .01)); diffuseColor.rgb *= (.98 - .75 * abs(vO.y) - .34 * rib); diffuseColor.rgb = mix(diffuseColor.rgb + vec3(.20, .085, .01) * exp(-(vO.y + .12) * (vO.y + .12) * 14.), vec3(.05, .02, .01), cap);' });
  const hung = [[-7.0, 2.7, -6.6, '#ff3b1f', 1.05], [-8.6, 2.1, -5.2, '#ffb02a', .85], [-5.6, 3.2, -8.2, '#ff7a2a', .8], [7.0, 2.7, -6.6, '#ffa51f', 1.05], [8.7, 2.2, -5.3, '#e8355a', .85], [5.7, 3.2, -8.3, '#ff4a22', .8]].map(([x, y, z, c, s]) => { const o = M(lan, lm(c), [x, y, z], undefined, s, false); o.receiveShadow = false; g.add(o); const tl = M(new THREE.CylinderGeometry(.035, .06, .55, 6), std(c, { emissive: c, emissiveIntensity: .4 }), [x, y - .92 * s, z], undefined, 1, false); g.add(tl); const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); q.position.set(x, y, z); q.scale.setScalar(4.6 * s); g.add(q); return [o, tl, q, x, z]; });
  for (const s of [-1, 1]) g.add(M(tube([[s * 6.6, -2, -6.9], [s * 6.7, 1.6, -7.0], [s * 7.2, 3.6, -6.4], [s * 8.8, 3.35, -5.1]], [.10, .08, .06, .035], 7), bam), M(tube([[s * 7.0, 3.3, -6.7], [s * 6.2, 4.3, -7.6], [s * 5.5, 4.05, -8.4]], [.05, .045, .03], 6), bam));
  for (const [x, y, z, i, c] of [[-6.6, 2.3, -5.4, 34, '#ff8a3c'], [6.6, 2.3, -5.4, 34, '#ffa040'], [0, 3.4, 8.2, 26, '#ffb872']]) { const l = new THREE.PointLight(c, i, 26, 1.7); l.position.set(x, y, z); g.add(l); }
  k.up(t => {
    F.forEach((f, i) => { let x = f.x + (t * .10) % 46; if (x > 23) x -= 46; const hide = Math.abs(x) < 7.9 && f.z > -7.6 && f.z < 8 ? 0 : 1, z = f.z + Math.sin(t * .3 + f.a) * .25, fl = .92 + .08 * Math.sin(t * 7 + f.a * 9), e = hide * Math.min(1, (23 - Math.abs(x)) * .6); D.position.set(x, W + .03 + Math.sin(t * 1.1 + f.a) * .03, z); D.rotation.set(Math.sin(t * .9 + f.a) * .05, f.a + t * .08, 0); D.scale.setScalar(Math.max(.001, f.s * e)); D.updateMatrix(); lo.setMatrixAt(i, D.matrix); D.rotation.set(0, 0, 0); D.position.y = W + .015; D.scale.setScalar(Math.max(.001, f.s * .8 * fl * e)); D.updateMatrix(); hal.setMatrixAt(i, D.matrix); D.position.set(x + Math.sin(t * 1.3 + f.a) * .05, W + .016, z + 1.5 * f.s); D.updateMatrix(); ref.setMatrixAt(i, D.matrix); });
    lo.instanceMatrix.needsUpdate = hal.instanceMatrix.needsUpdate = ref.instanceMatrix.needsUpdate = true;
    hung.forEach(([o, tl, q, x, z], i) => { const s = Math.sin(t * .8 + i) * .05; o.rotation.z = s; tl.position.x = x + s * .9; q.material.opacity = .30 + .06 * Math.sin(t * 3 + i * 2); });
  });
}
const patchBox = m => m;

const BD = { uS1: '#f2f5f8', uS2: '#d9e1e9', uCr: '#93a5b8', uAu: '#dfe8f2', uSel: '#2fbf6b' };
const win = [0, 1].flatMap(i => [0, 1, 2].map(j => ({ p: [-15 + i * 3.2, 6.5 + j * 3.6, -13 - i * 2.2], w: 3.1, h: 3.2, c: '#fff6e4', i: 26 })));
const [HOITHI, ...CON_LAI] = CHAUAU;   // sân hội thi nhiều vải sọc, xếp cuối danh sách
export const MAPS = [
  BANGO, ...CON_LAI,
  { id: 'codien', name: 'Cổ điển', desc: 'Bàn cạnh cửa sổ, nắng ban ngày', en: 'Classic', enDesc: 'A table by the window in daylight', moving: false, room: .84, pitch: .84, build: codien, ground: '#8fbfb4', ink: '#0d2b28', exp: 1, lum: .85, arrow: 0,
    sun: { c: '#fff1da', i: 2.7, p: [-8, 14, -6] }, hemi: ['#eaf6f3', '#6d9a91', .55], fog: ['#8fc0b6'], sky: { top: '#e2edeb', mid: '#b4cec8', bot: '#4f7f77', i: .72, panels: [...win, { p: [16, 9, 7], w: 12, h: 6, c: '#cfe6ea', i: 1.6 }] },
    board: { ...BD, uD0: '#3c0f0b', uD1: '#7a2415', uD2: '#a4502a', uF0: '#1b110f', uF1: '#35180f', uSide: '#7d1c12' } },
  { id: 'rung', name: 'Khu rừng', desc: 'Trên gốc cây lớn giữa rừng, lá rơi', en: 'Forest', enDesc: 'On a great stump, leaves falling', moving: true, room: .76, pitch: .74, build: k => rung({ ...k, sunDir: [-7, 14, -6] }), ground: '#5c7048', ink: '#ffffff', exp: 1.05, lum: .8,
    sun: { c: '#ffe7b6', i: 3.6, p: [-7, 14, -6], r: 2.2 }, hemi: ['#d3e2b2', '#3f3c20', .62], fog: ['#8aa06c', 5, 34], sky: { top: '#a9c184', mid: '#6b8650', bot: '#2c2c18', i: .62, panels: [{ p: [-9, 18, -9], w: 7, h: 7, c: '#fff4d2', i: 12 }, { p: [11, 17, 3], w: 4, h: 5, c: '#f4ffd8', i: 6 }, { p: [3, 16, -14], w: 3, h: 5, c: '#fbffe0', i: 6 }] },
    board: { ...BD, uD0: '#17291a', uD1: '#355a3a', uD2: '#658a4c', uF0: '#19140d', uF1: '#33281a', uSide: '#2d4a28' } },
  { id: 'thac', name: 'Thác nước', desc: 'Phiến đá giữa hồ, thác đổ phía sau', en: 'Waterfall', enDesc: 'A stone slab in the lake below the falls', moving: true, room: .74, pitch: .68, build: thac, ground: '#5f9494', ink: '#ffffff', exp: 1.02, lum: .8, warm: true,
    sun: { c: '#fff8ea', i: 3.1, p: [-8, 14, 4] }, hemi: ['#dcf0f4', '#3f6258', .7], fog: ['#b9d6d8', 7, 40], sky: { top: '#d6ebf1', mid: '#a9cdd1', bot: '#2f5c58', i: .78, panels: [{ p: [-15, 15, 7], w: 9, h: 8, c: '#ffffff', i: 9 }, { p: [10, 16, -12], w: 8, h: 6, c: '#eafcff', i: 4 }] },
    board: { ...BD, uD0: '#0d2c35', uD1: '#1f5a66', uD2: '#5298a0', uF0: '#0f1a1d', uF1: '#1d3237', uSide: '#164650' } },
  { id: 'vach', name: 'Vách núi', desc: 'Mỏm đá trên biển mây, thông bám vách', en: 'Cliffs', enDesc: 'A ledge above a sea of clouds', moving: true, room: .74, pitch: .68, build: vach, ground: '#9fb6c8', ink: '#12222e', exp: .98, lum: .85,
    sun: { c: '#ffe3ba', i: 3.4, p: [10, 12.5, -5] }, hemi: ['#dcebf8', '#a9bac8', .75], fog: ['#d3e0ea', 8, 52], sky: { top: '#86b0d8', mid: '#dce7ee', bot: '#c6d4de', i: .78, panels: [{ p: [17, 15, -9], w: 6, h: 6, c: '#fff0d2', i: 18 }] },
    board: { ...BD, uD0: '#2c343b', uD1: '#56636d', uD2: '#8a98a1', uF0: '#1a1d20', uF1: '#30363b', uSide: '#414b53' } },
  { id: 'vinh', name: 'Vịnh đá vôi', desc: 'Bè tre trên nước xanh, thuyền buồm', en: 'Limestone Bay', enDesc: 'A bamboo raft on green water', moving: true, room: .74, pitch: .66, build: vinh, ground: '#5aa596', ink: '#0b2d2a', exp: 1, lum: .85, warm: true,
    sun: { c: '#ffd8a0', i: 3.6, p: [-11, 11, -3] }, hemi: ['#e0f0ea', '#4a8a80', .65], fog: ['#dfe7d6', 10, 62], sky: { top: '#a5d0d8', mid: '#f0dfbd', bot: '#2f7f76', i: .80, panels: [{ p: [-18, 13, -6], w: 7, h: 6, c: '#ffe3b0', i: 15 }] },
    board: { ...BD, uD0: '#131f40', uD1: '#2a447e', uD2: '#5f81b6', uF0: '#14161f', uF1: '#262b3d', uSide: '#1f3565' } },
  { id: 'dem', name: 'Đêm hoa đăng', desc: 'Sàn gỗ trên sông đêm, đèn hoa sen trôi', en: 'Lantern Night', enDesc: 'A river deck among floating lanterns', moving: true, room: .74, pitch: .69, build: dem, ground: '#141d42', ink: '#ffffff', exp: 1.25, lum: .55,
    sun: { c: '#a9c0ff', i: 1.5, p: [7, 14, -6] }, hemi: ['#3a4880', '#4a2618', .9], fog: ['#0f1736', 6, 42], sky: { top: '#141c44', mid: '#26305f', bot: '#1c1220', i: 1, panels: [{ p: [-11, 6, -11], w: 3.4, h: 4, c: '#ff9a4a', i: 9 }, { p: [11, 6, -11], w: 3.4, h: 4, c: '#ffb050', i: 9 }, { p: [0, 7, 14], w: 6, h: 3, c: '#ffc283', i: 7 }, { p: [8, 18, -8], w: 3, h: 3, c: '#cfdcff', i: 3 }] },
    board: { ...BD, uD0: '#2c0f20', uD1: '#64264a', uD2: '#a04c70', uF0: '#170c14', uF1: '#331a2b', uSide: '#6b1f3f' } },
  HOITHI
];
