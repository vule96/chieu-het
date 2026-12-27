// Bàn sơn mài: ô sáng khảm vỏ trứng, ô sẫm sơn cánh gián, khung sơn then viền vàng lá. Xuất RGB + độ bóng (A).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 2560
typedef float f;typedef struct{f r,g,b;}c3;
static unsigned h3(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static f R(int x,int y,int s){return (h3(x,y,s)&0xffffff)/16777216.f;}
static f vn(f x,f y,int s){int i=floorf(x),j=floorf(y);f u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (R(i,j,s)*(1-u)+R(i+1,j,s)*u)*(1-v)+(R(i,j+1,s)*(1-u)+R(i+1,j+1,s)*u)*v;}
static f fbm(f x,f y,int s,int o){f a=.5,t=0,n=0;for(int i=0;i<o;i++){t+=a*vn(x,y,s+i);n+=a;a*=.5;x=x*2.03f+7.1f;y=y*2.03f+3.7f;}return t/n;}
static f ss(f a,f b,f t){t=(t-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
static f cl(f x){return x<0?0:x>1?1:x;}
static c3 mix(c3 a,c3 b,f t){return (c3){a.r+(b.r-a.r)*t,a.g+(b.g-a.g)*t,a.b+(b.b-a.b)*t};}
static c3 hex(int h){return (c3){((h>>16)&255)/255.f,((h>>8)&255)/255.f,(h&255)/255.f};}
// Voronoi: khoảng cách tới cạnh + mã mảnh
static f vor(f x,f y,int s,f jit,int*id){int i=floorf(x),j=floorf(y);f b=9,mx=0,my=0;int bi=0,bj=0;
 for(int a=-1;a<=1;a++)for(int c=-1;c<=1;c++){f px=i+a+.5f+jit*(R(i+a,j+c,s)-.5f),py=j+c+.5f+jit*(R(i+a,j+c,s+1)-.5f);f d=(px-x)*(px-x)+(py-y)*(py-y);if(d<b){b=d;mx=px;my=py;bi=i+a;bj=j+c;}}
 f e=9;for(int a=-2;a<=2;a++)for(int c=-2;c<=2;c++){int qi=bi+a,qj=bj+c;if(!a&&!c)continue;f px=qi+.5f+jit*(R(qi,qj,s)-.5f),py=qj+.5f+jit*(R(qi,qj,s+1)-.5f);f dx=px-mx,dy=py-my,l=sqrtf(dx*dx+dy*dy);f d=((mx+px)*.5f-x)*dx/l+((my+py)*.5f-y)*dy/l;if(d<e)e=d;}
 *id=h3(bi,bj,s+9)&0xffffff;return e;}
int main(){static unsigned char o[N][N][4];const f B=9.3f; // cạnh cả bàn tính theo ô
 #pragma omp parallel for
 for(int py=0;py<N;py++)for(int px=0;px<N;px++){
  f x=(px+.5f)/N*B-B/2,y=(py+.5f)/N*B-B/2,ax=fabsf(x),ay=fabsf(y),m=ax>ay?ax:ay;c3 c;f gl;
  f wx=x+.05f*(vn(x*2.1f,y*2.1f,50)-.5f),wy=y+.05f*(vn(x*2.1f,y*2.1f,60)-.5f);
  if(m<4){int i=floorf(x+4),j=floorf(y+4);f u=x+4-i,v=y+4-j;f ed=fminf(fminf(u,1-u),fminf(v,1-v));int dark=!((i+j)&1);
   if(!dark){ // vỏ trứng: mảng lớn nứt thành mảnh nhỏ, kẽ sơn nâu
    int a,b,k;f sd=17*i+31*j;f q=wx*6.6f+sd,w=wy*6.6f+sd*1.7f;f e1=vor(q,w,1000+i*8+j,.95f,&a);
    f an=(a&255)/255.f*6.28f,ca=cosf(an),sa=sinf(an);f s2=14.f+8.f*((a>>8&255)/255.f);f X=(wx*ca-wy*sa)*s2+a%97,Y=(wx*sa+wy*ca)*s2+a%53;f e2=vor(X,Y,77,.98f,&b);
    f e3=vor(X*2.3f+5,Y*2.3f+9,99,.98f,&k);f t1=(b&255)/255.f,t2=(b>>8&255)/255.f;
    c3 eg=mix(hex(0xefe9db),hex(0xe3d8c2),t1*.75f);eg=mix(eg,hex(0xdfe3da),t2>.72f?.55f:0);
    f sh=.965f+.05f*vn(x*40,y*40,5)+.02f*((k&255)/255.f-.5f);eg.r*=sh;eg.g*=sh;eg.b*=sh;
    f l1=1-ss(.006f,.034f,e1),l2=(1-ss(.012f,.075f,e2))*(.50f+.4f*t2),l3=(1-ss(0,.06f,e3))*.12f*(t1>.45f);
    f ln=fmaxf(fmaxf(l1*.50f,l2*.46f),l3);f gap=(((b>>16)&255)<3)?.55f:0;ln=fmaxf(ln,gap);
    {f tn=.62f+.38f*(1-t1*.75f)-(t2>.72f?.34f:0);tn=cl(tn*sh);c=(c3){tn,ln,0};}gl=.80f-.18f*ln;
   }else{ // cánh gián: lớp sơn trong phủ trên nền bạc quỳ, mài lộ sắc
    f n=fbm(x*1.7f+i*3.1f,y*1.7f+j*5.3f,20,5),n2=fbm(x*6+j*2.f,y*6+i*7.f,30,4);
    f tn=.30f+.50f*ss(.30f,.72f,n)+.22f*ss(.60f,.85f,n2)-.24f*ss(.48f,.22f,n2);c=(c3){cl(tn),0,0};
    f fl=R(px/2,py/2,7);if(fl>.9986f)c.g=.45f*R(px/2,py/2,8);gl=.92f;
   }
   f g=1-ss(.006f,.013f,ed);c.b=g;
  }else{ // khung sơn then, rắc bụi vàng thưa dần ra mép
   f n=fbm(x*2.2f,y*2.2f,40,5);c=(c3){ss(.35f,.75f,n),0,0};gl=.95f;
   f dd=m-4.f,den=.0012f+.0105f*ss(.62f,.06f,dd);f r1=R(px,py,11),r2=R(px/2,py/2,12),r3=R(px/3,py/3,13);
   if(r1<den*1.2f)c.g=.5f;if(r2<den*.55f)c.g=.78f;if(r3<den*.16f)c.g=.95f;
   // hai đường vàng lá
   f w=.006f*(vn(x*9,y*9,3)-.5f);f l=ss(.012f,.018f,dd+w)*(1-ss(.052f,.058f,dd-w));f l2=ss(.560f,.565f,dd+w)*(1-ss(.578f,.583f,dd-w));l=fmaxf(l,l2*.85f);
   f lf=.80f+.35f*fbm(x*7,y*7,70,4)-.25f*(vn(x*60,y*60,71)>.80f);if(l>.02f){c.g=fmaxf(c.g*(1-l),l*.97f);c.r=c.r*(1-l)+cl(lf*.72f)*l;}gl=gl*(1-l)+.35f*l;
  }
  f gr=0;o[py][px][0]=cl(c.r+gr)*255+.5f;o[py][px][1]=cl(c.g+gr)*255+.5f;o[py][px][2]=cl(c.b+gr)*255+.5f;o[py][px][3]=cl(gl)*255+.5f;}
 fwrite(o,1,sizeof o,stdout);return 0;}
