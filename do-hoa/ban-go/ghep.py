# Ghép ảnh thô của ve.py thành bộ ảnh dùng trong game (www/assets/ui) và biểu tượng app. python3 do-hoa/ban-go/ghep.py
import os, numpy as np, cv2
from PIL import Image
DAY = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(DAY, '..', '..'); UI = os.path.join(GOC, 'www', 'assets', 'ui')
tho = lambda n: np.asarray(Image.open(os.path.join(DAY, 'tho', n + '.png')).convert('RGBA')).astype(np.float32) / 255
def ghi(n, a, q=90): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(UI, n + '.webp'), quality=q, method=6, exact=True); print(n, a.shape[1], a.shape[0], os.path.getsize(os.path.join(UI, n + '.webp')))
GIAY = np.array([0xf0, 0xf4, 0xf4], np.float32) / 255   # màu giấy, trùng với --giay trong giao-dien.css

def giay_phang(a, bo_tren):
    """Đèn làm giấy chỗ sáng chỗ tối; san phẳng để phần giấy vẽ bằng CSS ở giữa nối liền với viền ảnh."""
    h, w = a.shape[:2]; L = a[..., :3].mean(2); S = a[..., :3].max(2) - a[..., :3].min(2); la = ((L > .60) & (S < .10) & (a[..., 3] > .99)).astype(np.uint8)
    trong = cv2.erode(la, np.ones((9, 9))) > 0; trong[:bo_tren] = False; y, x = np.nonzero(trong); X, Y = x / w - .5, y / h - .5
    co = lambda X, Y: np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y, Y ** 3], -1); C = np.linalg.lstsq(co(X, Y), a[y, x, :3], rcond=None)[0]
    gy, gx = np.mgrid[0:h, 0:w]; nen = np.clip(co(gx / w - .5, np.maximum(gy, bo_tren) / h - .5) @ C, .3, 1); m = cv2.GaussianBlur(cv2.dilate(la, np.ones((3, 3))).astype(np.float32), (0, 0), 1.2)[..., None]
    a[..., :3] = a[..., :3] * (1 - m) + np.minimum(a[..., :3] / nen * GIAY, 1) * m; return a
def deu(a, tren, phai, duoi, trai, buoc=0):
    """Đoạn giữa của bốn cạnh sẽ bị kéo dài: lấy trung bình dọc theo cạnh cho khỏi vệt. buoc: chu kỳ lò xo ở cạnh trên."""
    h, w = a.shape[:2]; d = 26
    for s in (slice(0, trai), slice(w - phai, w)): m = a[tren + d:h - duoi - d, s].mean(0); a[tren:h - duoi, s] = m
    m = a[h - duoi:h, trai + d:w - phai - d].mean(1, keepdims=True); a[h - duoi:h, trai:w - phai] = m
    if buoc: n = (w - trai - phai) // buoc; v = np.mean([a[:tren, trai + i * buoc:trai + (i + 1) * buoc] for i in range(n)], 0); a[:tren, trai:w - phai] = np.tile(v, (1, n, 1))
    return a

ghi('so', deu(giay_phang(tho('so'), 170), 176, 105, 60, 105, 84), 92)
for n in ('men', 'men-xanh'): ghi(n, tho(n))
for n in ('xu', 'xu-xanh'): ghi(n, cv2.resize(tho(n), (224, 224), interpolation=cv2.INTER_AREA))
for n in ('go', 'vong', 'num', 'anhthe', 'logo-vi', 'logo-en'): ghi(n, tho(n), 88)

# Mực dấu loang lổ: mặt nạ cho con dấu
r = np.random.default_rng(4); W, H = 512, 256; nhieu = sum(cv2.resize(r.random((H // k, W // k)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC) * q for k, q in ((1, .30), (2, .34), (5, .22), (24, .30)))
a = np.clip((.80 - nhieu) * 6.5 + .5, 0, 1); ghi('muc', np.dstack([np.zeros((H, W, 3), np.float32), a]), 70)

# Biểu tượng app: ảnh gốc, ảnh trong game và đủ cỡ cho Tauri (thay cho lệnh npm run icon)
i = Image.fromarray((np.clip(tho('bieutuong'), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'); co = lambda n: i.resize((n, n), Image.LANCZOS); IC = os.path.join(GOC, 'src-tauri', 'icons')
i.save(os.path.join(GOC, 'icon.png')); co(256).save(os.path.join(GOC, 'www', 'assets', 'icon.png')); co(512).save(os.path.join(IC, 'icon.png'))
for n in (32, 64, 128): co(n).save(os.path.join(IC, f'{n}x{n}.png'))
co(256).save(os.path.join(IC, '128x128@2x.png')); co(50).save(os.path.join(IC, 'StoreLogo.png'))
for n in (30, 44, 71, 89, 107, 142, 150, 284, 310): co(n).save(os.path.join(IC, f'Square{n}x{n}Logo.png'))
co(256).save(os.path.join(IC, 'icon.ico'), sizes=[(n, n) for n in (16, 24, 32, 48, 64, 256)]); i.save(os.path.join(IC, 'icon.icns')); print('biểu tượng', i.size)
