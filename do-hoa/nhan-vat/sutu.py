# Sư tử vua (Grand Master): bờm nâu đỏ, vương miện bạc nạm ngọc, áo choàng xanh rêu cổ lông chồn
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from khuon import *
moi()
EY, ER = (.37, -.76, .14), (.155, .12, .155)
dau = han([cau((0, .06, .06), (.86, .84, .82)), doi((.42, -.16, -.20), (.42, .46, .38)), cau((0, -.62, .02), (.30, .52, .40)), cau((0, -.78, -.22), (.46, .44, .32)), doi((.20, -1.02, -.27), (.27, .27, .21)), cau((0, -.94, -.50), (.23, .27, .17)), doi((.34, -.74, .36), (.26, .19, .12), (0, -10, 0)), cau((0, .1, -.9), (.7, .62, .5)), cau((0, .1, -1.95), (1.05, .85, .95)), doi((.70, .06, .72), (.27, .15, .29), (0, 34, 0))], 'Dau', .028, 7)
MIENG = [(0, -1.29, -.20), (0, -1.30, -.33), (-.11, -1.27, -.405), (-.27, -1.13, -.42), (-.42, -.93, -.44), (-.47, -.84, -.50)]; MIENG2 = [(-q[0], q[1], q[2]) for q in MIENG[1:]]
trang = lambda p: np.maximum.reduce([ss(1.08, .80, ell(np.abs(p) * [1, 0, 0] + p * [0, 1, 1], (.20, -1.06, -.27), (.31, .33, .24))), ss(1.1, .8, ell(p, (0, -.96, -.54), (.30, .33, .20))), ss(1.05, .75, ell(np.abs(p) * [1, 0, 0] + p * [0, 1, 1], (.34, -.82, -.03), (.17, .2, .07))) * .8, ss(1.05, .75, ell(np.abs(p) * [1, 0, 0] + p * [0, 1, 1], (.30, -.88, .345), (.13, .2, .07))) * .8])
to(dau, tron('#eaa23c', (lambda p: ss(.18, .02, np.abs(p[:, 0])) * ss(-.3, -.7, p[:, 1]) * ss(-.3, .2, p[:, 2]) * .45, '#c9741f'), (lambda p: ss(1.0, .7, ell(np.abs(p) * [1, 0, 1] + p * [0, 1, 0], (.70, -.06, .74), (.16, .16, .18))) * (p[:, 1] < .06), '#5a2412'), (trang, '#fdf8f1'))); mac(dau, vl('Da', nham=.7))
lung = lambda p: np.stack([p[:, 0] * .55, np.full(len(p), .70), .05 + p[:, 2] * .40], 1)
mac(long_(dau, 120000, .075, .0046, chai=lung, mat=lambda p: np.clip(.45 + .55 * ss(-1.05, -.3, p[:, 1]), 0, 1) * quang(p, (EY, (.16, .20, .155), .95, 1.35), ((0, -1.30, -.10), (.19, .13, .12), .9, 1.3)) * ss(.02, .055, np.minimum(cach(p, MIENG), cach(p, MIENG2))) * ss(-1.1, -.9, p[:, 2])), vl('Long', nham=.6))
mac(han([doi((.075, -1.315, -.085), (.105, .075, .07), (0, 14, 0)), cau((0, -1.325, -.13), (.085, .07, .085))], 'Mui', .016, 6), vl('Mui', '#6b2f2a', nham=.25, coat=.7))
mieng = vl('Mieng', '#3a1712', nham=.6); mac(ong('Mieng', MIENG, [.016, .020, .024, .026, .024, .008]), mieng); mac(ong('Mieng2', MIENG2, [.020, .024, .026, .024, .008]), mieng)
for k in (1, -1):
    for i, (x, z) in enumerate(((.24, -.20), (.33, -.26), (.24, -.30))): mac(cau((k * x, -1.02 - .235 + .10 * (x - .24) * 3, z), .017), mieng)
mat_(EY, ER, 20, dom=(-.048, .03), mong=(.40, .80), mau_mong='#3d8f6a'); mi(EY, ER, 20, -9, -.12, vl('Mi', '#c87f28', nham=.7, sheen=.2), duoi=-.74)
for k in (1, -1): mac(ong('May', [(k * .13, -.99, .30), (k * .32, -.96, .41), (k * .58, -.74, .43)], [.032, .060, .014]), vl('May', '#6b2a12', nham=.8))
# bờm: vành khối bao quanh mặt, lông dài toả ra ngoài
vanh = [cau((math.cos(a) * .84, .14 + .10 * math.sin(a), math.sin(a) * .88 - .08), (.32, .42, .32)) for a in np.linspace(0, 2 * math.pi, 19)[:-1]]
bom = han(vanh + [cau((0, .50, -.04), (.98, .56, .98)), cau((0, -.25, -1.10), (.52, .40, .40)), doi((.50, -.06, -.98), (.44, .42, .44))], 'Bom', .045, 6)
bk = lambda p: np.hypot(p[:, 0], p[:, 2])
to(bom, tron('#8f3a17', (lambda p: ss(-.05, -.45, p[:, 1]) * .55, '#c45f22'), (lambda p: ss(.35, .9, p[:, 1]), '#4e1d0e'))); mac(bom, vl('Da bom', nham=.8))
toa = lambda p: np.stack([p[:, 0] * 1.15, np.full(len(p), .20), p[:, 2] * .95 - .55], 1)
mac(long_(bom, 130000, .33, .0058, chai=toa, dan=.55, loan=.26, hat=7, mat=lambda p: np.clip(.35 + .65 * ss(-.55, .05, p[:, 1]), 0, 1) * np.clip(ss(.70, .86, np.hypot(p[:, 0], (p[:, 2] + .05) * .98)) + (p[:, 2] < -.72), 0, 1) * (1 - .55 * ss(.75, 1.1, p[:, 2]) * ss(.7, .3, np.abs(p[:, 0])))), vl('Long bom', nham=.5))
# vương miện
bac = vl('Bac', '#e8eef5', nham=.16, kim=1); do = vl('Ngoc xanh', '#1f8a63', nham=.06, coat=1, phat=.12); lam = vl('Ngoc trang', '#e9f2ef', nham=.06, coat=1, phat=.12); tim = vl('Nhung xanh', '#1f4b3e', nham=.9, sheen=.8)
VM = Matrix.Translation((0, .04, .80)) @ Euler((R(-9), 0, 0)).to_matrix().to_4x4()
def vm(o, m): o.data.transform(VM); return mac(o, m)
vm(tien('Vanh', [(.60, 0), (.655, -.012), (.675, .02), (.665, .06), (.65, .08), (.65, .17), (.668, .19), (.678, .225), (.655, .255), (.60, .245)], min_=2), bac)
N_ = 8
def dinhvm(a, z): q = (a * N_ / (2 * np.pi) + .5) % 1 * 2 - 1; h = .20 + .34 * np.clip(1 - np.abs(q) * 1.05, 0, 1) ** 1.25; r = .632 + .11 * z; return np.sin(a) * r, -np.cos(a) * r, .18 + h * z
vm(vo('Canh', dinhvm, (0, 2 * math.pi), (0, 1), n=161, m=9, day=.035), bac)
for i in range(N_):
    a = i / N_ * 2 * math.pi; x, y, z = [float(q) for q in dinhvm(np.array(a), np.array(1.))]; vm(cau((x * 1.02, y * 1.02, z + .045), .062), bac)
    r = .672; vm(cau((math.sin(a) * r, -math.cos(a) * r, .125), (.075, .05, .055), (0, 0, math.degrees(a))), do if i % 2 == 0 else lam)
    b = a + math.pi / N_; vm(cau((math.sin(b) * .668, -math.cos(b) * .668, .125), .026), bac)
vm(cau((0, 0, .16), (.60, .60, .36)), tim)
# cổ lông chồn và áo choàng
co_ = han([cau((math.cos(a) * 1.02, math.sin(a) * .86 + .04, -1.50 + .09 * math.sin(a)), (.30, .30, .235)) for a in np.linspace(0, 2 * math.pi, 24)[:-1]], 'Co', .035, 8)
rg = np.random.default_rng(5); dm = [(math.cos(a) * (1.02 + .24 * b), math.sin(a) * (.86 + .24 * b) + .04, -1.50 + .09 * math.sin(a) + c) for a, b, c in zip(np.linspace(0, 2 * np.pi, 27)[:-1] + rg.normal(0, .05, 26), np.tile([1.0, .72, .95], 9)[:26], np.tile([-.02, .16, -.14], 9)[:26])]
to(co_, tron('#f6f8fb', (lambda p: np.max([ss(1.1, .8, ell(p, d, (.050, .070, .085))) for d in dm], 0), '#15161c'))); mac(co_, vl('Da chon', nham=.8)); mac(long_(co_, 60000, .105, .0050, chai=lambda p: np.stack([p[:, 0] * .5, p[:, 1] * .5, -np.ones(len(p)) * .9], 1), loan=.35, hat=9), vl('Long chon', nham=.6))
mac(han([cau((0, .10, -2.16), (1.36, 1.04, .86))], 'Ao', .035, 4), tim)
phong(22, ngam=(0, -.10, .13), cao=.30)
chup('nv-gm')
