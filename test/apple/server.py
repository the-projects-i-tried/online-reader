from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, sys, shutil, tempfile, threading
lock=threading.Lock()
here=Path(__file__).resolve().parent
dst=Path(tempfile.mkdtemp())/'dist'
shutil.copytree(here.parent.parent/'dist',dst)
p=dst/'index.html'
p.write_text(p.read_text().replace('<script type="module"', '<script src="probe.js"></script><script type="module"'))
shutil.copy(here/'probe.js',dst)
p=dst/'audio.js'
s=p.read_text()
for key in ['node','output']:
    original=key+'.connect(audio.destination);'
    assert original in s
    s=s.replace(original,original+'window.readerMeter('+key+');')
p.write_text(s)
class Check(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(dst),**kwargs)
    def log_message(self,*args):
        pass
    def do_POST(self):
        if self.path!='/events':return self.send_error(404)
        data=json.loads(self.rfile.read(min(4096,int(self.headers['Content-length']))))
        with lock:
            print(json.dumps(data),flush=True)
        self.send_response(204);self.end_headers()
ThreadingHTTPServer(('127.0.0.1',8072),Check).serve_forever()
