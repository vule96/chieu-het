# Biểu tượng 2D lấy từ chính bóng của mô hình 3D, kèm nét khắc bên trong.
import numpy as np,cv2,json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
S=900;W=1000
out={}
sx=dict(p=1.18,r=1.10,n=1.0,b=1.22,q=1.20,k=1.22)
for k in 'prnbqk':
    d=np.load(k+'.npz');V,F=d['V'],d['F'];h=V[:,1].max()
    s=860/max(1.10,h)   # quân cao thu nhỏ, quân thấp giữ tương quan
    s=min(s,860/h) if h>1.10 else 780
    x=V[:,0]*s*sx[k]+W/2;y=940-V[:,1]*s
    m=np.zeros((W,W),np.uint8);P=(np.c_[x,y]*8).round().astype(np.int32)
    for f in F: cv2.fillConvexPoly(m,P[f],255,cv2.LINE_8,3)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8));m=cv2.GaussianBlur(m,(0,0),2.2);m=(m>127).astype(np.uint8)*255
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(cs,key=cv2.contourArea);c=cv2.approxPolyDP(c,1.3,True)[:,0]
    path='M'+'L'.join(f'{a/10:.4g} {b/10:.4g}' for a,b in c)+'z'
    X=lambda a:W/2+a*s*sx[k];Y=lambda b:940-b*s
    L=lambda pts:'M'+'L'.join(f'{X(a)/10:.4g} {Y(b)/10:.4g}' for a,b in pts)
    det=dict(p=[[(-.20,.104),(.20,.104)],[(-.105,.488),(.105,.488)]],r=[[(-.24,.104),(.24,.104)],[(-.185,.570),(.185,.570)],[(-.205,.735),(.205,.735)]],
      n=[[(-.24,.104),(.24,.104)],[(-.19,.236),(.17,.236)],[(-.115,.26),(-.128,.45),(-.112,.62),(-.07,.76),(-.01,.86),(.05,.92)],[(.138,.884),(.160,.872)],[(.296,.705),(.300,.690)],[(.318,.642),(.262,.655)],[(.040,.722),(.072,.735),(.120,.725)]],
      b=[[(-.23,.104),(.23,.104)],[(-.115,.690),(.115,.690)],[(-.095,.752),(.095,.752)]],
      q=[[(-.26,.104),(.26,.104)],[(-.13,.843),(.13,.843)],[(-.10,.900),(.10,.900)],[(-.165,1.115),(.165,1.115)]],
      k=[[(-.27,.104),(.27,.104)],[(-.14,.904),(.14,.904)],[(-.105,.965),(.105,.965)],[(-.160,1.215),(.160,1.215)]])[k]
    out[k]=dict(d=path,l=''.join(map(L,det)));print(k,len(path))
json.dump(out,open('icons.json','w'))
sv=''.join(f'<svg viewBox="0 0 100 100" width="{w}" style="background:{bg}"><path d="{o["d"]}" fill="{fc}" stroke="{st}" stroke-width="{3.2 if w<60 else 2.4}" stroke-linejoin="round"/><path d="{o["l"]}" fill="none" stroke="{st if fc!="#1b1412" else "#cdb27a"}" stroke-width="{3 if w<60 else 2.4}" stroke-linecap="round"/></svg>' for w in(150,44) for fc,st in(('#f0c069','#3a1d0e'),('#1b1412','#1b1412')) for bg,o in zip(['#eee6d6','#8a2f1b']*3,out.values()))
open('icons.html','w').write('<body style="margin:8px;background:#8fbcb3">'+sv)
