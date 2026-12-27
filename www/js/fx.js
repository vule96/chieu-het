// Hoạt cảnh ăn quân, mảnh vỡ, hoa giấy và âm thanh (tự tổng hợp, không cần file).
const cl = t => Math.max(0, Math.min(1, t)), K = (t, a, b) => cl((t - a) / (b - a)), out = t => 1 - (1 - t) ** 3, inn = t => t * t * t, io = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, mix = (a, b, t) => a + (b - a) * t;
const FACE = p => (p.t === 'n' || p.t === 'b' ? (p.c === 'w' ? .28 : .28 + Math.PI) : 0) + p.spin;
const H = { p: .80, r: .905, n: 1.09, b: 1.15, q: 1.31, k: 1.516 }, RAD = { p: .27, r: .32, n: .32, b: .305, q: .345, k: .36 };

export function makeFx({ THREE, play, wood, chunks, S, poke, dpr, sfx }) {
  const V3 = THREE.Vector3, UP = new V3(0, 1, 0), ax = new V3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new V3();
  const lean = (p, d, a) => p.q.setFromAxisAngle(ax.set(d[1], 0, -d[0]), a);
  const topple = (p, x, z, d, a) => { const r = RAD[p.t]; lean(p, d, a); p.x = x + d[0] * r * (1 - Math.cos(a)); p.z = z + d[1] * r * (1 - Math.cos(a)); p.y = r * Math.sin(a); };

  /* ---------- Mảnh gỗ vỡ ---------- */
  let bits = []; const mid = new Map();
  function burst(p, d, pow, up, spread) {
    q1.setFromAxisAngle(UP, FACE(p));
    for (const k in chunks) {
      if (k[0] !== p.t) continue; const g = chunks[k];
      if (!mid.has(k)) { g.computeBoundingBox(); mid.set(k, g.boundingBox.getCenter(new V3())); }
      const m = new THREE.Mesh(g, wood[p.c]); m.castShadow = m.receiveShadow = true; m.userData.keep = true; play.add(m);
      const c = mid.get(k), w = c.clone().applyQuaternion(q1), R = Math.random, a = Math.atan2(w.z, w.x) + (R() - .5) * 1.4, s = spread * (.5 + R() * .8), f = pow * (.45 + R() * .75);
      bits.push({ m, c, q: q1.clone(), x: p.x + w.x, y: p.y + w.y * p.sy, z: p.z + w.z, vx: d[0] * f + Math.cos(a) * s, vy: up * (.45 + R() * .8) + w.y * 1.1, vz: d[1] * f + Math.sin(a) * s, w: new V3(R() - .5, R() - .5, R() - .5).normalize(), sp: 5 + R() * 13, t: 0, life: 1.25 + R() * .5 });
    }
  }

  /* ---------- Hoa giấy ---------- */
  const N = 170, fg = new THREE.PlaneGeometry(.085, .06), gold = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: .6, emissive: '#ffffff', emissiveIntensity: .12, side: THREE.DoubleSide }), N), CF = ['#2c7a5b', '#f4f7fa', '#8fd0b5', '#ffffff', '#7a5a4c', '#5fb894'].map(c => new THREE.Color(c));
  gold.count = 0; gold.frustumCulled = false; gold.visible = false; play.add(gold); let flakes = []; const mt = new THREE.Matrix4(), sc = new V3();
  const flake = (x, y, z, vx, vy, vz, life, g = 1.1) => { if (flakes.length < N) flakes.push({ x, y, z, vx, vy, vz, g, t: 0, life, a: Math.random() * 6, w: 5 + Math.random() * 9, s: .5 + Math.random() * .9, c: CF[Math.floor(Math.random() * 6)], ax: new V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize() }); };

  /* ---------- Bụi ---------- */
  const D = 60, dg = new THREE.BufferGeometry(), dp = new Float32Array(D * 3), da = new Float32Array(D * 2);
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('k', new THREE.BufferAttribute(da, 2));
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color('#e6edf4') }, px: { value: 1 } },
    vertexShader: 'attribute vec2 k;varying float a;uniform float px;void main(){a=k.x;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=k.y*px*projectionMatrix[1][1]/-p.z;}',
    fragmentShader: 'varying float a;uniform vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*smoothstep(1.,.1,d));}' }));
  dust.frustumCulled = false; dust.visible = false; dust.renderOrder = 8; play.add(dust); let puffs = [];
  const puff = (x, z, n, s, y = .05) => { for (let i = 0; i < n && puffs.length < D; i++) { const a = Math.random() * 6.28, f = s * (.5 + Math.random()); puffs.push({ x: x + Math.cos(a) * .2, y: y + Math.random() * .12, z: z + Math.sin(a) * .2, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: .25 + Math.random() * .5, t: 0, life: .45 + Math.random() * .35, s: .22 + Math.random() * .3 }); } };

  /* ---------- Vệt chém ---------- */
  const rg = new THREE.RingGeometry(.50, .98, 48, 3, 0, 2.7), rc = []; { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)) / 2.7, r = Math.hypot(p.getX(i), p.getY(i)), e = cl(1 - Math.abs(r - .80) / .22) * Math.sin(Math.PI * cl(a)) ** .7 * a; rc.push(e * .82, e * .92, e); } }
  rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
  const slash = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); slash.visible = false; slash.renderOrder = 9; play.add(slash);

  function tick(dt) {
    let on = false;
    bits = bits.filter(b => {
      b.t += dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const fl = Math.max(Math.abs(b.x), Math.abs(b.z)) < 4.65 ? .07 : -.36; if (b.y < fl) { b.y = fl; if (b.vy < -1.6) sfx('manh', Math.min(.25, -b.vy * .04)); b.vy *= -.30; b.vx *= .62; b.vz *= .62; b.sp *= .55; }
      b.q.premultiply(q2.setFromAxisAngle(b.w, b.sp * dt)); const s = 1 - K(b.t, b.life - .35, b.life); b.m.scale.setScalar(Math.max(.001, s)); b.m.quaternion.copy(b.q); v.copy(b.c).multiplyScalar(s).applyQuaternion(b.q); b.m.position.set(b.x - v.x, b.y - v.y, b.z - v.z);
      if (b.t >= b.life) { play.remove(b.m); return false; } return on = true;
    });
    flakes = flakes.filter(f => { f.t += dt; const dr = Math.exp(-dt * 1.7); f.vx = f.vx * dr + Math.sin(f.t * 5 + f.a) * dt * 1.5; f.vz = f.vz * dr + Math.cos(f.t * 4.3 + f.a * 2) * dt * 1.5; f.vy = f.vy * dr - f.g * dt; f.x += f.vx * dt; f.y = Math.max(.012, f.y + f.vy * dt); f.z += f.vz * dt; return f.t < f.life && (on = true); });
    gold.count = flakes.length; gold.visible = flakes.length > 0;
    flakes.forEach((f, i) => { const s = f.s * Math.min(1, f.t * 9) * (1 - K(f.t, f.life - .4, f.life)); gold.setMatrixAt(i, mt.compose(v.set(f.x, f.y, f.z), q1.setFromAxisAngle(f.ax, f.a + (f.y > .02 ? f.t : 0) * f.w), sc.set(s, s, s))); gold.setColorAt(i, f.c); }); gold.instanceMatrix.needsUpdate = true; if (gold.instanceColor) gold.instanceColor.needsUpdate = true;
    puffs = puffs.filter(p => { p.t += dt; const dr = Math.exp(-dt * 4); p.vx *= dr; p.vz *= dr; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; return p.t < p.life && (on = true); });
    dust.visible = puffs.length > 0; dg.setDrawRange(0, puffs.length); dust.material.uniforms.px.value = S.h * dpr() / 2;
    puffs.forEach((p, i) => { dp.set([p.x, p.y, p.z], i * 3); const u = p.t / p.life; da.set([.34 * (1 - u) * Math.min(1, u * 8), p.s * (1 + u * 1.6)], i * 2); }); dg.attributes.position.needsUpdate = dg.attributes.k.needsUpdate = true;
    return on;
  }
  function clear() { bits.forEach(b => play.remove(b.m)); bits = []; flakes = []; puffs = []; slash.visible = false; }

  /* ---------- Sáu kiểu ăn quân ---------- */
  // A ăn V tại ô (bx, bz). fn(t) đặt mọi vật theo thời gian t; marks là các mốc phát tiếng, tung mảnh.
  // from: ô gốc, chỉ có khi người chơi kéo thả (quân đã ở sẵn trên ô đích nên chỉ diễn phần cuối). trung: lúc va chạm, để phim quay chậm lại.
  function capture(A, V, [bx, bz], ghost, from) {
    const o = from || [A.x, A.z], L0 = Math.hypot(bx - o[0], bz - o[1]) || 1, k0 = from ? Math.min(1, .98 / L0) : 1, a = [bx - (bx - o[0]) * k0, bz - (bz - o[1]) * k0], L = L0 * k0, d = [(bx - a[0]) / L, (bz - a[1]) / L], vx = V.x, vz = V.z, h = H[V.t];
    const go = (s, y = 0) => { A.x = a[0] + d[0] * s; A.z = a[1] + d[1] * s; A.y = y; }, hide = () => { V.sx = V.sy = .0005; V.gone = true; };
    const shake = s => { S.shake = Math.max(S.shake, s); };
    const kind = {
      p() { // húc ngã
        const c = L - .54; return { dur: 1.12, trung: .33, marks: [[.33, () => { sfx('coc', 1); puff(vx, vz, 5, .8); shake(.03); }], [.70, () => { sfx('do', .7); puff(vx + d[0] * .6, vz + d[1] * .6, 8, .9); }], [1.04, () => sfx('dat', .9)]],
          fn(t) { const w = out(K(t, 0, .16)), l = inn(K(t, .16, .34)), r = K(t, .34, .5), g = io(K(t, .70, 1.06)); go(mix(mix(-.14 * w, c, l) - .08 * Math.sin(Math.PI * r), L, g), .16 * Math.sin(Math.PI * l) + .22 * Math.sin(Math.PI * g)); lean(A, d, -.16 * w * (1 - l) + .34 * Math.sin(Math.PI * K(t, .24, .52)));
            const f = K(t, .34, .72); topple(V, vx + d[0] * .10 * out(f), vz + d[1] * .10 * out(f), d, 1.66 * (f ** 2.1)); V.fx = K(t, .60, 1.0); } };
      },
      n() { // nhảy giẫm
        return { dur: 1.02, trung: .65, marks: [[.12, () => sfx('vut', .5)], [.56, () => sfx('coc', .8)], [.65, () => { burst(V, [0, 0], 0, 1.6, 2.5); hide(); sfx('vo', 1); puff(vx, vz, 16, 2); shake(.13); }]],
          fn(t) { const c = Math.sin(Math.PI * K(t, 0, .16)) * .13, u = K(t, .13, .56), s = K(t, .56, .65); A.sy = 1 - c - .16 * Math.sin(Math.PI * K(t, .65, .92)); A.sx = 1 + c * .5 + .07 * Math.sin(Math.PI * K(t, .65, .92));
            go(L * io(u), u < 1 ? 4 * 2.0 * u * (1 - u) + h * .84 * u : mix(h * .84, h * .2, s) * (1 - out(K(t, .65, .74)))); lean(A, d, u < 1 && u > 0 ? mix(-.42, .36, u) : .36 * (1 - s)); if (!V.gone) { V.sy = 1 - .78 * inn(s); V.sx = 1 + .30 * s; } } };
      },
      b() { // chém đôi
        const al = .5, n = [Math.sin(al), Math.cos(al), 0], c0 = n[1] * h * .56, th = FACE(V), dn = [Math.cos(al), -Math.sin(al)], dir = [dn[0] * Math.cos(th), -dn[0] * Math.sin(th)], G = { ...V, q: V.q.clone(), cut: [n[0], n[1], n[2], -c0], ghost: true }; let cut = false;
        const st = Math.max(0, L - .98); return { dur: 1.2, trung: .28, marks: [[.02, () => sfx('vut', .4)], [.25, () => { sfx('chem', 1); }], [.62, () => sfx('do', .6)], [1.1, () => sfx('dat', .9)]],
          fn(t) { const g = out(K(t, 0, .22)), e = io(K(t, .82, 1.13)); go(mix(st * g, L, e), .10 * Math.sin(Math.PI * e)); A.spin = 6.2832 * io(K(t, .16, .46)); lean(A, d, .20 * Math.sin(Math.PI * K(t, .16, .46)));
            const s = K(t, .23, .43); slash.visible = s > 0 && s < 1; if (slash.visible) { slash.position.set(vx, h * .56, vz); slash.rotation.set(0, 0, 0); slash.quaternion.setFromAxisAngle(UP, S.yaw - S.turn).multiply(q1.setFromAxisAngle(ax.set(1, 0, 0), -S.pitch * .75)).multiply(q2.setFromAxisAngle(ax.set(0, 0, 1), 1.9 - 3.9 * out(s))); slash.scale.setScalar(1.05); slash.material.opacity = 1; slash.material.color.setScalar(2.2 * Math.sin(Math.PI * s)); }
            if (t > .30 && !cut) { cut = true; V.cut = [-n[0], -n[1], -n[2], c0]; ghost(G); }
            if (cut) { const f = inn(K(t, .42, .80)), y = K(t, .56, .80), sl = f * h * .62; G.x = vx + dir[0] * sl; G.z = vz + dir[1] * sl; G.y = dn[1] * sl - y * y * h * .22; lean(G, dir, .75 * y * y); G.fx = K(t, .70, 1.0); V.fx = K(t, .78, 1.08); } } };
      },
      r() { // húc vỡ vụn
        const Tc = .24 + .09 + L * .028, c = L - .50; return { dur: Tc + .52, trung: Tc, marks: [[.16, () => sfx('gam', .8)], [Tc, () => { burst(V, d, 4.6, 2.0, 1.2); hide(); sfx('vo', 1.15); puff(vx, vz, 18, 2.2); shake(.20); }], [Tc + .3, () => sfx('dat', .7)]],
          fn(t) { const w = io(K(t, 0, .22)), g = K(t, .24, Tc) ** 2, e = out(K(t, Tc, Tc + .20)), s = Math.sin(Math.PI * K(t, Tc + .1, Tc + .4)); go(mix(mix(-.26 * w, c, g), L, e) + .07 * s); lean(A, d, -.09 * w * (1 - g) + .12 * g * (1 - e) - .05 * s); } };
      },
      q() { // tan thành hoa giấy
        const st = Math.max(0, L - 1.0); let last = 0; return { dur: 1.36, trung: .40, marks: [[.05, () => sfx('vut', .35)], [.30, () => sfx('vang', 1)], [1.28, () => sfx('dat', .9)]],
          fn(t) { const g = io(K(t, 0, .36)), e = io(K(t, 1.0, 1.32)); go(mix(st * g, L, e), .42 * Math.sin(Math.PI / 2 * K(t, 0, .3)) * (1 - K(t, 1.02, 1.32) ** 2)); A.spin = 6.2832 * io(K(t, 0, .5));
            const u = K(t, .30, 1.0); V.y = .55 * out(u); V.x = vx + Math.sin(t * 70) * .012 * (1 - u); V.spin = u * 1.5; V.fx = K(t, .36, .98); if (V.fx > 0 && V.fx < .97 && t - last > .016) { last = t; for (let i = 0; i < 4; i++) { const an = Math.random() * 6.28, y = V.y + Math.random() * h, r = .10 + .2 * (1 - y / 2); flake(vx + Math.cos(an) * r, y, vz + Math.sin(an) * r, -Math.sin(an) * 1.3 + Math.cos(an) * .5, .9 + Math.random() * 1.5, Math.cos(an) * 1.3 + Math.sin(an) * .5, .9 + Math.random() * .7); } } } };
      },
      k() { // gạt đổ
        const st = Math.max(0, L - .88), sd = [d[1], -d[0]]; return { dur: 1.26, trung: .52, marks: [[.30, () => sfx('dat', .5)], [.50, () => { sfx('coc', .9); }], [.90, () => { sfx('do', .7); puff(vx + sd[0] * .6, vz + sd[1] * .6, 8, .9); }], [1.2, () => sfx('dat', .9)]],
          fn(t) { const g = io(K(t, 0, .32)), e = io(K(t, .86, 1.23)); go(mix(st * g, L, e), .12 * Math.sin(Math.PI * g) + .12 * Math.sin(Math.PI * e)); lean(A, d, .46 * out(K(t, .34, .50)) * (1 - io(K(t, .54, .78))));
            const w = K(t, .50, .64), f = K(t, .64, .92); if (f <= 0) lean(V, d, .13 * Math.sin(Math.PI * w)); else topple(V, vx, vz, sd, 1.66 * f ** 2.1); V.fx = K(t, .82, 1.16); } };
      }
    }[A.t]();
    return { ...kind, end() { slash.visible = false; } };
  }
  const promote = p => { sfx('ken', .5); for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 * 2, r = .30; flake(p.x + Math.cos(a) * r, .1 + i / 46 * 1.2, p.z + Math.sin(a) * r, Math.cos(a) * 1.1 - Math.sin(a), 1.4 + Math.random(), Math.sin(a) * 1.1 + Math.cos(a), 1.2 + Math.random() * .6); } poke(); };
  const win = () => { sfx('vang', 1); for (let i = 0; i < 150; i++) flake((Math.random() - .5) * 8, 3.5 + Math.random() * 5, (Math.random() - .5) * 8, 0, -.4, 0, 3.4 + Math.random() * 1.6, .95); poke(); };
  return { capture, promote, win, tick, clear, burst, puff, flake, warm() { puff(0, 0, 1, 0); flake(0, -3, 0, 0, 0, 0, .1); } };
}

/* ---------- Âm thanh ---------- */
// Tiếng mưa: tính sẵn một đoạn tám giây (tiếng rào nhỏ và vài chục giọt rơi) rồi cho lặp, nên lúc chơi không tốn gì. to: 0 là tắt, đổi thì to nhỏ dần
let mua_ = null;
export function tiengMua(to) {
  try {
    if (!to && !mua_) return; ac ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    if (!mua_) {
      const R = ac.sampleRate, N = R * 8, b = ac.createBuffer(2, N, R);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c); let lo = 0, hi = 0, tr = 0; const lap = R / 2;   // nửa giây cuối trộn vào nửa giây đầu cho khỏi nghe chỗ nối
        const v = new Float32Array(N + lap); for (let i = 0; i < v.length; i++) { const n = Math.random() * 2 - 1; lo += (n - lo) * .16; hi += (lo - hi) * .012; tr += ((lo - hi) - tr) * .5; v[i] = tr * .62 + hi * 1.1; }
        for (let k = 0; k < 90; k++) { const a = Math.floor(Math.random() * (N - R * .1)), f = (900 + Math.random() * 2600) * 6.2832 / R, m = .05 + Math.random() * .13, g = 90 + Math.random() * 160; for (let i = 0; i < R * .06; i++) v[a + i] += Math.sin(i * f * (1 + i / R * 3)) * m * Math.exp(-i / R * g); }
        for (let i = 0; i < N; i++) d[i] = i < lap ? v[i] * (i / lap) + v[N + i] * (1 - i / lap) : v[i];
      }
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(ra()); s.start(); mua_ = g;
    }
    mua_.gain.setTargetAtTime(to, ac.currentTime, .6);
  } catch { /* không có âm thanh thì thôi */ }
}
// Mọi tiếng đi qua một đường chung trước khi ra loa, để phim trận đấu ghi lại được cả tiếng động lẫn nhạc
let tong = null; const ra = () => { if (!tong) { tong = ac.createGain(); tong.connect(ac.destination); } return tong; };
export function dayTieng() { try { ac ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const d = ac.createMediaStreamDestination(); ra().connect(d); return { stream: d.stream, bo() { try { ra().disconnect(d); } catch { } } }; } catch { return null; } }
// Nhạc nền cho phim: đàn gảy rải hợp âm, trầm gõ nhịp, thêm một câu nhạc ngắn lặp lại. Cứ soạn trước chừng một giây rưỡi nên phim dài bao nhiêu cũng vừa. Trả hàm tắt, nhận số giây nhỏ dần
export function nhacPhim() {
  try {
    ac ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const to = ac.createGain(), t0 = ac.currentTime + .06, B = 60 / 108, HOP = [[48, 52, 55], [43, 50, 55], [45, 52, 57], [41, 48, 57]], CAU = [76, 0, 79, 0, 84, 83, 79, 0, 76, 0, 74, 0, 79, 0, 0, 0, 72, 0, 76, 0, 81, 79, 76, 0, 77, 0, 76, 74, 72, 0, 0, 0];
    to.gain.setValueAtTime(.0001, t0); to.gain.exponentialRampToValueAtTime(1, t0 + .5); to.connect(ra());
    const not = (m, v, a, len, ty = 'triangle') => { const f = 440 * 2 ** ((m - 69) / 12), g = ac.createGain(); g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(v, a + .005); g.gain.exponentialRampToValueAtTime(.0001, a + len); g.connect(to); for (const [k, w, y] of [[1, 1, ty], [2.005, .22, 'sine']]) { const o = ac.createOscillator(), h = ac.createGain(); o.type = y; o.frequency.value = f * k; h.gain.value = w; o.connect(h).connect(g); o.start(a); o.stop(a + len + .02); } };
    let i = 0, den = Infinity; const soan = () => {   // i: móc đơn sắp soạn
      for (; ; i++) { const a = t0 + i * B / 2; if (a > Math.min(den, ac.currentTime + 1.6)) break; const [r, q, k] = HOP[(i >> 3) % 4], x = i % 8; not([r + 12, q + 12, k + 12, r + 24, k + 12, q + 12, r + 24, k + 12][x], .045, a, .42); if (x === 0 || x === 4) not(r - (x ? 5 : 0), .12, a, .55, 'sine'); if (i > 7) { const m = CAU[(i - 8) % 32]; if (m) not(m, .050, a, .60); } }
    }; soan(); const hen = setInterval(soan, 250);
    return (giay = .4) => { try { const n = ac.currentTime; den = n + giay; to.gain.cancelScheduledValues(n); to.gain.setValueAtTime(to.gain.value, n); to.gain.linearRampToValueAtTime(0, den); setTimeout(() => { clearInterval(hen); to.disconnect(); }, giay * 1000 + 100); } catch { clearInterval(hen); } };
  } catch { return () => { }; }
}
let ac = null, nb = null, lastT = {}, vo = false;   // vo: vó ngựa lộp cộp, hai cao độ thay nhau
export function sfx(n, vol = 1) {
  try {
    ac ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ac.currentTime + .004; if (t - (lastT[n] || 0) < .03) return; lastT[n] = t;
    const g = (v, a, e) => { const x = ac.createGain(); x.gain.setValueAtTime(.0001, a); x.gain.exponentialRampToValueAtTime(Math.max(.0002, v * vol), a + .003); x.gain.exponentialRampToValueAtTime(.0001, e); x.connect(ra()); return x; };
    const tone = (f, v, len, a = t, ty = 'sine', f2) => { const o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + len); o.connect(g(v, a, a + len)); o.start(a); o.stop(a + len + .02); };
    const hiss = (f, q, v, len, a = t, ty = 'bandpass', f2) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const b = ac.createBiquadFilter(); b.type = ty; b.Q.value = q; b.frequency.setValueAtTime(f, a); if (f2) b.frequency.exponentialRampToValueAtTime(f2, a + len); s.connect(b); b.connect(g(v, a, a + len)); s.start(a, Math.random() * .8); s.stop(a + len + .02); };
    const r = .95 + Math.random() * .1, go_ = (f, v, a) => { tone(f, v, .34, a, 'sine'); tone(f * 3.93, v * .30, .07, a); hiss(f * 2.2, 2, v * .5, .02, a); };   // thanh gỗ gõ vào nhau
    ({
      dat() { tone(315 * r, .20, .085); tone(742 * r, .09, .045); hiss(2100, 1.2, .16, .028); },
      coc() { tone(520 * r, .20, .07); tone(1180 * r, .10, .04); hiss(3000, 1, .22, .025); },
      do() { tone(165 * r, .30, .13, t, 'sine', 95); tone(410 * r, .08, .06); hiss(900, .8, .16, .05); },
      vo() { tone(120, .34, .20, t, 'sine', 52); for (let i = 0; i < 7; i++) hiss(900 + Math.random() * 3200, 2.2, .24 * (1 - i / 9), .03 + Math.random() * .05, t + i * .021 + Math.random() * .012); },
      manh() { tone((900 + Math.random() * 900), .30, .03); },
      chem() { hiss(1400, 1.4, .26, .20, t, 'bandpass', 6800); tone(2700, .035, .30, t + .03, 'triangle', 3300); },
      vut() { hiss(420, 1.1, .16, .26, t, 'bandpass', 1300); },
      gam() { hiss(130, .8, .42, .34, t, 'lowpass', 260); },
      go() { tone(690 * r, .13, .045); tone(1460 * r, .05, .025); hiss(2600, 1.4, .12, .018); },
      // bấm đồng hồ cờ vào ván; mõ gỗ mừng thắng
      ken() { tone(1500, .10, .03); hiss(3400, 1.6, .20, .02); hiss(900, 1, .14, .05, t + .03); go_(392, .16, t + .16); go_(523.25, .18, t + .30); },
      mung() { [392, 523.25, 659.25, 783.99, 659.25, 783.99, 1046.5].forEach((f, i) => go_(f, .20, t + [0, .13, .26, .39, .60, .73, .88][i])); go_(523.25, .14, t + .88); },
      bup() { tone(300 * r, .26, .12, t, 'sine', 760); hiss(1500, .7, .20, .16, t, 'bandpass', 500); },   // tan thành cụm khói
      moc() { tone(140, .40, .09, t, 'sine', 70); hiss(900, .8, .30, .05); hiss(3600, 1, .08, .03, t + .02); },   // đóng dấu
      /* nhân vật: b_ là tiếng chân, c_ là tiếng đáp khi được chọn; chữ sau là loại quân */
      b_p() { tone(230 * r, .10, .04, t, 'triangle', 150); hiss(1700, 1.2, .06, .02); }, b_r() { hiss(260, .8, .20, .10, t, 'lowpass', 150); tone(150 * r, .05, .05, t, 'triangle'); }, b_n() { const f = (vo = !vo) ? 900 : 660; tone(f * r, .14, .04); hiss(f * 3, 1.6, .08, .015); },
      b_b() { tone(82, .34, .11, t, 'sine', 44); hiss(280, .7, .12, .05); }, b_q() { hiss(2300, .9, .05, .08); }, b_k() { tone(165 * r, .16, .06, t, 'sine', 92); hiss(900, 1, .06, .025); },
      c_p() { tone(560, .13, .08, t, 'triangle', 760); }, c_r() { tone(170, .18, .12, t, 'triangle', 230); hiss(700, 1.4, .06, .06); }, c_n() { tone(430, .12, .07, t, 'triangle', 620); tone(620, .10, .10, t + .07, 'triangle', 480); }, c_b() { tone(150, .16, .10, t, 'triangle', 240); tone(240, .12, .16, t + .09, 'triangle', 330); },
      c_q() { tone(780, .09, .10, t, 'triangle', 980); tone(1170, .05, .16, t + .07); }, c_k() { tone(210, .17, .11, t, 'triangle', 180); tone(262, .13, .16, t + .10, 'triangle', 240); },
      /* đấu tay đôi */
      lao() { hiss(520, 1.2, .30, .20, t, 'bandpass', 2300); tone(150 * r, .16, .10, t, 'sine', 90); }, riu() { for (let i = 0; i < 3; i++) hiss(760 + i * 130, 1.6, .30 - i * .07, .055, t + i * .062, 'bandpass', 1900); tone(170 * r, .12, .08, t, 'sine', 100); },   // lao vút đi; rìu quay phần phật
      phap() { tone(240 * r, .42, .10, t, 'triangle', 110); hiss(1300, 1.2, .34, .06); tone(2100 * r, .06, .10, t + .01, 'triangle', 1700); },   // lưỡi thép bập vào gỗ
      no() { hiss(900, 1.1, .34, .05); tone(210 * r, .30, .12, t, 'triangle', 90); hiss(3200, 1.3, .16, .16, t + .01, 'bandpass', 900); },
      phao() { tone(120, .55, .30, t, 'sine', 38); hiss(300, .6, .60, .34, t, 'lowpass', 90); hiss(1800, .8, .22, .10); },
      no2() { tone(90, .50, .36, t, 'sine', 34); hiss(420, .5, .50, .42, t, 'lowpass', 80); for (let i = 0; i < 5; i++) hiss(1200 + Math.random() * 2600, 2, .14, .04, t + .04 + i * .03); },
      truong() { tone(980 * r, .12, .16, t, 'triangle', 420); tone(1960 * r, .05, .10, t, 'sine', 900); },
      trung() { tone(430 * r, .34, .09, t, 'triangle', 240); hiss(1700, 1.4, .30, .05); tone(1500, .10, .05, t + .02); }, dau() { tone(430, .30, .09, t, 'triangle', 240); hiss(1700, 1.4, .26, .05); tone(1760, .16, .22, t + .01); tone(2637, .09, .26, t + .03); },
      dinh() { tone(150, .50, .20, t, 'sine', 60); hiss(620, .8, .40, .10); }, go2() { tone(520 * r, .20, .05, t, 'triangle', 330); hiss(2300, 1.4, .16, .03); },
      nap() { hiss(1500, 2, .16, .05); tone(260, .10, .06, t + .02); hiss(1100, 2, .12, .06, t + .18); }, napxong() { tone(880, .12, .035); hiss(2600, 1.8, .22, .025); tone(620, .10, .04, t + .05); }, cham() { tone(130 * r, .26, .08, t, 'sine', 80); hiss(700, 1, .12, .04); },
      // chiêu riêng: giơ khiên, đòn đập vào khiên, lướt, lên tên sáng, lao tới, húc trúng, dịch chuyển, hồi xong chiêu
      khien() { hiss(700, 1.2, .26, .11, t, 'bandpass', 1900); tone(290 * r, .18, .10, t + .02, 'triangle', 430); }, keng() { tone(1240 * r, .20, .24, t, 'triangle', 1190); tone(1868 * r, .11, .32); tone(2790 * r, .05, .26); hiss(4200, 1.2, .24, .04); tone(170, .34, .11, t, 'sine', 84); },
      luot() { hiss(480, .9, .46, .24, t, 'bandpass', 3400); tone(210, .10, .16, t, 'sine', 420); }, xuyen() { [784, 1174.7, 1568].forEach((f, i) => { tone(f, .11, .24, t + i * .05, 'triangle'); tone(f * 2, .03, .18, t + i * .05); }); hiss(5600, 1, .07, .22, t + .05); },
      huc() { hiss(200, .8, .52, .44, t, 'lowpass', 520); tone(86, .34, .40, t, 'sine', 150); }, hum() { tone(120, .60, .28, t, 'sine', 40); hiss(520, .7, .52, .16); hiss(1900, 1.4, .24, .05); }, bien() { tone(500, .16, .22, t, 'sine', 1580); hiss(2200, 1.1, .26, .24, t, 'bandpass', 6400); tone(2093, .06, .30, t + .10); tone(2637, .04, .30, t + .15); }, hoi() { tone(1318.5, .07, .10); tone(1760, .05, .14, t + .055); },
      vaotran() { for (const f of [196, 294, 392]) tone(f, .13, .9, t, 'triangle'); hiss(5200, .6, .10, .5, t, 'highpass'); },
      // đàn gảy
      vang() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { const a = t + i * .075; tone(f, .085, .75, a, 'triangle'); tone(f * 2, .028, .32, a); tone(f * 3.01, .012, .16, a); }); }
    })[n]?.();
  } catch { /* không có âm thanh thì thôi */ }
}
