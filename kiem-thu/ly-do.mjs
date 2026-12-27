// Soát lời giải thích của Cụ Rùa: nói đúng điều có trên bàn, không nói điều không có. Chạy: node kiem-thu/ly-do.mjs
import assert from 'node:assert/strict';
import { reasons } from '../www/explain.js';
const co = (fen, mv, y, pv) => assert.ok(reasons(fen, mv, pv).includes(y), `${mv}: thiếu "${y}", đang có: ${reasons(fen, mv, pv).join(', ')}`);
const khong = (fen, mv, y) => assert.ok(!reasons(fen, mv).some(x => x.includes(y)), `${mv}: không được nói "${y}", đang có: ${reasons(fen, mv).join(', ')}`);
const SICILIAN = 'rn1qkb1r/1p3pp1/p2pbn2/4p2p/4P3/1NN1BP2/PPP3PP/R2QKB1R w KQkq h6 0 9';
co(SICILIAN, 'e3g5', 'ghim Mã f6 vào Hậu'); co(SICILIAN, 'c3d5', 'đưa Mã vào giữa bàn');
co('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'f1b5', 'ghim Mã c6 vào Vua');
khong('4k3/3p4/8/8/8/8/8/4KB2 w - - 0 1', 'f1b5', 'ghim');                 // tốt đứng trước thì không gọi là ghim
khong('3rk3/8/8/3n4/8/8/8/3QK3 w - - 0 1', 'd1d3', 'ghim');                // Hậu nhìn xuyên Mã thấy Xe có Vua giữ: Mã đi được, không phải ghim
khong('4k3/8/2n5/1P6/8/8/8/4KB2 w - - 0 1', 'f1e2', 'ghim');
co('4k3/8/8/8/8/8/4P3/4K3 w - - 0 25', 'e1d2', 'chuẩn bị cho nước Tốt e2 đến e4', ['e1d2', 'e8d7', 'e2e4']);   // không có ý nào trên bàn thì nói kế hoạch
co(SICILIAN, 'e3f2', 'sẵn sàng đáp nước Tốt d6 đến d5', ['e3f2', 'd6d5', 'e4d5']);   // d5 đang trống, không được nói "chuẩn bị ăn d5"
console.log('lời giải thích: khớp hết');
