import json
import os
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path
import server

class PhoneTest(unittest.TestCase):
    def setUp(self):
        original=os.getcwd()
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.addCleanup(os.chdir,original)
        os.chdir(folder.name)
        server.folder.mkdir()
        self.http=server.ThreadingHTTPServer(("127.0.0.1",0),server.PrivateApp)
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)
        threading.Thread(target=self.http.serve_forever,daemon=True).start()
        self.dns="fold.example.ts.net"
        self.login="test@example.com"
        self.headers={"Host":self.dns,"Origin":"https://"+self.dns,"Tailscale-User-Login":self.login}

    def request(self,method="GET",**overrides):
        conn=HTTPConnection(*self.http.server_address,timeout=4)
        try:
            conn.request(method,"/state",b'{"items":[]}',{**self.headers,**overrides})
            r=conn.getresponse()
            r.read()
            return r.status,r.getheader("ETag")
        finally:conn.close()

    def test_private(self):
        self.assertEqual(self.request()[0],403)
        Path(".env.fold").write_text(json.dumps({"dns":self.dns,"login":self.login}))
        self.assertEqual(self.request(**{"Tailscale-User-Login":"someone@example.com"})[0],403)
        self.assertEqual(self.request(Host="other.example.ts.net")[0],403)
        self.assertEqual(self.request("POST",Origin="https://other.example.ts.net")[0],403)
        status,version=self.request()
        self.assertEqual(status,200)
        headers={"If-Match":version}
        self.assertEqual(self.request("POST",**headers)[0],200)
        self.assertEqual(self.request("POST",**headers)[0],412)

if __name__=="__main__":unittest.main()
