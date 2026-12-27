# Hiệp sĩ (người chơi): mũ trụ thép, khe mắt có hai mắt sáng, chùm lông xanh trắng
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from khuon import *
moi()
thep = vl('Thep', '#e4ebf3', nham=.20, kim=1, go=.10, go_ti=6); sam = vl('Thep sam', '#8e9db0', nham=.3, kim=1, go=.10, go_ti=6); xanh = vl('Men xanh', '#3c5866', nham=.28, coat=.8); den = vl('Den', '#07090d', nham=.9)
trai = lambda z: np.where(z > .25, .96 * np.sqrt(np.clip(1 - ((z - .25) / .98) ** 2, 0, 1)), .96 - .10 * ss(.25, -1.05, z))
than = tien('Than mu', [(float(trai(np.array(z))), z) for z in np.concatenate([np.linspace(-.98, .25, 14), .25 + .98 * np.sin(np.linspace(.12, math.pi / 2, 12))])], v=(0, .04, 0), min_=2); mac(than, sam)
import bmesh; b = bmesh.new(); b.from_mesh(than.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.calc_center_median().y < -.05 and f.calc_center_median().z < .56], context='FACES'); b.to_mesh(than.data); b.free()   # mặt trước do mặt nạ che, khoét để khe mắt nhìn vào lòng mũ
goc = lambda a: np.exp(-(a / .36) ** 2)
def matna(a, z, d=0): r = trai(z) + .055 + d + goc(a) * (.20 * ss(.62, .10, z) * (1 - .55 * ss(-.35, -.95, z))); return np.sin(a) * r, -np.cos(a) * r + .04, z
KHE = (-.98, .98, .02, .235); mn = vo('Mat na', matna, (-1.42, 1.42), (-.90, .60), lo=[KHE], day=.045); mac(mn, thep)
for z0, z1 in ((.245, .330), (-.085, .008)): mac(vo('Nep', lambda a, z: matna(a, z, .040), (-1.10, 1.10), (z0, z1), n=70, m=5, day=.030), xanh)
mac(vo('Vien tren', lambda a, z: matna(a, z, .040), (-1.42, 1.42), (.525, .60), n=70, m=5, day=.026), thep); mac(vo('Vien duoi', lambda a, z: matna(a, z, .040), (-1.42, 1.42), (-.90, -.82), n=70, m=5, day=.026), thep)
mac(cau((0, .04, .1), (.86, .84, .8)), den)
sangm = vl('Mat sang', '#e9f4ff', nham=.3, phat=1.7)
for k in (1, -1): mac(cau((k * .27, -.95, .13), (.080, .045, .115)), sangm)
for k in (1, -1):   # chốt hai bên, lỗ thở, đinh
    a = 1.30; mac(tien('Chot', [(0, .10), (.09, .095), (.15, .07), (.175, .03), (.18, -.03)], v=(k * (math.sin(a) * 1.045), -math.cos(a) * 1.045 + .04, .22), xoay=(0, k * 90, k * -15)), thep); mac(cau((k * (math.sin(a) * 1.14), -math.cos(a) * 1.14 + .04, .22), .065), xanh)
    for i in range(4):
        for j in range(3):
            if (i, j) in ((3, 2), (3, 0)): continue
            a = k * (.33 + i * .165 + (j % 2) * .08); z = np.array([-.28 - j * .15]); p = [float(q[0]) for q in matna(np.array([a]), z)]; q = (p[0] * 1.040, (p[1] - .04) * 1.040 + .04, p[2]); mac(cau(q, (.036, .036, .036)), den)
    for z in (-.72, -.36, 0.42):
        a = 1.36; mac(cau((k * math.sin(a) * (float(trai(np.array(z))) + .105), -math.cos(a) * (float(trai(np.array(z))) + .105) + .04, z), .036), thep)
mac(vo('Song mu', lambda a, w: (w * (.052 - .02 * np.abs(a)), .04 - np.sin(a) * (.965 + .11 * (1 - np.abs(w) ** 3)), .25 + np.cos(a) * (.985 + .11 * (1 - np.abs(w) ** 3))), (-1.62, .98), (-1, 1), n=60, m=9, day=.03), thep)
g = np.array([.0, .10, 1.26]); mac(tien('De long', [(.0, .16), (.07, .155), (.11, .12), (.13, .02), (.17, -.06), (.17, -.10)], v=tuple(g), xoay=(-10, 0, 0)), xanh)
def chum(ten, D, day_, mau, dai, so, hat):   # chùm lông: ống cong mọc sợi dài, xoã theo chiều ống
    D = np.array(D, float); o = ong(ten, [tuple(q) for q in D], day_, n=20); k = np.linspace(0, 1, 40); 
    def huong(p):
        Cg = np.stack([np.interp(k, np.linspace(0, 1, len(D)), D[:, i]) for i in range(3)], 1); i = np.argmin(np.linalg.norm(p[:, None] - Cg[None], axis=2), 1); t = np.gradient(Cg, axis=0)[i]; return t / np.linalg.norm(t, axis=1, keepdims=True) * 1.5 + [0, 0, -.25]
    to(o, tron(mau[0], (lambda p: ss(.25, .95, np.linspace(0, 1, 40)[np.argmin(np.linalg.norm(p[:, None] - np.stack([np.interp(k, np.linspace(0, 1, len(D)), D[:, i]) for i in range(3)], 1)[None], axis=2), 1)]), mau[1]))); mac(o, vl(ten, nham=.8)); mac(long_(o, so, dai, .0052, chai=huong, dan=.55, loan=.40, hat=hat), vl(ten + ' s', nham=.55))
chum('Chum xanh', [(.03, .06, 1.30), (.05, .06, 1.62), (.06, .34, 1.98), (.06, .86, 1.98), (.06, 1.26, 1.62), (.06, 1.46, 1.18)], [.03, .07, .13, .15, .11, .03], ('#cfd9df', '#ffffff'), .40, 26000, 3)
chum('Chum trang', [(-.06, .02, 1.28), (-.20, -.02, 1.50), (-.34, .20, 1.74), (-.42, .60, 1.68), (-.46, .92, 1.36), (-.46, 1.02, 1.06)], [.03, .055, .09, .10, .07, .02], ('#dfe8f3', '#ffffff'), .30, 17000, 4)
chum('Chum do', [(.10, .02, 1.28), (.26, -.02, 1.48), (.42, .18, 1.66), (.50, .52, 1.58), (.54, .80, 1.30)], [.03, .05, .08, .08, .02], ('#c9d4db', '#ffffff'), .26, 14000, 5)
mac(tien('Co giap', [(.70, .40), (.76, .42), (.80, .38), (.82, .20), (.92, .04), (1.06, -.08), (1.08, -.13), (1.03, -.14), (.86, -.02), (.72, .24)], v=(0, .06, -1.26)), thep)
mac(tien('Vien co', [(.71, .40), (.75, .455), (.80, .45), (.825, .40), (.79, .35)], v=(0, .06, -1.26)), xanh)
giap(thep, xanh, z=-1.72, ban=1.0)
ao = han([cau((0, .06, -2.12), (1.10, .92, .92))], 'Ao', .03, 4); to(ao, lambda p: np.where((p[:, 0] > 0)[:, None], hex_('#3c5866'), hex_('#3c5866'))); mac(ao, vl('Vai ao', nham=.85, sheen=.4, go=.3, go_ti=40))
phong(-24, ngam=(-.02, .08, .40), cao=.30, kc=9.9)
chup('nv-toi')
