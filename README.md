# Chiếu Hết (Checkmate)

Game cờ vua 3D trên bàn gỗ cho Windows và Mac, tiếng Việt và tiếng Anh, chạy không cần mạng. Phần game là web thuần (Three.js), vỏ app là Tauri 2 nên dùng WebView có sẵn của hệ điều hành.

![Sổ kĩ năng, Leo tháp, đấu tay đôi, Phim trận đấu và bàn gỗ buổi tối](docs/gioi-thieu.jpg)

## Tải về

**[Tải bản Windows](https://github.com/vule96/chieu-het/releases/latest/download/Chieu-Het-Windows.zip)** (6 MB, Windows 10 và 11, 64-bit). Giải nén rồi chạy file bên trong. Windows có thể cảnh báo vì [app chưa ký số](#app-chưa-ký-số).

Mac chưa có bản dựng sẵn, xem [Chạy và đóng gói](#chạy-và-đóng-gói). Mọi phiên bản nằm ở trang [Releases](https://github.com/vule96/chieu-het/releases).

## Trong game có gì

Bốn kiểu ván:

- **Cờ thường**: đấu máy bốn cấp. Có Cụ Rùa chỉ từng nước, chấm đúng hay chưa và giải thích vì sao: đang dùng kĩ năng gì, bản chất của nó, ván đang vào khai cuộc nào. Hoặc đấu tính Elo không trợ giúp.
- **Quân ngẫu nhiên**: mỗi bên bốc 15 quân bất kỳ, tổng điểm ngang nhau. Cách đi quân không đổi.
- **Đấu tay đôi**: muốn ăn quân thì phải thắng một trận 25 giây ở góc nhìn thứ nhất. Thua thì mất quân đang ăn. Mỗi quân một vũ khí: Tốt ném lao, Mã ném rìu, Tượng bắn nỏ ngắm, Xe vác pháo, Hậu cầm quyền trượng, và thêm một chiêu riêng: giơ khiên, lướt, bắn xuyên, húc, dịch chuyển. Không thích đánh thì gieo xúc xắc.
- **Leo tháp**: tám tầng, mỗi tầng một đối thủ và một luật lạ. Thắng thì chọn phần thưởng: thêm quân, nâng quân, thêm mạng, mài vũ khí. Có ba mạng.

Mọi kiểu ván chơi được với **quân gỗ** hoặc **quân nhân vật**: Tốt là chú lính, Mã là ngựa, Tượng là voi, Xe là tháp có bánh, Hậu và Vua đội vương miện. Chúng biết thở, chạy, sợ khi bị dọa, ăn quân mỗi loại một kiểu và nhảy mừng khi thắng.

Ngoài bàn cờ:

- **Sổ kĩ năng**: dùng được kĩ năng nào trong ván thì đóng dấu, mỗi kĩ năng kèm ba thế nhỏ để tập. Nước đi hụt của bạn cũng thành bài tập.
- **Phim trận đấu**: hết ván, game tự quay lại các pha ăn quân đẹp nhất và lưu thành video.
- **Bàn gỗ theo giờ thật**: sáng có nắng, tối lên đèn bàn, có hôm mưa ngoài cửa sổ.

Nhờ Claude làm tiếp thì mở thư mục này và bảo nó đọc `CLAUDE.md` trước: file đó ghi những gì đã chốt, sơ đồ mã nguồn, các bẫy đã gặp và việc còn lại.

## Chạy và đóng gói

Cần [Rust](https://rustup.rs) và Node 20 trở lên. Windows cần thêm "Desktop development with C++" (Visual Studio Build Tools), Mac cần `xcode-select --install`.

```bash
npm install
npm run dev      # mở app để thử
npm run build    # tạo bản cài cho hệ điều hành đang dùng
```

Bản cài nằm ở `src-tauri/target/release/bundle/`: `.exe` trên Windows, `.dmg` trên Mac.

Chỉ muốn xem nhanh trên trình duyệt thì chạy `npx serve www`. Mở thẳng `index.html` bằng cách bấm đúp sẽ không chạy.

## Build cả hai bản bằng GitHub Actions

Vào tab Actions của repo, chọn **Build app** rồi bấm Run workflow, hoặc đẩy lên một tag như `v4.0.0`. Khi chạy xong, tải bản cài Windows và Mac (chạy được cả chip Apple lẫn Intel) ở mục Artifacts của lượt chạy.

Không muốn dùng GitHub thì `dong-goi/windows.sh` tạo bộ cài Windows ngay trên Mac hoặc Linux. Hai cách này cài vào hai thư mục khác nhau: đổi từ cách này sang cách kia thì gỡ bản cũ trước, Elo vẫn còn.

## App chưa ký số

- Windows: SmartScreen có thể chặn lần đầu. Bấm "More info" rồi "Run anyway".
- Mac: nếu máy báo không mở được app, vào System Settings, Privacy & Security, bấm "Open Anyway". App tự build trên chính máy đó thì không bị chặn.

Muốn phát hành rộng rãi thì cần chứng chỉ ký của Microsoft và tài khoản Apple Developer.

## Các thư mục

| Thư mục | Nội dung |
|---|---|
| `www/` | Toàn bộ game |
| `src-tauri/` | Vỏ app Windows và Mac |
| `do-hoa/` | Script Blender vẽ sổ tay, khay gỗ, tấm men, biển tên và nhân vật trong `www/assets/ui/` |
| `mo-hinh/` | Script tạo khối 3D của quân cờ, bộ nhân vật, mặt bàn và vũ khí |
| `kiem-thu/` | Kiểm thử tự động và đo tốc độ |
| `dong-goi/` | Tạo bộ cài Windows từ Mac hoặc Linux |
| `docs/` | Ảnh giới thiệu |

Ba thư mục `do-hoa/`, `mo-hinh/`, `kiem-thu/` cần Python: tạo môi trường riêng bằng `python3 -m venv .venv`, kích hoạt nó, rồi `pip install -r requirements.txt`. Kiểm thử cần thêm `playwright install chromium`.

## Giấy phép

Mã của dự án theo [GPL v3](LICENSE), vì app có Stockfish, máy cờ theo GPL v3. Ai phát hành app, kể cả bản đã sửa, đều phải cung cấp mã nguồn kèm theo.

| Phần dùng lại | Giấy phép |
|---|---|
| Stockfish.js 10.0.2 | GPL v3, [mã nguồn](https://github.com/niklasf/stockfish.js/tree/e105072e84cf8ee5dd5219e2c5be29c3b8bf8a5a) |
| chess.js 1.4.0 | BSD 2 điều khoản |
| Three.js r180 | MIT |
| Font Patrick Hand, Fraunces, Be Vietnam Pro, Barlow Condensed | SIL OFL 1.1 |

Toàn văn từng giấy phép nằm trong [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).
