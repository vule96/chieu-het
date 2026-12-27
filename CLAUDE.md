# Chiếu Hết (Checkmate): ghi chú bàn giao

Game cờ vua 3D cho Windows và Mac, tiếng Việt và tiếng Anh. Phần game là web thuần trong `www/` (ES module, không có bước build), vỏ app là Tauri 2. Bản hiện tại: 4.0.1, ngày 27/12/2026.

Game có bốn kiểu ván (cờ thường, Quân ngẫu nhiên, Đấu tay đôi, Leo tháp tám tầng), máy đánh bốn cấp (Dễ 800, Vừa 1300, Khó 1900, Grand Master 2600 Elo), Cụ Rùa chỉ bài cho người mới (mỗi gợi ý có trang "Vì sao?" nói kĩ năng đang dùng, bản chất của nó và khai cuộc đang vào), ván tính Elo không trợ giúp, xem lại ván, Phim trận đấu, Sổ kĩ năng 47 mục với 141 thế để tập, 8 khai cuộc với 29 dòng, 11 thế cờ, 17 bàn cờ, hai bộ quân (quân gỗ và quân nhân vật), hoạt cảnh ăn quân. Bàn gỗ sáng tối theo giờ thật.

## Chủ dự án đã chốt

- Trao đổi bằng tiếng Việt, ngắn gọn.
- **Chủ dự án là người mới chơi cờ.** Lời hướng dẫn phải ít chữ, nói điều thấy được trên bàn, mỗi lúc một gợi ý, và luôn trả lời được "nước vừa rồi đúng hay chưa".
- Giao diện kiểu **bàn gỗ và cuốn sổ** (hướng A trong ba hướng đã trình): màn hình là mặt bàn, mọi thứ là đồ đặt trên bàn. Sổ tay lò xo kẻ ô cho chữ của Cụ Rùa, khay gỗ óc chó cho nút, tấm men cho đồng hồ, ảnh thẻ kẹp ghim cho đối thủ, con dấu mực cho lời chấm. Màu nằm ở đầu `www/giao-dien.css`: giấy trắng lạnh `#f0f4f4`, mực `#22313b`, xanh lá `#2c7a5b`, xanh dương chỉ cho gợi ý, đỏ chỉ cho cảnh báo.
- Không quay lại kiểu hội thi hiệp sĩ của bản 2.x: lều sọc, cờ đuôi nheo, màu gắt. Trông như rạp xiếc.
- Không dùng tông vàng kem.
- Không dùng kiểu Gothic tối, kính màu. Đã làm thử và bị từ chối vì nhìn đáng sợ.
- Menu phải trông ra game, đồng nhất từ sảnh tới hộp thoại. Bản đầu dùng thẻ web bình thường và bị loại vì không ra game. Sổ, khay, tấm men, đồng xu, biển tên là ảnh kết xuất trong `www/assets/ui/`; màn mới phải ghép từ bộ này, qua các hàm trong `manh.js`.
- Font: Patrick Hand trên giấy, Fraunces 700 trên gỗ và men, Be Vietnam Pro 500/700 cho chữ nhỏ, Barlow Condensed 800 cho con dấu.
- Chữ mới nào cũng phải có đủ tiếng Việt và tiếng Anh.
- Quân, bàn, mũi tên phải nét trên màn Retina, chuyển động phải mượt trên MacBook Pro M4.
- Hoạt cảnh ăn quân luôn có công tắc bật tắt trong Cài đặt.
- Không tự commit, không force-push. Để thay đổi trong working tree cho chủ dự án xem.

## Lệnh hay dùng

```bash
npm install && npm run dev                # mở app để thử, sửa file trong www/ là cửa sổ tự nạp lại
npx serve www                             # hoặc xem trên trình duyệt; bấm đúp index.html sẽ không chạy
npm run build                             # đóng gói cho hệ điều hành đang dùng
npm run build -- --target universal-apple-darwin   # Mac, chạy cả hai loại chip (cần rustup target add cho cả hai)
sh dong-goi/windows.sh                    # bộ cài Windows từ Mac hoặc Linux

node kiem-thu/bai-hoc.mjs                 # nước đi trong bài hợp lệ, hai ngôn ngữ khớp nhau
node kiem-thu/ly-do.mjs                   # ý của một nước đi nói đúng điều có trên bàn
node kiem-thu/cu-rua.mjs                  # ba việc A B C, câu gợi ý, lời chấm đúng hay chưa
node kiem-thu/ki-nang.mjs                 # trang Vì sao: gọi đúng tên kĩ năng, lời khớp với bàn cờ, nhận đúng khai cuộc, đủ hai thứ tiếng
node kiem-thu/dau.mjs                     # luật đấu tay đôi, chiêu riêng, nước ăn hụt, tỉ lệ thắng của người lần đầu chơi và người đã quen tay
node kiem-thu/so-tay.mjs                  # Sổ kĩ năng: 141 thế đều đi được, đúng kĩ năng, đủ hai thứ tiếng; thêm "may" để máy cờ soát từng thế (vài phút)
node kiem-thu/thap.mjs                    # Leo tháp: luật từng tầng, viện binh, sương mù, phần thưởng; "can 40 3 mới" là đo độ khó tầng 3 bằng 40 ván
node kiem-thu/phim.mjs                    # Phim trận đấu: chọn pha đúng, máy quay không bị quân khác che

python3 -m venv .venv && . .venv/bin/activate      # từ đây trở xuống cần Python
pip install -r requirements.txt && playwright install chromium
python3 kiem-thu/choi.py                  # chơi thử cả game, hơn 150 mục, chừng 10 phút, phải ra "SỐ LỖI 0"; ghi thêm tên chương để chỉ chạy chương đó: "Leo tháp"
python3 kiem-thu/bo-cuc.py 1280x800 900x620        # chữ tràn, khối đè nhau trên mọi màn; thêm --en cho tiếng Anh, --man sanh,bai để soát vài màn
python3 kiem-thu/dau.py bango e4d5 vua    # một trận tay đôi, chụp từng đoạn; thêm nv ở cuối để dùng quân nhân vật
python3 kiem-thu/that.py                  # chạy vòng vẽ thật, không bước tay
python3 kiem-thu/tran.py bango nga        # chụp thế mở đầu từng bàn
python3 kiem-thu/net.py                   # kẽ bàn cờ có thẳng và mịn trên màn hình thường không, phải ra "MÉP MỊN"
python3 kiem-thu/toc-do.py                # đo khung hình và độ nét, chỉ có nghĩa trên máy có card đồ họa
```

Ảnh chụp nằm ở `kiem-thu/anh/`. Máy chủ thử trong `chung.py` gắn CSP y như app đóng gói, nên lỗi CSP lộ ra ngay ở đây chứ không đợi tới lúc cài app.

Sửa code game thì chạy `choi.py`. Sửa `explain.js`, `kinang.js`, `khaicuoc.js`, `coach.js` thì chạy `ly-do.mjs`, `cu-rua.mjs` và `ki-nang.mjs`. Sửa số liệu trong `dau/luat.js` thì chạy `dau.mjs` rồi nhìn bảng tỉ lệ thắng. Sửa `kinang.js` hay `baitap.js` thì chạy thêm `so-tay.mjs`, sửa `thap.js` thì `thap.mjs`, sửa `phim-pha.js` thì `phim.mjs`. Sửa shader mặt bàn thì chạy `net.py`. Sửa CSS hoặc chữ thì chạy `bo-cuc.py` cả hai ngôn ngữ rồi xem ảnh.

## Sơ đồ mã nguồn

| File trong `www/` | Việc |
|---|---|
| `app.js` | Luồng chơi, các màn (`sanh doithu ban tran khai bai the giai kn tap thap tich`), hộp thoại `DLG`, lệnh của nút `ACT`, cài đặt `SET`, lưu trữ |
| `giao-dien.css` | Toàn bộ kiểu dáng. Lớp `doc` là màn dọc; `max-height:540px` là cửa sổ dẹt; mọi cỡ tính theo `--u` |
| `manh.js` | Các mảnh giao diện: sổ, khay, nút, nhãn giấy, biển, con dấu, biểu tượng, hình quân |
| `board.js` | Thao tác trên bàn: chạm, kéo thả, bàn phím, hộp phong cấp |
| `engine.js` | Bọc Stockfish, bốn cấp `LEVELS`, sách khai cuộc, tính Elo |
| `coach.js` | Cụ Rùa: `plan()` ba việc theo giai đoạn, `rank()` và `hint()` chọn một gợi ý dễ hiểu, `verdict()` chấm nước vừa đi, `story()` kể từng nước cho nút Vì sao, `outcome()` tổng kết được gì |
| `kinang.js` | 56 kĩ năng `KN`: tên, bản chất, câu nói về chính các quân trên bàn, mũi tên cần vẽ. `doc()` nhận một nước đi, trả về kĩ năng chính của nó |
| `khaicuoc.js` | Cây 60 khai cuộc có tên `CAY`, mỗi cái một phong cách và một câu bản chất. `tenVan()` ván đang là khai cuộc gì, `nhanh()` có thể thành khai cuộc gì |
| `explain.js` | Đọc bàn cờ ra dữ kiện: `ideas()`, `always()` điều còn đúng sau mọi cách đáp trả, `short()`, `ledger()` sổ được mất, `judge()` |
| `nuoc.js` | Danh sách nước của một ván, gồm cả nước ăn hụt và nước có viện binh. `boc.js` bốc đội hình ngẫu nhiên |
| `so-tay.js`, `baitap.js` | Sổ kĩ năng: đóng dấu, giữ chỗ đi hụt, chấm bài, trang sổ. `baitap.js` là 141 thế do `kiem-thu/dao-bai-tap.mjs` ghi ra, đừng sửa tay |
| `thap.js`, `thap-hinh.js` | Leo tháp: `thap.js` là luật, quân số, phần thưởng (chỉ có số, chạy được trong Node), `thap-hinh.js` là chữ và hình |
| `phim-pha.js`, `chieu-phim.js` | Phim trận đấu: `phim-pha.js` chọn pha và đặt máy, `chieu-phim.js` diễn lại, ghép chữ và ghi video |
| `dau/` | Đấu tay đôi: `luat` số liệu, `tran` mô phỏng, `may` đối thủ, `canh` hình, `phim` điều khiển, `bang` thẻ và thanh máu, `index` nối lại |
| `data.js`, `data.en.js` | Bài học tiếng Việt và tiếng Anh |
| `lang.js` | `t('Việt', 'English')`, `phe()`, `mau()` |
| `js/stage.js` | Bàn, quân, máy quay (cả góc nhìn thứ nhất), mũi tên, vòng vẽ, tự chỉnh độ nét |
| `js/gl.js` | Nhiễu, `patch()` chèn GLSL vào vật liệu, màu quân `WOODS` |
| `js/fx.js` | Hoạt cảnh ăn quân và âm thanh (tổng hợp bằng code, không có file âm thanh) |
| `nhanvat/` | Bộ quân nhân vật: `index` điều khiển cả đội, `dang` tư thế, `danh` sáu kiểu ăn quân, `chat` màu và vật liệu, `khoi` số liệu do Blender ghi ra |
| `js/bango.js`, `js/troi.js` | Bàn gỗ, cảnh mặc định, sáu buổi trong bảng `BUOI`; `troi.js` xem đồng hồ máy để chọn buổi |
| `js/luatla.js` | Lớp sương và khung quanh bốn ô giữa của Leo tháp |
| `js/chauau.js`, `js/maps.js`, `js/xay.js` | Các bàn còn lại; thứ tự ở mảng `MAPS`; `xay.js` là bộ đồ dựng nhà |
| `js/assets.js`, `dau/vukhi.js`, `assets/*.json` | Khối 3D do `mo-hinh/` tạo ra, đừng sửa tay |

## Cụ Rùa chấm nước ra sao

- Ba con dấu: **Đúng rồi** (mất dưới 5% cơ hội thắng, hoặc có trong bài khai cuộc), **Tạm được**, **Khoan đã**. "Khoan đã" giữ ván lại và cho chọn Đi lại hay Cứ đi.
- Chỉ đóng "Khoan đã" khi mất từ 10% **và** nói được vì sao: sắp bị chiếu hết, lỡ chiếu hết, lỗ quân, bỏ lỡ món hời, hoặc đối thủ đáp lại bằng nước gây chuyện. Không nói được thì chỉ là "Tạm được", trừ khi mất từ 20%.
- Điểm của nước đã đi và của nước tốt nhất phải lấy từ **cùng một lượt nghĩ** (`mark()` trong `app.js`). Máy nghĩ nông luôn thiên về bên sắp đi: so điểm trước với điểm sau thì nước hiền như d3 cũng mất 9%.
- Gợi ý không phải lúc nào cũng là nước điểm cao nhất: `rank()` ưu tiên nước làm được một trong ba việc, miễn là kém không quá 4%.

## Trang "Vì sao?" chạy ra sao

- Bản đầu chỉ diễn các bước sắp tới: nhìn thú vị nhưng không hiểu bản chất. Vì vậy lời đi trước, diễn sau. Trang một: tên kĩ năng, một câu chỉ vào đúng quân và ô trên bàn, "Bản chất" của kĩ năng đó, rồi khai cuộc đang vào kèm phong cách. Trang hai "Diễn thử 5 nước": bấm từng nước để xem kĩ năng của nước ấy, cuối trang là "Được gì?".
- `ideas()` chỉ ghi dữ kiện, `kinang.js` mới đổi thành lời. Thêm kĩ năng thì thêm vào `KN`, đúng chỗ theo độ quan trọng: `doc()` lấy cái đứng trước.
- Không nói quá. Câu nào mang nghĩa chắc chắn ("chỉ cứu được một", "hết chỗ chạy") phải qua `always()`: thử hết các nước đáp trả hợp lệ rồi mới được nói.
- Mũi tên khi diễn: xanh là bên đang được chỉ, đỏ là đối thủ.
- Gợi ý lấy từ Stockfish chạy ngay trong máy, không cần mạng. Lời giải thích là luật viết tay trong mấy file trên, không phải AI viết chữ.

## Sổ kĩ năng chạy ra sao

- Mỗi kĩ năng ba ô: đã dùng trong ván, giải hết ba thế, tự nghĩ ra không nhờ gợi ý. Nằm chung `D.done` với bài học: `kn/fork`, `kn/fork/0..2`, `kn/fork/tu`.
- Dấu đóng lúc Cụ Rùa chấm "Đúng rồi" (`ghiSo()` trong `app.js`). Ván tính Elo và Đấu tay đôi không có lời chấm, nên tới lúc Xem lại ván mới đóng.
- Nước bị "Khoan đã" thì thế đó vào `D.hut`, giữ 24 thế mới nhất. Giải được là xóa.
- Bài tập nhận mọi nước dùng đúng kĩ năng đó mà không kém nước mẫu quá 4%. Nước hay nhưng là kĩ năng khác thì được khen và mời tìm tiếp, không coi là sai.
- Thêm kĩ năng vào `KN` thì đào thêm thế: `node kiem-thu/dao-bai-tap.mjs dao`, rồi `loc`, rồi `ghi` (cách dùng ở đầu file). Kĩ năng chưa có thế thì không hiện trong sổ.

## Leo tháp chạy ra sao

- Tám tầng trong mảng `TANG` của `thap.js`: Đua Tốt, Viện binh, Ba lần chiếu, Đấu tay đôi, Đồng hồ cát, Sương mù, Đồi Vua, Trùm cuối. Ba mạng, hòa thì đánh lại, thắng thì chọn một trong ba phần thưởng.
- Viện binh, Đồng hồ cát, Sương mù, Trùm cuối đánh tới khi chiếu hết, nên có thêm lối thắng ngắn hơn: địch hết quân to thì đầu hàng, và (trừ Trùm cuối) hết 30 nước thì bên hơn quân thắng. Đo bản đầu thấy người mới phải đuổi Vua 60 tới 90 nước.
- Lượt leo nằm ở `D.thap`, kỉ lục ở `D.thapKy`. Bỏ ván đang dở để đánh kiểu khác thì mất một mạng, có hỏi trước.
- Luật Ba lần chiếu và Đồi Vua là biến thể có sẵn trong Stockfish (`UCI_Variant`), nên máy hiểu luật. Các luật còn lại do game tự xử, máy cờ chỉ thấy cờ thường.
- Viện binh ghi thành đuôi của nước đi, ví dụ `g2g3+Nb1+nb8`, nên đi lại và xem lại đều đúng.
- Không có mũi tên gợi ý tự hiện: người chơi có vài lượt hỏi Cụ Rùa mỗi tầng. Trong `step()`, `goi` là kiểu ván có gợi ý, `cham_` là kiểu ván có chấm: Đấu tay đôi có cái trước mà không có cái sau, đừng gộp lại.

## Phim trận đấu chạy ra sao

- `chonPha()` chấm điểm từng nước ăn quân và lấy tối đa năm pha, nước chiếu hết luôn đứng cuối. `gocQuay()` thử bốn kiểu máy, bỏ góc bị quân khác che.
- Bàn 3D vẽ xong mỗi khung thì `ghep()` chép sang một khung 1920x1080 rồi vẽ chữ, con dấu lên trên. `MediaRecorder` ghi đúng khung đó ngay trong lúc chiếu, nên chiếu một lần là có file. Máy có H.264 thì ra mp4, không thì mp4 VP9 hoặc webm.
- Chậm lại lúc va chạm bằng `stage.S.nhip`: nó kéo giãn hoạt cảnh, không kéo giãn máy quay.
- Trong app, nút Lưu video gọi lệnh Rust `luu_phim` trong `src-tauri/src/main.rs`, ghi vào thư mục Video, mục `Chieu Het`, rồi mở thư mục đó. Trên trình duyệt thì tải về; trên trang chơi thử ở claude.ai thì xin qua `claude.use('downloads')`.

## Bàn gỗ theo giờ

- `troi.js` chia ngày thành sáng, trưa, chiều, tối, và chừng một phần tư số buổi có mưa. Cùng một buổi thì luôn ra cùng một thời tiết. Không hỏi vị trí, không cần mạng.
- Người chơi đặt cố định một buổi ở màn chọn bàn (`opt.troi`).
- Đèn bàn là đèn thật có bóng đổ. Mặt bàn cờ bóng nên đèn soi thành một chấm chói; `loang` trong bảng `BUOI` làm nó nhòe ra.

## Đấu tay đôi chạy ra sao

- Mỗi quân một vũ khí: Tốt ném lao, Mã ném rìu hai tay, Tượng nỏ ngắm, Xe pháo tay, Hậu quyền trượng. Lao và rìu là món ném (`NEM` trong `canh.js`): ném đi thì tay trống, rồi mới rút chiếc kế tiếp.
- Mỗi quân thêm một chiêu, bấm E: Tốt giơ khiên, Mã lướt, Tượng bắn xuyên, Xe húc, Hậu dịch chuyển. Số liệu ở `CHIEU` trong `luat.js`, cách chạy trong `tran.js`, máy dùng chiêu ra sao trong `may.js`.
- Trúng quân gỗ thì lao, rìu, tên cắm lại đúng mặt gỗ (`stage.cham()`); trúng nhân vật thì văng ra, không cắm gì vào người. Lính và Hậu nhân vật đánh bằng chính cây giáo, cây trượng đang cầm.
- Nước ăn quân mở một trận 25 giây ở góc nhìn thứ nhất, ngay trên bàn đang chơi. Ba trường hợp ăn thẳng, không đấu: Vua ăn, đang bị chiếu, và khi mất quân đang ăn thì hở Vua (`duels()` trong `nuoc.js`).
- Bên tấn công thua thì quân đang ăn biến mất, quân kia đứng yên, lượt sang đối thủ. Nước đó ghi thêm dấu `~` ở cuối; mọi chỗ đọc danh sách nước phải đi qua `step()`, `chessAt()`, `position()`.
- `dau/tran.js` chỉ là số, không đụng tới hình, nên `dau.mjs` chạy hàng trăm trận trong vài giây. `odds()` là tỉ lệ cho nút Gieo xúc xắc.
- `stage.firstPerson(fn)` cho `canh.js` cầm máy quay; vũ khí đang cầm nằm ở một cảnh riêng vẽ sau cùng nên không đâm xuyên quân cờ.
- Trình duyệt không cho khóa con trỏ thì tự chuyển sang ngắm theo chuột. Bấm Esc hay mất tiêu điểm thì tạm dừng.
- Xin khóa con trỏ ở sự kiện `click`, không phải `pointerdown`: khóa lúc vừa ấn chuột thì cú nhả rơi vào phần tử giữ khóa, trình duyệt không báo đã bấm nút và thẻ đứng im. Bấm nhả tức thì như máy thì không lộ lỗi này, nên `choi.py` giữ chuột 0,13 giây ở mọi nút.

## Bộ quân nhân vật

- Quân phải có hình dáng đại diện, màu sắc và sống động. Hình bám theo **tên tiếng Việt** để người mới nhớ: Tốt chú lính, Mã ngựa, Tượng voi, Xe tháp có bánh, Hậu, Vua. Vẫn giữ dấu hiệu của quân gốc: răng tường thành, mũ nhọn có khía, vương miện tám cánh, chữ thập.
- Phe đi trước luôn sáng màu, phe đi sau luôn sẫm màu; màu nhấn xanh và đỏ. Hai phe chung một khối hình, chỉ khác bảng màu `BANG` trong `chat.js`.
- Bật tắt ở sảnh, màn chọn đối thủ và Cài đặt (`opt.hinh`: `co` hoặc `nv`), dùng chung với mọi kiểu ván. `stage.hinh('nv')` mới tải `assets/nhanvat.json`, nên người chơi quân gỗ không phải tải thêm gì.
- `stage.js` coi hai bộ quân như nhau: `S.nv` là bộ nhân vật đang dùng, `null` là quân gỗ. Gọi ăn quân, đánh bật qua `stage.burst()`, `(S.nv || fx).capture()`, hết ván qua `stage.ketThuc()`.
- **Xương:** tối đa 16 khớp một quân. Mỗi quân một hàng trong ảnh xương, card đồ họa tự gập khối, cả bàn chỉ 12 lệnh vẽ. Hàng cuối dành cho chụp chân dung.
- **Tư thế:** mỗi trạng thái là một lượng từ 0 tới 1 (`di`, `chon`, `so`, `mung`, `nga`, `treo`, `thu`, `dam`...) cộng dồn trong `dang.js`. Quân tự chạy khi `x`, `z` thay đổi nên không cần ra lệnh; muốn nó quay mặt về đâu thì đặt `p.huong` (radian), xong trả về `null`.
- Quân ở ô bị dọa thì run, quân đang được gợi ý hoặc đang cầm thì nhún, đầu nhìn theo con trỏ.
- Không có cảnh máu me hay cắt đôi: quân bị ăn chỉ bị hất đi, xẹp hoặc hóa hoa giấy rồi tan thành khói.
- **Chân dung** trong sổ, hộp phong cấp, thẻ thách đấu và mặt quân dẹt được chụp ngay bằng card đồ họa (`chanDung()`), dùng `quanTo()` trong `manh.js`. Hình nhỏ vẫn là nét SVG `quan()`.

## Quy ước và các bẫy đã gặp

- **Giấy phép:** dự án theo GPL v3 vì có Stockfish. Thêm thư viện, font hay hình của người khác thì phải hợp với GPL v3 và ghi vào `THIRD-PARTY-LICENSES.txt`.
- **Giữ nguyên** `identifier` trong `src-tauri/tauri.conf.json` và khóa lưu `covua3d.v1` trong `app.js`. Đổi một trong hai là người chơi mất Elo và tiến độ học. Bản 3.0 mở dữ liệu cũ thì giữ Elo và ván dở, chỉ đổi bàn và màu quân sang bàn gỗ một lần (`opt.ban`).
- **Tên phe:** quân đi sau có thể là Đen, Đỏ hoặc Xanh. Trong bài học cứ viết "Đen" và "Black", chỗ hiển thị gọi `mau()`; trong giao diện dùng `phe(c)`.
- **Bài học:** `data.en.js` khớp với `data.js` theo thứ tự, mỗi nước một câu.
- **CSP của Tauri:** `tauri.conf.json` phải giữ `dangerousDisableAssetCspModification: ["style-src"]`. Thiếu nó, Tauri tự thêm nonce vào `style-src` lúc đóng gói, trình duyệt bỏ qua `'unsafe-inline'` và mọi `style="..."` mất tác dụng. Bản 2.0.0 trên Windows bị đúng lỗi đó. Chạy bằng `npx serve`, hay app dựng trên Linux, đều không lộ lỗi; `choi.py` thì có.
- **Regex:** không dùng lookbehind `(?<=` hay `(?<!`. Safari trước 16.4 không đọc được và cả game sẽ không mở.
- **`patch()`:** `key` phải khác nhau cho mỗi đoạn GLSL khác nhau, trùng key là dùng nhầm shader. Tên biến GLSL không được bắt đầu bằng `gl_`.
- **Biến `t`:** đừng đặt biến cục bộ tên `t` trong hàm có gọi `t()`.
- **Dựng cảnh:** một ô cờ là 1 đơn vị, tâm bàn ở gốc, đáy bàn ở y = -0.42. Đấu tay đôi nhìn ngang mặt bàn nên trời và chân trời của mỗi cảnh sẽ bị thấy.
- **Màu ô:** đừng để màu ô trùng màu quân. Ô đỏ từng làm chìm quân đỏ ở London và Marostica.
- **Độ mượt:** kể cả lượt vẽ bóng, mỗi khung của bàn gỗ và các bàn đã đo vào khoảng 700 đến 770 nghìn tam giác, 33 đến 49 lệnh vẽ; lúc đấu tay đôi là 84 lệnh. Bộ nhân vật cả bàn khoảng 410 nghìn tam giác, bộ quân gỗ 350 nghìn. Giữ cảnh mới trong mức đó; gộp lưới bằng `Xay`, vật lặp lại dùng `InstancedMesh`.
- **Độ nét:** màn Retina vẽ đúng điểm ảnh thật. Màn thường (dưới 1,75x) có điểm ảnh to nên vẽ gấp đôi mỗi chiều rồi thu lại, tối đa 10 triệu điểm ảnh. `pace()` trong `stage.js` chỉ hạ bậc khi đo thấy máy không kịp (trung vị 60 khung vượt 23,5 ms, lúc đấu tay đôi là 18,5 ms) và bỏ phần vẽ dư trước tiên. Đừng đặt thêm trần điểm ảnh; bản cũ bị mờ vì một cái trần như thế.
- **Đường kẻ trong shader:** khử răng cưa của card đồ họa chỉ lo mép khối hình, không với tới nét vẽ bên trong shader. Mọi mép (ô cờ, viền khung, ô sáng, khe ván) phải tính phần điểm ảnh bị phủ bằng `vach()`, `trong_()`, bề rộng lấy từ `dFdx`, `dFdy`. Dùng `step()` hay so ngưỡng cứng là ra bậc thang ngay; bản 3.0.0 bị sọc và gai vì vậy. Vật mảnh hơn một điểm ảnh ở xa (khe ván, dây nỏ) cũng thành chuỗi chấm: vẽ bằng cùng cách, hoặc đừng cho đổ bóng.
- **Kiểm thử:** đặt `globalThis.__STILL = 1` trước khi tải trang (và `__NET = 2` để khỏi vẽ dư, chạy nhanh hơn) thì vòng vẽ dừng và có thêm `stage`, `T_` để điều khiển. Khi đó không ai cho hoạt cảnh chạy: máy cờ đợi hoạt cảnh xong mới đi tiếp, nên lúc chờ phải vừa chờ vừa gọi `settle()`.
- **Đổi phiên bản** ở `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` (cả `Cargo.lock`) và `dong-goi/setup.nsi`.

## Thêm hoặc vẽ lại hình

- **Bàn cờ mới:** viết hàm dựng cảnh, thêm một mục vào mảng `MAPS` hoặc `CHAUAU` (đủ `name`, `en`, `desc`, `enDesc`), rồi `python3 kiem-thu/anh-nho.py <id>` để tạo ảnh nhỏ.
- **Sổ, khay, tấm men, đồng xu, biển tên, biểu tượng app:** Blender 5.2, `python3 do-hoa/ban-go/ve.py <tên>` cho từng món (danh sách tên ở đầu file), rồi `python3 do-hoa/ban-go/ghep.py` ghi thẳng vào game, kể cả đủ cỡ biểu tượng trong `src-tauri/icons/`.
- **Biểu tượng trên nút, hình quân 2D:** nét SVG trong `manh.js`, không cần kết xuất.
- **Nhân vật** (Cụ Rùa, người chơi, bốn đối thủ): mỗi nhân vật một file trong `do-hoa/nhan-vat/`, chung khuôn và bộ đèn ở `khuon.py`. `blender -b -P do-hoa/nhan-vat/cao.py`, hoặc `pip install bpy` rồi `python3 do-hoa/nhan-vat/cao.py`; mỗi hình mất khoảng 2 phút bằng CPU. Thêm `-- 320 24` để thử nhanh, `LUU=1` để lấy file `.blend` sửa tay. Ảnh `nv-<id>.webp` đặt tên theo `id` của cấp trong `LEVELS`.
- **Vũ khí:** `python3 mo-hinh/vukhi.py xem lao riu` vẽ thử ra `mo-hinh/xem.png`; không có `xem` thì ghi vào game. Mỗi quân phải có vũ khí riêng, `dau.mjs` soát điều này.
- **Bộ nhân vật:** `python3 mo-hinh/nhanvat.py xem p n` vẽ thử vài nhân vật ra `mo-hinh/xem.png` (`QUAY=28` xoay người, `PX=300` cho nhanh); không có `xem` thì ghi thẳng vào game, khoảng nửa phút. Màu trong script chỉ để xem thử, màu thật ở `www/nhanvat/chat.js`. Thêm khớp thì khai trong `dict(...)` đầu hàm rồi dùng tên đó trong `dang.js`.
- **Dáng quân cờ gỗ:** `cd mo-hinh && python3 build.py && python3 more.py && python3 hinh2d.py && python3 dong.py`. Lần chạy đầu, `js/assets.js` đổi vài số lẻ ở đường viền 2D, không ảnh hưởng gì.

## Chưa kiểm được

- **Tốc độ trên máy thật.** Game được làm trên máy không có card đồ họa. Việc nên làm đầu tiên trên máy có card: chạy `python3 kiem-thu/toc-do.py`, nhất là cột đấu tay đôi. Chế độ `webkit` của script này chưa chạy thử lần nào.
- **Cảm giác khi đấu tay đôi** (độ nhạy chuột, độ khó từng cấp) mới chỉ cân bằng mô phỏng, chưa có người chơi thật. Mức hiện tại: người lần đầu chơi thắng Dễ khoảng 83%, Vừa 50%, Khó 26%; người đã quen tay thắng Grand Master khoảng 54%. Số liệu ở `dau/luat.js` và `SKILL` trong `dau/may.js`; độ nhạy chuột có thanh kéo trong Cài đặt.
- **Độ khó của Leo tháp** cũng chỉ đo bằng máy đánh thay người, 60 ván mỗi tầng: người mới thắng 78, 85, 82, 75, 71, 74, 67, 51% từ tầng một tới tầng tám, người đánh đỡ hơn thắng 95% trở lên. Chưa có người leo thật. Muốn dễ hay khó hơn thì sửa `may` và `dich` của tầng đó trong `TANG`.
- **Bản Windows**: 4.0.0 đã cài và chơi được trên máy thật (ở đó mới lộ lỗi Đấu tay đôi không có gợi ý, sửa trong 4.0.1). Lưu phim, tốc độ khung hình trên máy thật chưa kiểm. Đã kiểm ở máy làm game: game chạy trong Chromium dưới đúng CSP của app, và app đóng gói cho Linux (WebKitGTK, cùng họ với app Mac) mở được, đánh được, vào được trận tay đôi. **Bản Mac** chưa đóng lại từ 2.0.0.
- **Lỗi nhỏ còn lại**, `bo-cuc.py` vẫn báo: tên bàn dài bị cắt bằng dấu ba chấm khi cửa sổ hẹp dưới 900 điểm ảnh; ở màn dọc, sổ phải cuộn khi bấm Vì sao và khi xem lại ván.
- **App chưa ký số** nên máy khác tải về sẽ bị Mac và Windows cảnh báo. Trình duyệt hay chặn tải file `.exe` chưa ký, nên giao bản Windows bằng file `.zip`.

## Bản đã giao

- Repo: https://github.com/vule96/chieu-het. Ra bản mới thì tạo Release với tag `v<phiên bản>` và đính kèm bộ cài trong `Chieu-Het-Windows.zip`. Giữ đúng tên file này: link tải trong README là `releases/latest/download/Chieu-Het-Windows.zip`, đổi tên là link hỏng.
- Bản Mac 2.0.0 là file `.app` trong zip, ký ad-hoc, chạy cả chip Apple lẫn Intel.
- Bản Windows đóng bằng `dong-goi/setup.nsi`, cài vào `%LOCALAPPDATA%\Programs\Chieu Het`, cài đè lên bản cũ được. Bộ cài do `npm run build` tạo dùng thư mục cài và mục gỡ riêng, nên muốn chuyển sang nó thì gỡ bản cũ trước. Elo vẫn còn vì nằm theo `identifier`.
- Bản chơi trên web là một artifact của tài khoản Claude đã làm game, không nằm trong thư mục này. Các đoạn `window.claude` trong `app.js` chỉ chạy ở đó; trong app và trình duyệt thường chúng tự bỏ qua.
