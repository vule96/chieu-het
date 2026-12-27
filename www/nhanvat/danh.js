// Sáu kiểu ăn quân của bộ nhân vật, mỗi loại quân một kiểu. Quân bị ăn chỉ bị hất đi, xẹp hay hóa hoa giấy, không có cảnh máu me.
// Trả về {dur, trung, marks, fn, end} như capture() trong fx.js: fn(t) đặt mọi vật theo thời gian, marks là các mốc phát tiếng và ra đòn.
const cl = t => Math.max(0, Math.min(1, t)), K = (t, a, b) => cl((t - a) / (b - a)), io = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t, nua = t => Math.sin(Math.PI * t), huong = (x, z) => Math.atan2(x, z);

export function anQuan(doi, A, V, [bx, bz], from) {
  const { sfx, fx, S } = doi, a = A.nv, v = V.nv, vx = V.x, vz = V.z, o = from || [A.x, A.z], L0 = Math.hypot(bx - o[0], bz - o[1]) || 1, k0 = from ? Math.min(1, 1.1 / L0) : 1, x0 = bx - (bx - o[0]) * k0, z0 = bz - (bz - o[1]) * k0, L = L0 * k0, d = [(bx - x0) / L, (bz - z0) / L];
  // e: hướng từ chỗ ra đòn tới quân bị ăn (bắt tốt qua đường thì quân đó không nằm ở ô đích)
  const go = (s, y = 0) => { A.x = x0 + d[0] * s; A.z = z0 + d[1] * s; A.y = y; }, tam = (g, n = 1) => { const st = Math.max(0, L - g); return [st, .14 + .13 * st * n]; }, rung = s => { S.shake = Math.max(S.shake, s); };
  let e = [vx - x0, vz - z0]; const ngam = st => { e = [vx - x0 - d[0] * st, vz - z0 - d[1] * st]; const n = Math.hypot(...e) || 1; e = [e[0] / n, e[1] / n]; }, an = () => { V.sx = V.sy = .0005; V.gone = true; };
  const bat = (toi, len, ngang = 0) => { if (V.gone) return; doi.hat(V, { x: e[0] * toi + e[1] * ngang, y: len, z: e[1] * toi - e[0] * ngang }); an(); };
  V.so = 1; V.huong = huong(x0 - vx, z0 - vz);
  const kieu = {
    p() {   // đâm giáo
      const [st, T] = tam(.66); ngam(st); return { dur: T + .86, trung: T + .20, marks: [[T + .20, () => { sfx('coc', 1); fx.puff(vx, vz, 5, .8); bat(2.3, 2.6); }], [T + .78, () => sfx('dat', .8)]],
        fn(t) { A.huong = t < T + .4 ? huong(...e) : null; const w = io(K(t, T + .44, T + .80)); go(mix(st * io(K(t, 0, T)), L, w), .05 * nua(w)); a.thu = K(t, T - .10, T + .08) * (1 - K(t, T + .42, T + .62)); a.dam = -.35 * nua(K(t, T, T + .16)) + 1.1 * nua(K(t, T + .12, T + .40)); } };
    },
    n() {   // nhảy lên đè bẹp
      ngam(0); return { dur: 1.18, trung: .58, marks: [[.14, () => sfx('vut', .5)], [.58, () => { sfx('dinh', .9); rung(.08); fx.puff(vx, vz, 10, 1.4); v.nham = 1; }], [.86, () => { an(); sfx('bup', .9); fx.puff(vx, vz, 12, 1.5); }], [1.0, () => sfx('dat', .8)]],
        fn(t) { A.huong = huong(...d); const u = K(t, .14, .58), x = K(t, .56, .64); a.thu = nua(K(t, 0, .30)) * .9 + nua(K(t, .60, .86)) * .55; a.dam = K(t, .46, .58) * (1 - K(t, .62, .74)); go(L * io(u), u < 1 ? 4 * 1.25 * u * (1 - u) + .10 * u : .10 * (1 - K(t, .84, .92))); v.bep = x; if (!V.gone) V.sx = V.sy = 1; } };
    },
    b() {   // quật vòi
      const [st, T] = tam(.92, 1.15); ngam(st); return { dur: T + 1.0, trung: T + .31, marks: [[T + .22, () => sfx('vut', .7)], [T + .31, () => { sfx('coc', 1); sfx('dinh', .5); rung(.05); fx.puff(vx, vz, 7, 1); bat(1.7, 3.3, 2.7); }], [T + .92, () => sfx('dat', .9)]],
        fn(t) { A.huong = t < T + .5 ? huong(...e) : null; const w = io(K(t, T + .55, T + .95)); go(mix(st * io(K(t, 0, T)), L, w)); a.thu = io(K(t, T - .12, T + .16)) * (1 - K(t, T + .18, T + .28)); a.dam = K(t, T + .20, T + .34) * (1 - io(K(t, T + .46, T + .72))); } };
    },
    r() {   // lấy đà rồi húc
      const Tc = .32 + .16 + L * .05, c = L - .52; ngam(0); return { dur: Tc + .52, trung: Tc, marks: [[.24, () => sfx('gam', .8)], [Tc, () => { sfx('dinh', 1); rung(.14); fx.puff(vx, vz, 14, 2); bat(4.0, 2.9); }], [Tc + .34, () => sfx('dat', .7)]],
        fn(t) { A.huong = huong(...d); const w = io(K(t, 0, .28)), g = K(t, .32, Tc) ** 2, x = out(K(t, Tc, Tc + .22)), s = nua(K(t, Tc + .12, Tc + .42)); go(mix(mix(-.30 * w, c, g), L, x) + .06 * s); a.thu = w * (1 - K(t, .34, .5)); a.dam = g * (1 - K(t, Tc, Tc + .2)); } };
    },
    q() {   // niệm phép, quân kia bay lên hóa hoa giấy
      const [st, T] = tam(1.08); ngam(st); let truoc = 0; return { dur: T + 1.32, trung: T + .20, marks: [[T + .12, () => sfx('vang', 1)], [T + 1.24, () => sfx('dat', .8)]],
        fn(t) { A.huong = t < T + .86 ? huong(...e) : null; const w = io(K(t, T + .90, T + 1.26)), u = K(t, T + .16, T + .88); go(mix(st * io(K(t, 0, T)), L, w)); a.thu = io(K(t, T - .06, T + .16)) * (1 - K(t, T + .80, T + .98)); a.dam = .8 * nua(K(t, T + .10, T + .44));
          V.y = .62 * out(u); V.huong = huong(x0 - vx, z0 - vz) + 13 * u * u; V.sx = V.sy = Math.max(.0005, 1 - u ** 3); v.nham = u > .05 ? 1 : 0; if (u >= 1) an();
          if (u > .05 && u < .98 && t - truoc > .02) { truoc = t; for (let i = 0; i < 4; i++) { const g = Math.random() * 6.28, r = .12 + .12 * Math.random(); fx.flake(vx + Math.cos(g) * r, V.y + Math.random() * .8 * V.sy, vz + Math.sin(g) * r, -Math.sin(g) * 1.2, .8 + Math.random() * 1.3, Math.cos(g) * 1.2, .9 + Math.random() * .6); } } } };
    },
    k() {   // gõ quyền trượng hai cái
      const [st, T] = tam(.86, 1.3); ngam(st); return { dur: T + 1.22, trung: T + .56, marks: [[T + .26, () => { sfx('coc', .9); v.nham = 1; }], [T + .56, () => { sfx('dinh', .9); fx.puff(vx, vz, 8, 1); rung(.04); }], [T + .74, () => { an(); sfx('bup', .9); fx.puff(vx, vz, 10, 1.2); }], [T + 1.14, () => sfx('dat', .9)]],
        fn(t) { A.huong = t < T + .74 ? huong(...e) : null; const w = io(K(t, T + .78, T + 1.16)); go(mix(st * io(K(t, 0, T)), L, w)); const g1 = K(t, T, T + .16), h1 = K(t, T + .18, T + .27), g2 = K(t, T + .30, T + .45), h2 = K(t, T + .47, T + .56); a.thu = g1 * (1 - h1) + g2 * (1 - h2); a.dam = nua(K(t, T + .18, T + .36)) + nua(K(t, T + .47, T + .70));
          v.bep = .30 * h1 * (1 - .5 * g2) + .70 * h2; } };
    }
  }[A.t]();
  return { ...kieu, end() { A.huong = V.huong = null; V.so = undefined; a.thu = a.dam = v.bep = v.nham = 0; if (!V.gone) an(); } };
}
