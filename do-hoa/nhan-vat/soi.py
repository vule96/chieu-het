# Sói: lông xám thép, mắt hổ phách cau lại, giáp vai và áo choàng xanh rêu, sẹo ngang mắt
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from khuon import *
moi()
EY, ER = (.41, -.74, .13), (.165, .125, .165)
dau = han([cau((0, .06, .08), (.95, .88, .80)), doi((.50, -.10, -.18), (.46, .48, .38)), doi((.92, .10, -.12), (.17, .22, .44), (6, 100, 0), nhon=.92), doi((.86, .10, -.38), (.17, .22, .46), (6, 122, 0), nhon=.92), doi((.62, .04, -.62), (.17, .22, .44), (6, 148, 0), nhon=.92),
           cau((0, -.66, -.14), (.46, .56, .35)), cau((0, -1.08, -.14), (.31, .42, .235)), doi((.20, -1.04, -.24), (.18, .28, .15)), cau((0, -.92, -.42), (.24, .36, .14)), doi((.36, -.72, .34), (.26, .20, .13), (0, -14, 0)), cau((0, .15, -.85), (.74, .68, .5)), cau((0, .1, -1.95), (1.1, .85, .95)), tai(.52, .98, r=(.29, .15, .54), nga=12)], 'Dau', .03, 7)
MIENG = [(0, -1.47, -.15), (0, -1.45, -.27), (-.12, -1.38, -.35), (-.27, -1.18, -.36), (-.40, -.96, -.33), (-.50, -.80, -.27)]; MIENG2 = [(-q[0], q[1], q[2]) for q in MIENG[1:]]
sang = lambda p: np.maximum.reduce([ss(.06, -.10, p[:, 2] + .10 - .42 * np.abs(p[:, 0]) * (p[:, 1] > -.95) + .10 * ss(-.8, -1.3, p[:, 1])) * ss(.2, -.3, p[:, 1]), ss(1.05, .75, ell(np.abs(p) * [1, 0, 0] + p * [0, 1, 1], (.30, -.86, .43), (.15, .2, .085))), ss(1.05, .8, ell(p, (0, -.7, -1.2), (.5, .6, .5)))])
taitrong = lambda p: ss(1.0, .75, ell(np.abs(p) * [1, 0, 1] + p * [0, 1, 0], (.52, -.06, .98), (.15, .16, .36)))
to(dau, tron('#6f8199', (lambda p: ss(.25, .8, p[:, 2]) * ss(.5, .1, np.abs(p[:, 0])) * .75, '#3b485b'), (lambda p: ss(1.05, 1.35, p[:, 2]), '#262e3b'), (lambda p: taitrong(p) * (p[:, 1] < .10), '#cfd8e3'), (sang, '#f3f6fa'))); mac(dau, vl('Da soi', nham=.7))
lung = lambda p: np.stack([p[:, 0] * .55, np.full(len(p), .75), -.35 + p[:, 2] * .30], 1)
SEO = [(-.545, -.70, .565), (-.475, -.775, .36), (-.375, -.885, -.055), (-.335, -.90, -.235)]
mac(long_(dau, 150000, .115, .0048, chai=lung, loan=.42, mat=lambda p: np.clip(.38 + .62 * ss(-1.15, -.25, p[:, 1]), 0, 1) * quang(p, (EY, (.17, .20, .165), .95, 1.35), ((0, -1.50, -.06), (.17, .13, .13), .9, 1.3)) * ss(.02, .055, np.minimum(cach(p, MIENG), cach(p, MIENG2))) * ss(.03, .07, cach(p, SEO)) * ss(-1.25, -1.0, p[:, 2])), vl('Long soi', nham=.6))
seo = vl('Seo', '#c98f8d', nham=.6)
for a, b in (((-.545, -.70, .565), (-.475, -.775, .36)), ((-.375, -.885, -.055), (-.335, -.90, -.235))):
    P_ = [dau.closest_point_on_mesh(Vector(a).lerp(Vector(b), q))[1] + Vector((0, -.012, 0)) for q in (0, .33, .66, 1)]; mac(ong('Seo', [tuple(q) for q in P_], [.010, .024, .024, .010]), seo)
mac(cau((0, -1.51, -.055), (.15, .105, .11)), vl('Mui', '#14161c', nham=.18, coat=.8))
mieng = vl('Mieng', '#22181b', nham=.6); mac(ong('Mieng', MIENG, [.018, .020, .024, .026, .026, .010]), mieng); mac(ong('Mieng2', MIENG2, [.020, .024, .026, .026, .010]), mieng)
nanh = vl('Nanh', '#ffffff', nham=.25, coat=.6)
for k in (1, -1): mac(cau((k * .225, -1.27, -.385), (.045, .04, .105), (8, 180, 0), nhon=.85), nanh)
mat_(EY, ER, 22, dom=(-.05, .03), mong=(.42, .80), mau_mong='#f0a51f'); mi(EY, ER, 22, -20, -.20, vl('Mi soi', '#4a586d', nham=.7, sheen=.2), duoi=-.80)
for k in (1, -1): mac(ong('May', [(k * .14, -1.0, .25), (k * .34, -.96, .37), (k * .60, -.74, .47)], [.030, .060, .012]), vl('May', '#2a3340', nham=.8))
thep = vl('Thep', '#ccd6e1', nham=.24, kim=1, go=.10, go_ti=7); do = vl('Ni xanh', '#274f43', nham=.8, sheen=.5, go=.3, go_ti=45); vang = vl('Nep', '#f3f6fa', nham=.3, kim=1)
giap(thep, vang, z=-1.62, ban=1.02)
mac(tien('Co giap', [(.60, .34), (.66, .36), (.70, .33), (.74, .16), (.86, .02), (.98, -.08), (1.0, -.13), (.96, -.14), (.80, -.02), (.62, .20)], v=(0, .06, -1.18), xoay=(8, 0, 0)), thep); mac(tien('Vien co', [(.60, .35), (.635, .40), (.69, .40), (.72, .35), (.69, .31)], v=(0, .06, -1.18), xoay=(8, 0, 0)), vang)
ao = han([cau((math.cos(a) * .98, math.sin(a) * .86 + .22, -1.36 + .10 * math.sin(a)), (.26, .26, .17)) for a in np.linspace(R(-28), R(208), 15)] + [cau((0, .55, -1.9), (1.45, .55, .75))], 'Ao choang', .035, 9); mac(ao, do)
mac(cau((0, .02, -2.12), (1.08, .92, .92)), thep)
phong(22, ngam=(0, -.12, -.02), cao=.35)
chup('nv-kho')
