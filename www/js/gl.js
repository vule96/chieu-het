// Nền tảng dùng chung cho phần 3D: nhiễu, bóng mềm, chất gỗ, chất đá, đọc file khối hình.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){return vn3(p)*.5+vn3(p*2.03+7.1)*.27+vn3(p*4.1+3.3)*.15+vn3(p*8.3+1.7)*.08;}`;

// Bóng đổ: sát chân vật thì sắc, càng xa càng nhòe (tìm vật cản rồi mới lấy mẫu theo đĩa xoáy).
// Dùng textureLod vì Direct3D trên Windows không cho tính đạo hàm trong nhánh rẽ và vòng lặp.
{
  const C = THREE.ShaderChunk, old = C.shadowmap_pars_fragment;
  C.shadowmap_pars_fragment = old.replace(/float dx0 = - texelSize\.x[\s\S]*?\* \( 1\.0 \/ 17\.0 \);/, /* glsl */`
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, blk = 0., nb = 0.;
    for (int i = 0; i < 8; i++) {
      float r = sqrt((float(i) + .5) / 8.) * shadowRadius * 3., a = float(i) * 2.3999632 + ign;
      float d = unpackRGBAToDepth(textureLod(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * texelSize, 0.));
      if (d < shadowCoord.z - .0008) { blk += d; nb += 1.; }
    }
    if (nb > .5) {
      float pen = clamp((shadowCoord.z - blk / nb) * 70., .4, 3.) * shadowRadius, s = 0.;
      for (int i = 0; i < 16; i++) {
        float r = sqrt((float(i) + .5) / 16.) * pen, a = float(i) * 2.3999632 + ign;
        s += step(shadowCoord.z, unpackRGBAToDepth(textureLod(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * texelSize, 0.)));
      }
      shadow = s / 16.;
    }`);
}

// Chèn GLSL vào vật liệu có sẵn. Biến dùng được trong đoạn chèn: vO (tọa độ vật), vW (tọa độ thế giới), vWN (pháp tuyến thế giới), vAo.
export function patch(m, o) {
  const u = o.u || {}; m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    const decl = Object.entries(u).map(([k, v]) => `uniform ${v.type || (v.value?.isColor ? 'vec3' : v.value?.isVector2 ? 'vec2' : v.value?.isVector3 ? 'vec3' : v.value?.isVector4 ? 'vec4' : v.value?.isTexture ? 'sampler2D' : 'float')} ${k}${v.arr ? `[${v.arr}]` : ''};`).join('\n');
    const vary = 'varying vec3 vO;varying vec3 vW;varying vec3 vWN;varying float vAo;';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float ao;${vary}\n${decl}\n${NOISE}\n${o.vPars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.move || ''}
        vO = position; vAo = ${o.noAo ? '1.' : 'ao'};
        { vec4 p = vec4(transformed, 1.); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vW = (modelMatrix * p).xyz; vWN = normalize(mat3(modelMatrix) * n); }
        ${o.vert || ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${vary}\n${decl}\n${NOISE}\n${o.pars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough || ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${o.metal || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.emit || ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${o.ao || ''}`)
      .replace('#include <opaque_fragment>', `${o.light || ''}\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `${o.end || ''}\n#include <fog_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => o.key;
  return m;
}
const col = h => ({ value: new THREE.Color(h) });
export { col };

/* ---------- Gỗ ---------- */
const WOOD_FN = /* glsl */`
vec3 wood(vec3 p, float s, vec3 a, vec3 b, vec3 c, float freq, out float fib) {
  float t = s * 6.2831;
  p.x += .55 + .5 * sin(t); p.z += .6 * cos(t * 1.7); p.xz += p.y * .10 * vec2(sin(t * 2.), cos(t * 3.));
  p.y += s * 9.;
  float r = length(p.xz) + .075 * vn3(p * vec3(2.6, .8, 2.6)) + .016 * vn3(p * vec3(11., 2.2, 11.));
  float k = fract(r * freq), ring = smoothstep(0., .72, k) * (1. - smoothstep(.80, 1., k));
  float w = 1. - smoothstep(.004, .016, length(fwidth(p)));
  fib = mix(.5, vn3(vec3(p.x * 62., p.y * 4.2, p.z * 62.)) * .6 + vn3(vec3(p.x * 27., p.y * 2.1, p.z * 27.)) * .4, .25 + .75 * w);
  vec3 q = mix(a, b, clamp(.22 + ring * .46 + .55 * (vn3(p * vec3(2.2, .6, 2.2)) - .5), 0., 1.));
  return mix(q, c, smoothstep(.55, .95, fib) * .55);
}`;
// Màu quân. trang là phe đi trước; phe còn lại người chơi tự chọn: den (gỗ óc chó, mặc định), đỏ hoặc xanh sơn
export const WOODS = {
  trang: { a: '#f2f2ef', b: '#dcdad3', c: '#b6b2a9', cap: '#e4e3de', freq: 17, rough: .38, coat: .6 },
  do: { a: '#a92534', b: '#781723', c: '#420c14', cap: '#b94654', freq: 21, rough: .34, coat: .8 },
  den: { a: '#4a322b', b: '#2f1f1c', c: '#170e0e', cap: '#7a5a4c', freq: 19, rough: .36, coat: .7 },
  xanh: { a: '#2552a8', b: '#173a80', c: '#0c2453', cap: '#3f6cc0', freq: 21, rough: .34, coat: .8 }
};
const FX_V = 'attribute vec2 aFx;attribute vec4 aCut;varying vec2 vFx;varying vec4 vCut;';
const FX_F = 'varying vec2 vFx;varying vec4 vCut;';
// Cắt theo mặt phẳng (Tượng) và tan dần (Hậu, Vua, Tốt)
const FX_CUT = /* glsl */`
  float edge = 0.;
  if (dot(vCut.xyz, vCut.xyz) > .01 && dot(vO, vCut.xyz) + vCut.w < 0.) discard;
  if (vFx.x > 0.) { float n = vn3(vO * 8. + 3.) * .62 + vn3(vO * 21.) * .22 + vO.y * .13, th = vFx.x * 1.06; if (n < th) discard; edge = 1. - smoothstep(0., .075, n - th); }`;
export function woodMat(kind) {
  const w = WOODS[kind];
  const m = new THREE.MeshPhysicalMaterial({ roughness: w.rough, clearcoat: w.coat, clearcoatRoughness: .22, side: THREE.DoubleSide });
  return patch(m, {
    key: 'wood', u: { uA: col(w.a), uB: col(w.b), uC: col(w.c), uCap: col(w.cap), uFreq: { value: w.freq }, uLum: { value: 1 } },
    vPars: FX_V, vert: 'vFx = aFx; vCut = aCut;', pars: FX_F + WOOD_FN,
    color: `${FX_CUT}
      float fib; diffuseColor.rgb = wood(vO, vFx.y, uA, uB, uC, uFreq, fib);
      diffuseColor.rgb *= mix(.42, 1., smoothstep(.12, .85, vAo));`,
    rough: 'roughnessFactor = clamp(roughnessFactor + (fib - .5) * .28 + (1. - vAo) * .25, .1, 1.);',
    ao: 'reflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo * vAo; reflectedLight.directDiffuse *= mix(.55, 1., vAo);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= vAo * vAo;\n#endif',
    light: 'if (!gl_FrontFacing) outgoingLight = uCap * uLum * (.75 + .25 * vn3(vO * vec3(60., 9., 60.)));\n outgoingLight += edge * vec3(.75, 1.15, 1.75) * uLum;'
  });
}
export const mauGo = (m, kind) => { const w = WOODS[kind], u = m.userData.u; u.uA.value.set(w.a); u.uB.value.set(w.b); u.uC.value.set(w.c); u.uCap.value.set(w.cap); };
export const fxDepth = () => {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;' + FX_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vFx = aFx; vCut = aCut;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;' + FX_F + NOISE).replace('#include <map_fragment>', '#include <map_fragment>\n{' + FX_CUT + '}');
  };
  m.customProgramCacheKey = () => 'fxdepth';
  return m;
};
// Gỗ tĩnh cho bè, sàn, gốc cây. ao: khối hình có sẵn bóng khuất từng đỉnh.
// tam: [bề rộng, z của mép đầu] khi cả mặt sàn là một khối ghép từ nhiều tấm dọc trục x. Khe giữa hai tấm tính theo phần điểm ảnh bị phủ nên càng xa càng mờ, không đứt thành chuỗi chấm.
export function plankMat({ a, b, c, freq = 5, rough = .75, scale = 1, axis = 'xyz', extra = '', u = {}, key = 'plank', ao = false, tam = null }) {
  return patch(new THREE.MeshStandardMaterial({ roughness: rough }), {
    key: key + axis, noAo: !ao, u: { uA: col(a), uB: col(b), uC: col(c), uFreq: { value: freq }, ...tam && { uTam: { value: new THREE.Vector2(...tam) } }, ...u }, pars: WOOD_FN + 'varying float vSeed;',
    vPars: 'varying float vSeed;', vert: `vSeed = 0.;
      #ifdef USE_INSTANCING
      vSeed = fract(dot(instanceMatrix[3].xyz, vec3(.37, .11, .73)));
      #endif`,
    color: `float fib, hat = vSeed; vec3 wp = vO;
      ${tam ? `float zt = (vW.z - uTam.y) / uTam.x, kd = (.5 - abs(fract(zt) - .5)) * uTam.x, kw = length(vec2(dFdx(vW.z), dFdy(vW.z))) * 1.15 + 1e-5;   // kd: cách khe gần nhất bao xa
      hat = h31(vec3(floor(zt), 5., 2.)); wp.x += hat * 9.; wp.z = (fract(zt) - .5) * uTam.x;` : ''}
      diffuseColor.rgb = wood(wp.${axis} * ${scale.toFixed(3)}, hat, uA, uB, uC, uFreq, fib) * (.82 + .36 * hat);
      ${tam ? 'diffuseColor.rgb *= (1. - .22 * smoothstep(.07, 0., kd)) * (1. - .82 * (clamp((kd + .011) / kw + .5, 0., 1.) - clamp((kd - .011) / kw + .5, 0., 1.)));' : ''} ${extra}`
  });
}

/* ---------- Đá ---------- */
const srgb = h => { const c = new THREE.Color(h).getRGB({}, THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };
export function rockMat(o = {}) {
  const c = { a: '#9a9b92', b: '#6a6d68', c: '#c4c0b0', m1: '#5f7436', m2: '#8a9a4a', moss: .62, amt: 1, f: .55, wet: -99, wetH: .6, fog: null, y0: -99, y1: -98, ...o };
  return patch(new THREE.MeshStandardMaterial({ roughness: .95 }), {
    key: 'rock', u: { uA: col(c.a), uB: col(c.b), uC: col(c.c), uM1: col(c.m1), uM2: col(c.m2), uMo: { value: new THREE.Vector2(c.moss, c.amt) }, uF: { value: c.f }, uWet: { value: new THREE.Vector2(c.wet, c.wetH) }, uHF: { value: c.fog ? new THREE.Vector4(...srgb(c.fog), 1) : new THREE.Vector4() }, uHY: { value: new THREE.Vector2(c.y0, c.y1) } },
    color: /* glsl */`
      float n = fbm3(vW * uF), n2 = vn3(vW * uF * 7.), st = sin(vW.y * uF * 7. + n * 7.) * .5 + .5;
      vec3 q = mix(uA, uB, smoothstep(.36, .66, n)); q = mix(q, uC, clamp(smoothstep(.6, .95, n2) * .45 + st * .2, 0., 1.));
      q *= mix(.34, 1.06, smoothstep(.05, .95, vAo));
      float mo = smoothstep(uMo.x - .16, uMo.x + .12, vWN.y + (n - .5) * .9 + (n2 - .5) * .3) * uMo.y;
      float mt = fbm3(vW * uF * 5.) * .6 + fbm3(vW * vec3(9., 5., 9.) + 2.) * .4; q = mix(q, mix(uM1, uM2, smoothstep(.34, .66, mt)) * mix(.55, 1., vAo) * (.80 + .4 * vn3(vW * 23.)), mo);
      float we = 1. - smoothstep(uWet.x, uWet.x + uWet.y, vW.y + (n - .5) * .5); q *= mix(1., .48, we);
      diffuseColor.rgb = q;`,
    rough: 'roughnessFactor = mix(roughnessFactor, .30, we);',
    ao: 'reflectedLight.indirectDiffuse *= mix(.35, 1., vAo); reflectedLight.indirectSpecular *= vAo;',
    end: 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uHF.rgb, uHF.a * (1. - smoothstep(uHY.x, uHY.y, vW.y + (n - .5) * 1.6)));'
  });
}

/* ---------- Đọc file ---------- */
export function decode(buf, idx, S) {
  const out = {};
  for (const [k, e] of Object.entries(idx)) {
    const a = new Int16Array(buf, e.o, e.v * 4), nn = new Int8Array(buf, e.o + e.v * 8, e.v * 4), ix = new Uint16Array(buf, e.o + e.v * 12, e.i);
    const p = new Float32Array(e.v * 3), n = new Float32Array(e.v * 3), ao = new Float32Array(e.v);
    for (let i = 0; i < e.v; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = a[i * 4 + j] / 32767 * S; n[i * 3 + j] = nn[i * 4 + j] / 127; } ao[i] = a[i * 4 + 3] / 32767; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
    g.setIndex(new THREE.BufferAttribute(ix, 1)); out[k] = g;
  }
  return out;
}
export const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Phông môi trường để bề mặt bóng có thứ mà phản chiếu: vòm trời chuyển màu + các tấm sáng (cửa sổ, mặt trời, đèn).
export function envMap(renderer, { top, mid, bot, panels = [] }) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(40, 32, 20), c = [top, mid, bot].map(x => new THREE.Color(x)), p = g.attributes.position, a = [];
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 40, q = t > 0 ? c[1].clone().lerp(c[0], Math.min(1, t * 1.6)) : c[1].clone().lerp(c[2], Math.min(1, -t * 3)); a.push(q.r, q.g, q.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const q of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(q.c).multiplyScalar(q.i), side: THREE.DoubleSide }));
    m.position.set(...q.p); m.lookAt(0, 0, 0); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .015, .1, 100); pm.dispose();
  s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return t;
}
