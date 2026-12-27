# Quân mã: khắc nổi hai mặt. h(x,y) là nửa bề dày, vẽ như một bản đồ độ cao rồi dựng khối.
def spl(p,n,closed=False,s=0):
    p=np.array(p,float);t,_=splprep(p.T,s=s,k=min(3,len(p)-1),per=closed);return np.array(splev(np.linspace(0,1,n),t)).T
def knight():
    top=[(.093,1.000),(.128,.968),(.160,.930),(.205,.874),(.248,.818),(.284,.772),(.312,.738),(.331,.703),(.335,.672),(.326,.647),(.312,.634)]
    lip=[(.312,.634),(.313,.618),(.302,.603),(.281,.595),(.258,.598),(.238,.612),(.214,.636),(.178,.660),(.138,.676),(.100,.686),(.066,.698),(.040,.716)]
    front=[(.040,.716),(.030,.690),(.032,.650),(.050,.596),(.084,.532),(.124,.468),(.160,.404),(.184,.340),(.194,.275),(.190,.215),(.180,.150)]
    back=[(-.205,.150),(-.222,.230),(-.240,.330),(-.250,.440),(-.248,.550),(-.234,.655),(-.206,.755),(-.164,.845),(-.108,.915),(-.050,.956),(.000,.974),(.030,.978)]
    ear=[(.030,.978),(.030,1.018),(.048,1.070),(.088,1.128),(.106,1.088),(.110,1.040),(.093,1.000)]
    crest=spl(back,240)
    # mép bờm gợn theo từng lọn
    d=np.gradient(crest,axis=0);L=np.hypot(d[:,0],d[:,1]);sv=np.cumsum(L);sv-=sv[0];SL=sv[-1];nr=np.c_[-d[:,1],d[:,0]]/L[:,None]
    NL=9.0;ph=(sv/SL*NL)%1;amp=.013*np.clip((sv/SL-.16)/.12,0,1)*np.clip((1-sv/SL)/.06,0,1)
    crest2=crest+nr*(amp*(ph**.8*1.0-.45))[:,None]*1
    poly=np.concatenate([spl(ear[:4],20),spl(ear[3:],16)[1:],spl(top,80)[1:],spl(lip,90)[1:],spl(front,80)[1:],crest2])
    H=.0022;x0,x1,y0,y1=-.30,.38,.12,1.12;gx=np.arange(x0,x1,H);gy=np.arange(y0,y1,H);X,Y=np.meshgrid(gx,gy,indexing='ij')
    ins=Path(poly).contains_points(np.c_[X.ravel(),Y.ravel()]).reshape(X.shape)
    sd=(distance_transform_edt(ins)-distance_transform_edt(~ins)-np.where(ins,.5,-.5))*H   # dương = bên trong
    sd=gaussian_filter(sd,1.1)
    # bề dày gốc
    cp=np.array([(-.2,.2,.170),(0,.2,.190),(.16,.2,.150),(-.22,.4,.120),(-.05,.4,.152),(.12,.42,.118),(-.22,.6,.092),(-.08,.6,.122),(.03,.6,.098),(-.17,.78,.076),(-.05,.78,.102),(-.08,.90,.070),(0,.93,.076),(.06,.80,.106),(.06,.90,.094),(.12,.90,.088),(.12,.80,.098),(.17,.86,.076),(.18,.74,.074),(.24,.79,.057),(.24,.70,.062),(.30,.72,.056),(.30,.66,.056),(.27,.61,.046),(.05,1.0,.066),(.08,1.09,.056),(.33,.68,.050)])
    T=RBFInterpolator(cp[:,:2],cp[:,2],kernel='thin_plate_spline',smoothing=1e-5)(np.c_[X.ravel(),Y.ravel()]).reshape(X.shape)
    wc=np.array([(-.2,.2,.13),(.15,.2,.13),(-.22,.5,.12),(.06,.55,.11),(-.18,.8,.10),(0,.8,.09),(.07,.71,.045),(.15,.68,.045),(.17,.90,.060),(.25,.80,.050),(.30,.70,.050),(.28,.61,.034),(.06,1.06,.024),(.0,.95,.07)])
    W=np.clip(RBFInterpolator(wc[:,:2],wc[:,2],kernel='linear')(np.c_[X.ravel(),Y.ravel()]).reshape(X.shape),.022,.15)
    e=np.clip(sd/W,0,1);h=T*(1-(1-e)**2.3)**(1/2.1)
    G=lambda cx,cy,rx,ry=None,a=0:np.exp(-((((X-cx)*np.cos(a)+(Y-cy)*np.sin(a))/rx)**2+((-(X-cx)*np.sin(a)+(Y-cy)*np.cos(a))/(ry or rx))**2))
    ss=lambda a,b,t:(lambda u:u*u*(3-2*u))(np.clip((t-a)/(b-a),0,1))
    def curve(pts,n=120):
        c=spl(pts,n);D=np.full(X.shape,9.,np.float32);S=np.zeros(X.shape,np.float32)
        for i,(a,b) in enumerate(c):
            q=np.hypot(X-a,Y-b);m=q<D;D[m]=q[m];S[m]=i/(n-1)
        return D,S
    # bờm: các lọn chảy xuống phía sau
    D=np.full(X.shape,9.,np.float32);S=np.zeros(X.shape,np.float32)
    for i in range(0,240,1):
        q=np.hypot(X-crest[i,0],Y-crest[i,1]);m=q<D;D[m]=q[m];S[m]=sv[i]/SL
    mw=.108-.030*S; tt=D/mw
    man=ss(1.06,.90,tt)*ss(.045,.10,S)
    u=(S*NL+tt*1.15+.10*np.sin(tt*5+S*9))%1
    lock=(np.clip(u/.80,0,1)**.75)*np.clip((1-u)/.20,0,1)**.6
    fine=.5+.5*np.sin((S*NL+tt*1.15)*2*np.pi*3+tt*3)
    h+=man*(.004+.021*lock+.0022*fine*lock)-.004*ss(1.22,1.06,tt)*ss(.92,1.04,tt)*ss(.05,.12,S)
    # má: mảng tròn có mép rõ phía sau và dưới
    r=np.hypot((X-.078)/.090,(Y-.800)/.100);h+=.013*ss(1.05,.80,r);h-=.008*np.exp(-((r-1.12)/.10)**2)*ss(.17,.05,X)
    # hõm dưới xương mũi, gờ xương mũi
    d1,_=curve([(.150,.835),(.205,.785),(.255,.730)]);h-=.011*np.exp(-(d1/.021)**2)
    d2,_=curve([(.175,.880),(.225,.818),(.275,.755)]);h+=.007*np.exp(-(d2/.014)**2)
    # mắt: hốc, con ngươi, mí trên
    ex,ey=.151,.884;a=-.70
    h-=.021*G(ex+.003,ey-.003,.042,.031,a);re=np.hypot(((X-ex)*np.cos(a)+(Y-ey)*np.sin(a))/.0260,(-(X-ex)*np.sin(a)+(Y-ey)*np.cos(a))/.0180)
    h+=.0300*np.sqrt(np.clip(1-re**2,0,1));h-=.006*G(ex+.002,ey-.001,.0070)
    d3,s3=curve([(ex-.034,ey+.006),(ex-.015,ey+.027),(ex+.012,ey+.021),(ex+.033,ey-.013)]);h+=.016*np.exp(-(d3/.0085)**2)
    d3,_=curve([(ex-.028,ey-.012),(ex-.006,ey-.026),(ex+.022,ey-.022)]);h+=.008*np.exp(-(d3/.0062)**2)
    # lỗ mũi
    h+=.010*G(.303,.703,.026,.020,-.9);d4,s4=curve([(.314,.716),(.300,.712),(.293,.700),(.298,.688)]);h-=.022*np.exp(-(d4/(.0050+.0035*s4))**2)
    # miệng
    d5,s5=curve([(.330,.640),(.300,.644),(.268,.654),(.240,.672)]);h-=.017*np.exp(-(d5/.0048)**2)*ss(1.0,.75,s5);h+=.004*np.exp(-((d5-.013)/.007)**2)*ss(1,.7,s5)
    # cổ: rãnh cơ
    d6,s6=curve([(.018,.700),(-.010,.600),(.030,.480),(.090,.360),(.110,.260)]);h-=.010*np.exp(-(d6/.026)**2)*ss(0,.15,s6)*ss(1,.7,s6)
    # tai: hõm trong
    d7,s7=curve([(.076,1.006),(.080,1.048),(.089,1.096)]);h-=.024*np.exp(-(d7/.0105)**2)*ss(0,.25,s7)
    # chòm lông trán
    d8,s8=curve([(.070,.990),(.112,.962),(.140,.925)]);h+=.010*np.exp(-(d8/.012)**2)*ss(1.0,.6,s8)
    h=np.where(sd>0,np.maximum(h,.0),0);h=gaussian_filter(h,.9)
    gX,gY=np.gradient(h,H);sl=np.sqrt(1+np.minimum(gX**2+gY**2,9))
    s=prof(foot(.322)+[('Q',.290,.172,.236,.206,10),('L',.232,.216),('Q',.210,.232,.0001,.236,8)])
    B=Prof2D(s,1.2)
    look=lambda A,x,y:map_coordinates(A,[(x-x0)/H,(y-y0)/H],order=1,mode='nearest')
    def head(x,y,z):
        hh=look(h,x,y);d=(np.abs(z)-hh)/look(sl,x,y);o=-look(sd,x,y);d=np.where(o>0,np.maximum(d,o),d)
        gap=np.maximum(np.abs(z)-(.008+.30*np.clip(y-1.0,0,1)),.994-y);d=smax(d,-gap,.010)
        return d
    def f(x,y,z): return smin(head(x,y,z),np.maximum(B(x,y,z)+.0035,.17-y),.034)
    m=mesh(f,(-.30,.196,-.25),(.36,1.145,.25),.0056,17000,.55)
    return [lathe(s),m],lambda x,y,z:np.minimum(B(x,y,z),head(x,y,z)),None
