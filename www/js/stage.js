// Sân khấu 3D: bàn sơn mài, quân cờ, máy quay, ánh sáng. Phần luật chơi nằm ở board.js và app.js.
import { THREE, patch, col, woodMat, mauGo, fxDepth, decode, envMap } from './gl.js';
import { PIECES, CHUNKS, ROCKS, ICONS } from './assets.js';
import { MAPS } from './maps.js';
import { makeFx, sfx } from './fx.js';
import { taoLuatLa } from './luatla.js';

const F = 'abcdefgh', TYPES = 'prnbqk', HALF = 4.65, V3 = THREE.Vector3;
export const xz = s => [F.indexOf(s[0]) - 3.5, 4.5 - s[1]];
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)');

export async function createStage(canvas, onProgress) {
  /* ---------- Tải khối hình và mặt nạ bàn ---------- */
  const files = ['pieces.json', 'chunks.json', 'rocks.json', 'board.webp'], size = [1317602, 576226, 641826, 653386], got = [0, 0, 0, 0], total = size.reduce((a, b) => a + b);
  const raw = await Promise.all(files.map(async (f, i) => {
    const r = await fetch(new URL('../assets/' + f, import.meta.url)); if (!r.ok) throw Error(f);
    if (!r.body?.getReader) return r.blob();
    const rd = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[i] += value.length; onProgress?.(Math.min(1, got.reduce((a, b) => a + b) / total)); }
    return new Blob(parts);
  }));
  // Ba file khối hình là chuỗi base64 trong JSON để link công khai nào cũng tải được
  const [bp, bc, br] = await Promise.all(raw.slice(0, 3).map(async b => { const t = atob(JSON.parse(await b.text())), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; }));
  const geo = decode(bp, PIECES, 1.6), chunks = decode(bc, CHUNKS, 1.6), rocks = decode(br, ROCKS, 4);
  const img = await new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = URL.createObjectURL(new Blob([raw[3]], { type: 'image/webp' })); });

  /* ---------- Bộ dựng hình ---------- */
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .5, 190), root = new THREE.Group(), play = new THREE.Group();
  scene.add(root); root.add(play);                       // root xoay khi lật bàn; play chứa quân (lật gương để làm bóng phản chiếu)
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#888', .4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 2.6; sun.shadow.bias = -.0006; sun.shadow.normalBias = .012;
  const vungBong = ({ r = 10.5, far = 46, px = 2048 } = {}) => {   // vùng đổ bóng: bàn nào có vật xa thì mở rộng và tăng điểm ảnh
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far }); sun.shadow.camera.updateProjectionMatrix();
    if (sun.shadow.mapSize.x !== px) { sun.shadow.mapSize.set(px, px); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  };
  vungBong();
  scene.add(sun, sun.target, hemi);

  /* ---------- Bàn cờ ---------- */
  const mask = new THREE.Texture(img); mask.flipY = false; mask.anisotropy = R.capabilities.getMaxAnisotropy(); mask.generateMipmaps = true; mask.minFilter = THREE.LinearMipmapLinearFilter; mask.needsUpdate = true;
  const marks = new Uint8Array(256), mt = new THREE.DataTexture(marks, 8, 8); mt.magFilter = mt.minFilter = THREE.NearestFilter; mt.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 0 });
  const U = { uMask: { value: mask }, uMarks: { value: mt }, uRefl: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uRef: { value: 1 }, uBui: { value: 1 }, uGo: { value: 0 },   // khung sơn mài có bụi vàng, hay khung gỗ có vân
   
    uS1: col('#ebe3d0'), uS2: col('#cfc4aa'), uCr: col('#7a5642'), uD0: col('#3c0f0b'), uD1: col('#7a2415'), uD2: col('#a4502a'), uF0: col('#1b110f'), uF1: col('#35180f'), uAu: col('#e0a840'), uSide: col('#7d1c12'), uSel: col('#f2b632') };
  // Mép ô và vạch kẻ nằm trong shader nên khử răng cưa của card đồ họa không với tới. Vì vậy mỗi điểm ảnh tự tính mình bị từng ô phủ bao nhiêu:
  // vach() cho vạch kẻ, trong_() cho phần bên trong một đường biên, và gần giao điểm bốn ô thì trộn màu cả bốn ô theo đúng phần diện tích.
  const boardMat = patch(new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: 1, clearcoatRoughness: .07 }), {
    key: 'board', noAo: true, u: U, pars: /* glsl */`float gold = 0.; float topf = 0.;
      float vach(float d, float r, float w) { return clamp((d + r) / w + .5, 0., 1.) - clamp((d - r) / w + .5, 0., 1.); }
      float trong_(float d, float w) { return clamp(.5 - d / w, 0., 1.); }
      vec4 khung(vec2 P, vec3 t, vec2 w) {
        vec2 a = abs(P); float m = max(a.x, a.y), e = a.x > a.y ? w.x : w.y, g = max(trong_(m - 4.054, e), vach(m - 4.566, .013, e * 1.3)), bui = t.g * uBui * step(4.09, m) * step(m, 4.53);
        vec2 v = a.x > a.y ? P.yx : P.xy; float van = mix(t.r, vn3(vec3(v.x * .8, v.y * 24., 3.)) * .62 + mix(.5, vn3(vec3(v.x * 2.4, v.y * 62., 9.)), 1. - smoothstep(.007, .016, e)) * .38, uGo);
        vec3 q = mix(uF0, uF1, van) * (1. - .45 * uGo * vach(a.x - a.y, .005, w.x + w.y)); q = mix(q, uAu * mix(1., .55 + .6 * t.r, step(.9, t.g)), bui); return vec4(mix(q, uAu, g), max(g, bui));
      }
      vec4 oCo(vec2 id, vec2 P, vec3 t, vec2 w) {
        if (max(abs(id.x - 3.5), abs(id.y - 3.5)) > 4.) return khung(P, t, w);
        vec2 f = P + 3.5 - id, a = abs(f), h = a - .385; float dark = mod(id.x + id.y, 2.), g = 0., d = length(f), wd = length(f * w) / (d + 1e-4); vec3 q;
        if (dark < .5) q = mix(mix(uS2, uS1, smoothstep(.15, .95, t.r)), uCr, min(1., t.g * 1.25));
        else { q = t.r < .5 ? mix(uD0, uD1, t.r * 2.) : mix(uD1, uD2, t.r * 2. - 1.); g = t.g; q = mix(q, uAu, g); }
        // r: hai ô của nước vừa đi (sẫm lại, không lẫn với màu gợi ý); g: ô đang cầm (đậm) và ô sáng (nhạt); a: quân sắp bị ăn hoặc Vua bị chiếu
        vec4 k = textureLod(uMarks, (id + .5) / 8., 0.); float rim = 1. - trong_(length(max(h, 0.)) + min(max(h.x, h.y), 0.) - .045, h.x > h.y ? w.x : w.y);
        q *= 1. - k.r * (.20 + .30 * rim);
        float lit = step(.05, k.g), str = step(.8, k.g); q = mix(q, mix(uSel, vec3(1.), .35 * (1. - str)), lit * mix(.42, .66, str) * (dark < .5 || str > .5 ? 1. : 1.25)); q = mix(q, uSel, rim * lit);
        q = mix(q, vec3(.66, .030, .018), k.a * (.84 - .40 * d));
        if (k.b > .3) {
          float s = k.b < .7 ? d - .155 : abs(d - .435) - .040, i = trong_(s + .010, wd);
          q = mix(mix(q, vec3(.02, .05, .07), trong_(s - .014, wd) * .75), uSel, i); g = mix(g, .35, i);
        }
        return vec4(q, g);
      }`,
    color: /* glsl */`
      vec2 P = vO.xz, px = dFdx(P), py = dFdy(P), w = 1.15 * vec2(length(vec2(px.x, py.x)), length(vec2(px.y, py.y))) + 1e-5; topf = step(.5, vWN.y);
      vec3 q, t = texture2D(uMask, vec2(.5 - P.x / 9.3, .5 + P.y / 9.3)).rgb;
      if (topf > .5) {
        vec2 n = floor(P + 4.5), d = P + 4. - n, k = clamp(d / w + .5, 0., 1.);   // n: giao điểm bốn ô gần nhất
        vec4 c = mix(mix(oCo(n - 1., P, t, w), oCo(n - vec2(0., 1.), P, t, w), k.x), mix(oCo(n - vec2(1., 0.), P, t, w), oCo(n, P, t, w), k.x), k.y);
        float ranh = max(vach(d.x, .0065, w.x), vach(d.y, .0065, w.y)) * trong_(max(abs(P.x), abs(P.y)) - 3.99, max(w.x, w.y));   // không khắc rãnh ở mép ngoài cùng: viền bạc đã ôm sát ô
        q = mix(c.rgb, uF0, ranh * .5); gold = c.a * (1. - ranh);
      } else { q = uSide * (.82 + .3 * vn3(vO * 5.)); }
      diffuseColor.rgb = q;`,
    rough: 'roughnessFactor = mix(roughnessFactor, .34, gold);', ao: 'reflectedLight.indirectSpecular *= mix(.30, 1., gold); clearcoatSpecularIndirect *= .42;', metal: 'metalnessFactor = gold * .82;',
    light: /* glsl */`
      if (uRef > 0. && topf > .5) {
        vec2 s = gl_FragCoord.xy / uRes, o = 1.6 / uRes; vec4 r = textureLod(uRefl, s, 0.) * .4;
        r += (textureLod(uRefl, s + o, 0.) + textureLod(uRefl, s - o, 0.) + textureLod(uRefl, s + vec2(o.x, -o.y), 0.) + textureLod(uRefl, s + vec2(-o.x, o.y), 0.)) * .15;
        float k = clamp(.075 + 2.4 * pow(1. - saturate(dot(normal, geometryViewDir)), 5.), 0., .55) * uRef; outgoingLight = outgoingLight * (1. - r.a * k) + r.rgb * k;
      }`
  });
  const board = new THREE.Mesh(boardGeo(), boardMat); board.castShadow = board.receiveShadow = true; root.add(board);

  // Tọa độ: chữ vàng trên khung, luôn đọc xuôi theo phía người ngồi
  const glyph = [0, 1].map(b => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), P = [], T = [], I = [];
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 176px Fraunces, Georgia, serif';
    for (let i = 0; i < 16; i++) {
      const cx = i % 4, cy = i >> 2, s = i < 8 ? F[b ? 7 - i : i] : String(b ? 16 - i : i - 7), n = P.length / 3; x.fillText(s, cx * 256 + 128, cy * 256 + 136);
      const [px, pz] = i < 8 ? [i - 3.5, 4.335] : [-4.335, 3.5 - (i - 8)], h = .235;
      P.push(px - h, 0, pz + h, px + h, 0, pz + h, px + h, 0, pz - h, px - h, 0, pz - h);
      const u0 = cx / 4, u1 = u0 + .25, v0 = 1 - cy / 4, v1 = v0 - .25; T.push(u0, v1, u1, v1, u1, v0, u0, v0); I.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 16;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ alphaMap: t, color: '#ffffff', transparent: true, depthWrite: false, metalness: .1, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.y = .004; m.renderOrder = 1; m.receiveShadow = true; scene.add(m); return { m, c, x, t };
  });

  /* ---------- Quân ---------- */
  const wood = { w: woodMat('trang'), b: woodMat('den') }, depth = fxDepth(), CAP = 14, inst = {};
  for (const c of 'wb') for (const t of TYPES) {
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'ao']) g.setAttribute(k, geo[t].attributes[k]); g.setIndex(geo[t].index);
    g.setAttribute('aFx', new THREE.InstancedBufferAttribute(new Float32Array(CAP * 2), 2)); g.setAttribute('aCut', new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4));
    const m = inst[c + t] = new THREE.InstancedMesh(g, wood[c], CAP); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depth; play.add(m);
  }
  // Quân dẹt khắc hình, dùng khi nhìn thẳng từ trên xuống (kiểu quân cờ tướng)
  const discG = new THREE.LatheGeometry([[0, 0], [.39, 0], [.412, .02], [.415, .09], [.402, .135], [.372, .158], [.350, .160], [.342, .150], [.330, .150], [.322, .160], [0, .160]].map(a => new THREE.Vector2(...a)), 56);
  discG.setAttribute('ao', new THREE.Float32BufferAttribute(new Float32Array(discG.attributes.position.count).fill(1), 1));
  const discs = {}; for (const c of 'wb') {
    const g = discG.clone(); g.setAttribute('aFx', new THREE.InstancedBufferAttribute(new Float32Array(80), 2)); g.setAttribute('aCut', new THREE.InstancedBufferAttribute(new Float32Array(160), 4));
    const m = discs[c] = new THREE.InstancedMesh(g, wood[c], 40); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depth; play.add(m);
  }
  const atlas = document.createElement('canvas'); atlas.width = 1536; atlas.height = 512; let at = null;
  let anhNho = null;   // chân dung nhân vật, thay cho hình nét khi bộ quân nhân vật đang bật
  function veIcon(nv) {
    const x = atlas.getContext('2d'); x.clearRect(0, 0, 1536, 512); anhNho = nv ? nv.chanDung(R) : null;
    if (anhNho) {   // chân dung trong ô tròn, nền màu của phe cho nổi
      'wb'.split('').forEach((c, r) => TYPES.split('').forEach((t, i) => { const a = i * 256, b = r * 256; x.save(); x.beginPath(); x.arc(a + 128, b + 128, 122, 0, 7); x.fillStyle = c === 'w' ? '#b9d2e8' : '#5a3a36'; x.fill(); x.clip(); x.drawImage(anhNho[c + t], a - 14, b - 12, 284, 284); x.restore(); })); at.needsUpdate = true; return;
    }
    'wb'.split('').forEach((c, r) => TYPES.split('').forEach((t, i) => {
      x.save(); x.translate(i * 256 + 14, r * 256 + 10); x.scale(2.28, 2.28); x.lineJoin = x.lineCap = 'round'; const p = new Path2D(ICONS[t].d), l = new Path2D(ICONS[t].l);
      x.fillStyle = c === 'w' ? '#2a3a36' : '#ffffff'; x.fill(p); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3.4; x.stroke(l); x.restore();
    })); if (at) at.needsUpdate = true;
  }
  veIcon();
  at = new THREE.CanvasTexture(atlas); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 16;
  const iconG = new THREE.PlaneGeometry(.69, .69).rotateX(-Math.PI / 2); iconG.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(80), 2));
  const iconM = new THREE.MeshStandardMaterial({ map: at, transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2 });
  iconM.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (vMapUv + aCell) / vec2(6., 2.);'); };
  const icons = new THREE.InstancedMesh(iconG, iconM, 40); icons.count = 0; icons.frustumCulled = false; icons.receiveShadow = true; icons.renderOrder = 2; play.add(icons);

  let P = [], seedN = 0; const tia = new THREE.Raycaster(), be = new THREE.Mesh(iconG, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const face = c => (c === 'w' ? .28 : .28 + Math.PI);
  const newPiece = (t, c, sq) => { const [x, z] = xz(sq); return { t, c, sq, x, y: 0, z, q: new THREE.Quaternion(), sx: 1, sy: 1, fx: 0, cut: null, seed: (seedN += .618034) % 1, spin: 0 }; };
  const mx = new THREE.Matrix4(), qy = new THREE.Quaternion(), qq = new THREE.Quaternion(), v1 = new V3(), v2 = new V3(), UP = new V3(0, 1, 0);
  function write() {
    const n = {}, f = S.flat, nv = S.nv; for (const k in inst) n[k] = 0; let dw = 0, db = 0, ic = 0; nv?.dau();
    for (const p of P) {
      if (p.an) continue;   // đứng trong sương
      if (nv && f < .5) { if (p.sy > .001) nv.put(p, 1 - f * 1.86); }
      else if (f < .5 && p.sy > .001) {
        const k = p.c + p.t, m = inst[k], i = n[k]; if (i >= CAP) continue; n[k]++;
        qy.setFromAxisAngle(UP, (p.t === 'n' || p.t === 'b' ? face(p.c) : 0) + p.spin); qq.copy(p.q).multiply(qy);
        const s = 1 - f * 1.86; m.setMatrixAt(i, mx.compose(v1.set(p.x, p.y, p.z), qq, v2.set(p.sx, p.sy * s, p.sx)));
        m.geometry.attributes.aFx.setXY(i, p.fx, p.seed); const c = p.cut || [0, 0, 0, 0]; m.geometry.attributes.aCut.setXYZW(i, ...c);
      } else if (f >= .5 && !p.cut) {
        const m = discs[p.c], i = p.c === 'w' ? dw++ : db++, s = Math.min(1, .25 + (f - .5) * 1.5) * Math.min(p.sx, p.sy); qy.setFromAxisAngle(UP, p.seed * 6);
        m.setMatrixAt(i, mx.compose(v1.set(p.x, p.y, p.z), qy, v2.set(s, s, s))); m.geometry.attributes.aFx.setXY(i, p.fx, p.seed);
        qy.setFromAxisAngle(UP, -root.rotation.y); icons.setMatrixAt(ic, mx.compose(v1.set(p.x, p.y + .163 * s, p.z), qy, v2.set(s, s, s))); iconG.attributes.aCell.setXY(ic++, TYPES.indexOf(p.t), p.c === 'w' ? 1 : 0);
      }
    }
    nv?.flush(); for (const k in inst) { const m = inst[k]; m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = m.geometry.attributes.aFx.needsUpdate = m.geometry.attributes.aCut.needsUpdate = true; }
    discs.w.count = dw; discs.b.count = db; icons.count = ic; for (const m of [discs.w, discs.b, icons]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    discs.w.geometry.attributes.aFx.needsUpdate = discs.b.geometry.attributes.aFx.needsUpdate = iconG.attributes.aCell.needsUpdate = true;
  }

  /* ---------- Góc nhìn thứ nhất (chế độ Đấu tay đôi) ---------- */
  // eye: hàm (dt) => {x, y, z, yaw, pitch, roll, fov, k, gun}, tọa độ theo mặt bàn. k chạy từ 0 (ghế người chơi) tới 1 (đứng trên bàn); gun: {scene, cam} vẽ đè lên sau cùng
  let eye = null, view1 = null; const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), p1 = new V3();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(.02,.55,h)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); dome.visible = false; dome.renderOrder = -9; scene.add(dome);
  function placeEye(v) {
    const c = Math.cos(S.turn), s = Math.sin(S.turn), k = v.k, e = cam.projectionMatrix.elements, ox = e[8], oy = e[9];
    p1.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); q0.copy(cam.quaternion); q1.setFromEuler(e1.set(v.pitch, v.yaw + S.turn, v.roll || 0)); cam.position.lerp(p1, k); cam.quaternion.copy(q0).slerp(q1, k);
    cam.fov = 36 + (v.fov - 36) * k; cam.near = .5 + (.03 - .5) * Math.min(1, k * 2); cam.updateProjectionMatrix(); e[8] = ox * (1 - k); e[9] = oy * (1 - k); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  }

  /* ---------- Trạng thái, máy quay ---------- */
  const S = { flat: 0, flatTo: 0, turn: 0, turnTo: 0, yaw: 0, pitch: .87, yawTo: 0, pitchTo: .87, zoom: 1, zoomTo: 1, view: 'cao', ins: { t: 60, r: 20, b: 56, l: 20 }, insTo: null, fit: 1, fitTo: 1, pose: 0, drift: 0, yaw0: 0, w: 1, h: 1, ambient: true, ref: true, fx: true, sound: true, map: null, shake: 0, t: 0, nhip: 1, co: null, nv: null, nghi: false };   // nhip: thời gian trôi nhanh chậm; co: [rộng, cao] ép cỡ khung vẽ khi quay phim; nv: bộ quân nhân vật đang dùng, null là bộ quân gỗ; nghi: bàn đang bị làm mờ sau giao diện, nhân vật khỏi cử động
  const VIEW = { cao: [.87, 0], ngoi: [.50, 0], tren: [1.553, 1] };
  const aim = () => { if (S.pose) return; S.pitchTo = VIEW[S.view][0] + (S.view === 'cao' && S.w / S.h < 1.15 ? .16 : 0); };   // màn hình dọc: nhìn cao hơn cho ô to ra
  const pts = []; for (const a of [-1, 1]) for (const b of [-1, 1]) pts.push([a * HALF, 0, b * HALF], [a * HALF, -.42, b * HALF], [a * 3.8, 1.25, b * 3.8]);
  function place() {
    if (cam.fov !== 36) { cam.fov = 36; cam.near = .5; }
    const W = S.w, H = S.h, i = S.ins, rx = 2 * (W - i.l - i.r) / W, ry = 2 * (H - i.t - i.b) / H, cx = -1 + 2 * i.l / W + rx / 2, cy = -1 + 2 * i.b / H + ry / 2, env = S.map?.room ?? .86;
    const wide = (S.pose ? env : 1) * S.fit;   // hai bên đã chừa chỗ cho khung thông tin nên bàn được phép lấp đầy
    cam.aspect = W / H; cam.updateProjectionMatrix();
    const dir = v1.set(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch)).clone(), up = S.pitch > 1.5 ? new V3(-Math.sin(S.yaw), 0, -Math.cos(S.yaw)) : UP; cam.up.copy(up);
    let lo = 5, hi = 70, bx = 0, by = 0, low = 0;
    for (let k = 0; k < 18; k++) {
      const d = (lo + hi) / 2; cam.position.copy(dir).multiplyScalar(d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); let a = 9, b = -9, c = 9, e = -9;
      for (const q of pts) { v2.set(...q).project(cam); a = Math.min(a, v2.x); b = Math.max(b, v2.x); c = Math.min(c, v2.y); e = Math.max(e, v2.y); }
      bx = (a + b) / 2; by = (c + e) / 2; low = c; if (b - a <= rx * wide && e - c <= ry * .985 * S.fit) hi = d; else lo = d;
    }
    if (scene.fog) { const D = cam.position.length(); scene.fog.near = D + S.map.fog[1]; scene.fog.far = D + S.map.fog[2]; }
    if (S.zoom > 1) { cam.position.multiplyScalar(1 / S.zoom); cam.updateMatrixWorld(); }
    const e = cam.projectionMatrix.elements; e[8] = bx - cx; const u = 1 - S.flat; e[9] = (by - cy) * (1 - .86 * u) + (low - (cy - ry / 2)) * .86 * u; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    if (S.shake > .001) { cam.position.x += (Math.random() - .5) * S.shake; cam.position.y += (Math.random() - .5) * S.shake; cam.updateMatrixWorld(); }
    if (view1) placeEye(view1);
  }
  // Độ nét, tính theo điểm ảnh thật của màn hình. Màn thường (dưới 1,75x) có điểm ảnh to, mép chéo lộ bậc thang, nên vẽ gấp đôi mỗi chiều rồi để trình duyệt thu lại;
  // màn Retina vốn đã mịn thì vẽ đúng 1:1. Chỉ xuống bậc khi đo thấy máy không kịp, xem pace() bên dưới.
  const LEVELS = [[2, 1], [1.5, 1], [1, 1], [.85, 1], [.72, 1], [.72, 0], [.6, 0]], NATIVE = 2, top = () => Math.max(globalThis.__NET ?? 0, (devicePixelRatio || 1) < 1.75 ? 0 : NATIVE);
  let lv = top(), suc = lv, dpr = 1;   // suc: bậc cao nhất đã biết là máy này kham được
  const guong = () => { U.uRef.value = S.ref && LEVELS[lv][1] && !eye ? 1 : 0; };   // bóng phản chiếu trên mặt bàn: tắt ở bậc thấp và lúc đứng ngay trên bàn
  function resize() {
    const [w0, h0] = S.co || [canvas.clientWidth, canvas.clientHeight]; if (!w0 || !h0) return; S.w = w0; S.h = h0; lv = Math.max(lv, top());
    const net = S.co ? 1 : Math.min(devicePixelRatio || 1, 2), du = Math.max(1, Math.min(LEVELS[lv][0], Math.sqrt(1e7 / (w0 * h0)) / net));   // phần vẽ dư không vượt 10 triệu điểm ảnh
    dpr = Math.max(.75, Math.min(net, Math.sqrt(16e6 / (w0 * h0))) * (lv < NATIVE ? du : LEVELS[lv][0])); R.setPixelRatio(dpr); R.setSize(w0, h0, false);
    const w = Math.round(w0 * dpr), h = Math.round(h0 * dpr); rt.setSize(w >> 1, h >> 1); U.uRes.value.set(w, h); if (!S.pose && !S.yawTo) aim(); poke();
  }
  new ResizeObserver(resize).observe(canvas);

  /* ---------- Cảnh ---------- */
  let env = null, envT = null; const thumbs = {};
  // buoi: buổi trong ngày, cho bàn nào đổi cảnh theo giờ (hàm theo() của bàn đó)
  function setMap(id, buoi) {
    const goc = MAPS.find(x => x.id === id) || MAPS[0], m = goc.theo?.(buoi || 'sang') || goc; if (S.map === m) return m;
    if (env) { scene.remove(env.g, ...env.den); for (const l of env.den) l.dispose?.(); env.g.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); for (const q of [o.material].flat()) if (q) { q.map?.dispose(); q.dispose(); } o.dispose?.(); }); }
    S.map = m; const g = new THREE.Group(); env = { g, up: [], den: [] }; m.build({ g, up: f => env.up.push(f), den: (...l) => env.den.push(...l), rocks, sun, geo, P: () => P, icons: ICONS }); scene.add(g, ...env.den);   // den: đèn riêng của cảnh, đặt thẳng vào cảnh gốc để lượt vẽ bóng phản chiếu cũng thấy
    sun.color.set(m.sun.c); sun.intensity = m.sun.i; sun.position.set(...m.sun.p); sun.shadow.radius = m.sun.r || 2.6; sun.castShadow = m.sun.bong !== false; vungBong(m.bong); hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2];
    const t = envMap(R, m.sky); scene.environment = t.texture; scene.environmentIntensity = m.sky.i; envT?.dispose(); envT = t;
    scene.background = new THREE.Color(m.fog[0]); scene.fog = m.fog[1] ? new THREE.Fog(m.fog[0], m.fog[1], m.fog[2]) : null; R.toneMappingExposure = m.exp || 1;
    for (const [k, v] of Object.entries(m.board)) if (U[k]) U[k].value.set(v); U.uGo.value = m.board.go ? 1 : 0; U.uBui.value = 1 - U.uGo.value; for (const q of glyph) q.m.material.color.set(m.board.chu || m.board.uAu);
    for (const c of 'wb') wood[c].userData.u.uLum.value = m.lum || .8; boardMat.clearcoatRoughness = m.loang || .07;
    VIEW.cao[0] = m.pitch; aim();
    dirty = true; fair(true); poke(); return m;
  }

  /* ---------- Vòng vẽ ---------- */
  let need = true, dirty = true, clip = null, big = false, waiters = [], nen = 0;
  const poke = () => { need = true; };
  const sfx_ = (n, v) => S.sound && sfx(n, v), fx = makeFx({ THREE, play: root, wood, chunks, geo, P: () => P, S, poke, dpr: () => dpr, sfx: sfx_ });
  const la = taoLuatLa(THREE, root); let khuat = null;   // luật lạ của Leo tháp: khuat là các ô đang bị sương che
  function finish() { big = false; if (clip) { const c = clip; clip = null; c.end(); dirty = true; need = true; } if (waiters.length) { const w = waiters; waiters = []; w.forEach(f => f()); } }
  function run(c) { clip = { t: 0, ...c, marks: (c.marks || []).slice() }; poke(); }
  const near = (a, b) => Math.abs(a - b) < .0004;
  function tick(dt) {
    let live = false; if (eye) { live = dirty = true; view1 = eye(dt); } dt *= S.nhip; S.t += dt;
    if (clip) { live = true; clip.t += dt; while (clip.marks.length && clip.t >= clip.marks[0][0]) clip.marks.shift()[1](); clip.fn(Math.min(clip.t, clip.dur)); dirty = true; if (clip.t >= clip.dur) finish(); }
    if (fx.tick(dt)) { live = true; dirty = true; } if (la.tick(S.t, dt) && S.ambient) live = true;
    if (S.nv && (S.nv.tick(dt, P) ? live = true : ++nen % 5 === 0)) dirty = true;   // nhân vật chỉ thở, vẫy tai thì bóng đổ vẽ lại thưa hơn
    const go = (k, to, r) => { if (!near(S[k], S[to])) { S[k] += (S[to] - S[k]) * (1 - Math.exp(-dt * r)); if (near(S[k], S[to])) S[k] = S[to]; return true; } return false; };
    if (go('flat', 'flatTo', 9)) { live = dirty = true; } if (go('turn', 'turnTo', 6)) { live = dirty = true; root.rotation.y = S.turn; }
    // Góc máy theo màn: chuyển từ từ, ở sảnh thì lượn nhẹ quanh bàn
    if (S.insTo) { let far = false; for (const k in S.insTo) { const d = S.insTo[k] - S.ins[k]; if (Math.abs(d) > .4) { S.ins[k] += d * (1 - Math.exp(-dt * 5.5)); far = true; } else S.ins[k] = S.insTo[k]; } if (far) live = true; else S.insTo = null; }
    if (go('fit', 'fitTo', 5.5)) live = true;
    if (S.drift) { S.yawTo = S.yaw0 + Math.sin(S.t * .16) * S.drift; S.yaw += (S.yawTo - S.yaw) * (1 - Math.exp(-dt * 2.2)); } else
    if (go('yaw', 'yawTo', S.pose ? 4 : 7) ) live = true;
    if (go('pitch', 'pitchTo', S.pose ? 4 : 7) | go('zoom', 'zoomTo', 10)) live = true;
    if (S.shake > .001) { S.shake *= Math.exp(-dt * 9); live = true; }
    glyph[0].m.visible = Math.cos(S.turn) > .7; glyph[1].m.visible = Math.cos(S.turn) < -.7;
    return live;
  }
  let placed = false;   // đang trong một khung vừa vẽ: máy quay đã đúng chỗ, screen() khỏi tính lại
  function draw() {
    place(); write();
    for (const u of env?.up || []) u(S.t, S.dt || 0);
    if (dirty) { R.shadowMap.needsUpdate = true; dirty = false; }
    if (U.uRef.value > 0 && S.flat < .5 && !view1) {
      const vis = scene.children.map(o => o.visible); scene.children.forEach(o => { o.visible = o === root || !!o.isLight; }); const bv = root.children.map(o => o.visible); root.children.forEach(o => { o.visible = o === play; });
      const bg = scene.background, sh = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; scene.background = null; play.scale.y = -1; play.updateMatrixWorld(true);
      R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); R.setRenderTarget(null);
      play.scale.y = 1; play.updateMatrixWorld(true); scene.background = bg; scene.children.forEach((o, i) => { o.visible = vis[i]; }); root.children.forEach((o, i) => { o.visible = bv[i]; }); R.shadowMap.needsUpdate = sh;
    } else if (S.flat >= .5) { R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.setRenderTarget(null); }
    R.render(scene, cam); if (view1?.gun && view1.k > .97) { R.autoClear = false; R.clearDepth(); R.render(view1.gun.scene, view1.gun.cam); R.autoClear = true; } placed = true; S.onDraw?.(); S.onEye?.(); placed = false;
  }
  // Nhịp vẽ: chạy theo tần số màn hình. Cảnh nền trên màn 120 Hz thì vẽ 60 hình/giây là đủ mượt.
  let prev = 0, drawn = 0, beat = 16.7, log = [], was = null, lock = 0, idle = true;
  function frame(now) {
    requestAnimationFrame(frame); const d = now - prev; prev = now; if (d > 3 && d < 60) beat += (d - beat) * .06;
    const amb = S.ambient && !calm.matches && !document.hidden && (env?.up.length && S.map.moving || S.drift || S.nv && S.flat < .5 && !S.nghi), since = now - drawn;
    if (!need && !clip) { if (!amb) { idle = true; return; } if (since <= (lv > NATIVE + 3 ? 30 : 12.5)) return; }
    const rest = idle || since > 2000, dt = rest ? Math.min(.017, beat / 1000) : Math.min(.05, since / 1000);   // vừa nghỉ xong thì bước đúng một khung, không nhảy cóc
    idle = false; drawn = now; S.dt = dt; need = false; if (tick(dt)) need = true; draw(); if (rest) log.length = 0; else pace(since, now);
  }
  // Đo trung vị 60 khung liên tiếp (vài khung giật lẻ không tính); khung nào cũng ì ạch thì hơn nửa giây là đủ biết. Chậm thật thì xuống bậc; xuống mà không nhanh hơn thì trả lại, vì chậm không phải do đồ họa.
  function pace(ms, now) {
    if (now < lock) return; log.push(ms); if (log.length < 60 && !(log.length > 3 && log.every(x => x > 45) && log.reduce((a, b) => a + b, 0) > 600)) return; const m = log.sort((a, b) => a - b)[log.length >> 1]; log = [];
    const set = n => { lv = n; guong(); resize(); draw(); };   // vẽ lại ngay, vì đổi cỡ là canvas bị xóa trắng
    if (was) { if (m > was.ms * .9) { set(was.lv); lock = now + 9e4; } else suc = Math.min(lv, NATIVE); was = null; return; }
    if (m > (eye ? 18.5 : 23.5) && lv < LEVELS.length - 1) {   // bỏ phần vẽ dư trước: ước lượng theo số điểm ảnh để nhảy thẳng tới bậc vừa sức
      let n = lv + 1; while (n < NATIVE && m * (LEVELS[n][0] / LEVELS[lv][0]) ** 2 > 20) n++;
      was = { ms: m, lv }; set(n); lock = now + 400;
    }
  }
  // Đổi bàn thì đo lại từ đầu; vào ra trận tay đôi thì chỉ trả về bậc đã biết là kham được, để đang bắn không bị khựng
  const fair = (moi) => { log = []; was = null; lock = performance.now() + (moi ? 2500 : 900); if (moi) suc = top(); const n = Math.max(top(), suc); if (lv !== n) { lv = n; resize(); } guong(); };

  /* ---------- Đặt quân ---------- */
  // list: [{t, c, sq}]; o: {last: [từ, đến], animate, step, khuat: các ô bị sương che, quân địch đứng đó thì không vẽ}
  function setPieces(list, o = {}) {
    finish(); khuat = o.khuat || null; const trong = sq => !!khuat?.has(sq); fx.clear(); if (S.nv) S.nv.ket = null;
    const free = new Set(P), want = list.map(w => ({ ...w, p: null })), take = (w, f) => { for (const p of free) if (f(p)) { free.delete(p); w.p = p; return; } };
    for (const w of want) take(w, p => p.sq === w.sq && p.t === w.t && p.c === w.c);
    if (o.last) for (const w of want) if (!w.p && w.sq === o.last[1]) take(w, p => p.sq === o.last[0] && p.c === w.c);
    for (const w of want) if (!w.p) { let b = null, d = 99; for (const p of free) if (p.t === w.t && p.c === w.c) { const e = Math.hypot(xz(p.sq)[0] - xz(w.sq)[0], xz(p.sq)[1] - xz(w.sq)[1]); if (e < d) { d = e; b = p; } } if (b) { free.delete(b); w.p = b; } }
    const fresh = [], move = []; for (const w of want) { if (!w.p) { w.p = newPiece(w.t, w.c, w.sq); fresh.push(w); } else if (w.p.sq !== w.sq || w.p.t !== w.t) move.push(w); }
    const gone = [...free], all = want.map(w => w.p), snap = () => { for (const w of want) { const p = w.p, [x, z] = xz(w.sq); Object.assign(p, { t: w.t, sq: w.sq, x, z, y: 0, sx: 1, sy: 1, fx: 0, cut: null, spin: 0, huong: null, treo: false, an: trong(w.sq) }); p.q.identity(); } P = all; dirty = true; poke(); };
    if (!o.animate || calm.matches && !S.co || !P.length || move.length + gone.length + fresh.length > 14) return snap();
    if (!move.length && !gone.length && !fresh.length) return;
    P = [...all, ...gone]; for (const w of fresh) w.p.sx = w.p.sy = .001; for (const w of want) if (!trong(w.sq)) w.p.an = false;   // từ trong sương bước ra thì hiện ngay lúc bắt đầu đi
    const lead = o.last && move.find(w => w.sq === o.last[1]);
    if (S.fx && S.flatTo < .5 && o.step && lead && gone.length === 1 && gone[0].c !== lead.c && !lead.p.an) {
      const tha = lead.p.y > .1 ? xz(o.last[0]) : null, c = S.nv ? S.nv.capture(lead.p, gone[0], xz(lead.sq), tha) : fx.capture(lead.p, gone[0], xz(lead.sq), g => { P.push(g); }, tha); lead.p.treo = false; big = true;
      const end = c.end; return run({ ...c, end() { end?.(); snap(); if (lead.t !== lead.p.t) fx.promote(lead.p); } });
    }
    const from = move.map(w => [w.p.x, w.p.z, w.p.y]), L = Math.max(1, ...move.map((w, i) => Math.hypot(xz(w.sq)[0] - from[i][0], xz(w.sq)[1] - from[i][1]))), T = S.nv ? Math.min(1.1, .26 + L * .15) : Math.min(.46, .24 + L * .026), promo = lead && move.some(w => w.p.t !== w.t && w === lead);
    run({ dur: T + (move.length > 1 ? .14 : 0), marks: move.length ? [[T * .93, () => S.sound && sfx('dat', .9)]] : [],
      fn(t) {
        move.forEach((w, i) => { const p = w.p, d = lead && w !== lead ? .14 : 0, u = ease(Math.max(0, Math.min(1, (t - d) / T))), [x, z] = xz(w.sq), hop = w.t === 'n' || d ? .95 : S.nv ? 0 : .16; p.x = from[i][0] + (x - from[i][0]) * u; p.z = from[i][1] + (z - from[i][1]) * u; p.y = from[i][2] * (1 - u) + Math.sin(Math.PI * u) * (from[i][2] ? 0 : hop); });
        const u = Math.min(1, t / T); gone.forEach(p => { p.sx = p.sy = Math.max(.001, 1 - u * 1.4); p.y = u * .5; }); fresh.forEach(w => { w.p.sx = w.p.sy = Math.max(.001, ease(u)); });
      }, end() { snap(); if (promo) fx.promote(lead.p); } });
  }

  /* ---------- Mũi tên gợi ý ---------- */
  // Mũi tên là miếng men màu đặt trên nền men trắng, có bề dày, cạnh vát tròn và đổ bóng thật, cùng chất với các tấm men của giao diện.
  // Viền trắng giữ cho mũi tên nổi trên cả ô trắng, ô xanh lẫn ô đang sáng cùng màu.
  const arrows = new THREE.Group(); arrows.name = 'muiten'; root.add(arrows);
  const enamel = (c, o = 1) => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .18, roughness: .34, clearcoat: .8, clearcoatRoughness: .14, transparent: o < 1, opacity: o });
  function setArrows(list) {
    for (const a of [...arrows.children]) { for (const q of a.children) { q.geometry.dispose(); q.material.dispose(); } arrows.remove(a); }
    const MAU = { lam: S.map?.board.uSel || '#2f9be8', xanh: '#2fbf82', do: '#e8432f' };
    list.forEach(({ m, w = 1, c = 'lam' }, i) => {
      const [x1, z1] = xz(m.slice(0, 2)), [x2, z2] = xz(m.slice(2, 4)), L = Math.hypot(x2 - x1, z2 - z1), gan = L < 1.5, co = P.some(p => !p.gone && p.sq === m.slice(2, 4));   // ô đến có quân thì mũi tên dừng ngay trước chân quân
      const hinh = [gan ? .30 : .40, L - (co ? gan ? .26 : .37 : .06), (w > .7 ? 1 : .78) * (gan ? .82 : 1)], o = w > .7 ? 1 : w > .4 ? .8 : .6, g = new THREE.Group();
      for (const [mau, no, y, cao, vat] of [['#f6f9fa', .034, 0, .032, .014], [new THREE.Color(MAU[c]).multiplyScalar(.62), 0, .026, .032, .020]]) { const q = new THREE.Mesh(arrowGeo(...hinh, no, cao, vat), enamel(mau, o)); q.position.y = y; q.castShadow = q.receiveShadow = true; g.add(q); }
      g.position.set(x1, .003 + (list.length - 1 - i) * .009, z1); g.rotation.y = -Math.atan2(z2 - z1, x2 - x1); arrows.add(g);
    }); dirty = true; poke();
  }
  function setMarks(o) {
    if (S.nv && o.cam && o.cam !== S.marks?.cam) { const p = P.find(p => p.sq === o.cam); if (p) sfx_('c_' + p.t, .6); }
    S.marks = o; daQuan(); marks.fill(0); const set = (s, k, v) => { marks[((8 - s[1]) * 8 + F.indexOf(s[0])) * 4 + k] = v; };
    o.last?.forEach(s => set(s, 0, 255)); for (const s of o.soft || []) if (s) set(s, 1, 120); if (o.sel) set(o.sel, 1, 255); for (const t of o.to || []) set(t.sq, 2, t.cap ? 255 : 128); for (const s of o.bad || []) if (s) set(s, 3, 255); if (o.cursor) set(o.cursor, 1, 120); if (o.over) set(o.over, 1, 255);
    mt.needsUpdate = true; poke();
  }

  // Nhân vật cũng phản ứng với ô đang cầm và ô đang bị dọa
  const daQuan = () => { if (S.nv && S.marks) { S.nv.sel = S.marks.sel || null; S.nv.bad = new Set(S.marks.bad?.filter(Boolean)); } };
  let nhanVat = null, hinhChon = 'co', mauDen = 'den';

  /* ---------- Chọn ô bằng con trỏ ---------- */
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
  function hit(cx, cy) {
    const r = canvas.getBoundingClientRect(); nd.set((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2); place(); ray.setFromCamera(nd, cam);
    const o = ray.ray.origin.clone(), d = ray.ray.direction.clone(), c = Math.cos(-S.turn), s = Math.sin(-S.turn), rot = v => v.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); rot(o); rot(d);
    const at = y => { const t = (y - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t, t]; }, name = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 4 ? F[Math.floor(x + 4)] + (8 - Math.floor(z + 4)) : null;
    const [x, z] = at(0); let best = null, bt = 1e9;
    for (const p of P) { if (p.gone || p.an) continue; const h = S.flat > .5 ? .16 : S.nv ? S.nv.cao(p.t) : PIECES[p.t].h; for (let y = 0; y <= h; y += .09) { const [a, b, t] = at(y), rad = S.flat > .5 ? .42 : y < .25 ? .36 : S.nv ? .27 : .23; if (Math.hypot(a - p.x, b - p.z) < rad && t < bt) { bt = t; best = p; } } }
    if (S.nv) S.nv.tro = { x, z, t: S.t };
    return { sq: name(x, z), piece: best?.sq || null, x, z };
  }
  function screen(sq, y = 0) { if (!placed) place(); const [x, z] = xz(sq), c = Math.cos(S.turn), s = Math.sin(S.turn); v2.set(x * c + z * s, y, -x * s + z * c).project(cam); return [(v2.x + 1) / 2 * S.w, (1 - v2.y) / 2 * S.h]; }

  // Điểm (x, y, z) theo mặt bàn nằm ở đâu trên màn hình trong khung hình vừa vẽ
  function project(x, y, z) { const c = Math.cos(S.turn), s = Math.sin(S.turn); v2.set(x * c + z * s, y, -x * s + z * c).project(cam); return [(v2.x + 1) / 2 * S.w, (1 - v2.y) / 2 * S.h]; }

  S.redrawGlyphs = () => { for (const [b, g] of glyph.entries()) { g.x.clearRect(0, 0, 1024, 1024); for (let i = 0; i < 16; i++) g.x.fillText(i < 8 ? F[b ? 7 - i : i] : String(b ? 16 - i : i - 7), (i % 4) * 256 + 128, (i >> 2) * 256 + 136); g.t.needsUpdate = true; } poke(); };
  canvas.addEventListener('webglcontextrestored', () => { const m = S.map; S.map = null; setMap(m?.id, m?.buoi); });
  document.addEventListener('visibilitychange', poke);
  resize(); if (!globalThis.__STILL) requestAnimationFrame(frame);
  return {
    S, setMap, setPieces, setArrows, setMarks, hit, screen, project, poke, finish, fx, maps: MAPS, cam, scene3: scene, renderer: R, U,
    get clip() { return clip; }, quayPhim(co) { S.co = co; S.nhip = 1; resize(); draw(); }, get busy() { return !!clip; }, get scene() { return big; }, idle: () => clip ? new Promise(f => waiters.push(f)) : Promise.resolve(),
    flip(b, now) { const t = b ? Math.PI : 0; S.turnTo = t; if (now) { S.turn = t; root.rotation.y = t; } dirty = true; poke(); },
    view(v) { S.view = v; if (S.pose) return; aim(); S.flatTo = VIEW[v][1]; S.yawTo = 0; S.zoomTo = 1; poke(); },
    // o: {yaw, pitch, fit, drift} đặt góc máy cho các màn ngoài trận; null: về ghế người chơi
    pose(o, fit = 1) { S.pose = o ? 1 : 0; S.zoomTo = 1; if (o) { S.flatTo = 0; S.yaw0 = S.yawTo = o.yaw; S.pitchTo = o.pitch; S.fitTo = o.fit || 1; S.drift = calm.matches || !S.ambient ? 0 : o.drift || 0; } else { S.drift = 0; S.fitTo = fit; S.yawTo = 0; aim(); S.flatTo = VIEW[S.view][1]; } poke(); },
    orbit(dx, dy) { if (S.pose) { S.yaw0 -= dx * .006; S.yawTo = S.drift ? S.yawTo : S.yaw0; S.pitchTo = Math.max(.2, Math.min(1.2, S.pitchTo + dy * .004)); return poke(); } S.yawTo = Math.max(-.75, Math.min(.75, S.yawTo - dx * .006)); S.pitchTo = Math.max(.40, Math.min(1.42, S.pitchTo + dy * .005)); if (S.view === 'tren') { S.view = 'cao'; S.flatTo = 0; } poke(); },
    zoom(f) { S.zoomTo = Math.max(1, Math.min(2.2, S.zoomTo * f)); poke(); },
    lift(sq, h) { const p = P.find(p => p.sq === sq && !p.gone); if (!p) return; p.treo = !!h; if (h) { p.x = h.x; p.z = h.z; p.y = .35; } else { [p.x, p.z] = xz(p.sq); p.y = 0; } dirty = true; poke(); },
    // Dịch sẵn shader của mảnh vỡ, vàng lá, bụi, mũi tên: không có bước này thì lần ăn quân đầu tiên bị khựng
    async warm() { const k = Object.keys(chunks)[0], t = ['w', 'b'].map(c => { const m = new THREE.Mesh(chunks[k], wood[c]); m.visible = false; m.castShadow = true; play.add(m); return m; }), a = new THREE.Mesh(iconG, enamel('#fff')); a.visible = false; root.add(a); try { await R.compileAsync(scene, cam); } catch { } t.forEach(m => play.remove(m)); root.remove(a); },
    firstPerson(f) {
      eye = f; if (nhanVat) nhanVat.im = !!f; if (f) { dome.material.uniforms.a.value.set(S.map.sky.top); dome.material.uniforms.b.value.set(S.map.fog[0]); dome.visible = !S.map.indoor; S.flatTo = 0; } else { view1 = null; dome.visible = false; S.flatTo = S.pose ? 0 : VIEW[S.view][1]; dirty = true; } fair(false); poke();
    },
    play, wood, piece: sq => P.find(p => p.sq === sq && !p.gone), drop(p) { P = P.filter(q => q !== p); dirty = true; poke(); },
    quan(k) { if (k === mauDen) return; mauDen = k; mauGo(wood.b, k); nhanVat?.mau(k); veIcon(S.nv); poke(); },
    // Đổi bộ quân: 'nv' là nhân vật (chỉ tải lần đầu bật), còn lại là quân gỗ
    async hinh(k) {
      hinhChon = k; if (k === 'nv' && !nhanVat) { const { DoiQuan } = await import('../nhanvat/index.js'); nhanVat ||= await DoiQuan.load({ play, S, fx, sfx: sfx_ }); nhanVat.mau(mauDen); nhanVat.hien(false); await nhanVat.dichSan(R, scene, cam); }
      const moi = k === 'nv' ? nhanVat : null; if (hinhChon !== k || S.nv === moi) return; finish(); S.nv = moi; nhanVat?.hien(!!moi); daQuan(); veIcon(moi); dirty = true;
      if (!S.marks || calm.matches) return poke();   // chưa bày bàn thì khỏi diễn
      // quân cũ biến mất, quân mới bật lên thành làn sóng chạy ngang bàn
      sfx_('bup', .8); run({ dur: .85, fn(t) { for (const p of P) { const u = Math.max(0, Math.min(1, (t - (p.x + 3.5) * .055) / .42)); p.sx = p.sy = Math.max(.0005, 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2); } }, end() { for (const p of P) p.sx = p.sy = 1; } });
    },
    // Chân dung từng quân dạng ảnh cho giao diện: {wp: 'data:...', ...}; null khi đang dùng quân gỗ
    chanDung: () => anhNho && Object.fromEntries(Object.entries(anhNho).map(([k, c]) => [k, c.toDataURL('image/webp', .9)])),
    burst: (...a) => (S.nv || fx).burst(...a), puff: fx.puff, flake: fx.flake,
    // Tia từ a theo hướng d chạm vào hình thật của quân p ở đâu, không chạm thì null. Đấu tay đôi dùng để cắm lao, rìu, tên vào đúng mặt gỗ (vùng tính trúng là hình trụ, rộng hơn hình)
    cham(p, a, d) {
      be.geometry = (S.nv ? S.nv.inst : inst)[p.c + p.t].geometry; qy.setFromAxisAngle(UP, S.nv ? p.nv.h : (p.t === 'n' || p.t === 'b' ? face(p.c) : 0) + p.spin); be.matrixWorld.compose(v1.set(p.x, p.y, p.z), qq.copy(p.q).multiply(qy), v2.set(p.sx, p.sy, p.sx)); tia.set(v1.copy(a), v2.copy(d)); return tia.intersectObject(be, false)[0]?.point || null;
    },
    // Hết ván: phe thắng ăn mừng, Vua thua ngã lăn ra; quân gỗ thì tung hoa giấy khi người chơi thắng
    ketThuc(thang, vui) { if (S.nv) S.nv.ket = { thang, den: S.t + 6 }; if (vui) fx.win(); poke(); },
    // Luật lạ của Leo tháp. khuat: các ô bị sương che (Set) hoặc null; doi: vẽ khung quanh bốn ô giữa
    luatLa(o, doi) { if (!clip) { khuat = o; for (const p of P) p.an = !!o?.has(p.sq); dirty = true; } const m = S.map; la.dat(o, doi, m && new THREE.Color(m.sky.mid).lerp(new THREE.Color('#f2f7f8'), .70).multiplyScalar(m.lum ? .72 + .28 * m.lum : 1)); poke(); },
    ref(on) { S.ref = on; guong(); poke(); }, get quality() { return { dpr, lv, beat }; },
    tick, step(dt) { S.dt = dt; tick(dt); draw(); }, insets(i, now) { if (now) { Object.assign(S.ins, i); S.insTo = null; } else S.insTo = { ...i }; poke(); }
  };
}

// Mũi tên nằm dọc trục x, từ a tới b: thân thon về đuôi, góc bo tròn, thành đứng cao tới mép rồi vát tròn lên mặt trên. k: cỡ; no: nới đều ra bốn phía.
// Pháp tuyến tính thẳng từ đường viền nên chỗ vát không lộ cạnh gãy.
function arrowGeo(a, b, k, no, cao, vat) {
  const n = Math.min(.44 * k, (b - a) * .70), H = .215 * k, h = .074 * k, G = [[a, -h * .7, .05], [b - n, -h, -.03], [b - n - .06 * k, -H, .04], [b, 0, .06], [b - n - .06 * k, H, .04], [b - n, h, -.03], [a, h * .7, .05]];   // số thứ ba: bán kính bo góc, âm là góc lõm
  const ke = i => [G[(i + 6) % 7], G[i], G[(i + 1) % 7]], phap = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / d, (p[0] - q[0]) / d]; };
  const V = G.map((_, i) => { const [p, q, r] = ke(i), u = phap(p, q), v = phap(q, r), m = no * k / (1 + u[0] * v[0] + u[1] * v[1]); return [q[0] + (u[0] + v[0]) * m, q[1] + (u[1] + v[1]) * m, Math.max(.012, q[2] < 0 ? -q[2] - no : q[2] + no)]; });
  const S = new THREE.Shape(); V.forEach(([x, y, r], i) => {
    const den = ([u, v]) => { const d = Math.hypot(u - x, v - y), e = Math.min(r * k, d * .48) / d; return [x + (u - x) * e, y + (v - y) * e]; }, p = den(V[(i + 6) % 7]), q = den(V[(i + 1) % 7]);
    if (i) S.lineTo(...p); else S.moveTo(...p); S.quadraticCurveTo(x, y, ...q);
  });
  S.closePath(); const C = S.getPoints(8).slice(0, -1), N = C.length, P = [], M = [], I = [], K = 5; cao *= k; vat *= k;
  const huong = C.map((_, i) => { const p = C[(i + N - 1) % N], q = C[(i + 1) % N]; return phap([p.x, p.y], [q.x, q.y]); });
  const vong = (thu, y, len) => C.forEach((c, i) => { const [u, v] = huong[i], s = Math.sqrt(1 - len * len); P.push(c.x - u * thu, y, c.y - v * thu); M.push(u * s, len, v * s); });
  vong(0, 0, 0); for (let i = 0; i <= K; i++) { const g = i / K * Math.PI / 2; vong(vat * (1 - Math.cos(g)), cao - vat + vat * Math.sin(g), Math.sin(g)); }
  for (let r = 0; r <= K; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, p = r * N + i, q = r * N + j; I.push(p, p + N, q, q, p + N, q + N); }
  const tren = (K + 1) * N; for (const [x, y, z] of THREE.ShapeUtils.triangulateShape(C.map((_, i) => new THREE.Vector2(P[(tren + i) * 3], P[(tren + i) * 3 + 2])), [])) I.push(tren + x, tren + z, tren + y);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); return g;
}
function boardGeo() {
  const H = HALF, y0 = -.42, b = .075, cr = .10, rings = [], P = [], N = [], I = [];
  const loop = (ins, y, ny, nr) => { const h = H - ins, o = []; for (let k = 0; k < 4; k++) for (let j = 0; j <= 5; j++) { const a = (k + j / 5) * Math.PI / 2, sx = k === 0 || k === 3 ? 1 : -1, sz = k < 2 ? 1 : -1, r = cr; o.push([sx * (h - r) + Math.cos(a) * r, y, sz * (h - r) + Math.sin(a) * r, Math.cos(a) * nr, ny, Math.sin(a) * nr]); } rings.push(o); };
  for (let i = 0; i <= 5; i++) { const t = i / 5 * Math.PI / 2; loop(b * (1 - Math.sin(t)), -b * (1 - Math.cos(t)), Math.cos(t), Math.sin(t)); }
  for (let i = 0; i <= 3; i++) { const t = i / 3 * Math.PI / 2; loop(b * .5 * (1 - Math.cos(t)), y0 + b * .5 * (1 - Math.sin(t)), -Math.sin(t), Math.cos(t)); }
  const n = rings[0].length; rings.flat().forEach(v => { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); });
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) { const a = r * n + i, c = r * n + (i + 1) % n; I.push(a, c, a + n, c, c + n, a + n); }
  const c = P.length / 3; P.push(0, 0, 0); N.push(0, 1, 0); for (let i = 0; i < n; i++) I.push(c, (i + 1) % n, i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
