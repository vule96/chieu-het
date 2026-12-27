# Phần dùng chung của các script kiểm thử: máy chủ tĩnh cho cả thư mục dự án và cờ chạy Chromium không cần card đồ họa.
import os, re, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UI = os.path.join(GOC, 'www', 'assets', 'ui')
ANH = os.path.join(GOC, 'kiem-thu', 'anh'); os.makedirs(ANH, exist_ok=True)   # ảnh chụp để xem lại, không đưa vào git
def nhu_app():
    """index.html và CSP y như app đóng gói. Tauri tự gắn nonce cho thẻ <style>, mà có nonce thì trình duyệt bỏ qua 'unsafe-inline': mọi style="..." mất tác dụng."""
    an_toan = json.load(open(os.path.join(GOC, 'src-tauri', 'tauri.conf.json'), encoding='utf-8'))['app']['security']; h = open(os.path.join(GOC, 'www', 'index.html'), encoding='utf-8').read()
    csp = an_toan['csp'].replace("script-src 'self'", "script-src 'self' 'unsafe-eval'")   # wait_for_function của playwright cần eval
    if 'style-src' not in an_toan.get('dangerousDisableAssetCspModification', []): h = h.replace('<style>', '<style nonce="thu">'); csp = re.sub("style-src[^;]*", lambda m: m[0] + " 'nonce-thu'", csp)
    return h.encode(), csp
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2'}
    def do_GET(s):
        if s.path.split('?')[0] != '/www/index.html': return super().do_GET()
        h, csp = nhu_app(); s.send_response(200)
        for k, v in (('Content-Type', 'text/html; charset=utf-8'), ('Content-Security-Policy', csp), ('Content-Length', len(h))): s.send_header(k, str(v))
        s.end_headers(); s.wfile.write(h)
def serve(port):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=GOC))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s
# Vòng vẽ dừng, kiểm thử tự bấm từng bước; settle(): cho mọi chuyển động chạy tới cuối
# __NET=2: vẽ đúng 1:1 như màn Retina, bỏ phần vẽ dư cho màn thường, vì máy không có card đồ họa vẽ dư thì chậm gấp ba
TINH = "globalThis.__STILL=1;globalThis.__NET??=2;globalThis.settle=()=>{let n=0;while((stage.tick(.03)|stage.busy)&&n++<300);stage.step(0)}"
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
