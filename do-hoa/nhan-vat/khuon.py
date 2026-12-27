# Khuôn dựng nhân vật bằng Blender: khối mềm hàn liền bằng Remesh, tô màu theo vị trí, lông từng sợi, chung một bộ đèn.
# Vẽ một nhân vật:   blender -b -P do-hoa/nhan-vat/cao.py            (Blender 5.2 trở lên)
#   hoặc             pip install bpy && python3 do-hoa/nhan-vat/cao.py
# Thêm "-- 320 24" để vẽ thử nhỏ và nhanh. Đặt RA=thư_mục để không đè ảnh trong game, LUU=1 để lưu thêm file .blend sửa tay.
import bpy, math, os, sys, numpy as np
from mathutils import Matrix, Vector, Euler
R = math.radians

def moi():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.film_transparent = True
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'   # cùng cách ép sáng với NeutralToneMapping trong stage.js
    return s
def them(ob): bpy.context.collection.objects.link(ob); return ob
def cau(v, r, xoay=(0, 0, 0), n=32, nhon=0):
    """Khối bầu dục; nhon > 0 kéo đầu trên (+z của khối) thành chóp mềm."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n * 2, ring_count=n, radius=1); o = bpy.context.object
    if nhon:
        for p in o.data.vertices:
            t = max(0, p.co.z); k = 1 - nhon * t ** 1.3; p.co.x *= k; p.co.y *= k
    r = (r, r, r) if isinstance(r, (int, float)) else r
    o.data.transform(Matrix.Translation(v) @ Euler([R(a) for a in xoay]).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1))); return o
def doi(v, r, xoay=(0, 0, 0), **k):
    """Hai khối đối xứng qua mặt phẳng x = 0."""
    return [cau(v, r, xoay, **k), cau((-v[0], v[1], v[2]), r, (xoay[0], -xoay[1], -xoay[2]), **k)]
def han(ds, ten, vo=.03, muot=10, luc=.5):
    """Gộp nhiều khối thành một da liền, vuốt mượt chỗ nối."""
    bpy.ops.object.select_all(action='DESELECT'); ds = [x for d in ds for x in (d if isinstance(d, list) else [d])]
    for o in ds: o.select_set(True)
    bpy.context.view_layer.objects.active = ds[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = ten
    m = o.modifiers.new('R', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vo; m.use_smooth_shade = True
    m = o.modifiers.new('S', 'SMOOTH'); m.factor = luc; m.iterations = muot
    ap(o); return o
def ap(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); return o
def dinh(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def nan(o, f):
    """Nắn đỉnh bằng hàm (n,3) -> (n,3)."""
    o.data.vertices.foreach_set('co', f(dinh(o)).astype(np.float32).ravel()); o.data.update(); return o
def tien(ten, ho_so, n=96, v=(0, 0, 0), xoay=(0, 0, 0), min_=2):
    """Khối tiện tròn quanh trục z từ hồ sơ [(bán kính, cao)]."""
    P = np.array(ho_so, float); m = len(P); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    V = np.stack([np.outer(P[:, 0], np.cos(a)), np.outer(P[:, 0], np.sin(a)), np.repeat(P[:, 1:2], n, 1)], -1).reshape(-1, 3)
    Fc = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]
    me = bpy.data.meshes.new(ten); me.from_pydata(V.tolist(), [], Fc); o = them(bpy.data.objects.new(ten, me))
    me.transform(Matrix.Translation(v) @ Euler([R(x) for x in xoay]).to_matrix().to_4x4())
    if min_: s = o.modifiers.new('S', 'SUBSURF'); s.levels = s.render_levels = min_
    ap(o); bpy.context.view_layer.objects.active = o; return o
def ong(ten, diem, r, n=16, kin=False):
    """Ống chạy theo đường cong; r là số hoặc danh sách bán kính."""
    c = bpy.data.curves.new(ten, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = n // 2; c.resolution_u = 12; c.use_fill_caps = True
    s = c.splines.new('NURBS' if len(diem) > 3 else 'POLY'); s.points.add(len(diem) - 1)
    for i, d in enumerate(diem): s.points[i].co = (*d, 1); s.points[i].radius = r if isinstance(r, (int, float)) else r[i]
    if s.type == 'NURBS': s.order_u = 4; s.use_endpoint_u = not kin
    s.use_cyclic_u = kin; o = them(bpy.data.objects.new(ten, c)); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    o = them(bpy.data.objects.new(ten, me)); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); return o

def hex_(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
ss = lambda a, b, t: (lambda q: q * q * (3 - 2 * q))(np.clip((t - a) / (b - a), 0, 1))
def ell(p, c, r): return np.linalg.norm((p - np.array(c)) / np.array(r), axis=1)   # < 1 là nằm trong khối
def to(o, f):
    """Tô màu từng đỉnh: f nhận (n,3) toạ độ, trả (n,3) màu tuyến tính."""
    a = o.data.color_attributes.new('mau', 'FLOAT_COLOR', 'POINT'); c = np.ones((len(o.data.vertices), 4), np.float32); c[:, :3] = f(dinh(o)); a.data.foreach_set('color', c.ravel()); o.data.color_attributes.active_color = a; return o
def tron(nen, *lop):
    """Chồng lớp màu: tron('#nen', (mặt_nạ, '#màu'), ...)."""
    def f(p):
        c = np.tile(hex_(nen), (len(p), 1))
        for m, k in lop: q = np.clip(m(p), 0, 1)[:, None]; c = c * (1 - q) + hex_(k) * q
        return c
    return f

def vl(ten, mau=None, nham=.5, kim=0, sheen=0, coat=0, sss=0, go=0, go_ti=60, thuoc=None, phat=0, keo=(1, 1, 1), bong=.5):
    m = bpy.data.materials.new(ten); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; I = b.inputs
    if thuoc or mau is None: a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = thuoc or 'mau'; t.links.new(a.outputs['Color'], I['Base Color'])
    else: I['Base Color'].default_value = (*hex_(mau), 1)
    I['Roughness'].default_value = nham; I['Metallic'].default_value = kim; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08; I['Specular IOR Level'].default_value = bong
    I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .45
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.12, .06, .04)
    if phat: I['Emission Strength'].default_value = phat; I['Emission Color'].default_value = (*hex_(mau), 1)
    if go:
        c = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = keo; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = go_ti; n.inputs['Detail'].default_value = 4; u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = go; u.inputs['Distance'].default_value = .02
        t.links.new(c.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs[0]); t.links.new(n.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], I['Normal'])
    return m
def mac(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
def long_(o, so=90000, dai=.07, day=.0045, chai=None, dan=.35, mat=None, loan=.35, hat=1, tham=.0, phap=1.):
    """Lông thật từng sợi: mọc từ da, nhận màu của da. chai(p) là hướng chải, mat(p) 0..1 là độ dày/dài theo vùng."""
    rng = np.random.default_rng(hat); me = o.data; me.calc_loop_triangles(); nt = len(me.loop_triangles); T = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3); V = dinh(o); N = np.empty(len(V) * 3, np.float32); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
    C = np.empty(len(V) * 4, np.float32); me.color_attributes['mau'].data.foreach_get('color', C); C = C.reshape(-1, 4)[:, :3]
    A = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); t = T[rng.choice(nt, so, p=A / A.sum())]; u = np.sqrt(rng.random(so)); v = rng.random(so); w = np.stack([1 - u, u * (1 - v), u * v], 1)[..., None]
    P, Nn, Cc = (V[t] * w).sum(1), (N[t] * w).sum(1), (C[t] * w).sum(1); q = np.ones(so) if mat is None else np.clip(mat(P), 0, 1); k = rng.random(so) < np.sqrt(q); P, Nn, Cc, q = P[k], Nn[k], Cc[k], q[k]; n = len(P)
    Nn /= np.linalg.norm(Nn, axis=1, keepdims=True); D = Nn * phap + rng.normal(0, loan, (n, 3)) if chai is None else Nn * phap + chai(P) + rng.normal(0, loan, (n, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
    G = (chai(P) if chai is not None else np.zeros((n, 3))) * dan + np.array([0, 0, -.12]); L = dai * q * (.55 + .6 * rng.random(n)); m = 5; s = np.linspace(0, 1, m); Q = P[:, None] - Nn[:, None] * .008 + L[:, None, None] * (D[:, None] * s[None, :, None] + G[:, None] * (s ** 2)[None, :, None])
    c = bpy.data.hair_curves.new(o.name + ' long'); c.add_curves([m] * n); c.position_data.foreach_set('vector', Q.astype(np.float32).ravel()); r = c.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.tile(day * (1 - s * .85), n).astype(np.float32))
    a = c.attributes.new('mau', 'FLOAT_COLOR', 'CURVE'); X = np.ones((n, 4), np.float32); X[:, :3] = np.clip(Cc * (1 - tham + (rng.random((n, 1)) - .5) * .34 + .06), 0, 1); a.data.foreach_set('color', X.ravel()); h = them(bpy.data.objects.new(o.name + ' long', c)); return h

def phong(yaw, kc=9.2, cao=.5, ngam=(0, 0, 0), tieu=95, manh=1.):
    """Máy quay và đèn đi theo máy quay, nên mọi nhân vật sáng cùng một kiểu."""
    s = bpy.context.scene; a = R(yaw); vt = Vector(ngam) + Vector((math.sin(a) * kc, -math.cos(a) * kc, cao))
    c = bpy.data.cameras.new('May'); c.lens = tieu; co = them(bpy.data.objects.new('May', c)); co.location = vt; co.rotation_euler = (Vector(ngam) - vt).to_track_quat('-Z', 'Y').to_euler(); s.camera = co
    M = co.rotation_euler.to_matrix()
    def den(ten, huong, w, sz, mau='#ffffff', d=6):
        L = bpy.data.lights.new(ten, 'AREA'); L.energy = w * manh; L.shape = 'DISK' if isinstance(sz, (int, float)) else 'RECTANGLE'; L.color = hex_(mau)
        if L.shape == 'DISK': L.size = sz
        else: L.size, L.size_y = sz
        o = them(bpy.data.objects.new(ten, L)); o.location = Vector(ngam) + M @ Vector(huong).normalized() * d; o.rotation_euler = (Vector(ngam) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
    den('Chinh', (-.55, .72, .75), 520, 2.6, '#fff8ef'); den('Phu', (.95, .10, .75), 130, 4, '#dbe8ff'); den('Vien', (.75, .55, -.85), 620, (1.6, 4), '#eaf2ff'); den('VienTrai', (-1, .25, -.7), 260, (1.4, 4), '#cfe0ff'); den('Hat', (-1, -.05, .55), 60, (.8, 4.5), '#ffffff'); den('Duoi', (.1, -1, .6), 45, 4, '#cfdcf2')
    w = bpy.data.worlds.new('Troi'); s.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; g = t.nodes.new('ShaderNodeTexGradient'); mp = t.nodes.new('ShaderNodeMapping'); tc = t.nodes.new('ShaderNodeTexCoord'); r = t.nodes.new('ShaderNodeValToRGB')
    mp.inputs['Rotation'].default_value = (0, R(90), 0); mp.inputs['Location'].default_value = (.5, 0, 0); mp.inputs['Scale'].default_value = (.5, .5, .5); t.links.new(tc.outputs['Generated'], mp.inputs[0]); t.links.new(mp.outputs[0], g.inputs[0]); t.links.new(g.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0])
    e = r.color_ramp.elements; e[0].position = .30; e[0].color = (.13, .17, .26, 1); e[1].position = .72; e[1].color = (.72, .82, 1, 1); bg.inputs[1].default_value = .55 * manh; return co
def chup(ten):
    """Kết xuất ra www/assets/ui/<ten>.webp, nền trong suốt."""
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [x for x in sys.argv[1:] if x.isdigit()]; n, mau = (int(a[0]), int(a[1])) if len(a) > 1 else (640, 128)
    goc = os.environ.get('RA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www', 'assets', 'ui'); s = bpy.context.scene; r = s.render; c = s.cycles
    r.resolution_x = r.resolution_y = n; r.resolution_percentage = 100; c.samples = mau; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.transparent_max_bounces = 8; c.sample_clamp_indirect = 4; s.cycles_curves.shape = 'RIBBONS'; s.cycles_curves.subdivisions = 2
    if os.environ.get('LUU'): bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(ten + '.blend'), compress=True)
    r.image_settings.file_format = 'WEBP'; r.image_settings.color_mode = 'RGBA'; r.image_settings.quality = 88; r.filepath = os.path.abspath(os.path.join(goc, ten + '.webp')); bpy.ops.render.render(write_still=True); print(ten, os.path.getsize(r.filepath))

DEN = lambda: vl('Mat den', '#0b0a0c', nham=.07, coat=1); SANG = lambda: vl('Dom sang', '#ffffff', nham=.2, phat=1.8)
def mat_(c, r=(.18, .14, .21), xoay=22, dom=(-.055, .075), mong=None, mau_mong=None):
    """Hai mắt hạt huyền, mỗi mắt hai đốm sáng cùng phía với đèn chính. mong: bán kính tròng màu."""
    d, s = DEN(), SANG(); tr = vl('Trong mat', mau_mong, nham=.12, coat=1) if mong else None
    for k in (1, -1):
        v = Vector((k * c[0], c[1], c[2])); E_ = Euler((0, 0, R(k * xoay))).to_matrix(); mac(cau(v, r, (0, 0, k * xoay)), d)
        if mong:   # tròng màu: vành mỏng ôm mặt trước mắt
            o = cau((0, 0, 0), (r[0] * 1.012, r[1] * 1.012, r[2] * 1.012), n=48); p = dinh(o); q = np.hypot(p[:, 0] / r[0], p[:, 2] / r[2]); import bmesh; b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[x for x in b.verts if p[x.index, 1] > 0 or not mong[0] < q[x.index] < mong[1]], context='VERTS'); b.to_mesh(o.data); b.free(); o.data.transform(Matrix.Translation(v) @ E_.to_4x4()); mac(o, tr)
        n = E_ @ Vector((0, -1, 0)); g = lambda dx, dz, a: v + Vector((dx, 0, dz)) + n * r[1] * a
        mac(cau(g(dom[0], dom[1], .90), (r[0] * .31, .03, r[2] * .31)), s); mac(cau(g(-dom[0] * 1.05, -dom[1] * .95, .90), (r[0] * .15, .02, r[2] * .15)), s)
def mi(c, r, xoay, nghieng, cat, m, duoi=None, day=.03):
    """Mí mắt: vỏ cầu ôm mắt, cắt bằng mặt phẳng nghiêng. cat: 1 nhắm hết, -1 mở hết."""
    import bmesh
    for k in (1, -1):
        for tren, ct in ((1, cat), (-1, duoi)):
            if ct is None: continue
            o = cau((0, 0, 0), tuple(x * 1.10 for x in r), n=40); b = bmesh.new(); b.from_mesh(o.data); a = R(nghieng) * k; nz_ = Vector((-math.sin(a), .25 * tren, math.cos(a))).normalized() * tren
            bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0, -r[2] * ct * tren), plane_no=nz_, clear_inner=True); b.to_mesh(o.data); b.free()
            o.data.transform(Matrix.Translation((k * c[0], c[1], c[2])) @ Euler((0, 0, R(k * xoay))).to_matrix().to_4x4()); s = o.modifiers.new('D', 'SOLIDIFY'); s.thickness = day; s.offset = 0; v = o.modifiers.new('B', 'BEVEL'); v.width = day * .45; v.segments = 3; ap(o); mac(o, m)
def tai(x, z, y=.12, r=(.32, .15, .60), nga=18, ngua=8): return doi((x, y, z), r, (ngua, nga, 0), nhon=.88)
def quang(p, *ds):   # vùng trống lông quanh mắt, mũi...
    q = np.ones(len(p))
    for c, r, a, b in ds: q = np.minimum(q, ss(a, b, ell(np.abs(p) * [1, 0, 0] + p * [0, 1, 1], c, r)))
    return q
def giap(m, m2=None, z=-1.55, ban=1.0):
    """Vai giáp thép ba lớp và cổ giáp."""
    for k in (1, -1):
        for i in range(3):
            o = tien('Vai', [(.0, .40), (.30, .385), (.52, .30), (.64, .15), (.68, 0), (.655, -.02), (.62, .13), (.50, .27), (.0, .37)], min_=1, v=(k * (1.02 + i * .13) * ban, .02, z + .30 - i * .24), xoay=(0, k * (24 + i * 15), 0)); mac(o, m)
            for a in (-150, -90, -30): p = Matrix.Translation((k * (1.02 + i * .13) * ban, .02, z + .30 - i * .24)) @ Euler((0, R(k * (24 + i * 15)), 0)).to_matrix().to_4x4() @ Vector((.60 * math.cos(R(a)), .60 * math.sin(R(a)), .165)); mac(cau(p, .035), m2 or m)
def cach(p, D):   # khoảng cách từ điểm tới đường gấp khúc
    D = np.array(D, float); d = np.full(len(p), 9.)
    for a, b in zip(D[:-1], D[1:]): t = np.clip(((p - a) @ (b - a)) / max(1e-9, (b - a) @ (b - a)), 0, 1)[:, None]; d = np.minimum(d, np.linalg.norm(p - a - (b - a) * t, axis=1))
    return d
def long_chim(ten, goc, ngon, cong, r=.14, mau='#f4f7fa', soc=None, day=.018, xoay=0):
    """Lông chim: phiến mỏng cong theo sống lông, mép xẻ răng cưa nhẹ."""
    goc, ngon, cong = map(np.array, (goc, ngon, cong)); n, m = 60, 13; t = np.linspace(0, 1, n)[:, None]; C = goc * (1 - t) ** 2 + 2 * cong * t * (1 - t) + ngon * t ** 2; T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    B = np.cross(T, [math.sin(R(xoay)), -math.cos(R(xoay)), .2]); B /= np.linalg.norm(B, axis=1, keepdims=True); N = np.cross(B, T); s = np.linspace(-1, 1, m); w = r * np.sin(np.pi * np.clip(t * .93 + .06, 0, 1)) ** .62 * (1 + .07 * np.sin(t * 95)); V = (C[:, None] + B[:, None] * (s[None, :, None] * w[:, None]) + T[:, None] * (np.abs(s)[None, :, None] * -.10) + N[:, None] * ((1 - s ** 2)[None, :, None] * .03))
    F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]; me = bpy.data.meshes.new(ten); me.from_pydata(V.reshape(-1, 3).tolist(), [], F); o = them(bpy.data.objects.new(ten, me)); x = o.modifiers.new('D', 'SOLIDIFY'); x.thickness = day; ap(o)
    k = np.linspace(0, 1, 12); mac(ong(ten + ' song', [tuple(goc * (1 - a) ** 2 + 2 * cong * a * (1 - a) + ngon * a ** 2) for a in k], [.022 * (1 - a * .8) for a in k]), vl(ten + ' song', '#c9d5e2', nham=.4))
    mt = vl(ten, mau, nham=.55, sheen=.35, go=.5, go_ti=26, keo=(1, 1, 1)); mac(o, mt); return o
def vo(ten, f, u, v, n=72, m=40, lo=(), day=.05, min_=1):
    """Vỏ mỏng theo tham số: f(u, v) -> (x, y, z). lo: các ô khoét (u0, u1, v0, v1)."""
    def luoi(a, b, k, moc):   # lưới bám đúng mép lỗ để viền khoét thẳng, có thêm đường sát mép cho góc bo gọn
        t = np.linspace(a, b, k); g = [x for q in moc for x in (q - (b - a) * .008, q, q + (b - a) * .008) if a < x < b]; t = np.array(sorted([x for x in t if all(abs(x - y) > (b - a) * .006 for y in g)] + g)); return t
    U = luoi(*u, n, [q for l in lo for q in l[:2]]); V = luoi(*v, m, [q for l in lo for q in l[2:]]); a, b = np.meshgrid(U, V); P = np.stack(f(a.ravel(), b.ravel()), 1); w = len(U)
    F = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(V) - 1) for i in range(w - 1) if not any(l[0] < (U[i] + U[i + 1]) / 2 < l[1] and l[2] < (V[j] + V[j + 1]) / 2 < l[3] for l in lo)]
    me = bpy.data.meshes.new(ten); me.from_pydata(P.tolist(), [], F); o = them(bpy.data.objects.new(ten, me)); s = o.modifiers.new('D', 'SOLIDIFY'); s.thickness = day; s.offset = 1
    if min_: x = o.modifiers.new('S', 'SUBSURF'); x.levels = x.render_levels = min_
    ap(o); return o
