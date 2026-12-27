# Đóng kết quả vào game: khối quân, mảnh vỡ, đá -> www/assets/*.json và www/js/assets.js; mặt bàn -> www/assets/board.webp
import os,json,base64,subprocess,tempfile,numpy as np,cv2
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__));W=os.path.join(D,'..','www');r=lambda f,m='r':open(os.path.join(D,f),m).read();j=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
def ghi(f,b):
    p=os.path.join(W,*f.split('/'));cu=open(p,'rb').read() if os.path.exists(p) else b'';open(p,'wb').write(b);print(f,len(b),'không đổi' if cu==b else 'ĐÃ ĐỔI');return len(b)
co=[ghi('assets/%s.json'%n,json.dumps(base64.b64encode(r(n+'.bin','rb')).decode()).encode()) for n in('pieces','chunks','rocks')]
P={k:{**v,'h':round(v['h'],3)} for k,v in json.loads(r('pieces.json')).items()}
ghi('js/assets.js',("// Mục lục các khối hình trong assets/*.json (base64) (v = số đỉnh, i = số chỉ số, o = vị trí byte) và biểu tượng 2D.\n"
 "export const PIECES = "+j(P)+";\nexport const CHUNKS = "+j(json.loads(r('chunks.json')))+";\nexport const ROCKS = "+j(json.loads(r('rocks.json')))+";\n"
 "// Nét vẽ lấy từ chính bóng của mô hình 3D: d = đường viền, l = nét khắc bên trong. Khung 100 x 100.\nexport const ICONS = "+j(json.loads(r('icons.json')))+";\n").encode())
with tempfile.TemporaryDirectory() as t:   # R, G, B của mặt bàn là ba lớp mặt nạ, màu thật do shader trong stage.js tô theo từng cảnh
    x=os.path.join(t,'ban');ok=[1 for o in(['-march=native','-fopenmp'],['-fopenmp'],[]) if not os.path.exists(x) and subprocess.run(['cc','-O3','-ffast-math',*o,os.path.join(D,'ban.c'),'-o',x,'-lm'],capture_output=True).returncode==0];assert ok,'Cần trình biên dịch C. Trên Mac: xcode-select --install';a=np.frombuffer(subprocess.run([x],check=True,capture_output=True).stdout,np.uint8).reshape(2560,2560,4)
p=os.path.join(D,'ban.webp');Image.fromarray(cv2.resize(a[...,:3],(2048,2048),interpolation=cv2.INTER_AREA)).save(p,quality=80,method=4);co.append(ghi('assets/board.webp',open(p,'rb').read()));os.remove(p)
print('Nếu có file đã đổi cỡ: sửa mảng size trong www/js/stage.js thành',co)
