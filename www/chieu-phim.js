// Phim trận đấu: diễn lại vài pha đẹp nhất bằng máy quay riêng, chậm lại đúng lúc va chạm, ghép chữ, con dấu và nhạc lên một khung 1920 x 1080, và ghi lại ngay trong lúc đang chiếu.
// Chọn pha và đặt máy nằm ở phim-pha.js. Mỗi khung hình: bàn 3D vẽ xong thì ghep() chép sang khung phim rồi vẽ chữ đè lên, nên thứ người xem thấy đúng là thứ nằm trong file.
import { setBoard } from './board.js';
import { t, lang } from './lang.js';
import { dayTieng, nhacPhim } from './js/fx.js';
import { chonPha, gocQuay, KIEU, em, xz } from './phim-pha.js';
import { UI, the, nut } from './manh.js';

const W = 1920, H = 1080, VIEN = 118, CHO = .60, GIU = .70, MO_DAU = 3.0, KET = 3.6, NOI = .22;   // vien đen trên dưới; chờ trước khi quân lao đi; nán lại sau khi xong; tựa đề; đoạn kết; tối dần giữa hai cảnh (giây)
// Kiểu file theo thứ tự ưu tiên: mp4 H.264 mở được ở mọi nơi (64002A: khung 1080 dòng, 60 hình một giây), rồi tới các kiểu khác. hong: kiểu đã thử mà máy này không ghi ra được gì
const LOAI = ['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.42E02A,mp4a.40.2', 'video/mp4;codecs=avc1.64002A,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], hong = new Set();
export const loaiGhi = () => typeof MediaRecorder === 'undefined' ? null : LOAI.find(x => !hong.has(x) && MediaRecorder.isTypeSupported(x)) || null;
const anh = f => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = UI + f + '.webp'; });
const nhin = (x, y, z, a, b, c, fov) => ({ x, y, z, yaw: Math.atan2(x - a, z - c), pitch: Math.atan2(b - y, Math.hypot(a - x, c - z)), roll: 0, fov, k: 1, gun: null });

// van: {start, moves, me, flip, lv, toi, dich: tên hai bên, ket: {chu, kieu, nho}}; am: có tiếng không; luu(blob, đuôi) lưu file, trả câu báo. Trả về khi người xem đóng phim
export async function chieuPhim({ stage, el, van, am, luu }) {
  const pha = chonPha(van), S = stage.S, cu = { fx: S.fx, sound: S.sound, amb: S.ambient }; if (!pha.length) return false;
  el.hidden = false; el.innerHTML = `<canvas width="${W}" height="${H}"></canvas><i class="tien"></i><div class="goc">${nut('pDong', 'dong', t('Đóng phim', 'Close'))}</div><div class="lenh-phim"></div>`;
  const can = el.firstChild, x = can.getContext('2d', { alpha: false }), tien = el.querySelector('.tien'), lenh = el.querySelector('.lenh-phim'), [logo, toi, dich, muc] = await Promise.all([anh('logo-' + lang()), anh('nv-toi'), anh('nv-' + van.lv), anh('muc')]);
  await Promise.all(['400 60px "Patrick Hand"', '700 60px Fraunces', '800 60px "Barlow Condensed"'].map(f => document.fonts.load(f, 'Mã ăn Hậu ĐÚNG').catch(() => { })));
  stage.finish(); S.fx = true; S.sound = am; S.flat = 0; stage.quayPhim(globalThis.__PHIM || [W, H]);

  /* ---------- Kịch bản ---------- */
  const dung = [], canh = [{ k: 'mo', dai: MO_DAU }, ...pha.map(p => { const g = gocQuay(p, dung, S.nv ? 1 : 1.16); dung.push(g.kieu); return { k: 'pha', p, g }; }), { k: 'ket', dai: KET }]; let i = -1, tc = 0, c = null, toiMo = 1, xong = false, dong = null, mayGhi = null, manh = [], file = null, tieng = null, tatNhac = null;
  const dai = c => c.dai || (c.p.het ? 6.2 : 4.3), tong = canh.reduce((s, c) => s + dai(c), 0), tienDo = () => (canh.slice(0, i).reduce((s, c) => s + dai(c), 0) + Math.min(1, tc / dai(c)) * dai(c)) / tong;   // độ dài một pha chỉ là ước chừng, chỉ dùng cho vạch tiến độ
  const bay = (fen, o = {}) => setBoard({ fen, flip: van.flip, last: null, who: null, arrows: [], marks: {}, sach: true, ...o });
  function vao(n) {
    i = n; tc = 0; c = canh[n]; S.nhip = 1; if (S.nv) S.nv.ket = null; if (c.k === 'mo') bay(van.start); else if (c.k === 'pha') { bay(c.p.fen); c.A = stage.piece(c.p.tu); c.da = false; c.rong = 0; c.va = c.do = c.K = undefined; } else tatNhac?.(KET - .3);
  }
  const veTinh = (goc, xa, cao) => nhin(Math.cos(goc) * xa, cao, Math.sin(goc) * xa, 0, .1, 0, 38), pheToi = van.flip ? -1 : 1;
  // Máy quay và tình tiết của khung này. dt là thời gian thật
  function quay(dt) {
    tc += dt; if (!xong) tien.style.setProperty('--w', tienDo() * 100 + '%');
    if (c.k !== 'pha') {
      const u = tc / c.dai; toiMo = Math.max(1 - tc / .5, !xong && c.k === 'mo' ? (tc - c.dai + NOI) / NOI : 0, 0); if (c.k === 'mo' && tc >= c.dai) vao(1); else if (c.k === 'ket' && !xong && tc >= c.dai) het();
      return c.k === 'mo' ? veTinh(pheToi * (1.05 - .30 * em(Math.min(1, u))), 8.2 - 1.2 * em(Math.min(1, u)), 3.9 - .9 * em(Math.min(1, u))) : veTinh(pheToi * (.62 + tc * .10), 7.3, 3.3);
    }
    const { p, g, A } = c, cl = stage.clip, trung = cl?.trung;
    if (!c.da && tc >= CHO) { c.da = true; bay(p.sau, { last: [p.tu, p.den], animate: true }); }
    const cham = trung !== undefined && cl.t > trung - .13 && cl.t < trung + .34 ? .27 : 1; S.nhip += (cham - S.nhip) * (1 - Math.exp(-dt * 16)); if (trung !== undefined && cl.t >= trung && c.va === undefined) c.va = tc;
    if (c.da && !stage.busy) { if (!c.rong) { c.va ??= tc; if (p.het) { c.K = vua(p); if (S.nv) stage.ketThuc(p.mau, p.mau === van.me); else c.do = 0; } } c.rong += dt; }
    if (c.do !== undefined && c.K) { c.do = Math.min(1, c.do + dt * 1.15); nga(c.K, c.do); }
    const giu = p.het ? 2.3 : GIU, dai = CHO + 3.3 + giu, u = Math.min(1, tc / dai), di = A && g.g.L ? Math.max(0, Math.min(1, ((A.x - g.g.a[0]) * g.g.d[0] + (A.z - g.g.a[1]) * g.g.d[1]) / g.g.L)) : 1; toiMo = Math.max(1 - tc / NOI, (c.rong - giu + NOI) / NOI, 0);
    if (c.rong >= giu) { vao(i + 1); return quay(0); }
    let [X, Y, Z, a, b, d, f] = KIEU[g.kieu](g.g, u, g.e, di); if (A) b += A.y * .45;
    if (p.het && c.rong) { const [kx, kz] = [c.K.x, c.K.z], w = em(Math.min(1, c.rong / 1.1)), r = 1.9, h = Math.atan2(Z - kz, X - kx) + c.rong * .12 * g.e; X += (kx + Math.cos(h) * r - X) * w; Z += (kz + Math.sin(h) * r - Z) * w; Y += (.98 - Y) * w; a += (kx - a) * w; b += (.46 - b) * w; d += (kz - d) * w; f += (42 - f) * w; }   // chiếu hết: máy lia sang Vua đang gục
    return nhin(X, Y, Z, a, b, d, f);
  }
  const vua = p => stage.piece((s => { const f = p.sau.split(' ')[0].split('/'); for (let r = 0; r < 8; r++) { let q = 0; for (const h of f[r]) { if (/\d/.test(h)) q += +h; else { if (h === s) return 'abcdefgh'[q] + (8 - r); q++; } } } })(p.mau === 'w' ? 'k' : 'K'));
  const nga = (k, u) => { const [x0, z0] = xz(k.sq), a = 1.52 * u * u, r = .36; k.q.set(Math.sin(a / 2), 0, 0, Math.cos(a / 2)); k.x = x0; k.z = z0 + r * (1 - Math.cos(a)); k.y = r * Math.sin(a); };   // Vua gỗ đổ xuống về phía người xem

  /* ---------- Ghép hình ---------- */
  const mo = x.createRadialGradient(W / 2, H * .48, H * .42, W / 2, H * .5, W * .62); mo.addColorStop(0, '#0000'); mo.addColorStop(1, '#120a07b8');
  const giay = (X, Y, w, h, xoay, ve) => { x.save(); x.translate(X, Y); x.rotate(xoay); x.shadowColor = '#0009'; x.shadowBlur = 26; x.shadowOffsetY = 12; x.fillStyle = '#f0f4f4'; x.fillRect(0, 0, w, h); x.shadowColor = '#0000'; ve(); x.restore(); };
  const dauAnh = new Map(), conDau = (chu, mau, co) => { const k = chu + mau + co; if (dauAnh.has(k)) return dauAnh.get(k); const c2 = document.createElement('canvas'), y = c2.getContext('2d'), f = `800 ${co}px "Barlow Condensed"`; y.font = f; const w = y.measureText(chu).width, le = co * .32; c2.width = w + le * 2 + 12; c2.height = co * 1.32 + 12; y.font = f; y.fillStyle = y.strokeStyle = mau; y.lineWidth = co * .085; y.textBaseline = 'middle'; y.beginPath(); y.roundRect(6 + y.lineWidth / 2, 6 + y.lineWidth / 2, c2.width - 12 - y.lineWidth, c2.height - 12 - y.lineWidth, co * .18); y.stroke(); y.fillText(chu, 6 + le, c2.height / 2 + co * .02); if (muc) { y.globalCompositeOperation = 'destination-in'; y.fillStyle = y.createPattern(muc, 'repeat'); y.fillRect(0, 0, c2.width, c2.height); } dauAnh.set(k, c2); return c2; };
  const dongDau = (d, X, Y, u) => { if (u <= 0) return; const s = u < .7 ? 1.9 - 1.36 * u : u < 1 ? .95 + .17 * (u - .7) : 1; x.save(); x.globalAlpha = Math.min(1, u * 1.6); x.translate(X, Y); x.rotate(-.10); x.scale(s, s); x.drawImage(d, -d.width / 2, -d.height / 2); x.restore(); };
  const mat = (img, X, Y, r, nen) => { x.save(); x.shadowColor = '#0008'; x.shadowBlur = 24; x.shadowOffsetY = 10; x.fillStyle = '#c9d2d1'; x.beginPath(); x.arc(X, Y, r + 9, 0, 7); x.fill(); x.shadowColor = '#0000'; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = nen; x.fill(); x.clip(); if (img) x.drawImage(img, X - r * 1.18, Y - r * .94, r * 2.36, r * 2.36 * img.height / img.width); x.restore(); };
  const chu = (s, X, Y, f, mau, canh_ = 'left') => { x.font = f; x.fillStyle = mau; x.textAlign = canh_; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); }, doDai = (s, f) => { x.font = f; return x.measureText(s).width; };
  function ghep() {
    const gl = stage.renderer.domElement; x.drawImage(gl, 0, 0, gl.width, gl.height, 0, 0, W, H); x.fillStyle = mo; x.fillRect(0, 0, W, H); const vao_ = u => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
    x.fillStyle = '#0b0706'; x.fillRect(0, 0, W, VIEN); x.fillRect(0, H - VIEN, W, VIEN);
    if (c.k === 'pha') {
      const { p } = c, f1 = '400 74px "Patrick Hand"', nho = t(`Nước ${p.so}, ${p.mau === van.me ? 'bạn' : van.dich}`, `Move ${p.so}, ${p.mau === van.me ? 'you' : van.dich}`), w = Math.max(doDai(p.ten, f1), doDai(nho, '400 40px "Patrick Hand"')) + 96, u = vao_((tc - .12) / .45), ra = vao_((c.rong - (p.het ? 2.3 : GIU) + .3) / .3);
      giay(-w + (w + 74) * u - ra * (w + 90), H - VIEN - 196, w, 158, -.012, () => { chu(nho, 48, 56, '400 40px "Patrick Hand"', '#5b6b74'); chu(p.ten, 46, 126, f1, '#22313b'); });
      const d = conDau((p.het ? t('Chiếu hết', 'Checkmate') : p.kn).toUpperCase(), p.mau === van.me ? '#1f8a58' : '#cf3629', 78), sau = c.va === undefined ? 0 : (tc - c.va - .12) / .26; if (!ra && sau > 0) { const X = 74 + w + 40 + d.width / 2, Y = H - VIEN - 112; giay(X - d.width / 2 - 22, Y - d.height / 2 - 6, (d.width + 44) * Math.min(1, vao_(sau * 1.5)), d.height + 14, -.03, () => { }); dongDau(d, X, Y, sau); }
    } else if (c.k === 'mo') {
      const u = vao_(tc / .7), lw = 760, lh = logo ? lw * logo.height / logo.width : 300; x.globalAlpha = u; if (logo) x.drawImage(logo, W / 2 - lw / 2, 176 - (1 - u) * 60, lw, lh); const v = vao_((tc - .45) / .6), f = '700 66px Fraunces', wt = doDai(van.toi, f), wd = doDai(van.dich, f), Y = 760; x.globalAlpha = v;
      giay(W / 2 - 560, Y - 116 + (1 - v) * 40, 1120, 232, -.008, () => { mat(toi, 150, 116, 84, '#8fa39f'); mat(dich, 970, 116, 84, { de: '#6d9aa6', vua: '#7f9b82', kho: '#9a8a7c', gm: '#6f7f8f' }[van.lv]); chu(van.toi, 270, 138, f, '#22313b'); chu(van.dich, 850, 138, f, '#22313b', 'right'); chu(t('đấu', 'vs'), 560 + (wt - wd) / 2, 136, '400 58px "Patrick Hand"', '#5b6b74', 'center'); }); x.globalAlpha = 1;
    } else {
      const v = vao_(tc / .5); giay(W / 2 - 470, 320 + (1 - v) * 60, 940, 420, -.010, () => { chu(van.ket.nho, 470, 346, '400 60px "Patrick Hand"', '#40505b', 'center'); chu(`${t('Chiếu Hết', 'Checkmate')}, ${new Date().toLocaleDateString(t('vi-VN', 'en-GB'))}`, 470, 400, '400 38px "Patrick Hand"', '#5b6b74', 'center'); }); dongDau(conDau(van.ket.chu.toUpperCase(), { dung: '#1f8a58', khoan: '#cf3629', tam: '#4c6573' }[van.ket.kieu], 150), W / 2, 468, (tc - .35) / .3);
    }
    if (toiMo > 0) { x.fillStyle = `rgba(8,5,4,${Math.min(1, toiMo)})`; x.fillRect(0, 0, W, H); }
  }

  /* ---------- Ghi và điều khiển ---------- */
  function ghi() {
    const loai = loaiGhi(); if (!loai || file || !can.captureStream) return; try {
      const st = can.captureStream(60); tieng = am ? dayTieng() : null; if (tieng) st.addTrack(tieng.stream.getAudioTracks()[0]); manh = []; const m = mayGhi = new MediaRecorder(st, { mimeType: loai, videoBitsPerSecond: 14e6, audioBitsPerSecond: 16e4 });
      m.ondataavailable = e => e.data.size && manh.push(e.data); m.onstop = () => { tieng?.bo(); tieng = null; if (m !== mayGhi || !xong) return; const b = new Blob(manh, { type: loai.split(';')[0] }); if (b.size > 2e4) file = b; else hong.add(loai); veLenh(file || !loaiGhi() ? '' : t('Chưa ghi được video. Bấm Chiếu lại để thử cách khác.', 'The video was not recorded. Press Play again to try another way.')); }; m.onerror = () => hong.add(loai); m.start(500);
    } catch (e) { console.error(e); hong.add(loai); mayGhi = null; }
  }
  const an = () => { if (mayGhi?.state === 'recording' && document.hidden) mayGhi.pause(); else if (mayGhi?.state === 'paused' && !document.hidden) mayGhi.resume(); };
  function batDau() { xong = false; lenh.innerHTML = ''; el.classList.remove('xong'); el.classList.toggle('ghi', !file && !!loaiGhi()); tatNhac?.(); tatNhac = am ? nhacPhim() : null; vao(0); ghi(); }
  function het() { xong = true; el.classList.add('xong'); el.classList.remove('ghi'); if (mayGhi?.state !== 'inactive' && mayGhi && !file) setTimeout(() => mayGhi.state !== 'inactive' && mayGhi.stop(), 60); veLenh(); }
  const veLenh = (bao = '') => { lenh.innerHTML = `${bao ? `<p>${bao}</p>` : ''}${file && luu ? the('pLuu', t('Lưu video', 'Save video'), { chinh: 1, icon: 'tai' }) : ''}${the('pLai', t('Chiếu lại', 'Play again'), { icon: 'lai' })}${the('pDong', t('Đóng', 'Close'))}`; };
  const bam = async e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) e.stopPropagation(); if (a === 'pDong') dong(); else if (a === 'pLai') batDau(); else if (a === 'pLuu') { const n = e.target.closest('button'); n.disabled = true; veLenh(await luu(file, file.type.includes('mp4') ? 'mp4' : 'webm')); } }, phimTat = e => { if (e.key === 'Escape') { e.stopPropagation(); dong(); } };
  el.addEventListener('click', bam); document.addEventListener('visibilitychange', an); addEventListener('keydown', phimTat, true);
  if (globalThis.__STILL) globalThis.T_phim = { canh, can, get i() { return i; }, get tc() { return tc; }, get xong() { return xong; }, get file() { return file; } };
  S.onEye = ghep; batDau(); stage.firstPerson(quay); await new Promise(ok => { dong = ok; });

  el.removeEventListener('click', bam); document.removeEventListener('visibilitychange', an); removeEventListener('keydown', phimTat, true); tatNhac?.(); if (mayGhi && mayGhi.state !== 'inactive') { xong = false; mayGhi.stop(); }
  S.onEye = null; stage.finish(); stage.firstPerson(null); S.nhip = 1; if (S.nv) S.nv.ket = null; Object.assign(S, { fx: cu.fx, sound: cu.sound, ambient: cu.amb }); bay(van.start); stage.quayPhim(null); el.hidden = true; el.innerHTML = ''; return true;
}
