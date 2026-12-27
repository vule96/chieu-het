# Đo độ mượt và độ nét trên máy có card đồ họa thật. Mở cửa sổ trình duyệt thật, đừng đụng vào chuột trong lúc đo.
#   python3 toc-do.py                      đo vài bàn bằng Chromium
#   python3 toc-do.py webkit bango nga     đo bằng WebKit, gần với app Mac nhất
# Mỗi ô: thời gian giữa hai khung hình (ms), trung vị / 95% / tệ nhất. Màn 60 Hz mượt là 16.7, màn 120 Hz thì cảnh nền chủ ý chạy 60 hình/giây.
# Thêm --an để chạy ẩn cửa sổ: chỉ để xem script còn chạy đúng không, số đo khi đó không có nghĩa.
import sys, json
from chung import *
serve(8147)
A = [a for a in sys.argv[1:] if a != '--an']; may = A[0] if A and A[0] in ('chromium', 'webkit') else 'chromium'
ids = [a for a in A if a not in ('chromium', 'webkit')] or ['bango', 'anh', 'nga', 'reyk', 'codien']
# Đếm khung có vẽ thật: bọc lệnh vẽ của WebGL, mỗi khung ghi một mốc
DEM = """(()=>{let co=0;const P=WebGL2RenderingContext.prototype;for(const k of['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){const f=P[k];P[k]=function(...a){co=1;return f.apply(this,a)}}
const raf=requestAnimationFrame.bind(window);window.__m=[];let p=0;const l=t=>{if(co){if(p)__m.push(t-p);p=t;co=0}raf(l)};raf(l)})()"""
VAN = dict(kind='thuong', start='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves=['e2e4', 'd7d5'], me='w', lv='de', rated=False, over=None, info=[])
def do(pg, ms):
    pg.evaluate('__m.length=0'); pg.wait_for_timeout(ms); a = sorted(pg.evaluate('__m'))
    return '%5.1f %5.1f %6.1f' % (a[len(a) // 2], a[int(len(a) * .95)], a[-1]) if len(a) > 4 else 'không đủ khung'
def an(pg): pg.focus('[data-sq=e4]'); [pg.keyboard.press(k) for k in ('Enter', 'ArrowUp', 'ArrowLeft', 'Enter')]   # Tốt e4 ăn d5
with sync_playwright() as p:
    ao = '--an' in sys.argv; br = getattr(p, may).launch(headless=ao, args=ARGS if ao else ['--window-size=1512,945'] if may == 'chromium' else [])
    def mo(m, kind):
        c = br.new_context(**({'viewport': {'width': 760, 'height': 460}} if ao else {'no_viewport': True}), locale='vi-VN')
        c.add_init_script(DEM + ";if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('covua3d.v1'," + json.dumps(json.dumps(dict(games=[], done=[], hints=True, cur=VAN | {'kind': kind}, set=dict(map=m, ban=3, lang='vi')))) + ')}')
        pg = c.new_page(); pg.on('pageerror', lambda e: print('  LỖI', str(e)[:300])); pg.goto('http://127.0.0.1:8147/www/index.html'); pg.wait_for_function("!document.getElementById('load')", timeout=120000); pg.wait_for_timeout(3000); return pg
    print('%-8s | %-19s | %-19s | %-19s | %-19s | điểm ảnh canvas so với màn hình' % ('bàn', 'ở sảnh', 'trong trận', 'lúc ăn quân', 'đấu tay đôi'))
    for m in ids:
        pg = mo(m, 'thuong'); a = do(pg, 5000); pg.click('[data-act=tiep]'); pg.wait_for_timeout(3000); b = do(pg, 5000); an(pg); d = do(pg, 1600)
        q = pg.evaluate("(()=>{const e=document.getElementById('gl'),r=e.getBoundingClientRect();return[e.width,e.height,Math.round(r.width*devicePixelRatio),Math.round(r.height*devicePixelRatio)]})()"); pg.context.close()
        pg = mo(m, 'dau'); pg.click('[data-act=tiep]'); pg.wait_for_timeout(1500); an(pg); pg.click('#dau [data-act=vao]', timeout=30000); pg.wait_for_selector('#dau .hud.vao', timeout=60000); pg.wait_for_timeout(1500); e = do(pg, 5000); pg.context.close()
        print('%-8s | %-19s | %-19s | %-19s | %-19s | %dx%d / %dx%d' % (m, a, b, d, e, *q), flush=True)
    br.close()
