# A local server for the Vee export (localhost only, stdlib only).
#   GET  /<path>             a file of the old build, read only (D:\code\MeProjects\Counterstance); nothing there is ever written
#   GET  /vee-boot.html     the old build's index.html with tools/web/export.js added after its boot
#   GET  /__vee/<file>       a file from tools/web/
#   POST /__vee/save?name=x  the body written to vee/x (this proof's folder only); name=done ends the server
#   python -I tools/serve.py [port]
import sys, os, http.server, urllib.parse, threading

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OLD = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'Counterstance'))
WEB = os.path.join(HERE, 'tools', 'web')
OUT = os.path.join(HERE, 'vee')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css',
         '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
         '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json'}

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, code, body, ctype='text/plain'):
        self.send_response(code); self.send_header('Content-Type', ctype); self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        u = urllib.parse.urlparse(self.path); p = urllib.parse.unquote(u.path)
        if p == '/vee-boot.html':
            html = open(os.path.join(OLD, 'index.html'), encoding='utf-8').read()
            inj = '<script type="module" src="/__vee/export.js"></script>\n</body>'
            return self.send(200, html.replace('</body>', inj, 1).encode('utf-8'), 'text/html; charset=utf-8')
        base, rel = (WEB, p[len('/__vee/'):]) if p.startswith('/__vee/') else (OLD, p.lstrip('/'))
        f = os.path.normpath(os.path.join(base, rel or 'index.html'))
        if not f.startswith(base) or not os.path.isfile(f): return self.send(404, b'not found')
        self.send(200, open(f, 'rb').read(), TYPES.get(os.path.splitext(f)[1].lower(), 'application/octet-stream'))
    def do_POST(self):
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        if u.path != '/__vee/save': return self.send(404, b'')
        name = os.path.basename(q.get('name', ['x'])[0]); n = int(self.headers.get('Content-Length', 0)); body = self.rfile.read(n)
        if name == 'done':
            print('done:', body.decode('utf-8', 'replace')[:4000], flush=True); self.send(200, b'ok')
            threading.Thread(target=self.server.shutdown).start(); return
        os.makedirs(OUT, exist_ok=True); open(os.path.join(OUT, name), 'wb').write(body)
        print('saved', name, len(body), 'bytes', flush=True); self.send(200, b'ok')

http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
