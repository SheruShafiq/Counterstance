# Dev-only static server that never lets the browser cache the game's scripts.
# (python -m http.server works too, but a stale js/*.js mixed with a fresh one
# fails in confusing ways.)  Usage: python3 dev/serve.py [port]
import http.server, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
http.server.ThreadingHTTPServer(('', port), NoCache).serve_forever()
