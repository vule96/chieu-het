# Cụ Rùa quân sư: giữ mũ nồi, kính tròn, râu bạc như bản cũ
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from khuon import *
moi()
EY, ER = (.385, -.70, .20), (.205, .15, .225)
dau = han([cau((0, .02, .06), (.90, .86, .80)), cau((0, -.52, -.16), (.62, .46, .36)), doi((.44, -.34, -.18), (.38, .40, .32)), cau((0, .22, -.75), (.52, .50, .5)), cau((0, .34, -1.3), (.56, .52, .6))], 'Dau', .026, 12)
cuoi = lambda x: -.335 + .42 * x ** 2
def khac(p):   # nét miệng, nếp cổ
    r = p.copy(); f = ss(-.35, -.6, p[:, 1]) * ss(.60, .50, np.abs(p[:, 0])); d = np.abs(p[:, 2] - cuoi(p[:, 0])); r[:, 1] += .060 * np.exp(-(d / .022) ** 2) * f; r[:, 1] -= .030 * np.exp(-((p[:, 2] - cuoi(p[:, 0]) - .07) / .05) ** 2) * f
    k = ss(-.52, -.66, p[:, 2]); s = 1 + .030 * np.sin(p[:, 2] * 42) * k; r[:, 0] *= s; r[:, 1] *= s; return r
nan(dau, khac)
rgn = np.random.default_rng(3); dom_ = [(rgn.uniform(-.7, .7), rgn.uniform(-.55, .3), rgn.uniform(.35, .85), rgn.uniform(.05, .11)) for _ in range(26)]
to(dau, tron('#86c95f', (lambda p: ss(-.2, -.75, p[:, 2]) * .8, '#c9e29a'), (lambda p: ss(1.1, .7, ell(p, (0, -.80, -.20), (.60, .34, .20))) * .6, '#bfe08e'), (lambda p: ss(.25, .85, p[:, 2]) * .55, '#4d9447'), (lambda p: np.max([ss(1.15, .8, np.linalg.norm(p - np.array(d[:3]) * (.88 / np.linalg.norm(np.array(d[:3]) + 1e-6)) , axis=1) / d[3]) for d in dom_], 0) * .45, '#3f8440'), (lambda p: np.exp(-((p[:, 2] - cuoi(p[:, 0])) / .017) ** 2) * ss(-.35, -.6, p[:, 1]) * ss(.60, .52, np.abs(p[:, 0])) * .9, '#28451f'), (lambda p: ss(1.05, .5, ell(np.abs(p) * [1, 0, 0] + p * [0, 1, 1], (.60, -.58, -.12), (.17, .2, .11))) * .5, '#f08a6a'))); mac(dau, vl('Da rua', nham=.42, coat=.25, sss=.12, go=.18, go_ti=22))
den = vl('Lo mui', '#2f5a28', nham=.6)
for k in (1, -1): mac(cau((k * .10, -.985, -.045), (.030, .024, .022)), den)
mat_(EY, ER, 22, dom=(.058, .080)); mi(EY, ER, 22, 10, -.42, vl('Mi rua', '#6fb552', nham=.45, coat=.2), duoi=-.80)
trang = vl('Rau', '#ffffff', nham=.5); R0 = lambda p: np.tile([.95, .97, 1.0], (len(p), 1))
def rau(ten, khoi, so, dai, chai, dan=.6, loan=.2, day=.0050, hat=1, phap=1.): o = han(khoi, ten, .02, 4); to(o, R0); mac(o, trang); mac(long_(o, so, dai, day, chai=chai, dan=dan, loan=loan, hat=hat, phap=phap), trang)
rau('Cam', [cau((0, -.78, -.50), (.20, .10, .08))], 14000, 1.02, lambda p: np.stack([p[:, 0] * -.9, np.full(len(p), -.30), np.full(len(p), -1.8)], 1), dan=.14, loan=.13, phap=.42)
for k in (1, -1):
    rau('Ria%d' % k, [cau((k * .15, -.985, -.155), (.12, .05, .040), (0, k * 18, k * 14))], 4200, .40, lambda p, k=k: np.stack([np.full(len(p), k * 2.0), np.full(len(p), .25), np.full(len(p), -1.0)], 1), dan=.10, loan=.14, hat=3 + k, phap=.45)
    rau('May%d' % k, [cau((k * .20, -.93, .53), (.10, .05, .045), (0, k * 12, k * 10)), cau((k * .38, -.90, .565), (.12, .05, .05), (0, k * -4, k * 20)), cau((k * .55, -.80, .53), (.08, .05, .04), (0, k * -30, k * 36))], 5200, .20, lambda p, k=k: np.stack([np.full(len(p), k * 1.7), np.full(len(p), -.1), .35 - np.abs(p[:, 0]) * 1.2], 1), dan=.25, loan=.22, hat=7 + k, phap=.7)
thep = vl('Gong', '#dbe4ee', nham=.16, kim=1)
for k in (1, -1):   # kính
    v = Vector((k * .40, -.93, .195)); M = Matrix.Translation(v) @ Euler((R(-3), 0, R(k * 20))).to_matrix().to_4x4(); mac(ong('Trong', [tuple(M @ Vector((math.cos(a) * .285, 0, math.sin(a) * .285))) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], .026, kin=True), thep)
    q = M @ Vector((k * .285, 0, .03)); mac(ong('Cang', [tuple(q), (k * .80, -.55, .26), (k * .92, .0, .26), (k * .92, .3, .20)], .020), thep)
mac(ong('Cau', [(-.125, -.985, .235), (-.06, -1.035, .275), (.06, -1.035, .275), (.125, -.985, .235)], .022), thep)
xanh = vl('Ni xanh', '#2f5f50', nham=.88, sheen=.6, go=.35, go_ti=42); do = vl('Ni do', '#223f37', nham=.8, sheen=.5, go=.3, go_ti=42)
MU = Matrix.Translation((0, .10, .70)) @ Euler((R(-10), R(-9), 0)).to_matrix().to_4x4()
def m_(o, m): o.data.transform(MU); return mac(o, m)
m_(tien('Dai mu', [(.70, -.04), (.735, -.02), (.75, .05), (.74, .13), (.71, .16)]), do)
noi = tien('Mu noi', [(.70, .13), (.92, .12), (1.06, .19), (1.09, .29), (1.00, .39), (.72, .47), (.36, .52), (.0, .535)], min_=2); nan(noi, lambda p: np.stack([p[:, 0], p[:, 1], p[:, 2] + .020 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 12) * ss(.35, .9, np.hypot(p[:, 0], p[:, 1])) * (p[:, 2] > .25)], 1)); m_(noi, xanh); m_(cau((0, 0, .575), .085), do)
long_chim('Long vu', tuple(MU @ Vector((-.70, -.28, .06))), tuple(MU @ Vector((-1.02, .95, 1.10))), tuple(MU @ Vector((-1.02, .0, .72))), .19, xoay=-70); m_(cau((-.72, -.27, .06), (.07, .07, .07)), thep)
# mai rùa: ô lục giác
C, RR = np.array((0, .92, -.78)), np.array((1.72, .92, 1.62))
def o6(x, z, s=1.72):   # khoảng cách tới viền ô lục giác
    x, z = x * s, z * s; r = [1, 1.7320508]; h = [.5, .8660254]; ax, az = (x % r[0]) - h[0], (z % r[1]) - h[1]; bx, bz = ((x - h[0]) % r[0]) - h[0], ((z - h[1]) % r[1]) - h[1]; c = ax ** 2 + az ** 2 < bx ** 2 + bz ** 2; gx, gz = np.abs(np.where(c, ax, bx)), np.abs(np.where(c, az, bz)); return .5 - np.maximum(gx * .5 + gz * .8660254, gx)
mai = cau(tuple(C), tuple(RR), n=240); e6 = lambda p: o6(p[:, 0] + .29, p[:, 2] + .78 + .30, 1.45); nan(mai, lambda p: C + (p - C) * (1 + .055 * ss(.02, .22, e6(p)))[:, None])
to(mai, tron('#3f2e25', (lambda p: ss(.05, .45, e6(p)), '#8f6b4a'), (lambda p: ss(.075, .045, e6(p)), '#cbb698'))); mac(mai, vl('Mai', nham=.25, coat=.7))
mac(ong('Vien mai', [(math.cos(a) * 1.74, .80, math.sin(a) * 1.64 - .78) for a in np.linspace(0, 2 * math.pi, 41)[:-1]], .10, kin=True), vl('Vien mai', '#6d5442', nham=.45))
ao = han([cau((0, .05, -1.95), (1.0, .72, .82)), doi((.92, -.02, -1.66), (.44, .46, .42)), cau((0, -.2, -1.45), (.62, .42, .22))], 'Ao', .03, 10); to(ao, lambda p: np.where((p[:, 0] > 0)[:, None], hex_('#4c3b33'), hex_('#4c3b33'))); mac(ao, vl('Vai ao', nham=.88, sheen=.55, go=.3, go_ti=40))
co_ = han([cau((math.cos(a) * .60, math.sin(a) * .52 + .06, -1.17 + .06 * math.sin(a)), (.17, .17, .12)) for a in np.linspace(0, 2 * math.pi, 20)[:-1]], 'Co ao', .025, 7); mac(co_, vl('Co ao', '#f2f5f9', nham=.85, sheen=.5, go=.3, go_ti=40))
phong(-22, ngam=(-.02, -.02, .02), cao=.35)
chup('rua')
