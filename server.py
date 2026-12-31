from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import hashlib, threading, json, mimetypes, os, re, subprocess, tempfile, uuid, webbrowser, sys
os.chdir(Path(__file__).resolve().parent)
os.umask(0o077)
folder=Path("Wardrobe")
folder.mkdir(exist_ok=True)
state=folder/"catalog.json"
host="127.0.0.1:8791"
origin="http://"+host
lock=threading.Lock()
def catalog():
    data=state.read_bytes() if state.exists() else b"{}"
    return data, '"'+hashlib.sha256(data).hexdigest()+'"'

class App(BaseHTTPRequestHandler):
    remote=False
    def authorized(self):
        h=self.headers
        if not self.remote:
            return h.get("Host")==host and (self.command=="GET" or h.get("Origin")==origin)
        try:
            config=json.loads(Path(".env.fold").read_text())
            dns=config["dns"]
            login=config["login"]
        except (OSError,ValueError,KeyError,TypeError):
            return False
        return (bool(login) and h.get_all("Tailscale-User-Login")==[login]
                and h.get("Host") in (dns,"127.0.0.1:8792")
                and (self.command=="GET" or h.get("Origin")=="https://"+dns))

    def reply(self,data,kind='application/json',status=200,etag=None):
        self.send_response(status)
        if etag:self.send_header("ETag",etag)
        self.send_header("Content-Type",kind)
        self.send_header("Cache-Control","no-store")
        self.send_header("Cross-Origin-Resource-Policy","same-origin")
        self.send_header("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'")
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if not self.authorized():return self.send_error(403)
        if self.path=="/state":
            data,version=catalog()
            return self.reply(data,etag=version)
        path=self.path[1:] or "index.html"
        if path in ("apple-touch-icon.png","apple-touch-icon-precomposed.png"):path="fold-180.png"
        if path not in ("fold-180.png","fold-192.png","fold-512.png","fold.webmanifest","index.html","style.css","app.js","display.js","wada.js","colors.js","profile.js","studio.js","studio-0.png","studio-1.png","studio-2.png","studio-3.png") and not re.fullmatch("Wardrobe/[a-f0-9]{32}[.]png",path):return self.send_error(404)
        if not Path(path).is_file():return self.send_error(404)
        self.reply(Path(path).read_bytes(),mimetypes.guess_type(path)[0])
    def do_POST(self):
        if not self.authorized():return self.send_error(403)
        length=int(self.headers.get("Content-Length",0))
        if not 0<length<=40000000:return self.send_error(413)
        body=self.rfile.read(length)
        if self.path=="/state":
            try:data=json.loads(body)
            except ValueError:return self.send_error(400)
            if not isinstance(data,dict) or not isinstance(data.get('items'),list):return self.send_error(400)
            with lock:
                if self.headers.get("If-Match")!=catalog()[1]:
                    return self.send_error(412)
                with tempfile.NamedTemporaryFile(dir=folder,delete=False) as f:f.write(body)
                os.replace(f.name,state)
                version=catalog()[1]
            return self.reply(b'{}',etag=version)
        if self.path not in ('/cut','/original','/portrait'):return self.send_error(404)
        output=folder/(uuid.uuid4().hex+'.png')
        with tempfile.NamedTemporaryFile() as f:
            f.write(body)
            f.flush()
            try:
                info=json.loads(subprocess.check_output(["./processor",f.name,str(output),self.path[1:]],timeout=90))
            except (subprocess.SubprocessError,OSError,ValueError):
                return self.send_error(422)
        if self.path!='/portrait':
            info['src']=str(output)
            if Path('.env.vision/models/styles.npy').is_file():
                try:
                    info['styles']=json.loads(subprocess.check_output(
                        ['.env.vision/bin/python','fashion.py',str(output)],timeout=20))
                except (OSError,ValueError,subprocess.SubprocessError):
                    print('Style model unavailable. Using local Vision labels.',file=sys.stderr)
        self.reply(json.dumps(info).encode())
class PrivateApp(App):
    remote=True

def run():
    try:
        server=ThreadingHTTPServer(('127.0.0.1',8791),App)
    except OSError:
        if '--open' in sys.argv:webbrowser.open(origin)
        raise
    private=ThreadingHTTPServer(('127.0.0.1',8792),PrivateApp)
    threading.Thread(target=private.serve_forever,daemon=True).start()
    if '--open' in sys.argv:webbrowser.open(origin)
    server.serve_forever()

if __name__=="__main__":run()
