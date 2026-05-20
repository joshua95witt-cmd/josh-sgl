#!/usr/bin/env python3
"""
Portfolio local server — serves static files + saves brush PNGs.
Run: python3 server.py
Open: http://localhost:8080
"""
import http.server, json, base64, os, re
from datetime import datetime

PORT     = 8080
ROOT     = os.path.dirname(os.path.abspath(__file__))
SAVE_DIR = os.path.join(ROOT, 'brush_pngs')
os.makedirs(SAVE_DIR, exist_ok=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def do_OPTIONS(self):
        self._cors(200)

    def do_POST(self):
        if self.path != '/save-brush':
            self.send_response(404); self.end_headers(); return
        length = int(self.headers.get('Content-Length', 0))
        body   = json.loads(self.rfile.read(length))
        data   = body.get('data', '')
        b64    = re.sub(r'^data:image/png;base64,', '', data)
        ts     = datetime.now().strftime('%Y-%m-%d-%H%M%S')
        path   = os.path.join(SAVE_DIR, f'brush_{ts}.png')
        with open(path, 'wb') as f:
            f.write(base64.b64decode(b64))
        print(f'  saved → brush_pngs/brush_{ts}.png')
        self._cors(200)
        self.wfile.write(json.dumps({'ok': True, 'file': f'brush_{ts}.png'}).encode())

    def _cors(self, code):
        self.send_response(code)
        self.send_header('Access-Control-Allow-Origin',  '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Content-Type', 'application/json')
        self.end_headers()

    def log_message(self, fmt, *args):
        print(f'[{datetime.now().strftime("%H:%M:%S")}] {fmt % args}')


print(f'Portfolio → http://localhost:{PORT}')
print(f'Brush PNGs → {SAVE_DIR}')
http.server.HTTPServer(('', PORT), Handler).serve_forever()
