// Đấu tay đôi, phần số liệu: thân hình và vũ khí của từng loại quân. Một ô cờ là 1 đơn vị, thời gian tính bằng giây.
export const BODY = { p: { r: .27, h: .80 }, r: { r: .32, h: .905 }, n: { r: .32, h: 1.09 }, b: { r: .305, h: 1.15 }, q: { r: .345, h: 1.31 }, k: { r: .36, h: 1.516 } };
// Mỗi quân một vũ khí riêng. eye: tầm mắt. jump: vận tốc nhảy (Mã nhảy qua được đầu quân Tốt)
export const FIGHTER = {
  p: { hp: 72, speed: 2.35, jump: 2.9, eye: .62, weapon: 'lao' },
  n: { hp: 88, speed: 2.9, jump: 4.5, eye: .80, weapon: 'riu' },
  b: { hp: 80, speed: 2.4, jump: 2.9, eye: .88, weapon: 'ngam' },
  r: { hp: 110, speed: 2.0, jump: 2.6, eye: .72, weapon: 'phao' },
  q: { hp: 112, speed: 2.55, jump: 3.1, eye: 1.00, weapon: 'truong' }
};
// dmg: sát thương; every: nghỉ giữa hai phát; mag: số phát một lần nạp; reload: thời gian nạp; v: tốc độ đạn; drop: gia tốc rơi; r: cỡ đạn; splash: bán kính nổ; zoom: phóng to khi ngắm
export const WEAPON = {
  lao: { dmg: 31, every: .62, mag: 2, reload: 1.1, v: 14, drop: 1.8, r: .035 },   // ném được xa, trúng đau, rút cây sau hơi lâu
  riu: { dmg: 25, every: .32, mag: 2, reload: .95, v: 11.5, drop: 3.6, r: .075 },   // hai tay hai chiếc, ném liền tay; rơi nhanh nên phải áp sát
  ngam: { dmg: 29, every: .2, mag: 1, reload: 1.3, v: 26, drop: 0, r: .02, zoom: 2.3 },
  phao: { dmg: 36, every: .2, mag: 1, reload: 1.5, v: 9.5, drop: 5.2, r: .09, splash: .85 },
  truong: { dmg: 19, every: .28, mag: 7, reload: 1.3, v: 17, drop: 0, r: .05 }
};
// Mỗi quân một chiêu riêng, bấm E. ten: loại chiêu, cách chạy nằm ở CHIEU trong tran.js; hoi: hồi chiêu; dai: kéo dài bao lâu; v: tốc độ; xa: tối đa mấy ô; dmg: sát thương
export const CHIEU = {
  p: { ten: 'khien', hoi: 5.5, dai: 1.3 },               // giơ khiên: đỡ hết những gì bay tới từ phía trước, nhưng không ném được
  n: { ten: 'luot', hoi: 3.4, dai: .20, v: 8.6 },        // lướt vụt theo hướng đang chạy
  b: { ten: 'xuyen', hoi: 7, v: 1.15, dmg: 1.15 },       // lên dây tức thì một mũi tên sáng, bay xuyên qua mọi quân chắn đường
  r: { ten: 'huc', hoi: 6, dai: .50, v: 6.4, dmg: 24 },  // lao thẳng tới, trúng ai thì hất văng
  q: { ten: 'bien', hoi: 5.5, xa: 2.6 }                  // biến mất rồi hiện ra cách đó vài bước, qua được cả quân chắn
};
export const TIME = 25, READY = 1.3, HEAD = 1.5, HEAD_AT = .74, EDGE = .2;   // giây một trận; giây chuẩn bị; hệ số trúng đầu; đầu tính từ 74% chiều cao; bên tấn công thêm 20% máu

// Bỏ qua trận đấu, gieo xúc xắc: cơ hội của bên tấn công theo sức hai quân, bên tấn công luôn nhỉnh hơn một chút
const POWER = { p: 1, n: 1.35, b: 1.3, r: 1.6, q: 1.9 };
export const odds = (att, def) => Math.round(100 * Math.min(.82, Math.max(.35, .12 + POWER[att] / (POWER[att] + POWER[def]))));
