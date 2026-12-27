# Bộ đồ trên bàn gỗ, kết xuất bằng Blender 5.2: sổ tay, khay gỗ óc chó, tấm men, đồng xu nút bấm, vành thép, ảnh thẻ, biển tên.
# blender -b -P do-hoa/ban-go/ve.py -- <tên> [mẫu]    hoặc    python3 do-hoa/ban-go/ve.py <tên> [mẫu]    (pip install bpy)
# <tên>: so go men men-xanh xu xu-xanh vong num anhthe logo-vi logo-en bieutuong. Ảnh thô ra do-hoa/ban-go/tho/, sau đó chạy ghep.py.
import os, sys, re, json, base64
DAY = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(DAY, '..', '..'); sys.path.insert(0, os.path.join(DAY, '..', 'nhan-vat'))
from khuon import *
import bmesh
TS = [a for a in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])]
CAI, MAU = TS[0], int(TS[1]) if len(TS) > 1 else 96
moi(); S = bpy.context.scene

# ---------------------------------------------------------------- vật liệu
def noi(t, a, b): t.links.new(a, b)
def go(ten, sang, toi, tho, nham=.38, coat=.45, ti=1.):
    """Gỗ vân chạy ngang (trục x): vân lớn uốn lượn cộng thớ mảnh."""
    m = bpy.data.materials.new(ten); m.use_nodes = True; t = m.node_tree; N = t.nodes; I = N['Principled BSDF'].inputs; tc = N.new('ShaderNodeTexCoord')
    def nhieu(ti_, s, d, meo=0):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = tuple(x * ti for x in ti_); noi(t, tc.outputs['Object'], mp.inputs[0]); n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; n.inputs['Distortion'].default_value = meo; noi(t, mp.outputs[0], n.inputs[0]); return n.outputs[0]
    def toan(kieu, a, b): q = N.new('ShaderNodeMath'); q.operation = kieu; q.inputs[1].default_value = b; noi(t, a, q.inputs[0]); return q.outputs[0]
    def dai(a, moc): r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; [(setattr(e[i], 'position', p), setattr(e[i], 'color', (*c, 1))) for i, (p, c) in enumerate(moc)]; noi(t, a, r.inputs[0]); return r.outputs[0]
    van = dai(toan('PINGPONG', toan('MULTIPLY', nhieu((.09, 1.5, 1.5), 1.6, 3, .7), 7.), .5), [(.05, hex_(toi)), (.48, hex_(sang))])
    soi = nhieu((1.1, 26, 26), 1.7, 4); phu = toan('MULTIPLY', dai(soi, [(.56, (0, 0, 0)), (.74, (1, 1, 1))]), .7)
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[7].default_value = (*hex_(tho), 1); noi(t, van, x.inputs[6]); noi(t, phu, x.inputs[0]); noi(t, x.outputs[2], I['Base Color'])
    I['Roughness'].default_value = nham; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .18
    u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .12; u.inputs['Distance'].default_value = .02; noi(t, soi, u.inputs['Height']); noi(t, u.outputs[0], I['Normal']); return m
OC = go('Oc cho', '#6b4a3a', '#46302a', '#251a1a'); OC2 = go('Oc cho sam', '#4d352c', '#33241f', '#1a1213', nham=.5, coat=.2)
THEP = vl('Thep', '#d3dade', nham=.24, kim=1); THEP2 = vl('Thep mo', '#aeb8bd', nham=.42, kim=1)
SU = vl('Su', '#f1f3f1', nham=.22, coat=.6); XANH = vl('Men xanh', '#2c5a4c', nham=.24, coat=.7); GIAY = vl('Giay', '#f2f4f2', nham=.92); TOI = vl('Toi', '#1b1614', nham=.8)

# ---------------------------------------------------------------- khối
def tam(ten, w, d, h, v=(0, 0, 0), bo=.1, goc=.2, doan=6, lo=None):
    """Tấm dày d nhìn chính diện, bốn góc bo tròn bán kính goc, cạnh vát bo. lo = (x, z, w, h, goc): khoét một ô chữ nhật."""
    def vien(cx, cz, w, h, r):
        r = max(1e-4, min(r, w / 2, h / 2)); return [(cx + sx * (w / 2 - r) + r * math.cos(R(a0 + i / 16 * 90)), cz + sz * (h / 2 - r) + r * math.sin(R(a0 + i / 16 * 90))) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for i in range(17)]
    b = bmesh.new(); vong_ = [vien(0, 0, w, h, goc)] + ([vien(*lo)] if lo else []); canh = []
    for P in vong_: vs = [b.verts.new((x, -d / 2, z)) for x, z in P]; canh += [b.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    mat = [f for f in bmesh.ops.triangle_fill(b, edges=canh, use_beauty=True)['geom'] if isinstance(f, bmesh.types.BMFace)]
    bmesh.ops.dissolve_limit(b, angle_limit=R(1), verts=b.verts[:], edges=[e for e in b.edges if len(e.link_faces) == 2])
    ra = bmesh.ops.extrude_face_region(b, geom=b.faces[:]); bmesh.ops.translate(b, vec=(0, d, 0), verts=[x for x in ra['geom'] if isinstance(x, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
    me = bpy.data.meshes.new(ten); b.to_mesh(me); b.free(); o = them(bpy.data.objects.new(ten, me))
    if bo: m = o.modifiers.new('B', 'BEVEL'); m.width = bo; m.segments = doan; m.limit_method = 'ANGLE'; m.angle_limit = R(40)
    ap(o); o.data.transform(Matrix.Translation(v)); return o
def dia(ten, ho_so, v, m, n=128):
    """Khối tiện tròn quay mặt ra trước."""
    o = tien(ten, ho_so, n=n, v=v, xoay=(90, 0, 0), min_=0); s = o.modifiers.new('E', 'EDGE_SPLIT'); s.split_angle = R(35); ap(o); return mac(o, m)
def chu(ten, noi_dung, co, v, m, day=.05, vat=.012):
    f = bpy.data.fonts.load(os.path.join(DAY, '..', 'font', 'Fraunces_700Bold.ttf')); c = bpy.data.curves.new(ten, 'FONT'); c.body = noi_dung; c.font = f; c.size = co; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = day; c.bevel_depth = vat; c.bevel_resolution = 3; c.resolution_u = 16
    o = them(bpy.data.objects.new(ten, c)); o.rotation_euler = (R(90), 0, 0); o.location = v; c.materials.append(m); return o
def quan_co(k, m, v, cao, xoay=0):
    """Quân cờ lấy thẳng từ khối hình của game."""
    js = open(os.path.join(GOC, 'www', 'js', 'assets.js'), encoding='utf-8').read(); i = js.index('PIECES'); d = json.loads(re.sub(r'([{,])\s*([a-z]\w*)\s*:', r'\1"\2":', re.search(r'\{.*?\}\}', js[i:], re.S)[0]))[k]
    buf = base64.b64decode(json.load(open(os.path.join(GOC, 'www', 'assets', 'pieces.json')))); a = np.frombuffer(buf, np.int16, d['v'] * 4, d['o']).reshape(-1, 4)[:, :3] / 32767 * 1.6; ix = np.frombuffer(buf, np.uint16, d['i'], d['o'] + d['v'] * 12).reshape(-1, 3)
    P = np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1) * (cao / d['h']); me = bpy.data.meshes.new(k); me.from_pydata(P.tolist(), [], ix.tolist()); o = them(bpy.data.objects.new(k, me)); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); b.to_mesh(me); b.free()
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); s = o.modifiers.new('E', 'EDGE_SPLIT'); s.split_angle = R(42); ap(o); o.data.transform(Matrix.Translation(v) @ Euler((0, 0, R(xoay))).to_matrix().to_4x4()); return mac(o, m)

# ---------------------------------------------------------------- máy ảnh và đèn: nhìn chính diện, nắng từ trên bên trái như cảnh trong game
def chup(w, h, px, v=(0, 0), troi_=.55, den=((-7, -10, 9, 900, 5, 3, '#fffaf2'), (8, -9, 3, 260, 4, 6, '#dbe8ff'), (0, -3, 9, 300, 11, 1.4, '#ffffff'))):
    c = bpy.data.cameras.new('M'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); o = them(bpy.data.objects.new('M', c)); o.location = (v[0], -20, v[1]); o.rotation_euler = (R(90), 0, 0); S.camera = o
    for x, y, z, sang, a, b, mau in den:
        L = bpy.data.lights.new('D', 'AREA'); L.energy = sang; L.shape = 'RECTANGLE'; L.size, L.size_y = a, b; L.color = hex_(mau); q = them(bpy.data.objects.new('D', L)); q.location = (x, y, z); q.rotation_euler = (-Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler()
    W = bpy.data.worlds.new('T'); S.world = W; W.use_nodes = True; n = W.node_tree.nodes['Background'].inputs; n[0].default_value = (.72, .80, .90, 1); n[1].default_value = troi_
    r = S.render; r.resolution_x = round(px * w); r.resolution_y = round(px * h); k = S.cycles; k.samples = MAU; k.use_adaptive_sampling = True; k.adaptive_threshold = .015; k.use_denoising = True; k.denoiser = 'OPENIMAGEDENOISE'; k.max_bounces = 7
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; os.makedirs(os.path.join(DAY, 'tho'), exist_ok=True); r.filepath = os.path.join(DAY, 'tho', CAI + '.png'); bpy.ops.render.render(write_still=True); print(CAI, r.resolution_x, r.resolution_y)

def so():
    """Trang sổ gáy lò xo để cắt chín mảnh: mép trên lặp theo từng cặp vòng lò xo, bước .28."""
    W, H, P = 1.26, 1.57, .28; bia = vl('Bia', '#2f5146', nham=.75, go=.2, go_ti=60)
    mac(tam('Bia', W - .02, .10, H - .24, (.0, .20, -.095), bo=.03, goc=.13), bia)
    for i in range(4): mac(tam('To%d' % i, W - .20, .012, H - .40, (.012 * (3 - i) - .025, .09 - i * .022, -.085 - .008 * (3 - i)), bo=0, goc=.08), GIAY)
    tren = -.085 + (H - .40) / 2
    for i in range(4):
        x = (i - 1.5) * P
        if abs(x) > .44: continue
        dia('Lo', [(0, .004), (.060, .004)], (x, .012, tren - .19), TOI, n=28)
        for dx in (-.026, .026): mac(ong('Lo xo', [(x + dx, .0, tren - .19), (x + dx, -.14, tren - .09), (x + dx, -.18, tren + .06), (x + dx, -.06, tren + .18), (x + dx, .12, tren + .15), (x + dx, .24, tren + .02)], .017, n=10), THEP)
    chup(W, H, 300, troi_=.72, den=((-6, -9, 8, 620, 4, 3, '#fffaf2'), (6, -10, 0, 260, 5, 6, '#e4edff')))
def khay(): mac(tam('Go', 4.6, .7, 2.2, bo=.10, goc=.5), OC); chup(4.72, 2.32, 160)
def tam_men(m):
    mac(tam('Vien', 2.4, .16, 1.2, bo=.045, goc=.22), THEP); mac(tam('Mat', 2.24, .10, 1.04, (0, -.06, 0), bo=.030, goc=.15), m); chup(2.5, 1.3, 150)
def xu(m): dia('Xu', [(0, .20), (.36, .195), (.50, .185), (.54, .20), (.585, .195), (.605, .16), (.61, .0)], (0, 0, 0), m, 160); chup(1.32, 1.32, 280)
def vong(): dia('Vanh', [(1.02, .20), (1.03, .30), (1.09, .36), (1.20, .37), (1.29, .31), (1.33, .20), (1.33, -.1), (1.02, -.1)], (0, 0, 0), THEP, 192); chup(2.76, 2.76, 130)
def num():
    mac(tien('Co', [(.17, -.40), (.17, .10)], n=64, min_=0), THEP2); mac(tien('Mu', [(0, .20), (.34, .20), (.40, .16), (.41, .06), (.37, .03), (.13, .03)], n=96, min_=0), THEP); chup(1.0, .72, 200, v=(0, -.08))
def anhthe():
    mac(tam('The', 2.36, .035, 2.98, bo=.010, goc=.06, lo=(0, .30, 2.0, 2.02, .03)), vl('Giay anh', '#f4f5f3', nham=.6, coat=.15))
    k = [(-.62, -.05, 1.22), (-.62, -.05, 1.72), (-.55, -.05, 1.80), (-.45, -.05, 1.80), (-.38, -.05, 1.72), (-.38, -.05, 1.10), (-.43, -.05, 1.04), (-.51, -.05, 1.04), (-.56, -.05, 1.10), (-.56, -.05, 1.62)]; mac(ong('Kep', k, .020, n=12), THEP); chup(2.6, 3.4, 190, v=(0, .14))
def logo(ten):
    rong = {'Chiếu Hết': 6.3, 'Checkmate': 7.0}[ten]; mac(tam('Bien', rong, .5, 1.72, bo=.09, goc=.36), OC); mac(tam('Chi', rong - .34, .03, 1.38, (0, -.25, 0), bo=.008, goc=.24, lo=(0, 0, rong - .40, 1.32, .21)), THEP)
    nga = vl('Nga', '#f3f3ef', nham=.3, coat=.6); chu('Ten', ten, 1.18, (.62, -.27, -.05), nga); quan_co('n', vl('Quan', '#f4f4f0', nham=.32, coat=.6), (-rong / 2 + .84, -.95, -.80), 2.35, xoay=8); chup(rong + .5, 2.9, 170, v=(0, .36))
def bieutuong():
    mac(tam('Khung', 9.2, 1.2, 9.2, bo=.34, goc=2.1), OC); mac(tam('O', 7.7, .3, 7.7, (0, -.56, 0), bo=.10, goc=1.35), vl('O xanh', '#3f6b5b', nham=.4, coat=.5)); mac(tam('Chi', 7.7, .05, 7.7, (0, -.72, 0), bo=.015, goc=1.35, lo=(0, 0, 7.52, 7.52, 1.27)), THEP)
    quan_co('n', vl('Quan', '#f5f5f1', nham=.32, coat=.6), (.05, -3.2, -3.35), 6.9, xoay=8); chup(10, 10, 102.4)
{'so': so, 'go': khay, 'men': lambda: tam_men(SU), 'men-xanh': lambda: tam_men(XANH), 'xu': lambda: xu(SU), 'xu-xanh': lambda: xu(XANH), 'vong': vong, 'num': num, 'anhthe': anhthe, 'logo-vi': lambda: logo('Chiếu Hết'), 'logo-en': lambda: logo('Checkmate'), 'bieutuong': bieutuong}[CAI]()
