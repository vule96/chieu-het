# Tạo hình bộ quân: thân tiện tròn (lưới có cấu trúc) + đầu quân (trường khoảng cách -> lưới). Đơn vị: 1 = cạnh một ô.
# Chạy đủ bộ: python3 build.py && python3 more.py && python3 hinh2d.py && python3 dong.py
import numpy as np, json, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from scipy.interpolate import RBFInterpolator, splprep, splev
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
from skimage.measure import marching_cubes
from matplotlib.path import Path
import fast_simplification as fs

# ---------- Biên dạng tiện ----------
def prof(cmds):
    """M/L điểm, Q/C bezier, A cung tròn (độ phồng b, dương = phồng ra ngoài). Trả về các đoạn trơn, tách ở góc cạnh."""
    segs=[]; p=None
    for c in cmds:
        k=c[0]
        if k=='M': p=np.array(c[1:3],float); continue
        if k=='L': q=np.array(c[1:3],float); pts=np.array([p,q])
        elif k=='Q':
            a=np.array(c[1:3],float);q=np.array(c[3:5],float);n=c[5] if len(c)>5 else 9;t=np.linspace(0,1,n)[:,None];pts=(1-t)**2*p+2*t*(1-t)*a+t*t*q
        elif k=='C':
            a=np.array(c[1:3],float);b=np.array(c[3:5],float);q=np.array(c[5:7],float);n=c[7] if len(c)>7 else 15;t=np.linspace(0,1,n)[:,None]
            pts=(1-t)**3*p+3*t*(1-t)**2*a+3*t*t*(1-t)*b+t**3*q
        elif k in 'AB':
            if k=='B':
                T=c[1];cy=(T*T-p[0]**2-p[1]**2)/(2*(T-p[1]));c=('A',.0001,T,np.tan((np.pi/2-np.arctan2(p[1]-cy,p[0]))/4),c[2] if len(c)>2 else 20)
            q=np.array(c[1:3],float);b=c[3];n=c[4] if len(c)>4 else 9
            th=4*np.arctan(b);d=q-p;L=np.hypot(*d);R=L/2/np.sin(abs(th)/2);m=(p+q)/2;nrm=np.array([d[1],-d[0]])/L
            cen=m-nrm*np.sign(b)*(R*np.cos(abs(th)/2));a0=np.arctan2(*(p-cen)[::-1]);a1=np.arctan2(*(q-cen)[::-1]);dl=(a1-a0+np.pi)%(2*np.pi)-np.pi
            if abs(th)>np.pi: dl=dl-np.sign(dl)*2*np.pi
            t=np.linspace(0,1,n);pts=cen+R*np.c_[np.cos(a0+dl*t),np.sin(a0+dl*t)];pts[0]=p;pts[-1]=q
        segs.append(pts); p=q
    out=[segs[0]]
    for s in segs[1:]:
        u=out[-1][-1]-out[-1][-2];v=s[1]-s[0];cs=u@v/np.hypot(*u)/np.hypot(*v)
        if cs>.94: out[-1]=np.r_[out[-1],s[1:]]
        else: out.append(s)
    return out
def foot(R):
    k=R/.32
    return [('M',.0001,0),('L',R-.012,0),('Q',R,0,R,.012,4),('L',R,.040),('A',R-.012,.092,.42,8),('L',R-.030,.096),('L',R-.030,.108)]
def lathe(segs,N=48):
    V=[];Nn=[];F=[];o=0
    a=np.arange(N+1)/N*2*np.pi
    for s in segs:
        t=np.gradient(s,axis=0);t/=np.hypot(t[:,0],t[:,1])[:,None];n=np.c_[t[:,1],-t[:,0]];M=len(s)
        P=np.stack([np.outer(s[:,0],np.cos(a)),np.repeat(s[:,1][:,None],N+1,1),np.outer(s[:,0],np.sin(a))],-1)
        Q=np.stack([np.outer(n[:,0],np.cos(a)),np.repeat(n[:,1][:,None],N+1,1),np.outer(n[:,0],np.sin(a))],-1)
        V.append(P.reshape(-1,3));Nn.append(Q.reshape(-1,3))
        i,j=np.meshgrid(np.arange(M-1),np.arange(N),indexing='ij');q=o+i*(N+1)+j;q=q.ravel();w=N+1
        f=np.r_[np.c_[q,q+w,q+1],np.c_[q+1,q+w,q+w+1]];F.append(f);o+=M*(N+1)
    V=np.concatenate(V);F=np.concatenate(F);Nn=np.concatenate(Nn)
    ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);F=F[ar>1e-9]
    return V,Nn,F
class Prof2D:
    """Khoảng cách có dấu tới biên dạng tiện, tra bảng."""
    def __init__(s,segs,H,h=.0025):
        p=np.concatenate(segs);s.h=h;s.nr=int(.62/h);s.ny=int((H+.3)/h);r=np.arange(s.nr)*h;y=np.arange(s.ny)*h-.1
        poly=np.r_[p,[[0,p[-1,1]]],[[0,0]]];Y,R=np.meshgrid(y,r,indexing='ij')
        ins=Path(poly).contains_points(np.c_[R.ravel()+1e-5,Y.ravel()]).reshape(R.shape)
        s.t=(distance_transform_edt(~ins)-distance_transform_edt(ins)+np.where(ins,.5,-.5))*h
    def __call__(s,x,y,z): return map_coordinates(s.t,[(y+.1)/s.h,np.hypot(x,z)/s.h],order=1,mode='nearest')
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
smax=lambda a,b,k:-smin(-a,-b,k)
def mesh(f,lo,hi,h,tris,sm=0):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];X=np.meshgrid(*ax,indexing='ij');D=f(*X).astype(np.float32)
    if sm: D=gaussian_filter(D,sm)
    v,F,_,_=marching_cubes(D,0,spacing=(h,)*3)
    if len(F)>tris: v,F=fs.simplify(v.astype(np.float32),F.astype(np.int32),target_count=tris,agg=3)
    G=np.gradient(D);c=(v/h).T;n=np.stack([map_coordinates(g,c,order=1,mode='nearest') for g in G],-1);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
    v=v+np.array(lo)
    a,b,d=v[F[:,0]],v[F[:,1]],v[F[:,2]];fl=(np.cross(b-a,d-a)*(n[F].mean(1))).sum(1).mean()
    if fl<0: F=F[:,::-1]
    return v,n,F
# ---------- Các quân ----------
P={}
def pawn():
    s=prof(foot(.272)+[('Q',.236,.165,.172,.198,10),('L',.166,.204),('C',.118,.232,.080,.315,.075,.452,18),('Q',.078,.466,.118,.470,6),('A',.118,.506,1,10),('L',.074,.512),('L',.070,.5245),('B',.803,26)])
    return [lathe(s)],Prof2D(s,.81),None
def rook():
    s=prof(foot(.318)+[('Q',.282,.170,.222,.205,10),('L',.214,.212),('C',.176,.262,.156,.36,.150,.520,16),('Q',.152,.545,.196,.550,6),('A',.196,.590,1,10),('L',.172,.596),('Q',.176,.636,.207,.662,9),('L',.209,.674),('L',.209,.745),('L',.0001,.7452)])
    L=Prof2D(s,.95)
    def crown(x,y,z):
        r=np.hypot(x,z);d=np.maximum(np.maximum(r-.2195,.146-r),np.maximum(y-.905,.724-y))
        a=np.arctan2(z,x);w=np.pi/3;am=(a+w/2)%w-w/2
        g=np.maximum(np.abs(r*np.sin(am))-.036,.792-y)
        return smax(smax(np.maximum(r-.2195,.146-r),np.maximum(y-.905,.724-y),.014),-g,.010)
    def cup(x,y,z): r=np.hypot(x,z);return np.maximum(r-.150,np.abs(y-.758)-.012)
    f=lambda x,y,z:smin(crown(x,y,z),cup(x,y,z),.02)
    return [lathe(s),mesh(f,(-.235,.712,-.235),(.235,.918,.235),.0047,5200,.7)],lambda x,y,z:np.minimum(L(x,y,z),f(x,y,z)),None
def bishop():
    s=prof(foot(.305)+[('Q',.268,.172,.200,.208,10),('L',.192,.215),('C',.134,.260,.092,.40,.082,.650,20),('Q',.085,.668,.128,.672,6),('A',.128,.708,1,10),('L',.098,.712),('A',.098,.738,1,7),('L',.074,.742),('L',.072,.762)])
    L=Prof2D(s,1.25)
    hd=prof([('M',.0001,.752),('L',.070,.752),('C',.118,.790,.152,.850,.146,.905,14),('C',.140,.968,.082,1.030,.034,1.072,14),('Q',.026,1.080,.026,1.086,4),('B',1.150,14)])
    H=Prof2D(hd,1.25)
    def f(x,y,z):
        d=H(x,y,z);c,sn=np.cos(.62),np.sin(.62);u=(x-.06)*c+(y-.985)*sn;v=-(x-.06)*sn+(y-.985)*c
        # rãnh mũ: mặt cắt mỏng, đi từ mép phải chếch xuống giữa
        cut=np.maximum(np.abs(u)-.0135,-(v+.075))
        return smax(d,-cut,.007)
    return [lathe(s),mesh(f,(-.17,.745,-.17),(.17,1.165,.17),.0045,5200,.7)],lambda x,y,z:np.minimum(L(x,y,z),f(x,y,z)),None
def queen():
    s=prof(foot(.345)+[('Q',.306,.178,.232,.218,10),('L',.222,.226),('C',.158,.280,.106,.45,.092,.800,22),('Q',.095,.820,.146,.824,6),('A',.146,.862,1,10),('L',.114,.866),('A',.114,.892,1,7),('L',.090,.896),('C',.094,.98,.120,1.06,.166,1.120,14)])
    L=Prof2D(s,1.45)
    top=prof([('M',.0001,1.10),('L',.120,1.10),('C',.112,1.17,.07,1.215,.036,1.225,12),('L',.034,1.232),('B',1.312,16)])
    T=Prof2D(top,1.45)
    def f(x,y,z):
        r=np.hypot(x,z);a=np.arctan2(z,x);w=2*np.pi/9;am=(a+w/2)%w-w/2
        ro=.1735+(y-1.12)*.66;ring=smax(np.maximum(r-ro,(ro-.040)-r)*.85,np.maximum(1.098-y,y-1.212),.012)
        sc=.033-np.hypot(r*np.sin(am),(y-1.222)*.95)   # khoét vòng cung giữa các cánh
        ring=smax(ring,sc,.012)
        return smin(ring,T(x,y,z),.012)
    return [lathe(s),mesh(f,(-.26,1.085,-.26),(.26,1.325,.26),.0050,8000,.7)],lambda x,y,z:np.minimum(L(x,y,z),f(x,y,z)),None
def king():
    s=prof(foot(.360)+[('Q',.322,.182,.244,.224,10),('L',.234,.232),('C',.168,.290,.112,.47,.098,.860,22),('Q',.101,.880,.156,.884,6),('A',.156,.924,1,10),('L',.122,.928),('A',.122,.956,1,7),('L',.096,.960),('C',.100,1.05,.126,1.13,.168,1.195,14),('Q',.176,1.207,.172,1.218,5),('L',.160,1.222),('C',.130,1.262,.078,1.284,.040,1.290,12),('L',.040,1.300),('A',.030,1.330,.9,8),('L',.0001,1.332)])
    L=Prof2D(s,1.6)
    def f(x,y,z):
        # thập tự loe đầu, mỏng dần
        cy=1.418;X=np.abs(x);Y=np.abs(y-cy)
        w=.017+.30*np.maximum(Y-.012,0);wv=.017+.30*np.maximum(X-.012,0)
        v=np.maximum((X-w)*.95,Y-.098);h=np.maximum((np.abs(y-cy)-wv)*.95,X-.082)
        c=smin(v,h,.012);return smax(c,np.abs(z)-.030,.014)
    return [lathe(s),mesh(f,(-.10,1.31,-.05),(.10,1.53,.05),.0036,2600,.8)],lambda x,y,z:np.minimum(L(x,y,z),f(x,y,z)),None
exec(open('knight.py').read())
# ---------- Che khuất (AO) + ghi file ----------
def ao(v,n,sd):
    o=np.zeros(len(v));tot=0
    for h,w in((.018,1.),(.045,1.),(.09,.9),(.16,.7),(.26,.45)):
        q=v+n*h;d=np.minimum(sd(q[:,0],q[:,1],q[:,2]),q[:,1]+.002);o+=w*np.clip(1-d/h,0,1.3);tot+=w
    return np.clip(1-.92*o/tot,.08,1)
if __name__=='__main__':
    out={};blob=b'';prev={}
    for k,fn in dict(p=pawn,r=rook,n=knight,b=bishop,q=queen,k=king).items():
        if len(sys.argv)>1 and k not in sys.argv[1]: continue
        parts,sd,_=fn();V=np.concatenate([a for a,_,_ in parts]);N=np.concatenate([b for _,b,_ in parts]);o=0;F=[]
        for a,_,f in parts: F.append(f+o);o+=len(a)
        F=np.concatenate(F);A=ao(V,N,sd)
        assert len(V)<65536,k
        S=1.6;pv=np.round(np.c_[V/S*32767,A*32767]).astype('<i2');nv=np.c_[np.round(np.clip(N,-1,1)*127),np.zeros(len(N))].astype('i1');iv=F.astype('<u2').ravel()
        if len(iv)%2: iv=np.r_[iv,iv[-1]]
        out[k]=dict(v=len(V),i=len(iv),o=len(blob),h=float(V[:,1].max()));blob+=pv.tobytes()+nv.tobytes()+iv.tobytes()
        print(k,'đỉnh',len(V),'tam giác',len(F),'cao %.3f'%V[:,1].max(),'AO %.2f..%.2f'%(A.min(),A.max()),flush=True)
        np.savez(f'{k}.npz',V=V,N=N,F=F,A=A)
    if len(out)==6:
        open('pieces.bin','wb').write(blob);json.dump(out,open('pieces.json','w'));print(len(blob),out)
