// Ba thế để tập cho mỗi kĩ năng trong Sổ kĩ năng, xếp từ ít quân tới nhiều quân. kiem-thu/dao-bai-tap.mjs ghi ra, đừng sửa tay.
// Mỗi dòng: thế cờ | nước đúng và vài nước tiếp theo [| thế trước đó | nước đối thủ vừa đi]
export const BAI = {
  mate: [
    '6rk/6pp/7N/8/8/8/5PPP/6K1 w - - 0 1|h6f7',
    '6k1/5p1p/5BpQ/8/8/8/5PPP/6K1 w - - 0 1|h6g7',
    'b1k5/ppp4q/2p2r2/p1N5/8/5PPP/P3Q2P/7K w - - 2 2|e2e8'
  ],
  net: [
    '7k/8/4K3/8/8/8/8/6Q1 w - - 0 50|e6f7 h8h7 g1h1',
    'r5k1/5ppp/8/8/8/8/1Q3PPP/1R4K1 w - - 0 30|b2b8 a8b8 b1b8',
    '3R4/k7/p1p4p/1p6/1P6/1P6/P2R4/4K3 w - - 1 4|d2d7 a7b6 d8b8'
  ],
  promo: [
    '8/2P5/8/8/5p2/3p4/7K/5k2 w - - 0 44|c7c8q d3d2 c8c4 f1e1 c4e4 e1f2',
    '8/1k2P3/8/6KP/3p4/8/8/3q4 w - - 0 43|e7e8q d1g1 g5f5 g1f2 f5g4 f2g2',
    '8/6P1/P7/2K5/6p1/8/5kP1/1q6 w - - 0 44|g7g8q b1a1 g8c4 a1e5 c5c6 e5f6'
  ],
  chan: [
    '6k1/6p1/1n2pp1p/2bqp2R/7Q/8/R4PPP/6K1 w - - 0 1|a2a1 f6f5',
    'r5k1/1p3ppp/8/pQPp4/5q1P/6b1/P2N1PP1/2R2K1R w - - 4 26|b5e2 g3h4',
    'r1b1k2r/pp1pqpp1/7p/2b5/P3n3/7P/1PP1NPP1/R1BQKB1R w KQkq - 1 12|c1e3 c5e3 f2e3 e8g8 d1d4 d7d5'
  ],
  sac: [
    '7k/2b3qp/5p2/3RP2n/N2R4/8/P1P5/1K6 w - - 0 1|d5d8 c7d8 d4d8 g7g8 d8g8 h8g8',
    '2rr2k1/p1n2p1p/b1q2p2/Pp2p2P/4P2R/2P2PP1/1P1Q4/1K1R1B2 w - - 1 24|d2d8 c8d8 d1d8 c7e8 f1h3 f6f5',
    '2rq1b2/pppk2p1/2b1p3/5BPr/1n1Pp3/2N1B3/PPPK1PP1/R2Q4 w - - 1 17|f5e6 d7e6 d1h5 e6e7 a1e1 b4d5'
  ],
  lure: [
    '1n2r2R/1r1pbkp1/p1p1n3/3p1pP1/8/8/1PP2PB1/2BK3R w - - 2 26|g5g6 f7g6 h8e8 e7d6 b2b3 g6f7',
    '2r1kb1r/p1pb2pp/2n5/4P3/2N4q/5Q2/PP2BPPP/R1B1K2R w KQk - 6 16|e5e6 d7e6 f3c6 e6d7 c6d5 h4e7',
    'r1b1k3/1pp1nqb1/3p2p1/p4p2/1nPpP2R/PP3PP1/4N3/RN1QKB2 w Qq - 0 16|a3b4 e7c6'
  ],
  fork: [
    '6k1/p4ppp/2q5/3N4/8/8/PP3PPP/6K1 w - - 0 25|d5e7 g8f8 e7c6 a7a6 a2a4 f8e8',
    '5k2/5ppp/6p1/r6P/1n4Pb/7P/4KPP1/3Q4 w - - 3 3|d1d6 f8e8 d6b4 h4d8 h5g6 a5e5',
    'r1b2rk1/3nbpp1/pp5p/6B1/4N2n/2N4P/PP2BP2/R4K1R w - - 0 18|g5e7 h4g6 e7f8 d7f8 e4d6 c8e6'
  ],
  skewer: [
    '8/1r3ppp/8/3k4/8/8/4BPPP/6K1 w - - 0 35|e2f3 d5e5 f3b7 g7g5 g1f1 g5g4',
    '5kr1/1r3ppp/8/8/5P2/8/2R2PPP/5K2 w - - 0 1|c2c8 f8e7 c8g8 b7b1 f1e2 b1b2',
    '1q2k3/p1p5/1p6/rP5R/8/P7/N4PPP/6K1 w - - 0 1|h5h8 e8e7 h8b8 a5a3 h2h4 a3a2'
  ],
  trap: [
    '7k/5p1p/8/4rp2/P1P1n2N/1P2B2P/P7/4K3 w - - 1 3|e3d4 f7f6 d4e5 f6e5 h4f5 h8g8',
    'rn1q2k1/p4p2/6pp/3p3r/3N1P1b/P3P1P1/1P6/R1BQ1RK1 w - - 0 22|g3g4',
    'rnbqk1nr/pppp3p/5ppB/8/P1P1P3/2p5/1P3PPP/R2QKBNR w KQkq - 0 7|h6g7 c3b2 a1b1 d8e7 g7h8 b8a6'
  ],
  open: [
    'r4rk1/5bpp/p2p4/Q3Nq2/P7/7P/1P3PP1/R4RK1 w - - 0 28|e5c6 f5a5 c6a5 a8b8 f1b1 f8c8',
    'r1b5/pkn1R3/1ppp4/5qB1/P2P1N1P/1P6/2P2RP1/6K1 w - - 5 30|f4d3 f5g4 f2f7 a7a5 e7c7 b7a6',
    'r1b1kbnr/pp3ppp/4p3/3pP3/3q4/3B4/PP3PPP/RNBQK2R w KQkq - 0 9|d3b5 c8d7 b5d7 e8d7 d1d4 g8e7'
  ],
  guard: [
    '3r2k1/1p1n1ppp/1b6/8/B7/1R5P/5PP1/6K1 w - - 0 25|a4d7 b6f2 g1f2 d8d7 h3h4 g8f8',
    '3r2k1/pp3ppp/3b4/1N2n3/8/7P/PP3PP1/4R1K1 w - - 0 25|b5d6 d8d6 e1e5 g8f8 g1f1 d6c6',
    'r1r5/p2n2bp/1k4p1/1p2Nb2/1n2BP2/2N5/PP4PP/4RRK1 w - - 0 23|e4f5 g7e5 f5d7 e5c3 b2c3 c8c3'
  ],
  kill: [
    '6k1/5p1p/8/1bN3r1/7P/8/4PP1P/6K1 w - - 0 1|h4g5 b5e2 f2f4 g8g7 g1f2 e2g4',
    '2n3k1/4p1pp/8/1b1R4/3b4/6P1/R6P/6K1 w - - 0 2|d5d4 c8d6 a2a7 g8f8 g1f2 b5c6',
    '5k2/5p2/8/7B/3b4/P1pP4/1PP5/R2Kr3 w - - 0 3|d1e1'
  ],
  back: [
    '7k/5pp1/6p1/p1P5/3p4/6b1/6PP/5K2 w - - 0 2|h2g3 g6g5 c5c6 h8h7 c6c7 h7g6|1b5k/5pp1/6p1/p1P5/3p4/6B1/6PP/5K2 b - - 1 1|b8g3',
    '6k1/5p1p/8/R3q3/3NP1n1/1P4P1/P1P5/1K6 w - - 0 2|a5e5 g4e5 a2a4 e5d7 a4a5 g8f8|6k1/5p1p/8/R3Q1q1/3NP1n1/1P4P1/P1P5/1K6 b - - 0 1|g5e5',
    '6k1/1p2n3/1p3p2/2b3N1/1R2P3/P5PP/R4r2/6K1 w - - 0 4|a2f2 c5b4|6k1/1p2n3/1p3p2/2b3N1/1R2Pr2/P5PP/R4P2/6K1 b - - 0 3|f4f2'
  ],
  free: [
    '5k2/1p3pp1/8/8/2B2PP1/3q4/7B/7K w - - 1 4|c4d3 f8e7 d3e4 b7b5 h2g1 e7d6',
    '8/pk6/2p5/3r4/2bQ4/2P5/1PPK1R1r/8 w - - 0 5|f2h2 d5d4 c3d4 c4e6 h2h6 e6g4',
    '3k4/ppp5/8/1B1B2q1/5P2/1B5P/6P1/7K w - - 1 2|f4g5 a7a6 b5d3 c7c6 d5e4 d8e7'
  ],
  up: [
    '7k/5pp1/4r3/3P2Pp/2p5/P3P3/6N1/2K5 w - - 1 2|d5e6 f7e6 g5g6 h8g8 a3a4 g8f8',
    '4k3/pp6/5p1r/4q3/3P4/1P4PP/5PR1/6K1 w - - 0 1|d4e5 f6e5 g1h2 h6b6 g2g1 b6b3',
    '4r1k1/1pp1n3/p2q2p1/n2p3p/P4B2/2PB4/4QPKP/1N6 w - - 0 28|f4d6 c7d6 d3g6 e7g6 e2e8 g8g7'
  ],
  flee: [
    '7k/5ppq/2r4p/Rr3P2/4B1P1/8/PPP5/2K5 w - - 0 1|a5a8 h7g8 a8g8 h8g8 e4c6 b5c5',
    '5k2/5p2/1p3np1/p2p1n1B/P2PpP1r/1N5P/1P1B1P2/3K3R w - - 2 25|h5e2 f8e7 d1c2 f5g7 d2e3 g7e6',
    'r1bqk2r/2ppbppp/p1n2n2/1p2p3/B3P3/5N2/PPPP1PPP/RNBQR1K1 w kq - 0 7|a4b3 e8g8 c2c3 d7d6 d2d4 c8b7'
  ],
  pin: [
    'r2qr1k1/5np1/1pB3n1/4P1P1/pP5p/3b1Q1P/P4P2/R1B1R1K1 w - - 1 29|c6d5 g6e5 e1e5 e8e5 d5f7 g8h8',
    'r1b1k2r/1pp1Nq2/p2pn1p1/P3P1pB/2P2PP1/8/P2Q3P/3RN1K1 w - - 1 27|h5g6 e6f4 g6f7 e8e7 f7h5 h8h6',
    'r1bknb1r/ppp2ppp/3pPq2/P7/2P1P3/5N2/P1QB1PPP/1N2KB1R w K - 3 11|d2g5 c8e6 g5f6 e8f6 b1c3 f6d7'
  ],
  block: [
    '2R5/p4k2/2p5/8/8/8/4BPPP/2q3K1 w - - 4 4|e2f1 a7a5',
    '2kb4/p1pR4/4p3/8/8/P7/BP6/1Nr1K3 w - - 1 2|d7d1 d8h4 e1e2 c1d1 e2d1 c8d7',
    '1k6/ppp5/b1p4p/3q2P1/5P1n/1PQ3P1/N4P1P/5B1K w - - 0 1|f2f3 d5d8 c3f6 d8f6 g5f6 h4g6'
  ],
  run: [
    '6k1/5p2/5p2/3Nb1p1/1Q6/6Pq/5B2/7K w - - 0 4|h1g1 e5g3 d5f6 g8g7 f6g4 g3f2',
    'n4k2/4p1pp/5p2/p7/8/1P1Q4/5P1P/2r4K w - - 3 3|h1g2 a8c7 d3f5 e7e5 f5d7 f8g8',
    '5k2/5p1p/5pp1/1p3B2/3N4/5Q2/5PP1/4q2K w - - 1 3|h1h2'
  ],
  gambit: [
    '4bk2/6pp/5b2/3pp3/3RPR2/2N5/P7/4K3 w - - 1 2|f4f6 g7f6 d4d5 e8f7 d5c5 f7e6',
    '5rk1/p1q2pp1/1rP5/n3p2p/1P1pP2P/P4N2/R1Q1PPP1/4KB1R w - - 1 22|f3e5 c7e5 f2f4 e5e6 b4a5 b6c6',
    'rn1qk2r/p3bpp1/b1p5/3p1pPp/Q2P1P1P/2N2N2/PP1B1K2/R3R3 w kq - 0 18|e1e7 e8e7 a4a3 e7d7 f3e5 d7c8'
  ],
  trade: [
    '2k5/ppp5/5p2/1p2P3/2q4q/6B1/PP4P1/4K2Q w - - 0 1|h1h4 c4h4 g3h4 f6e5 g2g4 c8d7',
    '1r4k1/r4p2/p2N4/1p1B2p1/7n/2N5/PP3Pb1/3R2K1 w - - 0 27|d5g2 b8d8 d1d5 g8f8 c3e4 a7e7',
    'r1b2rk1/p1q2p2/2nb2p1/3p3p/R1Np4/2P3P1/1P3P1P/1NBQR1K1 w - - 0 17|c4d6 c7d6 c1h6 f8d8 h6f4 d6d7'
  ],
  take: [
    'r1b1k3/pp3p2/1n6/3pp3/1P3N1p/2b5/P3P1BP/3R1RK1 w q - 0 24|f4d5 b6d5 g2d5 f7f5 d1c1 c3b4',
    'r3k3/pp3q2/2p1b2b/4Q1p1/4P3/P1N5/1PPB1PP1/2KR4 w q - 1 26|d2g5 h6g5 e5g5 f7f2 d1h1 e8d7',
    '2k2b1r/2p1qp2/p3Pnnp/1p1r4/3Q4/N1P3P1/PP2B2P/R1B2RK1 w - - 0 18|d4f6 e7e6'
  ],
  doa: [
    '5r1k/2p2ppp/5P2/8/1b6/5Q1P/5P1P/5K2 w - - 1 3|f3g4 g7f6 g4b4 f8a8 b4h4 h8g7',
    '4q1k1/5ppp/8/3r1r1p/8/2P1P3/QPP2P2/Q3K3 w - - 6 5|a2a4 e8e7 a1a3 e7d8 a4a8 d5d1',
    '1n2r1k1/1r1pbpp1/p1p1n3/3p2P1/R7/8/1PP2PB1/2BK3R w - - 2 24|a4h4 f7f5 h4h8 g8f7 g5g6 f7g6'
  ],
  castle: [
    'r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4|e1g1 f6e4',
    'r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQK2R w KQkq - 0 6|e1g1 c5b6 b1d2 e8g8 h2h3 a7a5',
    'rn1q1rk1/pbp1bpp1/1p2pn1p/3p4/2PP3B/2N1PN2/PP2BPPP/R2QK2R w KQ - 2 9|e1g1 b8d7 c4d5 f6d5 h4g3 d5c3'
  ],
  save: [
    'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5|b1c3 e7e5 f1b5 c8d7 b5d7 d8d7',
    'r1bqkbnr/pp2pppp/2n5/3p4/3P4/3B4/PPP2PPP/RNBQK1NR w KQkq - 2 5|c2c3 g8f6 g1f3 h7h6 e1g1 c8d7',
    'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - 1 5|d2d3 c5b6 e1g1 e8g8 b2b4 d7d6'
  ],
  tempo: [
    'r1bk1b1r/ppp2ppp/3ppn2/P2P4/2P1P3/5N2/P1Q2PPP/qNB1KB1R w K - 1 9|c1b2 a1b2 c2b2 f6e4 d5e6 f7e6',
    'r1bqkbnr/ppp1p1pp/8/3Pnp2/4p2P/2N5/PPP1QPP1/R1B1KBNR w KQkq - 0 7|c1f4 e5g6 f4g3 g8f6 h4h5 f5f4',
    'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2|g1f3 g8f6 b1c3 b8c6 d2d4 e5d4'
  ],
  hit: [
    'r1k5/pp1p4/8/2p1pb2/8/1R4B1/5PPP/7K w - - 0 2|b3f3 d7d6 f3f5 c8d7 f5f6 c5c4',
    '1k1r4/1pp2p2/p2b1n2/1R6/8/PN2P1P1/1Pq1BP2/R1B1K1N1 w - - 0 28|b3d4 c2h7 b5g5 c7c5 d4f3 d6e7',
    'rnbqkbnr/p3pppp/8/1p6/2pP4/4P3/1P3PPP/RNBQKBNR w KQkq - 0 6|d1f3 b8c6 f3c6 c8d7 c6a6 d8b8'
  ],
  check: [
    '8/2p3q1/4Q3/2kP4/1r5P/8/2PP1PP1/6K1 w - - 3 5|e6c6 c5d4 c6c3 d4d5 c3g7 b4b1',
    '4k3/pp2b3/7p/3QR2q/P2ppq2/P7/1PP5/4K3 w - - 0 1|d5g8 f4f8 g8f8 e8f8 e5h5 e7g5',
    'r1bq1b1r/ppp2kpp/2n5/3np3/2B5/8/PPPP1PPP/RNBQK2R w KQ - 0 7|d1f3 d8f6 c4d5 c8e6 d5c6 b7c6'
  ],
  press: [
    '8/2Q2n2/2N1pk2/4p2r/8/1P6/5PPP/3b3K w - - 8 5|c6d8 f7g5 d8c6 g5f7 c7e7 f6g7',
    '3r2k1/1R3pp1/4n3/4B1Pp/4B2P/P7/P1P2KP1/7r w - - 3 30|e4f5 e6f8',
    'r3rbk1/p5p1/1p6/4np2/8/2Pp1PPK/1P3N1P/R1BR4 w - - 2 26|c1f4 e5f3 h3g2 f3e5 d1e1 e5g6'
  ],
  weak: [
    'rn2kb1r/pp3ppp/2p2n2/4Nb2/P6P/2N5/1PPP1PP1/R1B1KB1R w KQkq - 1 11|f1c4 f5e6 c4e6 f7e6 e5c4 b8d7',
    'r1b1kbnr/p4pp1/np2p3/1N6/3P3p/1P3N2/P1P1KPPP/R1B2B1R w kq - 0 12|f3e5 g8f6 f2f3 h4h3 g2h3 c8b7',
    'r1bqkb1r/pp1ppp2/5np1/7p/2P4P/P2BPN2/RP3PP1/2BQK2R w Kkq - 2 12|f3g5 f8h6 b2b4 d7d6 d1b3 e8g8'
  ],
  outpost: [
    '2k5/pp2r2p/p1p5/4b3/2p5/5PN1/1P4PP/1R3N1K w - - 0 2|g3e4 b7b5',
    '4r3/6pk/4p3/RP1n1pBp/3P4/1P3N2/4QPPP/2R3K1 w - - 9 28|f3e5 g7g6 a5a7 h7g8 e5g6 d5c3',
    'r1k5/pp1b3r/6p1/2B5/1N2P2p/1N1B1P2/P1P3PP/2KRR3 w - - 3 28|b4d5 h4h3 g2g3 d7c6 b3d4 c6d5'
  ],
  centre: [
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1|d2d4 d7d5 g1f3 g8f6 e2e3 e7e6',
    'rnbqk2r/ppppppbp/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4|e2e4 d7d6 h2h3 e8g8 g1f3 e7e5',
    'rnbq1rk1/ppp2pbp/3p1np1/4p3/2PPP3/2N1BP2/PP4PP/R2QKBNR w KQ - 0 7|d4d5 f6d7 d1d2 f7f5 e1c1 d8e8'
  ],
  flank: [
    '7k/5p1p/6p1/3N3b/6p1/8/2P2PPP/7K w - - 0 1|c2c4 h8g7 c4c5 g7f8 c5c6 f8e8',
    'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2|c2c4 e7e6',
    'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2|c2c4 e7e6 g1f3 d7d5 e2e3 f8e7'
  ],
  base: [
    'r1bqk2r/2p1bppp/p1np1n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 w kq - 0 8|c2c3 e8g8 h2h3 c8b7 d2d4 c6a5',
    'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4|c2c3 c5b6',
    'rnbqkbnr/pp3ppp/4p3/2ppP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 4|c2c3 c8d7'
  ],
  support: [
    'rn2kb1r/pp4pp/2p1pn2/4N3/P6P/2N5/1PPP1PP1/R1B1K2R w KQkq - 0 13|d2d3 f8b4 e5f3 e8g8 e1g1 b8d7',
    'rnbqkb1r/ppp1pppp/5n2/8/2pP4/5N2/PP2PPPP/RNBQKB1R w KQkq - 2 4|e2e3 c7c5 f1c4 c5d4 e1g1 e7e6',
    'rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR w KQkq - 2 3|e2e3 e7e6 g1f3 b8d7 c2c3 h7h6'
  ],
  corner: [
    '8/1pp1k3/p7/8/3Pnn1P/1P6/P1P5/B1K5 w - - 1 4|a1b2 e7e6 c2c4 f4d3 c1c2 d3b2',
    'r1bqk1nr/ppp1p1bp/2p5/5p2/3P2p1/1P1Q4/P1PNPPPP/R1B1KB1R w KQkq - 2 8|c1b2 c6c5 e2e3 c5d4 e3d4 g8f6',
    'r1bqkbnr/p1p1pppp/1pn5/8/3p4/3P1NP1/PPPNPP1P/R1BQKB1R w KQkq - 0 5|f1g2 a8b8 c2c3 d4c3 b2c3 e7e5'
  ],
  nook: [
    'rn4nr/p1p3pp/3bkp2/1P6/8/3R4/1PPP1PPP/1NB1KBNR w K - 2 13|g2g3 b8d7 d3e3 e6f7 f1h3 d7b6',
    '2kr1b1r/1pp2pp1/p2qb1np/4p3/PP2P2P/B1P5/3N1PP1/R2QKBNR w KQ - 3 13|g2g3 d6b6 d1c2 c8b8 d2c4 e6c4',
    'r1bqkb1r/p1p1pp1p/p4np1/3p4/P7/4PN2/1PPP1PPP/RNBQK2R w KQkq - 0 6|b2b3 f8g7 c1b2 a6a5 e1g1 c7c5'
  ],
  seventh: [
    '8/5Rpk/2p5/2nn4/3pp3/8/R5PP/5K2 w - - 0 6|a2a7 c5e6 f1e2 h7g6 h2h4 d5c3',
    '1k6/1p6/1pp5/p5b1/2P5/3P1R2/2R2PPP/3N3K w - - 0 2|f3f7 b8a7 d1c3 g5h6 c3e4 a7a6',
    'r7/pp3Q2/1kp5/2bpP3/6R1/1P2P2B/1P1K1P1P/8 w - - 1 26|g4g7 a8b8 f7c7 b6b5 c7b8 b7b6'
  ],
  file: [
    '2kbn3/pp6/2p5/1pRn2N1/8/R6P/5P2/5K2 w - - 0 2|a3d3 e8f6',
    'r5k1/pp2pppp/8/8/8/8/PP2PPPP/R5K1 w - - 0 25|a1c1 a8d8 f2f3 f7f6 c1c7 b7b6',
    'r2b4/pp1k1p2/2pp2q1/4p3/4P1b1/1PNP4/PBKP2Q1/7R w - - 2 27|h1g1 g4e6 g2g6 f7g6 g1g6 d8e7'
  ],
  half: [
    '1k6/2pr3p/3p4/8/8/P7/1PP5/4KR2 w - - 0 1|f1h1',
    '7k/2p2ppp/8/p2r4/1P3p2/8/2P2PPP/6RK w - - 0 1|g1a1',
    'r4k1r/pp2qpp1/2p2n2/6Qp/3P1B2/P4B2/P1P1N3/R4K1R w - - 1 22|a1b1 a8e8 c2c3 h8h7 f4e5 e7a3'
  ],
  extra: [
    '6k1/5ppp/5P2/5P2/3Nq2P/N1B5/5PPP/6K1 w - - 3 3|a3c2 g7g6 g2g3 e4e5 f5g6 f7g6',
    'rnbqk2r/pp2ppbp/3p1np1/8/3NP3/2N1B3/PPP2PPP/R2QKB1R w KQkq - 2 7|f2f3 e8g8 d1d2 c8d7 e1c1 a7a6',
    'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 2 7|f1e1 c8d7'
  ],
  mid: [
    '4k3/2p5/1p3r2/p7/4B1P1/1NP4P/4K1PP/8 w - - 0 5|b3d4 c7c5 g4g5 f6f4 e4c6 e8e7',
    '6k1/5ppp/4p3/4P3/4pPn1/4B3/5PPP/6K1 w - - 0 1|e3d4 f7f6 e5f6 g4f6 d4f6 g7f6',
    '2k5/ppp3br/6b1/Q5P1/7p/7P/5PPP/6K1 w - - 1 2|a5d5 g7f8 d5g8 h7d7 g8f8 d7d8'
  ],
  passed: [
    '8/8/2k3P1/8/3p2p1/8/7K/8 w - - 0 41|g6g7 g4g3 h2g3 c6d6 g7g8q d6e5',
    '8/6p1/2P5/8/3p4/5P1K/8/5k2 w - - 1 41|c6c7 d4d3 c7c8q d3d2 c8c4 f1e1',
    '8/1p3K2/1P5k/3P4/8/p3P3/8/8 w - - 0 44|d5d6'
  ],
  ep: [
    '8/8/8/1R6/8/5k1p/8/4K3 w - - 0 43|e1f1 f3g4 f1g1 g4f4 b5h5 f4g4',
    '3Q4/8/4p3/K7/8/1k6/2p5/8 w - - 0 42|d8d2 b3b2 d2b4 b2a2 b4c3 a2b1',
    '8/5K2/1p6/8/3k4/8/P2p4/7R w - - 4 44|f7e6'
  ],
  king: [
    '8/1K6/8/6k1/4P3/8/8/8 w - - 1 43|b7c6 g5f6 c6d6 f6f7 e4e5 f7e8',
    '8/8/3p4/1k6/8/3K4/8/8 w - - 4 43|d3d4 b5b4 d4d3 b4b3 d3d4',
    '8/3p4/5k2/8/5K2/2P3Pp/1P6/8 w - - 1 41|f4f3 f6e5 b2b4 e5d5 g3g4 d5c4'
  ],
  luft: [
    'r3k2r/pp2bp1p/2npq1p1/8/4Q2P/2NB1N1P/PPPP4/R1B1K2R w KQkq - 0 13|a2a3 a8b8 e1f2 e6e4 d3e4 c6e5',
    'r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - - 1 9|h2h3 h7h6 d2d4 c8b7 b1d2 e5d4',
    'rnbq1rk1/ppp1ppbp/3p1np1/8/3P1B2/4PN2/PPP1BPPP/RN1QK2R w KQ - 0 6|h2h3 c7c5 b1d2 b7b6 e1g1 c8b7'
  ],
  dev: [
    'r1bqkb1r/pp3ppp/2n1pn2/2pp4/3P1B2/2P1P3/PP1N1PPP/R2QKBNR w KQkq - 0 6|g1f3 c5d4',
    'rnbqk2r/ppppppbp/5np1/8/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq - 1 4|g1f3 e8g8 h2h3 d7d6 c2c4 c7c5',
    'rnbq1rk1/p1p1bpp1/1p2pn1p/3p4/2PP3B/2N1PN2/PP3PPP/R2QKB1R w KQ - 0 8|f1e2 d5c4'
  ]
};
