# Mảnh vỡ đặc của từng quân (cắt Voronoi) và các khối đá dùng cho cảnh.
import sys;sys.argv=['x','zz']
exec(open('build.py').read().split("if __name__=='__main__':")[0])
import json
def pack(items,S,path):
    out={};blob=b''
    for k,(V,N,F,A) in items.items():
        pv=np.round(np.c_[np.clip(V/S,-1,1)*32767,A*32767]).astype('<i2');nv=np.c_[np.round(np.clip(N,-1,1)*127),np.zeros(len(N))].astype('i1');iv=F.astype('<u2').ravel()
        if len(iv)%2: iv=np.r_[iv,iv[-1]]
        out[k]=dict(v=len(V),i=len(iv),o=len(blob));blob+=pv.tobytes()+nv.tobytes()+iv.tobytes()
    open(path+'.bin','wb').write(blob);json.dump(out,open(path+'.json','w'));print(path,len(blob),len(out),sum(len(f) for _,_,f,_ in items.values()),flush=True)
rng=np.random.default_rng(7)
fr={}
H=dict(p=.80,r=.905,n=1.09,b=1.15,q=1.31,k=1.516)
for k,fn in dict(p=pawn,r=rook,n=knight,b=bishop,q=queen,k=king).items():
    _,sd,_=fn();n=dict(p=8,r=11,n=12,b=11,q=13,k=14)[k];h=H[k];pts=[]
    t=np.linspace(-.99,.99,60000).reshape(-1,3) if 0 else rng.random((60000,3))*[.8,h,.8]-[.4,0,.4];t=t[sd(t[:,0],t[:,1],t[:,2])<-.02]
    pts=[t[0]]
    while len(pts)<n:
        c=t[rng.integers(len(t),size=60)];d=np.min(np.linalg.norm((c[:,None]-np.array(pts)[None])*[1,.8,1],axis=2),axis=1);pts.append(c[np.argmax(d)])
    pts=np.array(pts);g=.017;ax=[np.arange(-.40,.401,g),np.arange(-.02,h+.03,g),np.arange(-.40,.401,g)];X=np.stack(np.meshgrid(*ax,indexing='ij'),-1);D=sd(X[...,0],X[...,1],X[...,2]);D=np.maximum(D,-X[...,1])
    dd=np.stack([np.linalg.norm(X-p,axis=-1) for p in pts],-1)
    for i in range(n):
        o=np.min(np.delete(dd,i,-1),-1);C=np.maximum(D,(dd[...,i]-o)*.5+.002)
        if (C<0).sum()<12: continue
        v,F,_,_=marching_cubes(C,0,spacing=(g,)*3)
        if len(F)>520: v,F=fs.simplify(v.astype(np.float32),F.astype(np.int32),target_count=520,agg=4)
        G=np.gradient(C);cc=(v/g).T;N=np.stack([map_coordinates(q,cc,order=1,mode='nearest') for q in G],-1);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
        v=v+[-.40,-.02,-.40];a,b,c=v[F[:,0]],v[F[:,1]],v[F[:,2]]
        if (np.cross(b-a,c-a)*N[F].mean(1)).sum()<0: F=F[:,::-1]
        fr[f'{k}{i}']=(v,N,F,np.full(len(v),.9))
pack(fr,1.6,'chunks')
# ---------- Đá ----------
from scipy.ndimage import zoom
def noise(shape,cells,seed):
    r=np.random.default_rng(seed).random([c+3 for c in cells]).astype(np.float32)
    c=np.meshgrid(*[np.linspace(1,cells[i]+1,shape[i],dtype=np.float32) for i in range(3)],indexing='ij');return map_coordinates(r,c,order=3,mode='nearest')*2-1
def fb(shape,cells,seed,o=4,g=.5):
    t=0;a=1
    for i in range(o): t=t+a*noise(shape,[max(1,int(c*2**i)) for c in cells],seed+i*13);a*=g
    return t
def rockmesh(D,lo,h,tris,ground=None):
    D=np.pad(D,1,constant_values=1.);lo=np.array(lo)-h
    v,F,_,_=marching_cubes(D,0,spacing=(h,)*3)
    # giữ khối lớn nhất
    import scipy.sparse as sp,scipy.sparse.csgraph as cg
    e=np.r_[F[:,:2],F[:,1:]];_,lb=cg.connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),)*2),directed=False);big=np.argmax(np.bincount(lb));F=F[lb[F[:,0]]==big];u,inv=np.unique(F,return_inverse=True);v=v[u];F=inv.reshape(-1,3)
    v,F=fs.simplify(v.astype(np.float32),F.astype(np.int32),target_count=tris,agg=4)
    E=gaussian_filter(D,.8);G=np.gradient(E);c=(v/h).T;N=np.stack([map_coordinates(q,c,order=1,mode='nearest') for q in G],-1);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    a,b,d=v[F[:,0]],v[F[:,1]],v[F[:,2]]
    if (np.cross(b-a,d-a)*N[F].mean(1)).sum()<0: F=F[:,::-1]
    # AO: phần không khí quanh điểm, đo trên lưới ở hai cỡ
    air=(D>0).astype(np.float32);A=1
    for s,w in((2.2,.8),(7,.8)):
        q=gaussian_filter(air,s);A=A*np.clip((map_coordinates(q,((v+N*h*s*.35)/h).T,order=1,mode='nearest')-.22)/.40,.22,1)**w
    return v+lo,N,F,np.clip(A,.1,1)
rk={}
def blocks(u,v,seed,su,sv):   # thớ đá: khối chữ nhật lệch hàng
    T=np.random.default_rng(seed).random((257,257)).astype(np.float32);j=np.floor(v*sv).astype(int);o=T[j%257,(j*7+3)%257]*3;i=np.floor(u*su+o).astype(int);return T[i%257,(j*31+i*3)%257]
def tower(seed,rx,rz,H,tilt=0,tris=5600,dome=3.2):
    h=.032;n=(int(2.3/h),int((H+.25)/h),int(2.3/h));lo=(-1.15,-.05,-1.15)
    X,Y,Z=np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij');X=X.astype(np.float32);t=np.clip(Y/H,0,1)
    w1=fb(n,(2,3,2),seed,3);w2=fb(n,(2,3,2),seed+50,3);cx=tilt*t**1.4+.10*np.sin(Y*2.3+seed);x=X-cx+w1*.07;z=Z+w2*.07
    ang=np.arctan2(z/rz,x/rx);r=np.hypot(x/rx,z/rz)
    lob=1+.13*np.cos(2*ang+seed)+.09*np.cos(3*ang+seed*2+Y*1.2)+.05*np.cos(7*ang+w1*3)
    pr=np.clip(1-t**dome,0,1)**.55*(1-.24*t)*lob+.16*np.exp(-t*12)
    D=(r-pr)*min(rx,rz)*.9
    u=ang*.9*max(rx,rz)+w1*.12;v=Y+w2*.10
    D+=(blocks(u,v,seed+1,4.2,2.6)-.5)*.13+(blocks(u+.3,v,seed+2,9,6.5)-.5)*.055
    cr=np.abs(fb(n,(9,2,9),seed+5,2,.5));D+=.55*np.clip(.13-cr,0,1)            # khe nứt dọc ăn sâu
    D+=.05*np.clip(np.sin(v*13+w1*2.2)-.55,0,1)+fb(n,(9,10,9),seed+8,3,.5)*.022
    return rockmesh(gaussian_filter(D,.75),lo,h,tris)
rk['a']=tower(3,.66,.56,2.35);rk['b']=tower(21,.86,.62,1.55,.16,dome=2.4);rk['c']=tower(41,.46,.50,2.75,-.16)
def boulder(seed,sc,tris=2400):
    h=.036;n=(66,66,66);lo=(-1.2,-1.2,-1.2);X,Y,Z=np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij')
    D=np.sqrt((X/sc[0])**2+(Y/sc[1])**2+(Z/sc[2])**2)-1;D=D*min(sc)+fb(n,(3,3,3),seed,4,.5)*.17;
    for i in range(7):
        d=np.random.default_rng(seed+i).normal(size=3);d/=np.linalg.norm(d);D=smax(D,X*d[0]+Y*d[1]+Z*d[2]-.66*min(sc)-.12*i/7,.10)
    return rockmesh(D,lo,h,tris)
rk['d']=boulder(5,(.95,.70,.85));rk['e']=boulder(17,(.9,.55,.7))
def slab(seed,tris=6500):   # phiến đá phẳng đặt bàn; mặt trên y=0
    h=.036;n=(82,42,82);lo=(-1.45,-1.35,-1.45);X,Y,Z=np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij');Y=Y+.0
    a=np.arctan2(Z,X);R=np.maximum(np.abs(X),np.abs(Z))*.55+np.hypot(X,Z)*.45;nn=fb(n,(5,3,5),seed,4,.55)
    D=R-(1.13-.30*np.clip(-Y,0,2)**1.2*.75)+nn*.13+.03*np.sin(Y*16+nn*3)+(blocks(a*1.1,Y,3,5,3.4)-.5)*.12*(Y<-.10);D=gaussian_filter(D,.7);D=smax(D,Y+.028*np.maximum(nn,-.3)*np.clip((R-.86)/.2,0,1),.05);return rockmesh(D,lo,h,tris)
rk['s']=slab(8)
def wall(seed,tris=12000):  # vách thác: rộng 6, cao 3, có khe ở giữa
    h=.045;n=(138,74,46);lo=(-3.05,-.2,-1.05);X,Y,Z=np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij')
    w1=fb(n,(5,3,3),seed,3);w2=fb(n,(5,3,3),seed+30,3);ch=np.exp(-((X+.25+.05*np.sin(Y*3))/.46)**2)
    u=X+w1*.10;v=Y+w2*.09
    face=.34-.50*ch-.13*Y+.16*np.sin(X*1.25+.8)+.30*np.clip(np.abs(X)-1.7,0,2)
    D=(Z-face)*.9+(blocks(u,v,seed+1,2.6,2.2)-.5)*.34*(1-.6*ch)+(blocks(u+.2,v,seed+2,6.2,5.2)-.5)*.13
    cr=np.abs(fb(n,(15,2,3),seed+5,2,.5));D+=.55*np.clip(.12-cr,0,1);D+=fb(n,(20,11,6),seed+8,3,.5)*.03
    top=2.62+.30*np.sin(X*1.7+.6)-.50*np.exp(-((X+.25)/.42)**2)+(blocks(u,Z,seed+3,3.1,2.4)-.5)*.42;D=smax(D,(Y-top)*.8,.08);D=np.maximum(D,-(Z+1.0));D=np.maximum(D,np.abs(X)-3.0)
    return rockmesh(gaussian_filter(D,.7),lo,h,tris)
rk['w']=wall(4)
pack(rk,4,'rocks')
for k,(V,N,F,A) in rk.items(): np.savez('rk_'+k+'.npz',V=V,N=N,F=F,A=A);print(k,len(V),len(F),V.min(0).round(2),V.max(0).round(2),A.min().round(2),A.mean().round(2))
