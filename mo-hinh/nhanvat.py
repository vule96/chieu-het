# Bộ quân nhân vật, dựng bằng Blender: chú lính (Tốt), xe tháp (Xe), ngựa (Mã), voi (Tượng), Hậu, Vua.
#   python3 mo-hinh/nhanvat.py                 (pip install bpy)   -> www/assets/nhanvat.json, www/nhanvat/khoi.js
#   python3 mo-hinh/nhanvat.py xem p n         vẽ thử vài nhân vật ra mo-hinh/xem.png, không ghi gì vào game
# Trong Blender: nhân vật quay mặt về -y, +z là phía trên, 1 = cạnh một ô. Ra game: x giữ nguyên, y = z, z = -y.
# Mỗi khối mang một ô màu trong bảng MAU và đi theo một khúc xương; hai phe dùng chung khối hình, chỉ khác bảng màu (www/nhanvat/chat.js).
import os, sys, json, base64
DAY = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(DAY, '..'); sys.path.insert(0, os.path.join(GOC, 'do-hoa', 'nhan-vat'))
from khuon import *
import bmesh
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

MAU = 'da ao dai thep vang go toc rau thu voi hong den trang ma giay da_ gach ke moi'.split()   # da: da người; ao: áo, màu phe; dai: màu nhấn của phe; toc: tóc, bờm, đuôi; rau: râu Vua; thu, voi: da ngựa, da voi; hong: mõm, lòng tai; ma: má hồng; da_, gach: đá; ke: kẽ, móng; moi: miệng
pi, cos, sin = math.pi, math.cos, math.sin
hai = lambda f: [f(e) for e in (-1, 1)]

GON = .62   # rút gọn chung: cả bàn 32 nhân vật chừng 350 nghìn tam giác, ngang bộ quân gỗ
class NhanVat:
    def __init__(s, ten, xuong):   # xuong: {tên: (xương cha, khớp)}; xương đầu tiên là gốc
        s.ten, s.xuong, s.khoi = ten, xuong, []
        moi()
    def __call__(s, o, mau, xuong, son=None, theo=None, tam=None):
        """son: (màu, f) phần f(p) > 0 sơn màu thứ hai, mép sắc nét; theo: (xương, f) f(p) trong 0..1 là phần đi theo xương thứ hai, có thể nối thêm (.., xương ba, g) khi khối dài uốn hai chỗ; tam: số tam giác tối đa."""
        for q in (o if isinstance(o, list) else [o]): s.khoi.append((q, mau, xuong, son, theo, tam and int(tam * GON)))
        return o

# ---------------------------------------------------------------- đồ nghề
def dich(o, v, xoay=(0, 0, 0)): o.data.transform(Matrix.Translation(v) @ Euler([R(a) for a in xoay]).to_matrix().to_4x4()); return o
def bep(o, k, v=(0, 0, 0)): o.data.transform(Matrix.Translation(v) @ Matrix.Diagonal((*k, 1)) @ Matrix.Translation([-a for a in v])); return o   # co giãn quanh điểm v
def vat(o, w, doan=3, goc=30):
    m = o.modifiers.new('B', 'BEVEL'); m.width = w; m.segments = doan; m.limit_method = 'ANGLE'; m.angle_limit = R(goc); return ap(o)
def hop(v, s, bo=.006, xoay=(0, 0, 0), doan=3):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.data.transform(Matrix.Diagonal((*s, 1))); vat(o, bo, doan); return dich(o, v, xoay)
def nem(r0, r1, a0, a1, z0, z1, bo=.008, n=6, loe=0, doan=2):
    """Khối cong ôm theo hình tròn: răng tường thành, viên gạch."""
    b = bmesh.new(); V = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; V.append([b.verts.new(((r + loe * z01) * sin(a), -(r + loe * z01) * cos(a), z)) for r, z, z01 in ((r0, z0, 0), (r1, z0, 0), (r1, z1, 1), (r0, z1, 1))])
    for p, q in zip(V[:-1], V[1:]):
        for j in range(4): b.faces.new((p[j], p[(j + 1) % 4], q[(j + 1) % 4], q[j]))
    b.faces.new(V[0][::-1]); b.faces.new(V[-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); me = bpy.data.meshes.new('n'); b.to_mesh(me); b.free(); return vat(them(bpy.data.objects.new('n', me)), bo, doan, 40)
def mu(c, r, z0, doc, day=.012):
    """Vỏ mũ ôm đầu bầu dục (tâm c, bán kính r), giữ phần nằm trên mặt phẳng z = z0 + doc * y."""
    o = cau((0, 0, 0), r, n=40); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0, z0), plane_no=Vector((0, -doc, 1)).normalized(), clear_inner=True); b.to_mesh(o.data); b.free()
    s = o.modifiers.new('D', 'SOLIDIFY'); s.thickness = day; s.offset = 1; ap(o); return dich(o, c)
def vanh(c, r, z0, doc, day=.012, n=40, tu=0, den=360):
    """Đường viền chạy theo mép cắt của mu()."""
    P = []
    for i in range(n if den - tu >= 360 else n + 1):
        a = R(tu + (den - tu) * i / n); x, y = sin(a), -cos(a); lo, hi = -pi / 2, pi / 2
        for _ in range(30):
            m = (lo + hi) / 2; q = (r[0] * x * cos(m), r[1] * y * cos(m), r[2] * sin(m)); lo, hi = (m, hi) if q[2] < z0 + doc * q[1] else (lo, m)
        P.append((c[0] + q[0], c[1] + q[1], c[2] + q[2]))
    return ong_kin(P, day)
def mat_nv(nv, c, r, xoay, dau='mat', sang=1.):
    """Đôi mắt hạt huyền, hai đốm sáng cùng phía."""
    for k in (1, -1):
        v = Vector((k * c[0], c[1], c[2])); E_ = Euler((0, 0, R(k * xoay))).to_matrix(); nv(cau(v, r, (0, 0, k * xoay), n=11), 'den', dau); n = E_ @ Vector((0, -1, 0)); t_ = E_ @ Vector((1, 0, 0))
        for dx, dz, s in ((-.30, .36, .36), (.32, -.34, .18)):
            q = v + t_ * (dx * r[0]) + Vector((0, 0, dz * r[2])) + n * r[1] * math.sqrt(max(0, 1 - dx * dx - dz * dz)) * .93; nv(cau(q, (r[0] * s * sang, r[1] * .22, r[0] * s * sang * 1.08), (0, 0, k * xoay), n=5), 'trang', dau)
mieng = lambda P, r=.0045: ong2(P, [r * .55] + [r] * (len(P) - 2) + [r * .55], m=9, n=6)
gan_ma = lambda *cs: ('ma', lambda p: max_([1 - np.linalg.norm((np.abs(p) * [1, 0, 0] + p * [0, 1, 1] - np.array(c)) / np.array(r), axis=1) for c, r in cs]))
def max_(L): a = L[0]; [np.maximum(a, x, out=a) for x in L[1:]]; return a
def muot(P, m):
    """Đường cong mềm qua các điểm (Catmull-Rom theo độ dài cung), trả m điểm; dùng được cho cả danh sách bán kính đi kèm."""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, :3] if P.shape[1] > 2 else P, axis=0), axis=1) ** .5)]; from scipy.interpolate import CubicSpline; return CubicSpline(d, P, bc_type='natural' if len(P) > 2 else 'not-a-knot')(np.linspace(0, d[-1], m))
def ong2(P, r, m=24, n=14, bop=None, tron_=True):
    """Ống mềm bán kính đổi dần, hai đầu tròn. bop(t) nhân thêm vào bán kính (nếp vòi voi)."""
    Q = muot(np.c_[np.array(P, float), np.array(r, float)], m); C, r = Q[:, :3], np.maximum(Q[:, 3], .001) * (1 if bop is None else bop(np.linspace(0, 1, m))); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    if tron_:
        g = np.linspace(0, pi / 2, 5)[:-1]; C = np.r_[C[0] - T[0] * (r[0] * np.cos(g))[:, None], C, C[-1] + T[-1] * (r[-1] * np.cos(g[::-1]))[:, None]]; r = np.r_[np.maximum(r[0] * np.sin(g), 1e-4), r, np.maximum(r[-1] * np.sin(g[::-1]), 1e-4)]; T = np.r_[np.repeat(T[:1], 4, 0), T, np.repeat(T[-1:], 4, 0)]
    u = np.cross(T[0], [1, 0, 0] if abs(T[0][0]) < .8 else [0, 1, 0]); V = []
    for c, k, t_ in zip(C, r, T): u = u - t_ * (u @ t_); u /= np.linalg.norm(u); v = np.cross(t_, u); a = np.linspace(0, 2 * pi, n, endpoint=False)[:, None]; V.append(c + k * (np.cos(a) * u + np.sin(a) * v))
    return luoi(np.array(V), True, True)
def luoi(V, quanh=False, day=False):
    """Lưới (hàng, cột, 3); quanh: cột cuối nối về cột đầu; day: bịt hai đầu."""
    m, n = V.shape[:2]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n if quanh else n - 1)]
    if day: F += [tuple(range(n))[::-1], tuple((m - 1) * n + j for j in range(n))]
    me = bpy.data.meshes.new('l'); me.from_pydata(V.reshape(-1, 3).tolist(), [], F); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.to_mesh(me); b.free(); o = them(bpy.data.objects.new('l', me)); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); return o
def vong(r, d, v=(0, 0, 0), xoay=(0, 0, 0), n=26, k=7):
    """Vòng xuyến; r là bán kính hoặc (rx, ry), nằm ngang trước khi xoay."""
    rx, ry = r if isinstance(r, tuple) else (r, r); a, b = np.meshgrid(np.linspace(0, 2 * pi, n, endpoint=False), np.linspace(0, 2 * pi, k, endpoint=False), indexing='ij'); L = np.stack([(rx + d * np.cos(b)) * np.sin(a), -(ry + d * np.cos(b)) * np.cos(a), d * np.sin(b)], -1)
    o = luoi(np.concatenate([L, L[:1]]), True); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts[:], dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.to_mesh(o.data); b.free(); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); return dich(o, v, xoay)
def ong_kin(P, d, k=7):
    """Ống khép kín chạy đúng qua các điểm P (vòng quanh trục đứng)."""
    P = np.array(P, float); T = np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; u = P - P.mean(0); u -= T * (u * T).sum(1)[:, None]; u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(T, u); a = np.linspace(0, 2 * pi, k, endpoint=False)[None, :, None]; V = P[:, None] + d * (np.cos(a) * u[:, None] + np.sin(a) * v[:, None]); n = len(P)
    me = bpy.data.meshes.new('ok'); me.from_pydata(V.reshape(-1, 3).tolist(), [], [(i * k + j, i * k + (j + 1) % k, (i + 1) % n * k + (j + 1) % k, (i + 1) % n * k + j) for i in range(n) for j in range(k)]); return them(bpy.data.objects.new('ok', me))
def vay(P, gon=0, so=9, m=26, n=72, sy=1., tat=1.6):
    """Khối tiện mềm có nếp vải: gon là độ sâu nếp ở gấu, nhạt dần lên trên."""
    Q = muot(P, m); a = np.linspace(0, 2 * pi, n, endpoint=False); t_ = np.clip((Q[:, 1] - Q[0, 1]) / (Q[-1, 1] - Q[0, 1]), 0, 1); k = 1 + gon * (1 - t_)[:, None] ** tat * np.cos(a * so + .6 * np.sin(a * 2)); return luoi(np.stack([Q[:, :1] * k * np.sin(a), -Q[:, :1] * k * np.cos(a) * sy, np.repeat(Q[:, 1:2], n, 1)], -1), True, True)
def bui(P, r, xop=.18, buoc=.55, hat=1):
    """Viền lông: chuỗi cục bông gối nhau dọc đường P."""
    rng = np.random.default_rng(hat); P = np.array(P, float); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); C = muot(P, max(3, int(L / (r * buoc)))); return han([cau(tuple(c + rng.normal(0, r * .06, 3)), r * (1 + xop * rng.uniform(-1, 1)), n=8) for c in C], 'long', vo=r * .24, muot=3)
def quanh(r, z, tu=0, den=360, sy=1., n=40): return [(r * sin(R(tu + (den - tu) * i / n)), -r * cos(R(tu + (den - tu) * i / n)) * sy, z) for i in range(n + 1)]
def khung(M, g):
    """Hàm sơn viết theo tọa độ riêng của khối trước khi đặt bằng ma trận M."""
    K = np.array(M.inverted()); return lambda p: g((np.c_[p, np.ones(len(p))] @ K.T)[:, :3])
dat_ = lambda v, xoay=(0, 0, 0): Matrix.Translation(v) @ Euler([R(a) for a in xoay]).to_matrix().to_4x4()

# ---------------------------------------------------------------- Tốt: chú lính nhỏ
def tot():
    nv = NhanVat('p', dict(goc=(None, (0, 0, 0)), than=('goc', (0, 0, .13)), dau=('than', (0, .01, .375)), mat=('dau', (0, -.13, .485)), tayT=('than', (-.112, 0, .335)), giao=('tayT', (-.176, -.110, .247)), tayP=('than', (.112, 0, .335)), chanT=('goc', (-.060, .006, .16)), chanP=('goc', (.060, .006, .16))))
    for e, k in ((-1, 'chanT'), (1, 'chanP')):
        nv(han([cau((e * .064, -.026, .034), (.048, .070, .036)), cau((e * .062, .010, .066), (.041, .043, .060))], 'giay', vo=.008, muot=8), 'giay', k, tam=420); nv(ong('quan', [(e * .060, .008, .085), (e * .056, .008, .17)], .040, n=12), 'ke', k)
    # áo: chuông ngắn, mảnh vải màu phe trước ngực, thắt lưng da khóa vàng
    a = tien('ao', [(.0, .128), (.120, .128), (.147, .130), (.153, .140), (.146, .165), (.128, .215), (.121, .245), (.126, .290), (.121, .335), (.094, .372), (.058, .390), (.0, .392)], n=40, min_=1); bep(a, (1, .88, 1)); nv(a, 'ao', 'than', son=('dai', lambda p: np.where(p[:, 1] < 0, np.minimum(.058 + (.245 - p[:, 2]) * .12 - np.abs(p[:, 0]), .352 - p[:, 2]), -.05)), tam=1500)
    nv(bep(tien('vien', [(.140, .128), (.1535, .128), (.1575, .137), (.1535, .147), (.146, .147)], n=40, min_=1), (1, .88, 1)), 'dai', 'than', tam=500)
    nv(bep(tien('lung', [(.112, .226), (.1300, .226), (.1325, .233), (.1325, .251), (.1300, .258), (.112, .258)], n=40, min_=0), (1, .88, 1)), 'giay', 'than'); nv(hop((0, -.1175, .242), (.046, .016, .040), .006), 'vang', 'than')
    # tay: ống tay, găng; tay trái ôm khiên, tay phải chống giáo
    for e, k in ((-1, 'tayT'), (1, 'tayP')):
        nv(ong('tay', [(e * .096, .0, .342), (e * .150, .0, .318), (e * .182, -.028, .272), (e * .178, -.082, .250)], [.044, .042, .037, .034], n=14), 'ao', k, tam=460); nv(ong('co tay', [(e * .1795, -.060, .2535), (e * .178, -.078, .2505)], .0385, n=14), 'dai', k); nv(cau((e * .176, -.106, .247), (.036, .038, .035), n=9), 'giay', k)
    nv(ong('can giao', [(-.176, -.112, .012), (-.176, -.112, .800)], .0115, n=10), 'go', 'giao'); nv(bep(tien('mui giao', [(.0, .780), (.020, .782), (.021, .800), (.013, .812), (.034, .842), (.022, .885), (.0, .932)], n=20, min_=1, v=(-.176, -.112, 0)), (1, .45, 1), (-.176, -.112, 0)), 'thep', 'giao', tam=420)
    K = Matrix.Translation((.196, -.142, .238)) @ Euler((R(90), 0, R(20))).to_matrix().to_4x4()
    for h, m in ((tien('khien', [(.0, .034), (.025, .0335), (.050, .030), (.075, .0235), (.092, .0165), (.106, .010), (.106, -.004), (.0, -.004)], n=36, min_=0), 'ao'), (vong(.109, .0105, (0, 0, .004), n=36), 'thep'), (tien('nui khien', [(.0, .054), (.012, .0525), (.022, .047), (.030, .038), (.034, .026), (.0, .022)], n=18, min_=0), 'vang')):
        h.data.transform(K); nv(h, m, 'tayP', son=('dai', (lambda p, Ki=np.array(K.inverted()): (lambda q: .024 - np.minimum(np.abs(q[:, 0]), np.abs(q[:, 1])))(np.c_[p, np.ones(len(p))] @ Ki.T))) if m == 'ao' else None)
    # đầu to, mũ sắt úp có sống mũ và núm tròn
    D = (0, 0, .508); rd = (.165, .156, .150)
    nv(han([cau(D, rd), cau((0, -.050, .468), (.128, .108, .092)), cau((0, -.155, .478), (.016, .014, .013))], 'dau', vo=.0085, muot=5), 'da', 'dau', son=gan_ma(((.098, -.120, .457), (.030, .05, .021))), tam=1700)
    rm = (.183, .176, .172); cm = (0, .004, .512); nv(mu(cm, rm, .030, -.52, .010), 'thep', 'dau', son=('dai', lambda p: .026 - np.abs(p[:, 0])), tam=1500); nv(vanh(cm, tuple(x + .008 for x in rm), .030, -.52, .0125), 'thep', 'dau')
    nv(cau((0, .004, .712), (.027, .027, .027), n=9), 'vang', 'dau'); nv(tien('de num', [(.0, .678), (.028, .680), (.031, .687), (.024, .694), (.0, .696)], n=24, v=(0, .004, 0)), 'vang', 'dau', tam=240)
    mat_nv(nv, (.060, -.146, .497), (.0235, .017, .034), 20); nv(mieng([(-.026, -.158, .440), (-.013, -.164, .432), (.013, -.164, .432), (.026, -.158, .440)]), 'moi', 'dau')
    return nv

# ---------------------------------------------------------------- Xe: tháp canh có bánh xe
def xe():
    nv = NhanVat('r', dict(goc=(None, (0, 0, 0)), than=('goc', (0, 0, .13)), mat=('than', (0, -.16, .462)), banhT=('goc', (0, -.128, .092)), banhS=('goc', (0, .128, .092)), co=('than', (.008, 0, .93)), co2=('co', (.09, 0, .93))))
    nv(hop((0, 0, .118), (.330, .400, .046), .012), 'go', 'goc'); nv([hop((0, y, .118), (.338, .030, .054), .006) for y in (-.165, .165)], 'thep', 'goc')
    for y, k in ((-.128, 'banhT'), (.128, 'banhS')):
        nv(dich(tien('truc', [(0, -.225), (.014, -.225), (.014, .225), (0, .225)], n=12, min_=0), (0, y, .092), (0, 90, 0)), 'thep', k)
        for e in (-1, 1):
            nv(dich(tien('vanh', [(.066, -.022), (.084, -.024), (.092, -.018), (.092, .018), (.084, .024), (.066, .022), (.066, -.022)], n=32, min_=0), (e * .200, y, .092), (0, 90, 0)), 'thep', k); nv(dich(tien('dia', [(0, -.013), (.070, -.013), (.070, .013), (0, .013)], n=28, min_=0), (e * .200, y, .092), (0, 90, 0)), 'go', k)
            nv([hop((e * .2155, y + .034 * cos(a), .092 + .034 * sin(a)), (.012, .062, .013), .003, (math.degrees(a), 0, 0)) for a in np.arange(4) * pi / 2 + .4], 'giay', k); nv(dich(tien('moay', [(0, -.026), (.018, -.026), (.022, -.018), (.022, .020), (.014, .032), (0, .034)], n=18, min_=0), (e * .204, y, .092), (0, 90 * e, 0)), 'vang', k)
    H = [(.0, .138), (.196, .138), (.205, .146), (.206, .166), (.194, .182), (.183, .28), (.175, .42), (.176, .53), (.186, .570), (.210, .604), (.226, .620), (.228, .650), (.226, .716), (.216, .722)]; rz = lambda z: float(np.interp(z, [q[1] for q in H], [q[0] for q in H]))
    nv(tien('thap', H + [(.182, .722), (.176, .716), (.176, .648), (.170, .640), (.0, .640)], n=56, min_=1), 'da_', 'than', son=gan_ma(((.108, -.140, .412), (.026, .05, .018))), tam=3000)
    nv(tien('dai', [(.200, .581), (.214, .581), (.232, .602), (.236, .612), (.226, .616), (.200, .606)], n=56, min_=0), 'dai', 'than'); nv(tien('chan', [(.186, .176), (.2005, .176), (.2035, .183), (.1995, .190), (.186, .190)], n=48, min_=0), 'dai', 'than')
    nv([nem(.174, .230, i * pi / 3 - .335, i * pi / 3 + .335, .700, .806, .013) for i in range(6)], 'da_', 'than')
    nv([(lambda r: nem(r - .012, r + .0065, R(a) - .055 / r, R(a) + .055 / r, z - .021, z + .021, .007, 2, doan=1))(rz(z)) for a, z in ((62, .515), (84, .295), (-70, .345), (-96, .50), (133, .41), (158, .245), (-150, .36), (-168, .535), (110, .54), (-122, .235), (-46, .555))], 'gach', 'than')
    # cửa gỗ vòm: miệng của tháp
    cong_ = lambda u: np.sqrt(np.clip(1 - u ** 2, 0, 1)); cua = lambda d: (lambda u, v: (lambda z, a: ((rv(z) + d) * np.sin(a), -(rv(z) + d) * np.cos(a), z))(.186 + v * (.072 + .070 * cong_(u)), u * .37)); rv = lambda z: np.interp(z, [q[1] for q in H], [q[0] for q in H])
    nv(vo('cua', cua(.002), (-1, 1), (0, 1), n=18, m=10, day=.010, min_=0), 'go', 'than', son=('giay', lambda p: .0045 - np.abs((np.abs(np.arctan2(p[:, 0], -p[:, 1])) - .125 + .125) % .125 - .0625)))
    nv(ong2([(lambda z, a: ((rz(z) + .008) * sin(a), -(rz(z) + .008) * cos(a), z))(.186 + k * (.072 + .070 * math.sqrt(max(0, 1 - u * u))), u * .385) for u, k in [(-1, 0), (-1, .5)] + [(x, 1.02) for x in np.linspace(-.995, .995, 13)] + [(1, .5), (1, 0)]], [.013] * 17, m=46, n=8), 'gach', 'than', tam=560); nv(cau((.030, -.198, .240), (.010, .009, .010), n=8), 'vang', 'than')
    mat_nv(nv, (.066, -.158, .466), (.0265, .018, .0375), 22); nv(mieng([(-.024, -.1745, .398), (-.012, -.1775, .390), (.012, -.1775, .390), (.024, -.1745, .398)]), 'moi', 'than')
    nv(ong2([(0, 0, .63), (0, 0, .990)], [.0105, .0095], m=4, n=10), 'go', 'than'); nv(cau((0, 0, 1.002), .018, n=8), 'vang', 'than')
    nv(vo('co', lambda u, v: (.010 + u * .185, .020 * np.sin(u * 5.2) * u ** .6, .978 - v * .108 - .010 * u), (0, 1), (0, 1), n=16, m=6, day=.007, min_=0), 'dai', 'co', theo=('co2', lambda p: ss(.05, .17, p[:, 0])))
    return nv

# ---------------------------------------------------------------- Mã: ngựa chiến
def ma():
    nv = NhanVat('n', dict(goc=(None, (0, 0, 0)), than=('goc', (0, .08, .33)), dau=('than', (0, -.035, .455)), mat=('dau', (0, -.21, .782)), tai=('dau', (0, -.115, .845)), chanTT=('than', (-.074, -.070, .30)), chanTP=('than', (.074, -.070, .30)), chanST=('than', (-.080, .195, .31)), chanSP=('than', (.080, .195, .31)), duoi=('than', (0, .270, .425)), duoi2=('duoi', (0, .372, .36))))
    nv(han([cau((0, .080, .352), (.128, .200, .122)), cau((0, -.045, .372), (.116, .110, .126)), cau((0, .180, .362), (.130, .112, .126))], 'than', vo=.0105, muot=9), 'thu', 'than', tam=1500)
    for e, a, b in ((-1, 'chanTT', 'chanST'), (1, 'chanTP', 'chanSP')):
        for k, P, r in ((a, [(e * .070, -.066, .345), (e * .077, -.084, .20), (e * .079, -.080, .055)], [.052, .043, .041]), (b, [(e * .076, .188, .350), (e * .084, .214, .20), (e * .084, .206, .055)], [.064, .046, .042])):
            nv(ong2(P, r, m=8, n=12), 'thu', k); q = P[-1]; nv(tien('mong', [(0, 0), (.049, 0), (.052, .006), (.046, .046), (.040, .052), (0, .052)], n=20, min_=0, v=(q[0], q[1] - .006, 0)), 'ke', k); nv(han([cau((q[0] + .036 * sin(i * 2.1), q[1] + .036 * cos(i * 2.1), .064 - .006 * (i % 2)), (.020, .020, .026), n=8) for i in range(3)] + [cau((q[0], q[1], .072), (.045, .045, .022), n=10)], 'long', vo=.008, muot=4), 'toc', k, tam=220)
    # cổ và đầu liền một khối; mõm sáng màu hơn
    nv(han([ong2([(0, .005, .400), (0, -.075, .540), (0, -.130, .690)], [.100, .090, .082], m=14, n=20), cau((0, -.165, .755), (.106, .116, .106)), cau((0, -.268, .706), (.074, .096, .068), (22, 0, 0)), cau((0, -.322, .688), (.067, .052, .058)), *doi((.050, -.190, .722), (.060, .076, .070))], 'dau', vo=.0092, muot=6), 'thu', 'dau', son=('hong', lambda p: -.262 - p[:, 1] - (p[:, 2] - .70) * .42), tam=2300)
    nv(doi((.027, -.366, .706), (.0095, .0075, .012), (0, 0, 24), n=8), 'ke', 'dau'); nv(mieng([(-.046, -.332, .660), (-.022, -.362, .648), (.022, -.362, .648), (.046, -.332, .660)], .0042), 'moi', 'dau')
    mat_nv(nv, (.086, -.212, .786), (.0245, .0165, .0365), 47)
    for e in (-1, 1):
        M = dat_((e * .052, -.122, .880), (-10, e * 16, e * -14)); o = cau((0, 0, 0), (.030, .019, .066), n=10, nhon=.62); o.data.transform(M); nv(o, 'thu', 'tai', son=('hong', khung(M, lambda q: np.where(q[:, 1] < -.002, 1 - np.hypot(q[:, 0] / .017, (q[:, 2] + .004) / .044), -1) * .02)))
    nv(han([cau((0, -.222, .862), (.040, .052, .032), (30, 0, 0)), cau((-.012, -.175, .888), (.044, .050, .040))] + [cau((.010 * (-1) ** i, y, z), (.040, .054, .050), (a, 0, 0)) for i, (y, z, a) in enumerate(((-.115, .888, 0), (-.058, .862, -30), (-.012, .806, -50), (.020, .738, -62), (.044, .664, -66), (.066, .590, -66), (.090, .520, -60)))], 'bom', vo=.0095, muot=4), 'toc', 'dau', tam=1100)
    nv(ong2([(0, .262, .430), (0, .318, .446), (0, .372, .392), (0, .392, .300), (0, .372, .205), (0, .392, .165)], [.026, .043, .056, .054, .036, .008], m=16, n=12), 'toc', 'duoi', theo=('duoi2', lambda p: ss(.42, .30, p[:, 2])))
    # thảm lưng, yên da, cương
    tham = lambda u, v: ((.1405 + .010 * np.abs(u) ** 3) * np.sin(u * 1.93), -.030 + v * .205, .356 + (.1385 + .006 * np.abs(u) ** 3) * np.cos(u * 1.93))
    nv(vo('tham', tham, (-1, 1), (0, 1), n=24, m=9, day=.010, min_=0), 'dai', 'than', son=('ao', lambda p: np.maximum(np.abs(p[:, 1] - .0725) - .084, .326 - p[:, 2])))
    nv(han([cau((0, .072, .506), (.070, .088, .024)), cau((0, .000, .528), (.034, .022, .030)), cau((0, .140, .532), (.064, .022, .034))], 'yen', vo=.0085, muot=5), 'giay', 'than', tam=520)
    nv(vong((.083, .079), .0085, (0, -.248, .712), (72, 0, 0)), 'dai', 'dau'); nv(vong((.112, .113), .0085, (0, -.142, .775), (52, 0, 0)), 'dai', 'dau')
    nv([ong2([(e * .083, -.244, .722), (e * .106, -.196, .738), (e * .112, -.150, .770)], [.0075] * 3, m=8, n=8) for e in (-1, 1)], 'dai', 'dau'); nv(doi((.084, -.246, .720), (.010, .014, .014), n=8), 'vang', 'dau')
    nv(vong((.122, .132), .014, (0, -.040, .430), (52, 0, 0), n=30), 'dai', 'than'); nv(cau((0, -.158, .372), (.027, .014, .027), n=9), 'vang', 'than')
    for o in {id(q[0]): q[0] for q in nv.khoi if q[2] in ('dau', 'mat', 'tai')}.values(): bep(o, (1.17, 1.17, 1.17), (0, -.040, .500)); o.data.transform(Matrix.Translation((0, .022, -.030)))   # đầu to cho ra dáng đồ chơi
    k_ = lambda v: tuple(np.array((0, -.040, .500)) + (np.array(v) - (0, -.040, .500)) * 1.17 + (0, .022, -.030)); nv.xuong.update(mat=('dau', k_((0, -.21, .782))), tai=('dau', k_((0, -.115, .845))))
    return nv

# ---------------------------------------------------------------- Tượng: voi chiến, đội mũ nhọn có khía như quân Tượng
def voi():
    nv = NhanVat('b', dict(goc=(None, (0, 0, 0)), than=('goc', (0, .10, .30)), dau=('than', (0, .0, .50)), mat=('dau', (0, -.18, .612)), taiT=('dau', (-.122, -.030, .625)), taiP=('dau', (.122, -.030, .625)), voi1=('dau', (0, -.195, .545)), voi2=('voi1', (0, -.288, .400)), voi3=('voi2', (0, -.300, .285)), chanTT=('than', (-.100, -.045, .26)), chanTP=('than', (.100, -.045, .26)), chanST=('than', (-.104, .222, .26)), chanSP=('than', (.104, .222, .26)), duoi=('than', (0, .345, .40))))
    nv(han([cau((0, .125, .338), (.184, .206, .168)), cau((0, -.010, .368), (.150, .128, .150)), cau((0, .210, .335), (.168, .136, .158))], 'than', vo=.0125, muot=9), 'voi', 'than', tam=1500)
    for e, a, b in ((-1, 'chanTT', 'chanST'), (1, 'chanTP', 'chanSP')):
        for k, x, y in ((a, e * .100, -.045), (b, e * .104, .222)):
            nv(tien('chan', [(.0, .0), (.066, .0), (.072, .008), (.069, .030), (.062, .075), (.064, .17), (.072, .28), (.050, .33), (.0, .34)], n=24, min_=1, v=(x, y, 0)), 'voi', k, tam=420); nv([cau((x + .058 * sin(g), y - .061 * cos(g), .019), (.0145, .010, .0145), (0, 0, math.degrees(g)), n=5) for g in (-.62, 0, .62)], 'trang', k)
    nv(han([cau((0, -.065, .585), (.158, .142, .146)), *doi((.060, -.070, .672), (.074, .084, .062)), *doi((.076, -.130, .540), (.068, .070, .074)), cau((0, -.180, .560), (.078, .060, .088))], 'dau', vo=.0105, muot=7), 'voi', 'dau', son=gan_ma(((.122, -.150, .530), (.032, .05, .024))), tam=1900)
    g1 = lambda p: ss(.470, .340, p[:, 2]); nv(ong2([(0, -.150, .585), (0, -.228, .535), (0, -.282, .440), (0, -.293, .335), (0, -.318, .252), (0, -.366, .228), (0, -.404, .268), (0, -.404, .318)], [.070, .066, .055, .046, .040, .036, .034, .036], m=46, n=16, bop=lambda t_: 1 + .030 * np.sin(t_ * 2 * pi * 13) * ss(.12, .25, t_)), 'voi', 'voi1', theo=('voi2', g1, 'voi3', lambda p: ss(-.298, -.345, p[:, 1]) * (p[:, 2] < .34)), son=('hong', lambda p: np.where(p[:, 1] < -.36, p[:, 2] - .335, -.1)), tam=1500)
    nv([ong2([(e * .066, -.168, .492), (e * .083, -.226, .440), (e * .086, -.288, .432), (e * .078, -.330, .462)], [.021, .0185, .0135, .004], m=9, n=8) for e in (-1, 1)], 'trang', 'dau')
    for e, k in ((-1, 'taiT'), (1, 'taiP')):
        o = cau((0, 0, 0), (.118, .019, .148), n=20); nan(o, lambda p: np.stack([p[:, 0] * (1 - .16 * np.clip(-p[:, 2] / .148, 0, 1)), p[:, 1] - 3.0 * (p[:, 0] - .0) ** 2 + .010 * np.sin(p[:, 2] * 34), p[:, 2]], 1)); o.data.transform(Matrix.Translation((.098, 0, -.012))); M = dat_((e * .116, -.020, .632), (0, 0, 0)) @ Matrix.Diagonal((e, 1, 1, 1)) @ dat_((0, 0, 0), (6, 14, 24)); o.data.transform(M)
        if e < 0: o.data.flip_normals()
        nv(o, 'voi', k, son=('hong', khung(M, lambda q: np.where(q[:, 1] + 3.0 * (q[:, 0] - .098) ** 2 - .010 * np.sin((q[:, 2] + .012) * 34) < -.002, 1 - np.hypot((q[:, 0] - .100) / .090, (q[:, 2] + .012) / .118), -1) * .09)), tam=720)
    mat_nv(nv, (.086, -.178, .616), (.0245, .0165, .0365), 26)
    # mũ nhọn có khía, chỏm tròn
    M = dat_((0, -.030, .712), (-12, 0, 0)) @ Matrix.Diagonal((1, 1, .92, 1)); mu_ = tien('mu', [tuple(q) for q in muot([(.092, .0), (.098, .010), (.096, .030), (.092, .060), (.074, .108), (.040, .152), (.012, .174), (.0, .177)], 13)], n=30, min_=0); mu_.data.transform(M); nv(mu_, 'thep', 'dau', son=('dai', khung(M, lambda q: np.where(q[:, 1] < 0, .0125 - np.abs(q[:, 0] * .86 + (q[:, 2] - .118) * .50), -1))))
    for h, m in ((tien('vien', [(.088, -.006), (.102, -.004), (.107, .010), (.102, .024), (.090, .026)], n=40, min_=0), 'vang'), (cau((0, 0, .190), .021, n=9), 'vang')): h.data.transform(M); nv(h, m, 'dau')
    # thảm lưng và bành gỗ
    tham = lambda u, v: ((.196 + .012 * np.abs(u) ** 3) * np.sin(u * 1.82) * (1 - .10 * (2 * v - 1) ** 2), -.010 + v * .285, .340 + (.184 + .004 * np.abs(u) ** 3) * np.cos(u * 1.82) * (1 - .06 * (2 * v - 1) ** 2))
    nv(vo('tham', tham, (-1, 1), (0, 1), n=26, m=10, day=.011, min_=0), 'dai', 'than', son=('ao', lambda p: np.maximum(np.abs(p[:, 1] - .1325) - .122, .312 - p[:, 2])))
    nv(hop((0, .135, .536), (.205, .205, .030), .010), 'go', 'than'); nv([hop((x, .135 + y, .600), (.020, .020, .140), .006) for x in (-.092, .092) for y in (-.092, .092)], 'giay', 'than'); nv([cau((x, .135 + y, .676), .0135, n=8) for x in (-.092, .092) for y in (-.092, .092)], 'vang', 'than')
    nv([hop((0, .135 + y, .592), (.166, .014, .078), .005) for y in (-.092, .092)] + [hop((x, .135, .592), (.014, .166, .078), .005) for x in (-.092, .092)], 'go', 'than', son=('giay', lambda p: .004 - np.abs((p[:, 2] - .592) % .026 - .013))); nv([hop((0, .135 + y, .636), (.176, .020, .016), .005) for y in (-.092, .092)] + [hop((x, .135, .636), (.020, .176, .016), .005) for x in (-.092, .092)], 'giay', 'than'); nv(cau((0, .135, .556), (.080, .080, .030), n=8), 'ao', 'than')
    nv(ong2([(0, .322, .415), (0, .368, .385), (0, .380, .300)], [.020, .013, .010], m=10, n=8), 'voi', 'duoi'); nv(cau((0, .381, .272), (.017, .017, .032), n=8), 'ke', 'duoi')
    return nv

# ---------------------------------------------------------------- Hậu
def hau():
    nv = NhanVat('q', dict(goc=(None, (0, 0, 0)), vay=('goc', (0, 0, .46)), than=('goc', (0, 0, .46)), dau=('than', (0, .005, .735)), mat=('dau', (0, -.115, .868)), tayT=('than', (-.095, 0, .655)), tayP=('than', (.095, 0, .655)), khuyuT=('tayT', (-.190, -.018, .560))))
    # váy trong nhiều nếp, váy ngoài mở tà trước, viền vàng
    P = [(.262, .0), (.272, .010), (.266, .040), (.238, .14), (.196, .26), (.140, .38), (.092, .460), (.078, .495), (.060, .50)]
    nv(vay(P, .055, 11, m=26, n=88), 'ao', 'vay', tam=2600); nv(ong('gau', [(r * 1.012 * sin(a) * (1 + .055 * cos(a * 11 + .6 * sin(a * 2))), -r * 1.012 * cos(a) * (1 + .055 * cos(a * 11 + .6 * sin(a * 2))), .020) for r in (.270,) for a in np.linspace(0, 2 * pi, 88, endpoint=False)], .0085, n=6, kin=True), 'vang', 'vay', tam=1000)
    Q = muot([(.096, .474), (.150, .390), (.212, .270), (.256, .155), (.276, .078)], 40); rng_ = lambda v: np.interp(v, np.linspace(0, 1, 40), Q[:, 0]); caoz = lambda v: np.interp(v, np.linspace(0, 1, 40), Q[:, 1]); mo = lambda v: .10 + .62 * v ** .8
    ngoai = lambda u, v: (lambda a, k: (rng_(v) * k * np.sin(a), -rng_(v) * k * np.cos(a), caoz(v) + .012 * np.cos(a * 7) * v ** 2))(mo(v) + (2 * pi - 2 * mo(v)) * u, 1 + .040 * v ** 1.3 * np.cos((mo(v) + (2 * pi - 2 * mo(v)) * u) * 9))
    nv(vo('ngoai', ngoai, (0, 1), (0, 1), n=96, m=18, day=.011, min_=0), 'dai', 'vay', tam=2400)
    C = [ngoai(np.array([0.]), np.array([v])) for v in np.linspace(.02, 1, 9)] + [ngoai(np.array([u]), np.array([1.])) for u in np.linspace(.012, .988, 82)] + [ngoai(np.array([1.]), np.array([v])) for v in np.linspace(1, .02, 9)]; nv(ong('vien ngoai', [tuple(float(x[0]) for x in c) for c in C], .0072, n=6), 'trang', 'vay', tam=1100)
    # thân áo, cổ, vai
    nv(bep(tien('than', [(.0, .455), (.086, .455), (.080, .480), (.080, .515), (.094, .575), (.104, .625), (.098, .665), (.072, .690), (.040, .702), (.0, .704)], n=40, min_=1), (1, .84, 1)), 'dai', 'than', son=('ao', lambda p: np.where(p[:, 1] < 0, .030 + (p[:, 2] - .47) * .10 - np.abs(p[:, 0]), -.05)), tam=900); nv(bep(tien('eo', [(.078, .472), (.0905, .472), (.0935, .481), (.0905, .490), (.078, .490)], n=36, min_=0), (1, .88, 1)), 'vang', 'than')
    nv(ong2([(0, .004, .680), (0, .004, .775)], [.036, .034], m=5, n=14), 'da', 'than'); nv([cau((.066 * sin(a), .004 - .062 * cos(a), .703 - .012 * cos(a)), .0098, n=7) for a in np.linspace(-2.2, 2.2, 13)], 'trang', 'than')
    for e, k in ((-1, 'tayT'), (1, 'tayP')): nv(cau((e * .118, .002, .655), (.054, .052, .050), n=10), 'ao', k); nv(vong(.0300, .0075, n=18, k=6), 'vang', k); nv.khoi[-1][0].data.transform(dat_((e * .148, -.006, .614), (0, e * -38, 0)))
    nv(ong2([(-.142, -.004, .628), (-.180, -.012, .572), (-.192, -.020, .560)], [.026, .024, .023], m=8, n=12), 'da', 'tayT'); nv(ong2([(-.190, -.018, .560), (-.206, -.062, .584), (-.212, -.108, .618)], [.0235, .021, .020], m=8, n=12), 'da', 'khuyuT'); nv(cau((-.213, -.126, .630), (.026, .026, .027), n=9), 'da', 'khuyuT')
    nv(ong2([(.142, -.004, .628), (.186, -.018, .560), (.168, -.078, .512), (.118, -.120, .510)], [.026, .0235, .021, .020], m=16, n=12), 'da', 'tayP'); nv(cau((.100, -.126, .512), (.027, .022, .023), n=9), 'da', 'tayP')
    # quyền trượng đầu ngọc
    nv(ong2([(-.213, -.130, .470), (-.213, -.130, .800)], [.0085, .0085], m=4, n=10), 'vang', 'khuyuT'); nv([ong2([(-.213 + .012 * sin(a), -.130 + .012 * cos(a), .795), (-.213 + .042 * sin(a), -.130 + .042 * cos(a), .835), (-.213 + .030 * sin(a), -.130 + .030 * cos(a), .880)], [.007, .0065, .003], m=8, n=6) for a in np.arange(4) * pi / 2 + .4], 'vang', 'khuyuT'); nv(cau((-.213, -.130, .842), (.0275, .0275, .032), n=9), 'dai', 'khuyuT')
    # đầu, tóc búi, lọn hai bên
    nv(han([cau((0, 0, .872), (.134, .126, .128)), cau((0, -.046, .834), (.098, .082, .076)), cau((0, -.128, .842), (.011, .010, .010))], 'dau', vo=.0078, muot=5), 'da', 'dau', son=gan_ma(((.080, -.096, .824), (.024, .05, .017))), tam=1500)
    nv(han([mu((0, .012, .880), (.143, .140, .136), .006, -1.75, .016), cau((0, .062, .850), (.128, .092, .120)), cau((0, .104, .950), (.070, .066, .062)), *[ong2([(e * .118, -.050, .925), (e * .142, -.040, .860), (e * .148, -.022, .785), (e * .136, -.030, .722)], [.020, .029, .028, .010], m=14, n=10) for e in (-1, 1)], *[ong2([(e * .004, -.108, .972), (e * .060, -.112, .955), (e * .112, -.068, .912)], [.024, .031, .024], m=12, n=10) for e in (-1, 1)]], 'toc', vo=.0088, muot=5), 'toc', 'dau', tam=2300)
    mat_nv(nv, (.050, -.113, .872), (.0215, .0145, .0320), 21); nv([ong2([(e * .058, -.124, .898), (e * .074, -.112, .892), (e * .086, -.100, .896)], [.0025, .0042, .0018], m=8, n=6) for e in (-1, 1)], 'den', 'mat'); nv([ong2([(e * .034, -.124, .922), (e * .056, -.121, .929), (e * .078, -.106, .922)], [.0028, .0042, .0022], m=8, n=6) for e in (-1, 1)], 'toc', 'dau')
    nv([cau((e * .0075, -.1255, .8045), (.0098, .0050, .0052), (0, e * 16, 0), n=8) for e in (-1, 1)] + [cau((0, -.1245, .7985), (.0100, .0050, .0045), n=8)], 'moi', 'dau')
    # vương miện tám cánh, quả cầu trên đỉnh như quân Hậu
    M = dat_((0, .000, .962), (-7, 0, 0)); dinh_ = lambda a: np.abs(np.cos(a * 4)) ** 1.4; mien = lambda u, v: ((.100 + .024 * v) * np.sin(u), -(.100 + .024 * v) * np.cos(u), v * (.050 + .046 * dinh_(u)))
    for h, m in ((vo('mien', mien, (0, 2 * pi), (0, 1), n=81, m=4, day=.008, min_=0), 'vang'), (vong(.104, .0095, (0, 0, .003), n=32), 'vang'), (cau((0, 0, .016), (.094, .094, .070), n=11), 'dai'), (cau((0, 0, .098), .0235, n=9), 'vang')): h.data.transform(M); nv(h, m, 'dau', tam=1300 if m == 'vang' else None)
    q = [cau((.126 * sin(a), -.126 * cos(a), .103), .0125, n=8) for a in np.arange(8) * pi / 4]; [o.data.transform(M) for o in q]; nv(q, 'trang', 'dau')
    return nv

# ---------------------------------------------------------------- Vua
def vua():
    nv = NhanVat('k', dict(goc=(None, (0, 0, 0)), than=('goc', (0, 0, .10)), choang=('than', (0, .05, .62)), dau=('than', (0, .005, .690)), mat=('dau', (0, -.120, .868)), rau=('dau', (0, -.095, .800)), tayT=('than', (-.140, 0, .610)), tayP=('than', (.140, 0, .610)), khuyuT=('tayT', (-.232, -.030, .505)), chanT=('goc', (-.075, -.03, .12)), chanP=('goc', (.075, -.03, .12))))
    for e, k in ((-1, 'chanT'), (1, 'chanP')): nv(cau((e * .078, -.150, .034), (.050, .078, .036), n=9), 'giay', k)
    # áo dài phủ đất, vạt trước màu phe, viền lông trắng, đai vàng
    P = [(.226, .030), (.240, .036), (.244, .060), (.238, .18), (.228, .32), (.208, .45), (.176, .55), (.128, .625), (.070, .655), (.0005, .660)]; rz = lambda z: float(np.interp(z, [q[1] for q in P], [q[0] for q in P]))
    nv(vay(P, .018, 9, m=28, n=72, sy=.94), 'ao', 'than', son=('dai', lambda p: np.where(p[:, 1] < 0, np.minimum(.062 + (.62 - p[:, 2]) * .06 - np.abs(p[:, 0]), p[:, 2] - .036), -.05)), tam=2400)
    nv(bui([(x, -y * .94, .048) for x, y, _ in [(.246 * sin(a), .246 * cos(a), 0) for a in np.linspace(0, 2 * pi, 40)]], .026), 'trang', 'than', tam=1500)
    nv(bep(tien('dai', [(.205, .330), (.2345, .330), (.2385, .340), (.2355, .378), (.2300, .386), (.205, .386)], n=48, min_=0), (1, .95, 1)), 'giay', 'than'); nv(hop((0, -.2235, .358), (.082, .020, .068), .010), 'vang', 'than'); nv(hop((0, -.2345, .358), (.042, .010, .034), .004), 'dai', 'than')
    # áo choàng, viền và cổ lông có đốm
    ro = lambda z: rz(z) + .020 + .030 * max(0, 1 - z / .62) ** 1.2; chg = lambda u, v: (lambda z, a: ((np.interp(z, zz, rr) * (1 + .022 * v * np.cos(a * 10))) * np.sin(a), -(np.interp(z, zz, rr) * (1 + .022 * v * np.cos(a * 10))) * np.cos(a), z))(.625 - v * .590, 1.02 + .20 * (1 - v) + (2 * pi - 2 * (1.02 + .20 * (1 - v))) * u); zz = np.linspace(.03, .63, 30); rr = [ro(z) for z in zz]
    nv(vo('choang', chg, (0, 1), (0, 1), n=64, m=20, day=.013, min_=0), 'dai', 'choang', tam=2000)
    f1 = lambda u, v: tuple(float(x[0]) for x in chg(np.array([u]), np.array([v]))); nv(bui([f1(0, v) for v in np.linspace(.03, 1, 12)] + [f1(u, 1) for u in np.linspace(.03, .97, 30)] + [f1(1, v) for v in np.linspace(1, .03, 12)], .0225, hat=3), 'trang', 'choang', tam=1900)
    rg = np.random.default_rng(5); dom = [(a, b) for a, b in zip(np.linspace(-pi, pi, 13)[:-1] + rg.uniform(-.1, .1, 12), rg.uniform(-.9, .9, 12))]; co = bui(quanh(.128, .652, sy=.92, n=30), .050, xop=.08, hat=2)
    nv(co, 'trang', 'than', son=('ke', lambda p: max_([.0105 - np.linalg.norm(p - np.array([.128 * sin(a) + .050 * cos(b) * sin(a), -(.128 + .050 * cos(b)) * cos(a) * .92, .652 + .050 * sin(b)]), axis=1) for a, b in dom])), tam=2000)
    # tay: tay trái chống hông, tay phải cầm quyền trượng
    nv(ong2([(-.125, .0, .598), (-.198, -.008, .560), (-.232, -.030, .505)], [.056, .056, .052], m=10, n=16), 'ao', 'tayT'); nv(ong2([(-.232, -.030, .505), (-.234, -.082, .482), (-.222, -.128, .478)], [.052, .050, .050], m=8, n=16), 'ao', 'khuyuT'); nv(vong(.044, .018, (-.220, -.138, .478), (90, 0, -12), n=18), 'trang', 'khuyuT'); nv(cau((-.217, -.172, .478), (.036, .036, .036), n=9), 'da', 'khuyuT')
    nv(ong2([(.125, .0, .598), (.202, -.008, .555), (.238, -.040, .480), (.205, -.118, .432), (.160, -.165, .432)], [.056, .056, .052, .050, .048], m=14, n=14), 'ao', 'tayP'); nv(vong(.042, .018, (.158, -.168, .432), (90, 0, 46), n=18), 'trang', 'tayP'); nv(cau((.128, -.196, .430), (.036, .032, .033), n=9), 'da', 'tayP')
    nv(ong2([(-.217, -.178, .300), (-.217, -.178, .720)], [.0115, .0115], m=4, n=12), 'vang', 'khuyuT'); nv(cau((-.217, -.178, .752), (.040, .040, .040), n=10), 'dai', 'khuyuT'); nv(vong(.0405, .0058, (-.217, -.178, .752), n=20, k=6), 'vang', 'khuyuT'); nv(cau((-.217, -.178, .800), .0155, n=10), 'vang', 'khuyuT'); nv(cau((-.217, -.178, .300), .0165, n=10), 'vang', 'khuyuT')
    # đầu, râu xồm, ria, mày
    nv(han([cau((0, 0, .852), (.150, .140, .136)), cau((0, -.148, .842), (.030, .027, .027)), *doi((.146, .004, .846), (.022, .028, .034))], 'dau', vo=.0085, muot=5), 'da', 'dau', son=gan_ma(((.088, -.112, .815), (.030, .05, .020))), tam=1500)
    nv(han([cau((0, -.080, .768), (.128, .078, .062)), cau((0, -.112, .700), (.102, .060, .078)), cau((0, -.128, .630), (.066, .046, .064)), cau((0, -.140, .575), (.030, .026, .040)), *doi((.112, -.040, .820), (.040, .060, .062)), *doi((.060, -.128, .668), (.040, .036, .060), (0, 16, 0)), cau((0, .055, .830), (.140, .098, .110))], 'rau', vo=.0092, muot=5), 'rau', 'rau', tam=1700)
    nv(han([x for e in (-1, 1) for x in (cau((e * .032, -.164, .806), (.038, .024, .020), (0, e * 14, e * -8)), cau((e * .078, -.148, .802), (.034, .020, .014), (0, e * -20, e * 26)), cau((e * .104, -.130, .816), (.016, .012, .010), (0, e * -40, e * 30)))], 'ria', vo=.0066, muot=3), 'rau', 'dau', tam=620); nv(doi((.060, -.128, .915), (.036, .018, .0145), (0, -10, -22), n=10), 'rau', 'dau')
    mat_nv(nv, (.054, -.127, .868), (.0220, .0150, .0320), 20); nv(cau((0, -.148, .775), (.022, .014, .009), n=10), 'moi', 'dau')
    # vương miện vòm bốn nhánh, chữ thập trên đỉnh như quân Vua
    M = dat_((0, .002, .945), (-6, 0, 0)); dinh_ = lambda a: np.abs(np.cos(a * 3)) ** 2.2; mien = lambda u, v: ((.128 + .020 * v) * np.sin(u), -(.128 + .020 * v) * np.cos(u), v * (.052 + .038 * dinh_(u)))
    for h, m in ((vo('mien', mien, (0, 2 * pi), (0, 1), n=73, m=4, day=.010, min_=0), 'vang'), (cau((0, 0, .055), (.118, .118, .098), n=12), 'dai'), (cau((0, 0, .172), .0265, n=9), 'vang'), (hop((0, 0, .238), (.030, .026, .118), .007), 'vang'), (hop((0, 0, .250), (.096, .025, .030), .007), 'vang')): h.data.transform(M); nv(h, m, 'dau', tam=1200 if m == 'vang' else None)
    q = [ong2([(.146 * sin(a), -.146 * cos(a), .084), (.138 * sin(a), -.138 * cos(a), .138), (.070 * sin(a), -.070 * cos(a), .176), (.010 * sin(a), -.010 * cos(a), .166)], [.0125, .0125, .0115, .010], m=14, n=8) for a in np.arange(6) * pi / 3 + pi / 6 * 0]; [o.data.transform(M) for o in q]; nv(q, 'vang', 'dau')
    vl_ = bui(quanh(.133, .002, n=30), .0235, xop=.08, hat=7); vl_.data.transform(M); nv(vl_, 'trang', 'dau', tam=900); q = [cau((.149 * sin(a), -.149 * cos(a), .034), (.0135, .0135, .016), n=8) for a in np.arange(6) * pi / 3 + pi / 6]; [o.data.transform(M) for o in q]; nv(q, 'dai', 'dau')
    return nv

NV = dict(p=tot, r=xe, n=ma, b=voi, q=hau, k=vua)

# ---------------------------------------------------------------- vẽ thử
BANG = {   # bảng màu xem thử; bảng thật nằm ở www/nhanvat/chat.js
    'w': dict(da='#f0c19c', ao='#eef1f3', dai='#3d86cf', thep='#c9d3da', vang='#e8b23c', go='#a8744c', toc='#a5673f', rau='#c9b8a6', thu='#f1f1ee', voi='#c3ccd4', hong='#f2b8ac', den='#0d0c10', trang='#ffffff', ma='#ee8f85', giay='#7a4b34', da_='#e3e7e8', gach='#c3cbd0', ke='#5a6670', moi='#8e3a35'),
    'b': dict(da='#e0a97f', ao='#3a3d49', dai='#c93a3f', thep='#59606c', vang='#d99a2e', go='#7a5038', toc='#2a2226', rau='#3a3130', thu='#6b4a3a', voi='#5a616e', hong='#d99a86', den='#0d0c10', trang='#ffffff', ma='#d9705f', giay='#4a2f28', da_='#5c6370', gach='#474d59', ke='#23252d', moi='#6e2723')}
KIM = dict(thep=(.85, .30), vang=(.9, .28), den=(0, .06), trang=(0, .35), da=(0, .5), ma=(0, .5))
def xem(ds, ra, goc=(50, 10), phe='wb', px=420, mau=24, quay=0):
    """Bày các nhân vật thành hàng, mỗi góc nhìn một dải."""
    K = {}
    for t in ds:
        nv = NV[t](); K[t] = (nv, [lay_khoi(k) for k in nv.khoi])
    moi(); s = bpy.context.scene; x = 0; n = len(ds) * len(phe); hang = []
    for c in phe:
        for t in ds:
            for V, N, T, m, son in K[t][1]:
                me = bpy.data.meshes.new('x'); me.from_pydata(V.tolist(), [], T.tolist()); o = them(bpy.data.objects.new('x', me)); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.normals_split_custom_set_from_vertices(N.tolist())
                C = np.tile(hex_(BANG[c][m]), (len(V), 1))
                if son: q = np.clip(son[1](V) / (.10 if son[0] == 'ma' else .004) + .5, 0, 1)[:, None]; C = C * (1 - q) + hex_(BANG[c][son[0]]) * q
                to(o, lambda p, C=C: C); k = KIM.get(m, (0, .42)); mac(o, vl('v', nham=k[1], kim=k[0], coat=.35 if m not in ('thep', 'vang') else 0)); o.location.x = x; o.rotation_euler.z = R(quay)
            x += .95
    r = s.render; from PIL import Image; dai = []
    san = them(bpy.data.objects.new('san', bpy.data.meshes.new('san'))); san.data.from_pydata([(-3, -3, 0), (x + 3, -3, 0), (x + 3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)]); mac(san, vl('san', '#8fae9c', nham=.6))
    for i, g in enumerate(goc):
        for o in [o for o in bpy.data.objects if o.type in ('CAMERA', 'LIGHT')]: bpy.data.objects.remove(o)
        cx = (x - .95) / 2; tam = Vector((cx, 0, .5)); a = R(g); kc = 9; vt = tam + Vector((0, -cos(a) * kc, sin(a) * kc)); c = bpy.data.cameras.new('m'); c.type = 'ORTHO'; c.ortho_scale = n * .95; co = them(bpy.data.objects.new('m', c)); co.location = vt; co.rotation_euler = (tam - vt).to_track_quat('-Z', 'Y').to_euler(); s.camera = co
        L = bpy.data.lights.new('nang', 'SUN'); L.energy = 3.2; L.angle = .12; L.color = hex_('#fff6ec'); lo = them(bpy.data.objects.new('nang', L)); lo.rotation_euler = (R(42), R(-28), 0)
        L = bpy.data.lights.new('phu', 'SUN'); L.energy = .9; L.angle = .9; lo = them(bpy.data.objects.new('phu', L)); lo.rotation_euler = (R(58), 0, R(34))
        if i == 0: w = bpy.data.worlds.new('t'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
        r.film_transparent = False; r.resolution_x = px * n; r.resolution_y = int(px * 1.62); r.resolution_percentage = 100; s.cycles.samples = mau; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.max_bounces = 4; r.image_settings.file_format = 'PNG'; r.filepath = os.path.abspath(ra + f'.{i}.png'); bpy.ops.render.render(write_still=True); dai.append(Image.open(r.filepath).convert('RGB'))
    S = Image.new('RGB', (dai[0].width, sum(d.height for d in dai))); y = 0
    for d in dai: S.paste(d, (0, y)); y += d.height
    S.save(ra)

# ---------------------------------------------------------------- lấy lưới: rút gọn, pháp tuyến lấy từ lưới gốc nên vẫn mịn
def lay_khoi(k):
    o, mau, xuong, son, theo, tam = k; me = o.data; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.to_mesh(me); b.free(); me.calc_loop_triangles(); dac = len(me.loop_triangles)   # hồ sơ tiện vẽ từ trên xuống thì mặt bị lộn trong ra ngoài
    if tam and dac > tam:
        kd = KDTree(len(me.vertices)); [kd.insert(v.co, i) for i, v in enumerate(me.vertices)]; kd.balance(); goc = [v.normal.copy() for v in me.vertices]
        m = o.modifiers.new('G', 'DECIMATE'); m.ratio = tam / dac; m.use_collapse_triangulate = True; ap(o); me = o.data; me.calc_loop_triangles(); N = np.array([goc[kd.find(v.co)[1]] for v in me.vertices], np.float32)
    else:
        s = o.modifiers.new('E', 'EDGE_SPLIT'); s.split_angle = R(40); ap(o); me = o.data; me.calc_loop_triangles(); N = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
    T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', T); return dinh(o).copy(), N, T.reshape(-1, 3), mau, son

TAM_SON = .16   # tầm lưu của khoảng cách tới mép sơn; má hồng tính theo tỉ lệ elip nên nhân lại cho cùng tầm
def xuat():
    """Gộp mỗi nhân vật thành một lưới. Mỗi đỉnh 16 byte: tọa độ và bóng khuất (4 x int16), pháp tuyến (3 x int8), màu, màu thứ hai, khoảng cách tới mép sơn (int8), hai xương (4 bit mỗi xương), phần của xương thứ hai."""
    rg = np.random.default_rng(3); H = rg.normal(size=(64, 3)); H /= np.linalg.norm(H, axis=1)[:, None]; goi, muc, bo = b'', {}, {}
    for ten, dung in NV.items():
        nv = dung(); X = list(nv.xuong); assert len(X) <= 16; L = [lay_khoi(k) + (k[2], k[4]) for k in nv.khoi]; A, T, n0 = [], [], 0
        for V, N, F, mau, son, x, theo in L:
            n = len(V); xa = np.full(n, X.index(x)); xb = xa.copy(); w = np.zeros(n); kc = np.full(n, -1.); mb = MAU.index(son[0]) if son else MAU.index(mau)
            if son: kc = np.clip(son[1](V) * (TAM_SON if son[0] == 'ma' else 1) / TAM_SON, -1, 1)
            if theo:
                w = np.clip(theo[1](V), 0, 1); xb[:] = X.index(theo[0])
                if len(theo) > 2: q = np.clip(theo[3](V), 0, 1); k = q > 0; xa[k] = X.index(theo[0]); xb[k] = X.index(theo[2]); w = np.where(k, q, w)
            A.append(np.c_[V, N, np.full(n, MAU.index(mau)), np.full(n, mb), kc, xa, xb, w]); T.append(F + n0); n0 += n
        A, T = np.concatenate(A), np.concatenate(T); assert n0 < 65536, ten; cay = BVHTree.FromPolygons(A[:, :3].tolist(), T.tolist()); ao = np.ones(n0)
        for j in range(n0):   # bóng khuất: phần nửa cầu phía trên bị che trong tầm 0,3 ô, kể cả mặt bàn
            n = A[j, 3:6]; o = Vector(A[j, :3] + n * .003); che = 0
            for v in np.where((H @ n)[:, None] < 0, -H, H):
                t_ = cay.ray_cast(o, Vector(v), .30)[3]; s_ = o.z / -v[2] if v[2] < -.02 else 9
                q = min(t_ if t_ is not None else 9, s_); che += max(0, 1 - q / .30) ** .7 if q < .30 else 0
            ao[j] = 1 - che / len(H)
        # đỉnh chìm trong khối khác thì đen kịt và kéo vệt ra ngoài: lấy bóng của các đỉnh lộ thiên kề bên, rồi vuốt đều
        E_ = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E_ = np.concatenate([E_, E_[:, ::-1]]); lo = ao > .16
        for vong_ in range(14):
            tong, dem = np.zeros(n0), np.zeros(n0); k = lo[E_[:, 1]]; np.add.at(tong, E_[k, 0], ao[E_[k, 1]]); np.add.at(dem, E_[k, 0], 1); co_ = dem > 0
            if vong_ < 12: them_ = ~lo & co_; ao[them_] = tong[them_] / dem[them_]; lo |= them_
            else: ao[co_] = .5 * ao[co_] + .5 * tong[co_] / dem[co_]
        P = np.c_[A[:, 0], A[:, 2], -A[:, 1]]; N = np.c_[A[:, 3], A[:, 5], -A[:, 4]]; b8 = lambda a: np.round(a).astype(np.uint8)
        muc[ten] = dict(o=len(goi), v=n0, i=T.size, h=round(float(P[:, 1].max()), 3)); bo[ten] = [[x, X.index(c) if c else -1, *(round(float(q), 4) for q in (g[0], g[2], -g[1]))] for x, (c, g) in nv.xuong.items()]
        goi += np.round(np.c_[P / 1.6, ao] * 32767).astype('<i2').tobytes() + np.round(np.clip(N, -1, 1) * 127).astype(np.int8).tobytes()   # tọa độ + bóng, rồi pháp tuyến
        goi += np.c_[b8(A[:, 6]), b8(A[:, 7]), np.round(A[:, 8] * 127).astype(np.int8).view(np.uint8), b8(A[:, 9]) << 4 | b8(A[:, 10]), b8(A[:, 11] * 255)].tobytes(); goi += T.astype('<u2').tobytes(); goi += b'\0' * (-len(goi) % 4)
        print(ten, 'đỉnh', n0, 'tam giác', len(T), 'cao', muc[ten]['h'], 'rộng %.2f sâu %.2f' % (np.ptp(P[:, 0]), np.ptp(P[:, 2])), 'bóng %.2f..%.2f' % (ao.min(), ao.max()), flush=True)
    json.dump(base64.b64encode(goi).decode(), open(os.path.join(GOC, 'www', 'assets', 'nhanvat.json'), 'w')); os.makedirs(os.path.join(GOC, 'www', 'nhanvat'), exist_ok=True); g = lambda x: json.dumps(x, separators=(',', ':'))
    open(os.path.join(GOC, 'www', 'nhanvat', 'khoi.js'), 'w', encoding='utf-8').write('// Do mo-hinh/nhanvat.py ghi ra, đừng sửa tay. KHOI: mục lục khối hình trong assets/nhanvat.json (o: vị trí byte, v: số đỉnh, i: số chỉ số, h: chiều cao).\n// XUONG: [tên, số thứ tự xương cha, tọa độ khớp]. MAU: tên các ô trong bảng màu.\n' + f'export const KHOI = {g(muc)};\nexport const XUONG = {g(bo)};\nexport const MAU = {g(MAU)};\nexport const TAM_SON = {TAM_SON};\n'); print('dữ liệu', len(goi), 'byte')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['xem']: xem([x for x in a[1:] if x in NV] or list(NV), os.environ.get('RA', os.path.join(DAY, 'xem.png')), quay=float(os.environ.get('QUAY', 0)), phe=os.environ.get('PHE', 'wb'), px=int(os.environ.get('PX', 420)))
    else: xuat()
