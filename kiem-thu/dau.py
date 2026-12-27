# Chơi thử một trận tay đôi trên bàn thật, bấm giờ từng bước, chụp ảnh từng đoạn vào kiem-thu/anh/dau-*.png
# python3 kiem-thu/dau.py [bàn] [e4d5] [de|vua|kho|gm] [nv]      nv: dùng bộ quân nhân vật
import sys
from chung import *
A = sys.argv[1:]; BAN = A[0] if A else 'bango'; CAP = A[1] if len(A) > 1 else 'e4d5'; LV = A[2] if len(A) > 2 else 'de'; HINH = A[3] if len(A) > 3 else 'co'
THE = {'e4d5': ('w', 'e2e4 d7d5', None), 'f3e5': ('w', 'e2e4 e7e5 g1f3 b8c6', None), 'c4e6': ('w', '', 'r2q1rk1/ppp2ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPP2PPP/R2Q1RK1 w - - 0 8'), 'd1d8': ('w', '', '3r2k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 w - - 0 25'), 'd2d7': ('w', '', '4k3/pp1q1ppp/8/8/8/8/PP1Q1PPP/4K3 w - - 0 20')}
serve(8133)
with sync_playwright() as p:
    br = p.chromium.launch(args=ARGS); c = br.new_context(viewport={'width': 1600, 'height': 900}, locale='vi-VN'); c.add_init_script(TINH + ";localStorage.setItem('covua3d.v1',JSON.stringify({games:[],done:[],set:{map:'%s',ban:3,lang:'vi',quan:'den',hinh:'%s'}}))" % (BAN, HINH)); pg = c.new_page()
    pg.on('pageerror', lambda e: print('LỖI', str(e)[:900])); pg.on('console', lambda m: print('  [%s] %s' % (m.type, m.text[:600])) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
    pg.goto('http://127.0.0.1:8133/www/index.html'); pg.wait_for_function("window.stage&&!document.getElementById('load')", timeout=120000)
    me, moves, fen = THE[CAP]; pg.evaluate("g=>T_.van(g)", {'kind': 'dau', 'moves': moves.split(), 'lv': LV, 'me': me, 'rated': False, 'wait': False, **({'start': fen} if fen else {})}); pg.wait_for_timeout(300); pg.evaluate('settle()')
    chup = lambda n: (pg.wait_for_timeout(60), pg.screenshot(path=f'{ANH}/dau-{n}.png')); chay = lambda s, dt=1 / 60: pg.evaluate("([n,d])=>{for(let i=0;i<n;i++)stage.tick(d);stage.step(0)}", [round(s / dt), dt])
    pg.evaluate("m=>{T_.choi(m)}", CAP); pg.wait_for_selector('#dau .nhan'); pg.wait_for_timeout(350); chup('1-the')
    pg.click('#dau [data-act=vao]'); pg.wait_for_selector('#dau .hud', timeout=20000); chay(.55); chup('2-xuong'); chay(.7); chup('3-san-sang'); print('khóa con trỏ:', pg.evaluate("!!document.pointerLockElement"))
    chay(1.0); pg.keyboard.down('KeyD'); pg.mouse.down(); chay(.10); chup('4-ban'); chay(.5); chup('5-dang-danh'); pg.keyboard.up('KeyD'); chay(1.2); chup('6-dang-danh')
    n = 0
    while pg.evaluate("!document.querySelector('#dau .hud.xong')") and n < 60: chay(.5); n += 1
    chup('7-ket-qua'); chay(.6); chup('8-vo'); chay(1.2); chup('9-len'); chay(1.5); pg.wait_for_timeout(500); pg.evaluate('settle()'); chup('10-ve-ban'); print('nước đi:', pg.evaluate('T_.G.moves')); br.close()
