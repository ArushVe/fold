from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, mimetypes, os, re, subprocess, tempfile, uuid, webbrowser, sys
os.chdir(Path(__file__).resolve().parent)
os.umask(0o077)
folder=Path("Wardrobe")
folder.mkdir(exist_ok=True)
state=folder/"catalog.json"
host="127.0.0.1:8791"
origin="http://"+host
class App(BaseHTTPRequestHandler):
    def reply(self,data,kind='application/json',status=200):
        self.send_response(status)
        self.send_header("Content-Type",kind)
        self.send_header("Cache-Control","no-store")
        self.send_header("Cross-Origin-Resource-Policy","same-origin")
        self.send_header("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'")
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.headers.get("Host")!=host:return self.send_error(403)
        if self.path=="/state":return self.reply(state.read_bytes() if state.exists() else b"{}")
        path=self.path[1:] or "index.html"
        if path not in ("index.html","style.css","app.js","display.js","wada.js","colors.js","profile.js") and not re.fullmatch("Wardrobe/[a-f0-9]{32}[.]png",path):return self.send_error(404)
        if not Path(path).is_file():return self.send_error(404)
        self.reply(Path(path).read_bytes(),mimetypes.guess_type(path)[0])
    def do_POST(self):
        if self.headers.get("Host")!=host or self.headers.get("Origin")!=origin:return self.send_error(403)
        length=int(self.headers.get("Content-Length",0))
        if not 0<length<=40000000:return self.send_error(413)
        body=self.rfile.read(length)
        if self.path=="/state":
            data=json.loads(body)
            if not isinstance(data.get('items'),list):return self.send_error(400)
            with tempfile.NamedTemporaryFile(dir=folder,delete=False) as f:f.write(body)
            os.replace(f.name,state)
            return self.reply(b'{}')
        if self.path not in ('/cut','/original','/portrait'):return self.send_error(404)
        output=folder/(uuid.uuid4().hex+'.png')
        with tempfile.NamedTemporaryFile() as f:
            f.write(body)
            f.flush()
            try:
                info=json.loads(subprocess.check_output(["./processor",f.name,str(output),self.path[1:]],timeout=90))
            except (subprocess.SubprocessError,OSError,ValueError):
                return self.send_error(422)
        if self.path!='/portrait':info['src']=str(output)
        self.reply(json.dumps(info).encode())
try:
    server=ThreadingHTTPServer(('127.0.0.1',8791),App)
except OSError:
    if '--open' in sys.argv:webbrowser.open(origin)
    raise
if '--open' in sys.argv:webbrowser.open(origin)
server.serve_forever()
