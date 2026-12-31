"""Enable private Tailscale Serve for the signed-in owner of this Mac."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from urllib.request import urlopen

os.chdir(Path(__file__).resolve().parent)
cli = "/Applications/Tailscale.app/Contents/MacOS/Tailscale"
target = "http://127.0.0.1:8792"
config = Path(".env.fold")

def query(*args):
    return json.loads(subprocess.check_output([cli, *args, "--json"], timeout=30))

def main():
    if not Path(cli).is_file():
        sys.exit("Install the standalone Tailscale app first.")
    status = query("status")
    if status.get("BackendState") != "Running":
        subprocess.run(["open", "-a", "Tailscale"])
        sys.exit("Connect Tailscale on this Mac, then open Connect iPhone.command again.")
    node = status["Self"]
    dns = node["DNSName"].rstrip(".")
    login = status["User"][str(node["UserID"])]["LoginName"]
    if not login or not re.fullmatch(r"[a-z0-9-]+[.][a-z0-9.-]+[.]ts[.]net", dns):
        sys.exit("Cannot confirm your Tailscale account and private DNS name.")
    existing = query("serve", "status") or {}
    if any((existing.get("AllowFunnel") or {}).values()):
        sys.exit("Public Funnel is configured. Review Tailscale settings before enabling Fold.")
    web = existing.get("Web", {}).get(dns+":443", {}).get("Handlers", {})
    if "443" in existing.get("TCP", {}) and web.get("/", {}).get("Proxy","").rstrip("/") != target:
        sys.exit("HTTPS port 443 is already in use. No changes made.")
    if config.exists() and json.loads(config.read_text())["login"] != login:
        sys.exit("Fold is already paired to another account.")
    try:
        with urlopen("http://127.0.0.1:8791/state",timeout=3) as response:
            if not response.headers.get("ETag"):sys.exit("Restart the updated Fold server first.")
    except OSError:
        subprocess.run(["open","Open Closet.command"],check=True)
        for _ in range(30):
            time.sleep(1)
            try:
                with urlopen("http://127.0.0.1:8791/state",timeout=2) as response:
                    if response.headers.get("ETag"):break
            except OSError:pass
        else:sys.exit("Start Fold before trying again.")
    with tempfile.NamedTemporaryFile(mode="w",dir=".",delete=False) as f:
        json.dump({"dns":dns,"login":login},f)
    os.replace(f.name,config)
    print("If Tailscale asks, enable private Serve and HTTPS. The HTTPS hostname appears in certificate transparency logs.",flush=True)
    subprocess.run([cli,"serve","--bg",target],check=True)
    print("On your iPhone, connect to the same Tailscale account and open https://"+dns+"/ in Safari.")

if __name__=="__main__":main()
