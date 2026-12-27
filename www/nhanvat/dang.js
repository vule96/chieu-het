// Bộ quân nhân vật, phần dáng: mỗi loại quân là một hàm nhận trạng thái rồi xoay các khớp. Chỉ là phép tính, không đụng tới cảnh 3D.
// Mọi tư thế là các lượng từ 0 tới 1 cộng dồn vào nhau (đang đi, được chọn, sợ, mừng, xỉu...) nên chuyển từ dáng này sang dáng kia luôn mượt.
//   t: thời gian; pha: lệch nhịp riêng của từng quân; di: mức chạy; buoc: nhịp chân; lan: góc bánh xe; chon, tc: được chọn, bao lâu rồi; so: sợ; mung: ăn mừng; nga: ngã lăn ra; treo: bị nhấc lên;
//   nhin, nguoc: đầu quay ngang, ngẩng; nham: nhắm mắt; thu, dam: lấy đà, ra đòn; bep: bị đè bẹp; nem, vung, trong, che: chỉ lính trong đấu tay đôi: giơ giáo ngang vai, vung tay ném, tay đang trống, giơ khiên che trước mặt
import { XUONG } from './khoi.js';
const { sin, cos, abs, max, min, exp } = Math;
const TEN = Object.fromEntries(Object.entries(XUONG).map(([k, v]) => [k, Object.fromEntries(v.map((x, i) => [x[0], i]))]));
const D = new Float32Array(16 * 9), W = new Float32Array(16 * 12); let T = null;   // D: mỗi xương xoay x y z, dời x y z, co giãn x y z. W: ma trận 3 x 4 của từng xương. T: tên xương của loại quân đang tính

// Trục: x sang phải người xem, y lên trên, z về phía mặt nhân vật. Xoay x dương là chúi tới trước
const xoay = (n, x, y = 0, z = 0) => { const i = T[n] * 9; D[i] += x; D[i + 1] += y; D[i + 2] += z; };
const doi = (n, x, y, z = 0) => { const i = T[n] * 9 + 3; D[i] += x; D[i + 1] += y; D[i + 2] += z; };
const co = (n, x, y, z = x) => { const i = T[n] * 9 + 6; D[i] *= x; D[i + 1] *= y; D[i + 2] *= z; };
const lat = (n, a, y, z) => { xoay(n, a); const c = cos(a), s = sin(a); doi(n, 0, y - (y * c - z * s), z - (y * s + z * c)); };   // xoay quanh điểm (y, z) tính từ khớp
const nhip = (t, pha, chu, dai) => { const u = ((t / chu + pha) % 1) * chu / dai; return u < 1 ? sin(Math.PI * u) : 0; };   // cứ chu giây lại nhích một cái dài dai giây

const DANG = {
  p(s, a) {   // lính: hạ giáo rồi đâm; sợ thì núp sau khiên
    const b = s.di * a; xoay('chanT', -b + .5 * s.treo * sin(s.t * 9)); xoay('chanP', b - .5 * s.treo * sin(s.t * 9 + .6)); xoay('than', .14 * s.di + .20 * s.dam - .10 * s.thu);
    const gio = .35 * s.chon + 1.75 * s.mung + 1.1 * s.treo; xoay('tayT', -.25 * s.di + .55 * s.thu - .75 * s.dam + .06 * sin(s.t * 1.2 + s.pha), 0, -gio); doi('tayT', 0, 0, .13 * s.dam);
    xoay('giao', .25 * s.di + .95 * s.thu + .72 * s.dam, 0, gio * .92 - .30 * s.treo * sin(s.t * 8));   // cây giáo có khớp riêng ở bàn tay: giơ tay thì vẫn thẳng đứng, đâm thì chĩa ngang
    if (s.nem) { xoay('tayT', -1.6 * s.nem + 1.5 * s.vung); xoay('giao', 2.42 * s.nem, 0, -.22 * s.nem); doi('giao', 0, .12 * s.nem, -.05 * s.nem); xoay('than', -.08 * s.nem + .24 * s.vung, -.22 * s.nem + .40 * s.vung); co('giao', 1 - .999 * s.trong, 1 - .999 * s.trong); }
    xoay('tayP', -.35 * b * .6 - .75 * s.so - .35 * s.thu, 0, 1.7 * s.mung + 1.3 * s.treo + .10 * s.chon); doi('tayP', -.03 * s.so, .04 * s.so);
    if (s.che) { xoay('tayP', -1.0 * s.che, -.55 * s.che); doi('tayP', -.06 * s.che, .06 * s.che, .08 * s.che); xoay('than', .10 * s.che, 0); doi('goc', 0, -.02 * s.che); }
  },
  r(s, a) {   // xe tháp: bánh lăn thật, thân nảy trên trục, cờ bay
    const c = sin(s.t * 2.1 + s.pha), n = .5 + .5 * sin(s.t * 6.4); xoay('banhT', s.lan); xoay('banhS', s.lan); xoay('than', .05 * s.di * a - .16 * s.thu + .26 * s.dam, .16 * s.chon * sin(s.t * 3.2), .05 * s.mung * sin(s.t * 9 + s.pha) + .06 * s.treo * sin(s.t * 7));
    co('than', 1 - .05 * s.chon * n, 1 + .07 * s.chon * n); xoay('co', 0, .22 * c + .5 * s.di + .5 * s.mung * sin(s.t * 8), .10 * s.mung); xoay('co2', 0, .42 * sin(s.t * 2.1 + s.pha - 1.1) + .3 * s.di * sin(s.t * 17));
  },
  n(s) {   // ngựa: phi nước đại, chồm hai chân trước rồi giậm xuống
    const f = s.buoc, d = s.di, v = sin(s.t * 1.6 + s.pha), g = nhip(s.t, s.pha, 7.3, .9) * (1 - d) * (1 - s.thu), q = s.treo * sin(s.t * 10);
    xoay('chanTT', -.85 * d * sin(f) - .75 * g - 1.0 * s.thu - .5 * q); xoay('chanTP', -.85 * d * sin(f + .55) - 1.25 * s.thu + .5 * q); xoay('chanST', .80 * d * sin(f + .3) + .55 * s.thu + .4 * q); xoay('chanSP', .80 * d * sin(f + .85) + .55 * s.thu - .4 * q);
    xoay('than', .12 * d * cos(f)); doi('goc', 0, .05 * d * abs(sin(f))); lat('goc', -.62 * s.thu + .16 * s.dam, 0, -.2); xoay('dau', -.10 * d * cos(f) + .16 * d + .05 * sin(s.t * 1.1 + s.pha) + .35 * s.thu + .10 * sin(s.t * 6) * s.chon - .15 * s.mung);
    xoay('duoi', .75 * d + .30 * s.chon + .6 * s.mung, 0, .24 * v + .4 * s.mung * sin(s.t * 9)); xoay('duoi2', .10 * d, 0, .30 * sin(s.t * 1.6 + s.pha - .8)); xoay('tai', .45 * nhip(s.t, s.pha * 1.7, 4.1, .28) - .35 * s.so - .25 * d, 0, 0);
  },
  b(s, a) {   // voi: vẫy tai, đung đưa vòi; mừng thì giơ vòi; đánh thì quật ngang
    const d = s.di * a * .55, v = s.t * 1.25 + s.pha, y = .5 + .5 * sin(s.t * 1.7 + s.pha), g = .32 * y + .25 * s.chon + .5 * s.mung * (.5 + .5 * sin(s.t * 11)) - .35 * s.so, gio = max(s.mung, .55 * s.chon, .8 * s.treo), q = s.treo * sin(s.t * 7) * .4;
    xoay('chanTT', -d + q); xoay('chanSP', -d - q); xoay('chanTP', d - q); xoay('chanST', d + q); xoay('than', 0, 0, .045 * s.di * a); xoay('taiT', 0, g); xoay('taiP', 0, -g); xoay('duoi', .10 * s.di, 0, .3 * sin(s.t * 2.3 + s.pha));
    xoay('dau', -.22 * gio - .10 * max(s.thu, s.dam), -.85 * s.thu + .95 * s.dam, 0); xoay('voi1', -1.15 * gio - .95 * max(s.thu, s.dam), -.35 * s.thu + .5 * s.dam, .13 * sin(v) * (1 - gio)); xoay('voi2', -.55 * gio, 0, .18 * sin(v - .7)); xoay('voi3', -.5 * gio + .16 * sin(v - 1.2), 0, 0);
  },
  q(s, a) {   // Hậu: váy đưa theo người, giơ quyền trượng niệm phép
    const d = s.di; xoay('vay', .07 * d - .05 * s.dam, .05 * sin(s.t * .9 + s.pha) + .5 * s.mung * sin(s.t * 3.4), .05 * d * a + .10 * s.treo * sin(s.t * 6)); xoay('than', .05 * d, .07 * d * a, .018 * sin(s.t * 1.05 + s.pha)); co('vay', 1 + .03 * s.chon * (.5 + .5 * sin(s.t * 6.4)), 1);
    xoay('tayT', -.35 * s.dam, 0, -1.05 * s.thu - .45 * s.chon - 1.35 * s.mung - .8 * s.treo); xoay('khuyuT', -.10 * sin(s.t * 1.3 + s.pha) - .45 * s.thu + .75 * s.dam, 0, .35 * s.thu + .5 * s.mung); xoay('tayP', -.5 * s.so, 0, .9 * s.mung + .7 * s.treo);
  },
  k(s, a) {   // Vua: lạch bạch, râu rung, gõ quyền trượng
    const d = s.di; xoay('than', -.05 * s.chon, 0, .075 * d * a); doi('chanT', 0, .02 * d * max(0, a), .055 * d * a); doi('chanP', 0, .02 * d * max(0, -a), -.055 * d * a); xoay('choang', .11 * d + .03 * sin(s.t * 1.1 + s.pha) + .10 * s.mung * abs(sin(s.t * 5))); xoay('rau', .05 * sin(s.t * 1.7 + s.pha) - .10 * d + .22 * s.mung * sin(s.t * 10));
    xoay('tayT', -1.05 * s.thu + .30 * s.dam - .5 * s.chon - 1.0 * s.mung - .6 * s.so, 0, -.35 * s.mung - .5 * s.treo); xoay('khuyuT', -.55 * s.thu + .55 * s.dam - .10 * nhip(s.t, s.pha, 5.7, .5), 0, 0); xoay('tayP', -.4 * s.so - .5 * s.mung, 0, .5 * s.mung + .5 * s.treo);
  }
};
const CAO = { p: .16, r: .10, n: .14, b: .09, q: .12, k: .11 };   // nhảy mừng cao bao nhiêu

// Tính tư thế của một quân loại k ở trạng thái s, ghi vào ảnh xương b từ vị trí o
export function dang(k, s, b, o) {
  const X = XUONG[k], n = X.length; T = TEN[k]; for (let i = 0; i < n * 9; i++) D[i] = i % 9 < 6 ? 0 : 1;
  const a = sin(s.buoc), tho = sin(s.t * 2.1 + s.pha) * (1 - s.nga), song = 1 - s.nga;
  DANG[k](s, a);
  co('than', (1 - .007 * tho) * (1 + .03 * s.so), (1 + .015 * tho) * (1 - .06 * s.so));
  // nhún khi được chọn (tắt dần), nhảy khi mừng, run khi sợ, nhấp nhô khi chạy
  doi('goc', .007 * s.so * sin(s.t * 53 + s.pha), (.10 * abs(sin(s.tc * 6.4)) * exp(-1.1 * s.tc) + .012 * (1 + sin(s.t * 5))) * s.chon + CAO[k] * abs(sin(s.t * 5.2 + s.pha)) * s.mung + (k === 'r' ? .008 : .022) * s.di * abs(cos(s.buoc)), .006 * s.so * sin(s.t * 47));
  if (s.nga) { xoay('goc', 0, 0, -1.46 * s.nga); doi('goc', -.58 * s.nga, .25 * s.nga); }   // ngã nghiêng, nằm giữa ô của mình
  if (s.bep) co('goc', 1 + .42 * s.bep, 1 - .88 * s.bep);
  const dau = T.dau === undefined ? 'than' : 'dau', it = T.dau === undefined ? .45 : 1; xoay(dau, (-s.nguoc - .10 * s.so - .16 * s.mung) * it * song, s.nhin * it * song);
  // chớp mắt: vài giây một lần; sợ thì mở to
  const c = nhip(s.t, s.pha * 1.31, 3.1 + s.pha * .3, .15); co('mat', 1 + .10 * s.so, max(.09, 1 - max(c * 1.4, s.nham, s.nga)) * (1 + .16 * s.so), 1);

  for (let i = 0; i < n; i++) {
    const [, cha, px, py, pz] = X[i], j = i * 9, ca = cos(D[j]), sa = sin(D[j]), cb = cos(D[j + 1]), sb = sin(D[j + 1]), cc = cos(D[j + 2]), sc = sin(D[j + 2]), gx = D[j + 6], gy = D[j + 7], gz = D[j + 8], w = i * 12;
    const m0 = (cb * cc + sb * sa * sc) * gx, m1 = (sb * sa * cc - cb * sc) * gy, m2 = sb * ca * gz, m4 = ca * sc * gx, m5 = ca * cc * gy, m6 = -sa * gz, m8 = (cb * sa * sc - sb * cc) * gx, m9 = (sb * sc + cb * sa * cc) * gy, m10 = cb * ca * gz;
    const tx = px + D[j + 3] - m0 * px - m1 * py - m2 * pz, ty = py + D[j + 4] - m4 * px - m5 * py - m6 * pz, tz = pz + D[j + 5] - m8 * px - m9 * py - m10 * pz;
    if (cha < 0) { W[w] = m0; W[w + 1] = m1; W[w + 2] = m2; W[w + 3] = tx; W[w + 4] = m4; W[w + 5] = m5; W[w + 6] = m6; W[w + 7] = ty; W[w + 8] = m8; W[w + 9] = m9; W[w + 10] = m10; W[w + 11] = tz; }
    else for (let h = 0; h < 3; h++) { const p = cha * 12 + h * 4, x = W[p], y = W[p + 1], z = W[p + 2]; W[w + h * 4] = x * m0 + y * m4 + z * m8; W[w + h * 4 + 1] = x * m1 + y * m5 + z * m9; W[w + h * 4 + 2] = x * m2 + y * m6 + z * m10; W[w + h * 4 + 3] = x * tx + y * ty + z * tz + W[p + 3]; }
  }
  b.set(n < 16 ? W.subarray(0, n * 12) : W, o);
}
