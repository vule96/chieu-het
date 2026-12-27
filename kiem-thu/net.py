# Đo mép ô cờ có thẳng và mịn không, trên màn hình thường (1x) là nơi dễ lộ răng cưa nhất.
#   python3 net.py            phải ra "MÉP MỊN" ở cả hai cách vẽ: vẽ dư (mặc định trên màn thường) và vẽ 1:1 (máy yếu)
# Cách đo: đi dọc một kẽ ô nằm chéo, mỗi hàng điểm ảnh tính xem mép nằm ở đâu theo phần sáng tối (lẻ tới phần của điểm ảnh), rồi so với đường thẳng.
# Mép răng cưa nhảy từng điểm ảnh một nên lệch khoảng 0,3; mép mịn lệch dưới 0,1.
import sys, io
from PIL import Image
from chung import *
serve(8128)
KE = [(-3, -.5), (-2, -.5), (2, -.5), (3, -.5), (-3, .5), (3, .5), (3, 1.5)]   # (x của kẽ dọc, z giữa ô) tính theo ô cờ, đều là chỗ trống và không có bóng quân nào vắt ngang lúc mở ván
def lech(im, a, b):   # a, b: hai đầu kẽ trên ảnh; trả về độ lệch trung bình bình phương so với đường thẳng, đơn vị điểm ảnh
    (x1, y1), (x2, y2) = a, b; D = []
    for y in range(int(min(y1, y2)) + 4, int(max(y1, y2)) - 3):
        x = x1 + (x2 - x1) * (y + .5 - y1) / (y2 - y1); g = [sum(im.getpixel((int(x) + k, y))) for k in range(-7, 9)]; t, p = sum(g[:4]) / 4, sum(g[-4:]) / 4
        if abs(t - p) > 120: D.append((y, int(x) - 7 + sum((v - p) / (t - p) for v in g)))
    n = len(D); my = sum(d[0] for d in D) / n; mx = sum(d[1] for d in D) / n; k = sum((d[0] - my) * (d[1] - mx) for d in D) / sum((d[0] - my) ** 2 for d in D)
    return (sum((d[1] - mx - k * (d[0] - my)) ** 2 for d in D) / n) ** .5
def do(p, net):
    br = p.chromium.launch(args=ARGS); c = br.new_context(viewport={'width': 1276, 'height': 836}, locale='vi-VN')
    c.add_init_script(f"globalThis.__NET={net};" + TINH + ";localStorage.setItem('covua3d.v1',JSON.stringify({games:[],done:[],hints:false,set:{map:'bango',ban:3,lang:'vi',fx:false}}))")
    pg = c.new_page(); pg.goto('http://127.0.0.1:8128/www/index.html'); pg.wait_for_function("window.stage&&!document.getElementById('load')", timeout=120000)
    pg.evaluate("T_.van({kind:'thuong',lv:'de',rated:false,me:'w',moves:[]})"); pg.wait_for_timeout(400); pg.evaluate("()=>{settle();document.getElementById('ui').style.display='none'}"); pg.wait_for_timeout(400)
    im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); L = [lech(im, *pg.evaluate("([x,z])=>[stage.project(x,0,z-.5),stage.project(x,0,z+.5)]", k)) for k in KE]; br.close(); return L
with sync_playwright() as p:
    hong = 0
    for ten, net in (('vẽ dư', 0), ('vẽ 1:1', 2)):
        L = do(p, net); xau = max(L) > .15; hong += xau; print(f"{'RĂNG CƯA' if xau else 'MÉP MỊN':9} {ten}: lệch " + ' '.join('%.2f' % v for v in L) + ' điểm ảnh')
sys.exit(hong)
