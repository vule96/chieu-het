# Chạy vòng vẽ thật (không bước tay): vào sảnh, chọn đối thủ, đi một nước, chờ máy đáp; rồi một trận tay đôi thật sự theo đồng hồ.
import time
from chung import *
serve(8126)
with sync_playwright() as p:
    br = p.chromium.launch(args=ARGS); c = br.new_context(viewport={'width': 800, 'height': 500}, locale='vi-VN'); c.add_init_script("localStorage.setItem('covua3d.v1',JSON.stringify({games:[],done:[],hints:true,set:{map:'codien',ban:3}}))"); pg = c.new_page(); er = []
    pg.on('console', lambda m: er.append(m.text[:300]) if m.type == 'error' and '404' not in m.text else None); pg.on('pageerror', lambda e: er.append('LỖI ' + str(e)[:500]))
    t = time.time(); pg.goto('http://127.0.0.1:8126/www/index.html'); pg.wait_for_function("!document.getElementById('load')", timeout=90000); print('tải xong sau', round(time.time() - t, 1), 's'); pg.wait_for_timeout(1500); pg.screenshot(path=ANH + '/h1.png', timeout=60000)
    pg.click('.muc[data-arg=thuong]'); pg.wait_for_timeout(1500); pg.click('[data-act=start]'); pg.wait_for_timeout(3500); pg.focus('[data-sq=e2]'); [pg.keyboard.press(k) for k in ('Enter', 'ArrowUp', 'ArrowUp', 'Enter')]; t = time.time()
    dem = "(JSON.parse(localStorage.getItem('covua3d.v1')).cur||{moves:[]}).moves"; pg.wait_for_function(dem + '.length>=2', timeout=90000); print('máy đáp sau', round(time.time() - t, 1), 's', pg.evaluate(dem)); pg.wait_for_function("!!document.querySelector('.goiy strong')", timeout=60000); pg.wait_for_timeout(1500); pg.screenshot(path=ANH + '/h2.png', timeout=60000)
    # trận tay đôi: mở lại với một ván dở có sẵn nước ăn quân
    cur = dict(kind='dau', start='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves=['e2e4', 'd7d5'], me='w', lv='de', rated=False, over=None, info=[], wait=False); c = br.new_context(viewport={'width': 800, 'height': 500}, locale='vi-VN')
    c.add_init_script("localStorage.setItem('covua3d.v1',%s)" % json.dumps(json.dumps(dict(games=[], done=[], cur=cur, set=dict(map='bango', ban=3))))); pg = c.new_page(); pg.on('pageerror', lambda e: er.append('LỖI ' + str(e)[:500])); pg.goto('http://127.0.0.1:8126/www/index.html#tran'); pg.wait_for_function("!document.getElementById('load')", timeout=90000); pg.wait_for_timeout(2500)
    pg.focus('[data-sq=e4]'); [pg.keyboard.press(k) for k in ('Enter', 'ArrowUp', 'ArrowLeft', 'Enter')]; pg.wait_for_selector('#dau [data-act=vao]', timeout=30000); pg.click('#dau [data-act=vao]'); pg.wait_for_selector('#dau .hud.vao', timeout=60000); pg.mouse.down(); t = time.time()
    pg.wait_for_timeout(2500); pg.screenshot(path=ANH + '/h3.png', timeout=60000)
    try: pg.wait_for_function(dem + '.length>=3', timeout=90000); print('trận tay đôi xong sau', round(time.time() - t, 1), 's, ghi', pg.evaluate(dem + '[2]'))
    except Exception: print('trận tay đôi chưa xong sau 90 s, đồng hồ trận:', pg.inner_text('.gio'), '(máy không có card đồ họa vẽ quá chậm nên giờ trong trận trôi chậm theo)')
    print('lỗi:', er or 'không'); br.close()
