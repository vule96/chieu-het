# Chụp thế mở đầu trên từng bàn để xem bằng mắt: python3 tran.py bango phap   -> anh/tran.png
import sys
from chung import *
from PIL import Image
import io
serve(8146);ids=sys.argv[1:]
with sync_playwright() as p:
    br=p.chromium.launch(args=ARGS);c=br.new_context(viewport={'width':1200,'height':750},device_scale_factor=1,locale='vi-VN');c.add_init_script(TINH);pg=c.new_page();pg.on('pageerror',lambda e:print('LỖI',str(e)[:400]));pg.on('console',lambda m:print(m.text[:600]) if 'ERROR' in m.text else None)
    pg.goto('http://127.0.0.1:8146/www/index.html');pg.wait_for_function("window.stage&&!document.getElementById('load')",timeout=120000);pg.evaluate("T_.act('doithu')");pg.evaluate("T_.act('start')");pg.wait_for_timeout(4500);ims=[]
    for m in ids:
        pg.evaluate("m=>{T_.act('map',m);settle();stage.step(.016)}",m);pg.wait_for_timeout(200);ims.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((800,500),Image.LANCZOS))
    br.close();n=len(ims);s=Image.new('RGB',(1600,500*((n+1)//2)));[s.paste(i,(800*(k%2),500*(k//2))) for k,i in enumerate(ims)];s.save(ANH+'/tran.png')
