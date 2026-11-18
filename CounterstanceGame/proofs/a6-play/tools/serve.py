"""Proof A6: serve the test page on this PC only, and tell the browser never to keep a copy, so a reload always shows the
page as it is on disk (a plain `python -m http.server` let the browser play an old main.js after a change).

  python tools/serve.py [port]          then open http://localhost:8791/
"""
import functools
import http.server
import os
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAY, SHOTS = os.path.join(HERE, "play"), os.path.join(HERE, "out", "shots")
REVIEW = os.path.join(HERE, "out", "review")


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass

    def do_POST(self):                                   # /shot/<name>: the page hands over a picture of itself, kept in out/shots
        name = "".join(c for c in self.path.rsplit("/", 1)[-1] if c.isalnum() or c in "-_")
        kind = self.path.split("/")[1] if self.path.count("/") == 2 else ""
        if kind not in ("shot", "data") or not name:     # /data/<name>: a recording of her body through a stretch of play, kept in out/review
            return self.send_error(404)
        data = self.rfile.read(min(int(self.headers.get("Content-Length", 0)), 64 << 20))
        where, ext = (SHOTS, ".jpg") if kind == "shot" else (REVIEW, ".json")
        os.makedirs(where, exist_ok=True)
        open(os.path.join(where, name + ext), "wb").write(data)
        self.send_response(204)
        self.end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=PLAY)).serve_forever()
