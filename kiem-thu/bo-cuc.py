# Đi qua mọi màn, soát bố cục (chữ tràn, khối đè nhau, nút ra ngoài màn hình) và chụp ảnh vào kiem-thu/anh/.
# python3 kiem-thu/bo-cuc.py [1280x720 390x844 ...] [--en] [--nv] [--man sanh,tran-goi-y,...] [--net 2]    không ghi cỡ thì chạy cả bộ; --nv: dùng bộ quân nhân vật; --cong 8126: cổng khác, để chạy hai lượt cùng lúc
import sys, os
from chung import *
A = sys.argv[1:]; lay = lambda k, m=None: A[A.index(k) + 1] if k in A else m
CO = [tuple(map(int, a.split('x'))) for a in A if a[0].isdigit() and 'x' in a] or [(1280, 720), (1024, 640), (1600, 900), (1920, 1080), (900, 620), (820, 1180), (390, 844), (844, 390)]
NN, CHI, NET = 'en' if '--en' in A else 'vi', (lay('--man') or '').split(',') if lay('--man') else None, float(lay('--net', 1))
SEED = open(os.path.join(GOC, 'kiem-thu', 'seed.js')).read()
SOAT = """()=>{const o=[],W=innerWidth,H=innerHeight,ten=e=>(e.getAttribute('class')||e.tagName)+':'+(e.innerText||'').trim().slice(0,26).replace(/\\n/g,' ');
const hien=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.opacity!=='0'&&!e.closest('.an')};
for(const e of document.querySelectorAll('#ui *,#over *,#promo *,#dau *,#phim *')){if(e.closest('svg')||!hien(e))continue;const r=e.getBoundingClientRect(),cuon=e.closest('.trang,.ke,.giay');
 if(!cuon&&e.matches('button,.khay,.so,.bien,.dongho,.phieu,.the-anh,.nghia,.lenh-phim')&&(r.left<-6||r.right>W+6||r.top<-6||r.bottom>H+6))o.push('RA NGOÀI '+ten(e)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));
 if(e.children.length===0&&(e.innerText||'').trim()&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')o.push('CHỮ TRÀN '+ten(e)+' '+e.scrollWidth+'>'+e.clientWidth);
 if(e.matches('.the,.ten,.viec,.matso,.bai>span,.cua,.muc,.goiy>div,.the-anh .chu,.nhan,.sotien>div'))for(const c of e.children){const q=c.getBoundingClientRect();if(q.width&&(q.right>r.right+4||q.left<r.left-4)&&!c.closest('svg'))o.push('LÒI '+ten(e)+' > '+(c.innerText||'').slice(0,18));}
 if(e.matches('.dau')&&![e,e.parentElement].some(x=>x.getAnimations().some(a=>a.playState==='running'))){const c=(e.closest('.hop,.trang')||e).getBoundingClientRect();if(r.left<c.left-3||r.right>c.right+3)o.push('DẤU TRÀN '+ten(e)+' '+Math.round(r.width)+'>'+Math.round(c.width));}
 if(e.matches('.trang')&&e.scrollHeight>e.clientHeight+3&&!e.closest('.trang-lon'))o.push('PHẢI CUỘN '+ten(e)+' '+e.scrollHeight+'>'+e.clientHeight);}
const P=[...document.querySelectorAll('#ui .curua>.so,#ui .phieu,#ui .chinh-khay,#ui .dongho,#ui .goctrai,#ui .gocphai,#ui .tua,#ui .trang-lon,#ui .day-anh,#ui .loi-nhan,#ui .day,#ui .ke,#ui .tenban,#ui .logo,#ui .mucluc,#ui .vaochoi,#ui .hang-toi,#ui .nghia,#ui .buoi')].filter(hien),ho={'day-anh loi-nhan':1};
for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].getBoundingClientRect(),b=P[j].getBoundingClientRect(),x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>8&&y>8)o.push('ĐÈ '+P[i].className+' × '+P[j].className+' '+Math.round(x)+'x'+Math.round(y));}
return [...new Set(o)]}"""
van = lambda moves, **k: "T_.van(%s)" % json.dumps({'moves': moves.split(), 'lv': 'de', 'me': 'w', 'rated': False, 'kind': 'thuong', **k})
MO, SIC = 'e2e4 e7e5', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6 f2f3 h7h5'
NGAU = 'nbrnkrnq/ppprpbqp/8/8/8/8/NPPPPPPP/RNQQKBRQ w - - 0 1'
co = lambda s: "document.querySelector('#ui %s')" % s
MAN = {   # tên: (lệnh, chờ ms, điều kiện chờ)
    'sanh': ("T_.act('sanh')", 900), 'doi-thu': ("T_.act('kieu','thuong');T_.act('s-rated','0')", 900), 'doi-thu-elo': ("T_.act('kieu','thuong');T_.act('s-rated','1');T_.act('s-lv','gm')", 900), 'doi-thu-dau': ("T_.act('kieu','dau');T_.act('s-lv','vua')", 900),
    'ban': ("T_.act('chonban')", 900), 'khai': ("T_.act('khai')", 900), 'bai': ("T_.act('lesson','an-do-vua/0');T_.act('go','9')", 900), 'the': ("T_.act('the')", 900), 'giai': ("T_.act('tac','9');T_.act('hint')", 900), 'tich': ("T_.act('tich')", 900),
    'tran-goi-y': (van(MO), 500, co('.goiy strong')), 'tran-vi-sao': (van(MO) + ";setTimeout(()=>T_.act('why'),2500)", 3300, co('.ky-nang')), 'tran-dien': (van(MO) + ";setTimeout(()=>{T_.act('why');T_.act('dien')},2500)", 3300, co('.ke-tiep')), 'tran-dung': (van(MO + ' g1f3'), 300, co('.dau')), 'tran-khoan': (van(MO + ' g1f3 b8c6 f3e5'), 300, co('.dau.khoan')),
    'tran-giua': (van(SIC, lv='kho'), 500, co('.goiy strong')), 'tran-chieu': (van('e2e4 e7e5 g1f3 d7d6 f1b5 c8d7 e1e2 d7b5'), 500, co('.goiy strong')), 'tran-den': (van('e2e4 e7e5 g1f3', me='b', lv='vua'), 500, co('.goiy strong')), 'tran-elo': (van(SIC, lv='gm', rated=True), 700),
    'ngau': (van('', kind='ngau', start=NGAU, wait=True), 700), 'ngau-choi': (van('', kind='ngau', start=NGAU), 500, co('.goiy strong')), 'dau-cho': (van('', kind='dau', lv='vua', wait=True), 700),
    'xem-lai': (van(MO + ' g1f3 b8c6 f3e5 c6e5 d2d4 e5g6 f1c4 g8f6', over={'res': 0, 'why': 'resign'}) + ";T_.act('review')", 500, co('#graph')),
    **{'hop-' + d: (van(SIC, rated=True) + ";T_.dlg='%s'" % d, 500) for d in ('dung', 'caidat', 'xinthua', 'bovan', 'nguyentac', 'kypho')}, 'hop-ketqua': (van(SIC, over={'res': 1, 'why': 'mate', 'd': 18}, rated=True) + ";T_.dlg='ketqua'", 500)
}
# Sổ kĩ năng, Leo tháp, phim
SO_KN = "for(const k of ['fork','take','hit','dev','castle','back','passed'])T_.D.done.push('kn/'+k,'kn/'+k+'/tu');for(const i of [0,1,2])T_.D.done.push('kn/fork/'+i);T_.D.hut=[{fen:'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',mv:'f3e5',be:'f1b5'}];"
thap = lambda **k: "T_.D.thap=%s;T_.act('thap')" % json.dumps({'tang': 4, 'mang': 4, 'quan': {'p': 7, 'n': 2, 'b': 2, 'r': 2, 'q': 1}, 'hoi': 5, 'lui': 2, 'kiem': 1, 'giap': 2, 'chon': None, 'het': None, 'van': 6} | k)
tang = lambda i, them='': "Promise.all([import('./thap.js'),import('./chess.js')]).then(([m,{Chess}])=>{const r={...m.moiLeo(),tang:%d,quan:{p:7,n:2,b:2,r:2,q:1}},start=m.mo(r),c=new Chess(start),moves=[1,2].map(()=>c.move(c.moves({verbose:true}).find(m=>m.piece==='p').lan).lan);T_.D.thap=r;T_.van({kind:'thap',tang:%d,hoi:3,lui:1,start,moves,me:'w',lv:m.TANG[%d].lv,rated:false,wait:false});%s})" % (i, i, i, them)
MAN |= {
    **{'so-' + k: (SO_KN + "T_.act('kn');T_.act('knPhan','%s')" % k, 700) for k in ('danh', 'do', 'bay', 'cuoi')}, 'tap': ("T_.act('tap','chan')", 700), 'tap-goi-y': ("T_.act('tap','fork');T_.act('tapTro');T_.act('tapTro')", 700),
    'tap-sai': ("T_.act('tap','skewer');T_.tap(T_.cur().moves({verbose:true}).find(m=>m.lan!==T_.B.ds[0].sol&&m.piece==='k').lan)", 500, co('.curua .xau')), 'tap-xong': ("T_.act('tap','fork');T_.tap(T_.B.ds[0].sol)", 600, co('.dau.dung')), 'tap-dien': ("T_.act('tap','sac');T_.tap(T_.B.ds[0].sol);setTimeout(()=>T_.act('tapDien'),900)", 1500, co('.chot .kn')), 'tap-hut': (SO_KN + "T_.act('tap','hut')", 700),
    'thap': ("T_.D.thap=null;T_.act('thap')", 900), 'thap-giua': (thap(), 900), 'thap-thuong': (thap(chon=[['quan', 'p'], ['nang', ['n', 'r']], ['giap']]), 900), 'thap-nga': (thap(het='nga', mang=0), 900), 'thap-dinh': (thap(tang=7, het='dinh'), 900),
    **{f'tang-{i + 1}': (tang(i), 1300) for i in range(8)}, 'tang-loi': (tang(5, "setTimeout(()=>T_.act('thapHoi'),300)"), 900, co('.goiy strong')), 'hop-leo-lai': (thap() + ";T_.dlg='leolai'", 600), 'hop-thap': (tang(2, "T_.finish({res:1,why:'ba'},true);T_.dlg='ketqua'"), 1000), 'hop-thap-thua': (tang(3, "T_.finish({res:0,why:'mate'},true);T_.dlg='ketqua'"), 1000),
    'hop-so': (van(SIC, over={'res': 1, 'why': 'mate', 'd': 18}, rated=True, dau=['fork', 'hit', 'dev', 'castle', 'take'], hut=2) + ";T_.dlg='ketqua'", 700),
    'phim-het': ("T_.van({kind:'thuong',lv:'vua',me:'w',rated:false,moves:'%s'.split(' '),over:{res:1,why:'mate'}});T_.act('phim')" % 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7', 900, "globalThis.T_phim&&(()=>{for(let k=0;k<120&&!T_phim.xong;k++)stage.tick(1/30);stage.step(0);return T_phim.xong})()"),
    'the-dau': ("document.querySelector('#phim [data-act=pDong]')?.click();" + tang(3, "") + ";setTimeout(()=>{T_.van({kind:'thap',tang:3,hoi:3,lui:1,start:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',moves:['e2e4','d7d5'],me:'w',lv:'vua',rated:false,wait:false});T_.choi('e4d5')},700)", 900, "document.querySelector('#dau [data-act=vao]')"),
}
CONG = int(lay('--cong', 8125)); serve(CONG); tong = 0
with sync_playwright() as p:
    br = p.chromium.launch(args=ARGS)
    for w, h in CO:
        c = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=NET, locale='en-US' if NN == 'en' else 'vi-VN'); c.add_init_script(TINH + ';globalThis.__PHIM=[480,270]'); pg = c.new_page(); pg.on('pageerror', lambda e: print('  LỖI', str(e)[:600])); pg.on('console', lambda m: print('  [%s] %s' % (m.type, m.text[:300])) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{CONG}/www/index.html'); pg.wait_for_function("window.stage&&!document.getElementById('load')", timeout=120000); pg.evaluate(SEED)
        if '--nv' in A: pg.evaluate("T_.act('hinh','nv')"); pg.wait_for_function('!!stage.S.nv', timeout=60000); pg.evaluate('settle()')
        for n, (js, cho, *dk) in MAN.items():
            if CHI and n not in CHI: continue
            pg.evaluate('()=>{%s}' % js)
            if dk:
                for _ in range(80):   # vừa chờ vừa cho hoạt cảnh chạy, vì máy đợi hoạt cảnh xong mới nghĩ tiếp
                    if pg.evaluate('!!(%s)' % dk[0]): break
                    pg.wait_for_timeout(250); pg.evaluate('settle()')
                else: print(f'{w}x{h} {n}: KHÔNG HIỆN {dk[0]}'); tong += 1
            pg.wait_for_timeout(cho); r = pg.evaluate(SOAT); tong += len(r)
            if r: print(f'{w}x{h} {n}:'); [print('    ', x) for x in r[:9]]
            pg.evaluate('settle()'); pg.screenshot(path=f'{ANH}/{NN}_{w}_{n}.png')
        c.close(); print(w, h, 'xong')
    br.close()
print('SỐ CHỖ CẦN XEM', tong)
