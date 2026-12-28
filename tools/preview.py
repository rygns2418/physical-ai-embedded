from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
port=int(os.environ.get("BOOK_PORT","8754"))
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ('/','/index.html'):
            self.send_error(404); return
        body=(Path(__file__).resolve().parents[1]/"index.html").read_bytes()
        self.send_response(200)
        self.send_header("Content-Type","text/html;charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
print(f"http://127.0.0.1:{port}",flush=True)
ThreadingHTTPServer(('127.0.0.1',port),Handler).serve_forever()
