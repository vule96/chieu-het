// Hai thứ chỉ có ở Leo tháp: sương mù che những ô chưa nhìn thấy, và khung viền quanh bốn ô giữa của luật Đồi Vua.
export function taoLuatLa(THREE, root) {
  /* ---------- Sương: mỗi ô khuất bốn cụm mây mỏng nằm ngang ở bốn độ cao, trôi rất chậm; ô nào lộ ra thì mây ở đó tan dần ---------- */
  const M = 4, N = 64 * M, F = 'abcdefgh', dich = new Float32Array(64), con = new Float32Array(64), O = new Float32Array(N * 4), P = new Float32Array(N * 2); let g = null, song = false;
  const anhMay = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; let h = 5; const r = () => (h = h * 48271 % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() ** .7 * 30, u = 64 + Math.cos(a) * d, v = 64 + Math.sin(a) * d, s = 14 + r() * 20, q = x.createRadialGradient(u, v, 0, u, v, s); q.addColorStop(0, `rgba(255,255,255,${.16 + r() * .14})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }
    return new THREE.CanvasTexture(c);
  };
  function dung() {
    let h = 9; const r = () => (h = h * 48271 % 2147483647) / 2147483647; for (let i = 0; i < 64; i++) for (let j = 0; j < M; j++) { const k = i * M + j; O.set([i % 8 - 3.5 + (r() - .5) * .5, .10 + j * .19 + r() * .08, (i >> 3) - 3.5 + (r() - .5) * .5, 1.55 + r() * .5 - j * .12], k * 4); P[k * 2] = r() * 6.28; }
    const q = new THREE.PlaneGeometry(1, 1), b = new THREE.InstancedBufferGeometry(); b.index = q.index; b.setAttribute('position', q.attributes.position); b.setAttribute('uv', q.attributes.uv); b.setAttribute('aO', new THREE.InstancedBufferAttribute(O, 4)); b.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 2)); b.instanceCount = N;
    g = new THREE.Mesh(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uM: { value: anhMay() }, uC: { value: new THREE.Color('#dfe7ea') } },
      vertexShader: 'attribute vec4 aO;attribute vec2 aP;uniform float uT;varying vec2 vU;varying vec2 vA;void main(){vU=uv;vA=vec2(aP.y,aO.y);vec3 c=aO.xyz+vec3(sin(uT*.23+aP.x)*.13,sin(uT*.31+aP.x*1.7)*.05,cos(uT*.19+aP.x*2.3)*.13);float a=aP.x+uT*.05*sin(aP.x*9.);vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*(position.xy*aO.w);c.xz+=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(c,1.);}',
      fragmentShader: 'uniform sampler2D uM;uniform vec3 uC;varying vec2 vU;varying vec2 vA;void main(){float d=texture2D(uM,vU).a;gl_FragColor=vec4(uC*(.74+.40*vA.y),min(1.,d*1.15)*vA.x);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    g.frustumCulled = false; g.renderOrder = 7; g.name = 'suong'; root.add(g);
  }

  /* ---------- Khung Đồi Vua: một vòng men xanh lá nằm sát mặt bàn ---------- */
  let k = null;
  const dungKhung = () => {
    const v = (s, a, r) => { s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); return s; }, s = v(new THREE.Shape(), 1.065, .12); s.holes.push(v(new THREE.Path(), .985, .06));
    k = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .010, bevelSize: .010, bevelSegments: 3, curveSegments: 10 }).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2fbf82', emissive: '#2fbf82', emissiveIntensity: .35, roughness: .34, clearcoat: .8 })); k.position.y = .004; k.receiveShadow = true; root.add(k);
  };
  return {
    // khuat: các ô đang bị che, null là không có sương; doi: có khung quanh bốn ô giữa không; mau: màu sương cho hợp ánh sáng
    dat(khuat, doi, mau) {
      if (doi && !k) dungKhung(); if (k) k.visible = !!doi; if (khuat && !g) dung(); if (!g) return; if (mau) g.material.uniforms.uC.value.copy(mau); dich.fill(0); for (const s of khuat || []) dich[(8 - s[1]) * 8 + F.indexOf(s[0])] = 1; song = true;
    },
    // trả true khi sương đang hiện, để vòng vẽ biết là còn phải vẽ tiếp
    tick(t, dt) {
      if (!g || !song) return false; let con_ = false; const u = 1 - Math.exp(-dt * 3.4); for (let i = 0; i < 64; i++) { const e = dich[i] - con[i]; con[i] = Math.abs(e) < .004 ? dich[i] : con[i] + e * u; if (con[i] > 0) con_ = true; for (let j = 0; j < M; j++) P[(i * M + j) * 2 + 1] = con[i]; }
      g.geometry.attributes.aP.needsUpdate = true; g.material.uniforms.uT.value = t; g.visible = con_; return song = con_ || dich.some(x => x);
    }
  };
}
