# Vũ khí của chế độ Đấu tay đôi, dựng bằng Blender, mỗi quân một món: lao (Tốt), rìu ném (Mã), nỏ ngắm (Tượng), pháo tay (Xe), quyền trượng (Hậu), và mũi tên của nỏ.
# python3 mo-hinh/vukhi.py   (pip install bpy)   -> www/assets/vukhi.json, www/dau/vukhi.js
# Trong Blender: +y là phía trước, +z là phía trên. Ra game: x giữ nguyên, y = z, z = -y. Mỗi món tách theo chất liệu: go, thep, toi, long, kinh, ngoc, vai.
# python3 mo-hinh/vukhi.py xem lao riu   -> chỉ vẽ thử ra mo-hinh/xem.png, không ghi vào game
import os, sys, json, base64
DAY = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(DAY, '..'); sys.path.insert(0, os.path.join(GOC, 'do-hoa', 'nhan-vat'))
from khuon import *
import bmesh
from mathutils.bvhtree import BVHTree
moi(); MON = {}
def vao(ten, chat, *ds): MON.setdefault(ten, {}).setdefault(chat, []).extend(ds)

def vat(o, w, doan=3, goc=30):
    m = o.modifiers.new('B', 'BEVEL'); m.width = w; m.segments = doan; m.limit_method = 'ANGLE'; m.angle_limit = R(goc); ap(o); return o
def khoi(v, s, bo=.006, xoay=(0, 0, 0), doan=3):
    """Hộp cỡ s tâm v, cạnh vát tròn."""
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.data.transform(Matrix.Diagonal((*s, 1))); vat(o, bo, doan); o.data.transform(Matrix.Translation(v) @ Euler([R(a) for a in xoay]).to_matrix().to_4x4()); return o
def cong(P, n=6, kin=True):
    """Làm mềm đường gấp khúc (Catmull-Rom). Điểm có phần tử thứ ba là góc cứng, giữ nguyên."""
    out = []; m = len(P)
    for i in range(m):
        a, b, c, d = P[(i - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]
        if len(b) > 2: a = b
        if len(c) > 2: d = c
        a, b, c, d = (np.array(q[:2], float) for q in (a, b, c, d)); out += [tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)) for t in np.linspace(0, 1, n, endpoint=False)]
    return out
def phien(P, day, bo, x=0, doan=4):
    """Tấm cắt theo hình P trong mặt (y, z), dày theo x."""
    b = bmesh.new(); f = b.faces.new([b.verts.new((-day / 2, y, z)) for y, z in P]); r = bmesh.ops.extrude_face_region(b, geom=[f]); bmesh.ops.translate(b, vec=(day, 0, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
    me = bpy.data.meshes.new('p'); b.to_mesh(me); b.free(); o = them(bpy.data.objects.new('p', me)); vat(o, bo, doan, 50); o.data.transform(Matrix.Translation((x, 0, 0))); return o
def truc(ho_so, v, huong='y', n=40, min_=0):
    """Khối tiện tròn quanh trục y (dọc nòng), x hoặc z."""
    return tien('t', ho_so, n=n, v=v, xoay={'y': (-90, 0, 0), 'x': (0, 90, 0), 'z': (0, 0, 0)}[huong], min_=min_)
def det(o, k, z0=0): o.data.transform(Matrix.Translation((0, 0, z0)) @ Matrix.Diagonal((1, 1, k, 1)) @ Matrix.Translation((0, 0, -z0))); return o
gan = lambda f: [f(e) for e in (-1, 1)]

BANG = lambda dai: cong([(-.31, .005, 1), (-.32, -.075), (-.305, -.165, 1), (-.245, -.185), (-.16, -.150), (-.09, -.100), (-.02, -.082), (.10, -.080), (.17, -.074), (dai - .12, -.060), (dai - .03, -.046), (dai, -.014), (dai, .026, 1), (dai - .3, .034, 1), (.05, .036, 1), (-.06, .036), (-.16, .016), (-.24, .010)])
def than_no(ten, dai):
    vao(ten, 'go', phien(BANG(dai), .070, .017))
    vao(ten, 'thep', khoi((-.0135, dai / 2 + .05, .040), (.011, dai - .13, .014), .003), khoi((.0135, dai / 2 + .05, .040), (.011, dai - .13, .014), .003))   # hai thanh ray, tên nằm ở khe giữa
    vao(ten, 'toi', khoi((0, .125, .036), (.054, .105, .022), .006), truc([(.0, -.022), (.021, -.022), (.0225, -.019), (.0225, .019), (.021, .022), (0, .022)], (0, .150, .052), 'x', 24), khoi((0, dai - .045, -.010), (.084, .066, .096), .010))
    vao(ten, 'thep', ong('co', [(0, .085, -.070), (0, .075, -.110), (0, .035, -.138), (0, -.03, -.150), (0, -.07, -.146)], [.0075, .0078, .0074, .0066, .005], n=10), phien(cong([(-.334, .006, 1), (-.345, -.08), (-.328, -.172, 1), (-.312, -.166, 1), (-.322, -.08), (-.312, .004, 1)]), .078, .004))
def canh_no(ten, y, rong, cong_, r, z=.0):
    P = [(-rong, y - cong_[0], z), (-rong * .74, y - cong_[1], z), (-rong * .34, y - cong_[2], z), (0, y, z), (rong * .34, y - cong_[2], z), (rong * .74, y - cong_[1], z), (rong, y - cong_[0], z)]
    vao(ten, 'thep', det(ong('canh', P, [r * .42, r * .74, r * .98, r * 1.06, r * .98, r * .74, r * .42], n=14), 1.25, z)); vao(ten, 'toi', *gan(lambda e: truc([(0, -.014), (.012, -.013), (.0145, 0), (.012, .013), (0, .014)], (e * rong, y - cong_[0], z), 'x', 18)))
    for i in range(5): vao(ten, 'long', truc([(.040, -.0045), (.0455, 0), (.040, .0045)], ((i - 2) * .0105, y - .002, z), 'x', 24))   # dây quấn giữ cánh

# Lao: cán gỗ thuôn hai đầu, mũi thép hình lá có sống, chùm ngù vải dưới mũi, chỗ cầm quấn da. Mũi hướng tới trước
def luoi(tam):
    """Lưỡi thép có sống giữa: tam là các lát cắt hình thoi (y, nửa rộng theo z, nửa dày theo x)."""
    b = bmesh.new(); V = [[b.verts.new(p) for p in ((d, y, 0), (0, y, r), (-d, y, 0), (0, y, -r))] for y, r, d in tam]
    for p, q in zip(V, V[1:]):
        for i in range(4): b.faces.new((p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]))
    b.faces.new(V[0]); b.faces.new(V[-1][::-1]); bmesh.ops.remove_doubles(b, verts=b.verts[:], dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); me = bpy.data.meshes.new('l'); b.to_mesh(me); b.free(); return them(bpy.data.objects.new('l', me))
vao('lao', 'go', truc([(0, -.60), (.0095, -.598), (.0125, -.45), (.0150, -.10), (.0150, .16), (.0130, .37), (0, .37)], (0, 0, 0), 'y', 20))
vao('lao', 'thep', luoi([(.375, .012, .012), (.415, .015, .013), (.452, .040, .0125), (.478, .047, .012), (.52, .043, .0105), (.60, .024, .0075), (.685, .0012, .0012)]), truc([(.0145, -.030), (.0195, -.026), (.0195, -.012), (.0165, -.006), (.0165, .010), (.0195, .016), (.0195, .026), (.0145, .032)], (0, .378, 0), 'y', 24), truc([(0, -.050), (.0045, -.046), (.0135, .0), (.0135, .018), (.011, .022)], (0, -.592, 0), 'y', 16))
for i in range(3): vao('lao', 'toi', *[truc([(.0145, -.0062), (.0186, -.0040), (.0194, 0), (.0186, .0040), (.0145, .0062)], (0, -.055 + (i * 4 + j) * .0118, 0), 'y', 18) for j in range(4)])
for i in range(18):   # ngù: từng túm nhỏ xòe ra sau, dài ngắn khác nhau
    a = i / 18 * 2 * math.pi; s, c = math.sin(a), math.cos(a); d = .085 + .030 * ((i * 7) % 5) / 4; x = .019 + .017 * ((i * 3) % 4) / 3
    vao('lao', 'vai', ong('ngu', [(s * .0135, .350, c * .0135), (s * (.0135 + x * .55), .350 - d * .35, c * (.0135 + x * .55)), (s * (.0135 + x), .350 - d, c * (.0135 + x) - .006)], [.0062, .0072, .0012], n=6))
# Rìu ném: cán gỗ hơi cong, đầu thép lưỡi trăng có râu, gáy nhọn. Lưỡi hướng tới trước, gốc tọa độ ở lỗ tra cán để khi bay quay quanh đầu rìu
vao('riu', 'go', phien(cong([(-.017, .072, 1), (-.020, .0), (-.022, -.12), (-.006, -.26), (.004, -.36), (-.012, -.415, 1), (.046, -.425, 1), (.040, -.36), (.026, -.26), (.014, -.12), (.020, .0), (.019, .072, 1)]), .030, .0105))
r = phien(cong([(-.030, .046, 1), (.026, .044, 1), (.085, .060), (.142, .112, 1), (.166, .050), (.170, -.020), (.158, -.095), (.128, -.150, 1), (.100, -.090), (.070, -.054), (.026, -.044, 1), (-.030, -.044, 1), (-.092, -.004, 1), (-.092, .010, 1)], 8), .052, .0045)
for v in r.data.vertices: v.co.x *= 1 - .90 * max(0, min(1, (v.co.y - .028) / .125)) ** .8 if v.co.y > 0 else 1 - .62 * max(0, min(1, (-v.co.y - .030) / .06))   # mỏng dần ra lưỡi và ra gáy
vao('riu', 'thep', r, khoi((0, 0, .080), (.022, .026, .012), .003))
for i in range(9): vao('riu', 'toi', det(truc([(.0165, -.0058), (.0212, -.0036), (.0220, 0), (.0212, .0036), (.0165, .0058)], (0, .0125 + i * .0010, -.285 - i * .0112), 'z', 18), 1.0))
# Nỏ ngắm: thân dài, cánh cong ngược, ống ngắm có hai chân đỡ
than_no('ngam', .92); canh_no('ngam', .892, .44, (.150, .150, .030), .027)
vao('ngam', 'toi', truc([(.0, -.150), (.026, -.150), (.029, -.146), (.029, -.100), (.0215, -.086), (.0205, .070), (.0215, .078), (.036, .110), (.036, .172), (.033, .176), (.030, .172), (.030, .160), (0, .160)], (0, .05, .118), 'y', 40), truc([(.0215, -.012), (.031, -.012), (.031, .012), (.0215, .012)], (0, .045, .118), 'y', 28), truc([(0, -.004), (.012, -.004), (.012, .030), (0, .030)], (0, .045, .145), 'z', 20))
vao('ngam', 'thep', *[khoi((0, y, .076), (.026, .022, .052), .005) for y in (-.03, .10)], *[truc([(.0205, -.011), (.0268, -.011), (.0268, .011), (.0205, .011)], (0, y, .118), 'y', 28) for y in (-.03, .10)]); vao('ngam', 'kinh', truc([(0, 0), (.0295, 0)], (0, .2055, .118), 'y', 32))
# Pháo tay: nòng sắt có răng như đầu quân Xe, báng gỗ, đai thép
vao('phao', 'toi', truc([(0, -.150), (.020, -.146), (.032, -.128), (.030, -.108), (.018, -.096), (.040, -.090), (.088, -.080), (.098, -.066), (.098, -.040), (.088, -.030), (.086, .10), (.092, .108), (.092, .132), (.083, .140), (.076, .36), (.082, .372), (.098, .40), (.108, .43), (.108, .452), (.070, .452), (.064, .446), (.060, .30), (0, .30)], (0, .16, .02), 'y', 56))
for i in range(6): a = i / 6 * 2 * math.pi; vao('phao', 'toi', khoi((math.sin(a) * .088, .632, .02 + math.cos(a) * .088), (.046, .050, .032), .006, xoay=(0, math.degrees(a), 0)))
vao('phao', 'go', phien(cong([(-.30, .000, 1), (-.31, -.075), (-.295, -.165, 1), (-.225, -.180), (-.14, -.135), (-.06, -.105), (.04, -.100), (.30, -.090), (.44, -.070), (.47, -.030), (.46, .010, 1), (.02, .010, 1), (-.10, .004), (-.20, -.002)]), .098, .024))
vao('phao', 'thep', *[truc([(.090, -.012), (.1035, -.012), (.1035, .012), (.090, .012)], (0, y, -.004), 'y', 40) for y in (.10, .36)], ong('co', [(0, .07, -.100), (0, .055, -.142), (0, .015, -.160), (0, -.03, -.158)], [.0085, .009, .0078, .006], n=10), khoi((0, .085, .118), (.030, .040, .020), .005), truc([(0, 0), (.0085, 0), (.0085, .030), (.014, .036), (.012, .046), (0, .048)], (0, .085, .122), 'z', 18), phien(cong([(-.314, .002, 1), (-.326, -.08), (-.310, -.172, 1), (-.296, -.166, 1), (-.308, -.08), (-.298, .002, 1)]), .106, .004))
# Quyền trượng: cán gỗ, vòng thép, đầu là vương miện ôm viên ngọc
vao('truong', 'go', truc([(0, -.46), (.017, -.455), (.020, -.44), (.0175, -.40), (.0165, -.10), (.0185, .10), (.0175, .135), (0, .135)], (0, 0, 0), 'z', 28))
vao('truong', 'thep', truc([(0, -.505), (.016, -.500), (.026, -.482), (.024, -.466), (.017, -.455), (0, -.455)], (0, 0, 0), 'z', 28), truc([(.017, -.135), (.026, -.130), (.028, -.118), (.026, -.106), (.017, -.101)], (0, 0, 0), 'z', 28), truc([(0, .120), (.022, .122), (.029, .134), (.024, .148), (.026, .158), (.050, .176), (.074, .206), (.078, .222), (.072, .226), (.056, .204), (.030, .186), (0, .182)], (0, 0, 0), 'z', 48))
for i in range(8): a = i / 8 * 2 * math.pi; s, c = math.sin(a), math.cos(a); vao('truong', 'thep', ong('canh', [(s * .073, c * .073, .216), (s * .090, c * .090, .250), (s * .093, c * .093, .290), (s * .080, c * .080, .334)], [.0085, .0078, .0066, .0035], n=8), cau((s * .079, c * .079, .340), .0088, n=6))
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.052); q = bpy.context.object; q.data.transform(Matrix.Translation((0, 0, .268)) @ Matrix.Diagonal((1, 1, 1.22, 1))); vao('truong', 'ngoc', q)
# Mũi tên, tâm ở giữa thân
vao('ten', 'go', truc([(0, -.30), (.0082, -.30), (.0086, 0), (.0082, .30), (0, .30)], (0, 0, 0), 'y', 12)); vao('ten', 'thep', truc([(0, .285), (.012, .285), (.0125, .298), (.023, .318), (.0, .40)], (0, 0, 0), 'y', 4)); vao('ten', 'toi', truc([(0, -.318), (.0105, -.316), (.0105, -.292), (0, -.290)], (0, 0, 0), 'y', 12))
for i in range(3): a = R(i * 120); L = phien([(-.285, .008), (-.165, .008), (-.185, .034), (-.275, .040)], .0018, .0004, doan=1); L.data.transform(Euler((0, a, 0)).to_matrix().to_4x4()); vao('ten', 'long', L)

# ---------------------------------------------------------------- xem thử: xếp các món cạnh nhau, chụp nghiêng
if 'xem' in sys.argv:
    MAU_ = dict(go='#80573f', thep='#d2dade', toi='#33393d', long='#e8ece9', kinh='#0d2a26', ngoc='#49dca4', vai='#b23a2c'); chon = sys.argv[sys.argv.index('xem') + 1:] or list(MON)
    for ten, cac in MON.items():
        for k, ds in cac.items():
            m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; h = MAU_[k]; b.inputs['Base Color'].default_value = (*[(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], 1); b.inputs['Metallic'].default_value = 1. if k == 'thep' else .6 if k == 'toi' else 0.; b.inputs['Roughness'].default_value = .3 if k == 'thep' else .55
            for o in ds: o.data.materials.clear(); o.data.materials.append(m); o.hide_render = ten not in chon; o.location.x += chon.index(ten) * .5 if ten in chon else 0
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.render.resolution_x, S.render.resolution_y = 1100, 620; S.world = S.world or bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .80, .82, 1)
    bpy.ops.object.light_add(type='SUN', rotation=(R(40), R(-25), 0)); bpy.context.object.data.energy = 3; giua = (len(chon) - 1) * .25
    bpy.ops.object.camera_add(location=(giua + 1.5, -1.0, .95)); c = bpy.context.object; c.rotation_euler = (Vector((giua, .0, -.08)) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = 58; S.camera = c; S.render.filepath = os.path.join(DAY, 'xem.png'); bpy.ops.render.render(write_still=True); sys.exit()

# ---------------------------------------------------------------- xuất: gộp theo chất liệu, tính bóng khuất từng đỉnh, đóng gói số nguyên như khối quân cờ
def lay(ds):
    P, N, I = [], [], []; n0 = 0
    for o in ds:
        s = o.modifiers.new('E', 'EDGE_SPLIT'); s.split_angle = R(34); ap(o); me = o.data; me.calc_loop_triangles(); p = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', p); nn = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', nn); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t)
        P.append(p.reshape(-1, 3)); N.append(nn.reshape(-1, 3)); I.append(t + n0); n0 += len(me.vertices)
    return np.concatenate(P), np.concatenate(N), np.concatenate(I)
rg = np.random.default_rng(3); H = rg.normal(size=(56, 3)); H /= np.linalg.norm(H, axis=1)[:, None]; goi, muc = b'', {}
for ten, cac in MON.items():
    M = {k: lay(v) for k, v in cac.items()}; tat, tri, n0 = [], [], 0
    for p, n, i in M.values(): tat.append(p); tri.append(i.reshape(-1, 3) + n0); n0 += len(p)
    cay = BVHTree.FromPolygons(np.concatenate(tat).tolist(), np.concatenate(tri).tolist()); muc[ten] = {}
    for k, (p, n, i) in M.items():
        ao = np.ones(len(p), np.float32)
        if ten != 'ten':
            for j in range(len(p)):
                d = np.where((H @ n[j])[:, None] < 0, -H, H); o = Vector(p[j] + n[j] * .0025); ao[j] = 1 - sum(1 for v in d if cay.ray_cast(o, Vector(v), .11)[0] is not None) / len(H)
        assert len(p) < 65536; x = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); y = np.stack([n[:, 0], n[:, 2], -n[:, 1], np.zeros(len(n))], 1)
        muc[ten][k] = dict(o=len(goi), v=len(p), i=len(i)); goi += np.concatenate([np.round(x / 1.6 * 32767), np.round(ao[:, None] * 32767)], 1).astype(np.int16).tobytes() + np.round(np.clip(y, -1, 1) * 127).astype(np.int8).tobytes() + i.astype(np.uint16).tobytes(); goi += b'\0' * (-len(goi) % 4)
    print(ten, {k: (v['v'], v['i'] // 3) for k, v in muc[ten].items()})
json.dump(base64.b64encode(goi).decode(), open(os.path.join(GOC, 'www', 'assets', 'vukhi.json'), 'w'))
open(os.path.join(GOC, 'www', 'dau', 'vukhi.js'), 'w', encoding='utf-8').write('// Mục lục khối hình vũ khí trong assets/vukhi.json, do mo-hinh/vukhi.py ghi ra, đừng sửa tay\nexport const VUKHI = ' + json.dumps(muc, separators=(',', ':')) + ';\n'); print('dữ liệu', len(goi))
