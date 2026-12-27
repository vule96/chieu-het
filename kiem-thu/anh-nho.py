# Chụp lại ảnh nhỏ của bàn cờ vào www/assets/thumb-<id>.webp: python3 anh-nho.py phap nga
import sys
from chung import *
from PIL import Image
import io
serve(8145);ids=sys.argv[1:]
with sync_playwright() as p:
    br=p.chromium.launch(args=ARGS);c=br.new_context(viewport={'width':720,'height':480},device_scale_factor=1,locale='vi-VN');c.add_init_script("globalThis.__STILL=1;localStorage.setItem('covua3d.v1',JSON.stringify({games:[],done:[],set:{map:'%s',ban:3,lang:'vi',amb:false}}))"%ids[0]);pg=c.new_page();pg.on('pageerror',lambda e:print('LỖI',str(e)[:400]));pg.on('console',lambda m:print(m.text[:900]) if 'ERROR' in m.text else None)
    pg.goto('http://127.0.0.1:8145/www/index.html');pg.wait_for_function("window.stage&&!document.getElementById('load')",timeout=120000);pg.add_style_tag(content='#ui,#over,#badge{display:none!important}');ims=[]
    for m in ids:
        pg.evaluate("""m=>{stage.finish();stage.setMap(m);stage.S.ambient=false;Object.assign(stage.S.ins,{t:0,b:0,l:0,r:0});stage.S.insTo=null;stage.pose({yaw:.42,pitch:.42,fit:1.16});Object.assign(stage.S,{yaw:.42,pitch:m==='codien'?.7:.42,fit:1.16,flat:0,pose:1});stage.S.pitchTo=stage.S.pitch;for(let i=0;i<3;i++)stage.step(.016)}""",m);i=Image.open(io.BytesIO(pg.screenshot())).convert('RGB');ims.append(i);i.resize((360,240),Image.LANCZOS).save(os.path.join(GOC,'www','assets',f'thumb-{m}.webp'),quality=82,method=6);print(m,pg.evaluate("[stage.renderer.info.render.triangles,stage.renderer.info.render.calls]"))
    br.close();n=len(ims);W=2 if n>1 else 1;s=Image.new('RGB',(720*W,480*((n+W-1)//W)));[s.paste(i,(720*(k%W),480*(k//W))) for k,i in enumerate(ims)];s.save(ANH+'/anh-nho.png')
