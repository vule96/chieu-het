// Bộ quân nhân vật, phần chất liệu: đọc khối hình, bảng màu từng phe, vật liệu tự gập theo xương ngay trên card đồ họa.
// Hai phe dùng chung khối hình. Mỗi loại quân của mỗi phe là một InstancedMesh, tư thế của từng quân nằm ở một hàng trong ảnh xương nên cả đội chỉ tốn 12 lệnh vẽ.
import { THREE } from '../js/gl.js';
import { KHOI, MAU, TAM_SON } from './khoi.js';

/* ---------- Bảng màu ---------- */
// Chất của từng ô màu: [độ nhám, kim loại, lớp men bóng]
const CHAT = { da: [.55, 0, .25], ao: [.62, 0, .30], dai: [.55, 0, .45], thep: [.30, .85, .2], vang: [.27, .9, .2], go: [.55, 0, .4], toc: [.50, 0, .45], rau: [.60, 0, .2], thu: [.50, 0, .5], voi: [.55, 0, .4], hong: [.55, 0, .3], den: [.08, 0, 1], trang: [.45, 0, .4], ma: [.55, 0, .25], giay: [.45, 0, .5], da_: [.62, 0, .3], gach: [.65, 0, .25], ke: [.45, 0, .5], moi: [.40, 0, .5] };
const CHUNG = { da: '#efbd97', vang: '#e3a62c', hong: '#efb1a4', den: '#0b0b0f', trang: '#ffffff', ma: '#ee8478', giay: '#7b4a33', moi: '#93403a' };
const SAM = { da: '#dca57c', go: '#74492f', toc: '#2b2226', rau: '#38302f', giay: '#4d3028', da_: '#5b6270', gach: '#474d5a', ke: '#22242c', thep: '#5b626e', voi: '#606876', hong: '#d99784', ma: '#d86e5f' };
// trang là phe đi trước, ba bảng còn lại theo lựa chọn "Quân đi sau". Màu nhấn của phe trắng đổi sang đỏ khi đối thủ mặc xanh.
const BANG = {
  trang: { ...CHUNG, ao: '#f3f6f8', dai: '#2f7fd2', thep: '#c9d3da', go: '#a9744b', toc: '#94593a', rau: '#c3c9ce', thu: '#f6f6f4', voi: '#bcc7d0', da_: '#e8ecee', gach: '#c5ced4', ke: '#56626d' },
  den: { ...CHUNG, ...SAM, ao: '#343846', dai: '#d2343f', thu: '#6d4735' },
  do: { ...CHUNG, ...SAM, ao: '#b3262f', dai: '#2d303b', thu: '#7a4a34', da_: '#8d4a48', gach: '#75393a', voi: '#7b5f62' },
  xanh: { ...CHUNG, ...SAM, ao: '#2550a4', dai: '#e9eef3', thu: '#4a4f63', da_: '#46608f', gach: '#364c76', voi: '#5b6b8c' }
};
const DOI = { trang: 'xanh', phe: { ...BANG.trang, dai: '#cf3a41' } };

/* ---------- Vật liệu ---------- */
export const HANG = 56, COT = 48;   // ảnh xương: mỗi hàng một quân, mỗi xương ba điểm ảnh (ba hàng đầu của ma trận 4 x 4), tối đa 16 xương
const N = MAU.length, DINH = /* glsl */`
  attribute vec4 aSon; attribute vec2 aXuong, aHang; uniform highp sampler2D uXuong;   // aXuong: hai xương gộp một số, phần của xương thứ hai
  mat4 khuc(float i) { ivec2 o = ivec2(int(i + .5) * 3, int(aHang.x + .5)); return transpose(mat4(texelFetch(uXuong, o, 0), texelFetch(uXuong, o + ivec2(1, 0), 0), texelFetch(uXuong, o + ivec2(2, 0), 0), vec4(0., 0., 0., 1.))); }
  mat4 gap() { float hai = aXuong.x, a = floor(hai / 16.); return khuc(a) * (1. - aXuong.y) + khuc(hai - a * 16.) * aXuong.y; }`;
export function vatLieu(xuong) {
  const u = { uXuong: { value: xuong }, uMau: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uChat: { value: Array.from({ length: N }, () => new THREE.Vector2()) } };
  const m = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .24 }); m.userData.u = u; m.customProgramCacheKey = () => 'nhanvat';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DINH}\nattribute float ao; flat varying vec2 vMau; varying float vSon, vAo;`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 gapX = gap(); objectNormal = mat3(gapX) * objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (gapX * vec4(position, 1.)).xyz; vMau = aSon.xy; vSon = aSon.z; vAo = ao;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec2 vMau; varying float vSon, vAo; uniform vec4 uMau[${N}]; uniform vec2 uChat[${N}];`)
      // đường ranh giữa hai màu tính theo khoảng cách nên lúc nào cũng sắc và mịn, không tùy lưới thưa hay dày; riêng má hồng thì tan dần
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float rong = fwidth(vSon) * .75 + 1e-5; int o1 = int(vMau.x + .5), o2 = int(vMau.y + .5); if (o2 == ${MAU.indexOf('ma')}) rong = .55;
        float phan = smoothstep(-rong, rong, vSon) * (o2 == ${MAU.indexOf('ma')} ? .85 : 1.); vec4 son = mix(uMau[o1], uMau[o2], phan); vec2 chat = mix(uChat[o1], uChat[o2], phan);
        diffuseColor.rgb = son.rgb * mix(.60, 1., smoothstep(.05, .70, vAo));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = son.a;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = chat.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .07;')   // chút sáng nền cho màu tươi ở phần khuất nắng
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= chat.y;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.30, 1.12, vAo); reflectedLight.indirectSpecular *= vAo * vAo; reflectedLight.directDiffuse *= mix(.78, 1., vAo); clearcoatSpecularIndirect *= vAo * vAo;');
  };
  return m;
}
export const vatLieuBong = xuong => {   // lượt vẽ bóng cũng phải gập theo xương
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customProgramCacheKey = () => 'nhanvat-bong';
  m.onBeforeCompile = s => { s.uniforms.uXuong = { value: xuong }; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DINH}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (gap() * vec4(position, 1.)).xyz;'); }; return m;
};
export function toMau(m, phe, doiThu) {
  const b = phe === 'trang' && doiThu === DOI.trang ? DOI.phe : BANG[phe], c = new THREE.Color(), { uMau, uChat } = m.userData.u;
  MAU.forEach((k, i) => { const [nham, kim, men] = CHAT[k]; c.set(b[k]); uMau.value[i].set(c.r, c.g, c.b, nham); uChat.value[i].set(kim, men); });
}

/* ---------- Đọc khối hình ---------- */
export async function taiKhoi() {
  const s = atob(await (await fetch(new URL('../assets/nhanvat.json', import.meta.url))).json()), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return Object.fromEntries(Object.entries(KHOI).map(([k, { o, v, i }]) => {
    const p = new Int16Array(a.buffer, o, v * 4), n = new Int8Array(a.buffer, o + v * 8, v * 3), x = new Uint8Array(a.buffer, o + v * 11, v * 5), kc = new Int8Array(a.buffer, o + v * 11, v * 5), P = new Float32Array(v * 3), M = new Float32Array(v * 3), bong = new Float32Array(v), son = new Float32Array(v * 4), xuong = new Float32Array(v * 2);
    for (let j = 0; j < v; j++) { for (let q = 0; q < 3; q++) { P[j * 3 + q] = p[j * 4 + q] / 32767 * 1.6; M[j * 3 + q] = n[j * 3 + q] / 127; } bong[j] = Math.max(0, p[j * 4 + 3] / 32767); son.set([x[j * 5], x[j * 5 + 1], kc[j * 5 + 2] / 127 * (x[j * 5 + 1] === MAU.indexOf('ma') ? 1 : TAM_SON), 0], j * 4); xuong.set([x[j * 5 + 3], x[j * 5 + 4] / 255], j * 2); }
    const g = new THREE.BufferGeometry(), dat = (ten, b, n) => g.setAttribute(ten, new THREE.BufferAttribute(b, n)); dat('position', P, 3); dat('normal', M, 3); dat('ao', bong, 1); dat('aSon', son, 4); dat('aXuong', xuong, 2); g.setIndex(new THREE.BufferAttribute(new Uint16Array(a.buffer, o + v * 16, i), 1)); return [k, g];
  }));
}
