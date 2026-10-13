# Dev-only static server that never lets the browser cache the game's scripts.
# (python -m http.server works too, but a stale js/*.js mixed with a fresh one
# fails in confusing ways.)  It also takes the harness's frame captures:
# POST /shot?name=x with a data URL body writes dev/shots/x.png (see dev/harness.js __shot).
# Usage: python dev/serve.py [port] [root]   (root defaults to the repo). http://localhost:<port>/lab opens the Lab.
import http.server, sys, os, base64

ROOT = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'dev', 'shots')
os.makedirs(SHOTS, exist_ok=True)

LAB_TAG = '<script type="module" src="/dev/lab/lab.js"></script>'

class NoCache(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # /lab: the game with the Lab panel on it (dev/lab/): sounds, particles, cloth, motion, music. Dev only.
        if self.path.split('?')[0] in ('/lab', '/lab/'):
            with open(os.path.join(ROOT, 'index.html'), 'rb') as f: html = f.read().decode('utf8')
            body = html.replace('</body>', LAB_TAG + '\n</body>', 1).encode('utf8')
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        return super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_POST(self):
        n = int(self.headers.get('Content-Length', 0))
        if self.path.split('?')[0] == '/defaults':
            # js/defaults.js is written by dev/serve.mjs only: the game keeps the setting in the browser instead (js/input.js DefaultsSync)
            self.rfile.read(n); self.send_response(404); self.end_headers(); return
        body = self.rfile.read(n).decode()
        name = self.path.split('name=')[-1] or 'shot'
        data = body.split(',', 1)[1] if ',' in body else body
        with open(os.path.join(SHOTS, os.path.basename(name) + '.png'), 'wb') as f:
            f.write(base64.b64decode(data))
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self, *a): pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(ROOT)
http.server.ThreadingHTTPServer(('127.0.0.1', port), NoCache).serve_forever()
