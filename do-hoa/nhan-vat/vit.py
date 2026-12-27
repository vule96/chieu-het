# Vịt con: đầu tròn, má phính, mỏ cam, mũ sắt quá cỡ sụp một bên
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from khuon import *
moi()
dau = han([cau((0, 0, 0), (1.0, .96, .94)), doi((.50, -.44, -.26), (.44, .42, .38)), cau((0, .1, -.95), (.62, .60, .55)), cau((0, .05, -1.95), (1.12, .92, .95))], 'Dau', .035, 14)
ma = lambda p: 1 - ss(.55, 1.05, ell(np.abs(p * [1, 1, 1]), (.66, -.74, -.26), (.30, .34, .22)))
to(dau, tron('#ffe04a', (lambda p: ss(-.2, -1.1, p[:, 2]) * .5, '#ffc935'), (lambda p: ma(p) * .55, '#ff8f6b'))); mac(dau, vl('Da vit', nham=.7, sheen=.25))
mac(long_(dau, 120000, .085, .005, chai=lambda p: np.stack([p[:,0]*.25, p[:,1]*.2+.15, -np.ones(len(p))*.55],1), mat=lambda p: ss(.92, .62, p[:,2]-.10*p[:,0]+.12*p[:,1])*ss(.42,.62,ell(p,(0,-1.0,-.12),(.62,.5,.36)))*np.minimum(ss(1.0,1.35,ell(p,(.43,-.80,.22),(.175,.2,.215))),ss(1.0,1.35,ell(p,(-.43,-.80,.22),(.175,.2,.215))))), vl('Long vit', nham=.6, sheen=.0))
mo = han([cau((0, -1.02, -.10), (.44, .50, .13), (8, 0, 0)), cau((0, -.86, -.02), (.34, .34, .19)), cau((0, -1.36, -.10), (.36, .20, .10), (4, 0, 0)), doi((.34, -.86, -.13), (.10, .12, .07), (0, -30, 0))], 'Mo tren', .022, 10); mac(mo, vl('Mo', '#ff8a1f', nham=.33, coat=.35, sss=.1))
mo2 = han([cau((0, -.98, -.27), (.33, .36, .085), (14, 0, 0)), cau((0, -.8, -.24), (.26, .3, .1))], 'Mo duoi', .02, 8); mac(mo2, vl('Mo duoi', '#e96f12', nham=.4, coat=.2))
den = vl('Mat', '#0b0a0c', nham=.08, coat=1); tr = vl('Dom', '#ffffff', nham=.2, phat=1.6)
for s in (1, -1):
    mac(cau((s * .43, -.80, .22), (.175, .13, .215), (0, 0, s * 24)), den); mac(cau((s * .43 - .055, -.925, .30), (.055, .03, .065)), tr); mac(cau((s * .43 + .06, -.915, .13), (.028, .02, .03)), tr)
thep = vl('Thep', '#c9d4e0', nham=.26, kim=1, go=.12, go_ti=7)
mu = tien('Mu', [(1.44, -.02), (1.48, .03), (1.43, .075), (1.18, .15), (1.08, .24), (1.05, .42), (.98, .74), (.78, 1.05), (.45, 1.24), (.12, 1.31), (0, 1.315)], v=(0.05, .20, .50), xoay=(-13, -12, 0)); mac(mu, thep)
vien = tien('Dai mu', [(1.075, .20), (1.115, .22), (1.12, .29), (1.075, .32)], v=(0.05, .20, .50), xoay=(-13, -12, 0)); mac(vien, vl('Dai', '#2f6f5c', nham=.5, sheen=.3))
for i in range(12):
    a = i / 12 * 2 * math.pi; M = Euler((R(-13), R(-12), 0)).to_matrix(); p = M @ Vector((math.cos(a) * 1.29, math.sin(a) * 1.29, .125)) + Vector((.05, .20, .50)); mac(cau(p, .045), thep)
# khăn quàng xanh lá trắng
kh = han([cau((math.cos(a) * .80, math.sin(a) * .72 + .02, -1.02 - .10 * math.cos(a * 1) * 0 - .06 * math.sin(-a)), (.24, .24, .19)) for a in np.linspace(0, 2 * math.pi, 22)[:-1]], 'Khan', .03, 10)
to(kh, lambda p: np.where((np.floor((np.arctan2(p[:, 1], p[:, 0]) / (2 * np.pi) + .5) * 18) % 2 == 0)[:, None], hex_('#2f6f5c'), hex_('#2f6f5c'))); mac(kh, vl('Vai khan', nham=.85, sheen=.5, go=.25, go_ti=30))
phong(22, ngam=(0, -.05, .14), cao=.35)
chup('nv-de')
