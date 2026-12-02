"""Serve the Blender-enabled studio locally. No packages required."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import os
import threading
import webbrowser
import json
import secrets
import sys

root = Path(__file__).resolve().parent
# Blender --python does not always add the script directory to sys.path.
sys.path.insert(0, str(root))
from blender_automation import BuildQueue, MAX_BYTES
builds = BuildQueue(root)
token = secrets.token_urlsafe(32)

class StudioHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def local_host(self):
        return self.headers.get("Host") == "127.0.0.1:" + str(self.server.server_port)

    def respond(self, code, value):
        body = json.dumps(value).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/__blender/gallery":
            if not self.local_host():
                return self.respond(403, {"error": "Local studio only."})
            return self.respond(200, builds.gallery())
        if self.path == "/__blender/assets":
            if not self.local_host():
                return self.respond(403, {"error": "Local studio only."})
            return self.respond(200, builds.latest_assets())
        if self.path == "/__blender/status":
            if not self.local_host():
                return self.respond(403, {"error": "Local studio only."})
            return self.respond(200, {**builds.snapshot(), "token": token})
        return super().do_GET()

    def do_POST(self):
        if self.path != "/__blender/build":
            return self.respond(404, {"error": "Unknown endpoint."})
        origin = "http://127.0.0.1:" + str(self.server.server_port)
        if not self.local_host() or self.headers.get("Origin") != origin or not secrets.compare_digest(self.headers.get("X-Studio-Token", ""), token):
            return self.respond(403, {"error": "Local studio only."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > MAX_BYTES:
                return self.respond(413, {"error": "Atlas exceeds build size limit."})
            if self.headers.get_content_type() != "application/json":
                return self.respond(415, {"error": "Expected JSON."})
            value = json.loads(self.rfile.read(length))
            if not isinstance(value, dict) or not isinstance(value.get("kind"), str):
                raise ValueError("Invalid request.")
            key = builds.submit(value["kind"], value.get("atlas"))
            return self.respond(202, {"id": key})
        except (ValueError, TypeError, OSError) as exc:
            return self.respond(400, {"error": str(exc)})

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(StudioHandler, directory=str(root)))
url = f"http://127.0.0.1:{server.server_port}/index.html"
view = os.environ.get("ANATOMY_START_VIEW")
if view == "blender":
    url = f"http://127.0.0.1:{server.server_port}/blender-builds.html"
elif view == "learning":
    url = f"http://127.0.0.1:{server.server_port}/learning-lab.html"
elif view == "compare":
    url = f"http://127.0.0.1:{server.server_port}/comparative-anatomy.html"
elif view in {"lungs", "digestive", "nervous", "kidneys", "joints", "fish", "snake", "dissection"}:
    url += "?view=" + view
print("Avian Anatomy Studio:", url, flush=True)
print("If no browser opens, copy the address above into Chrome or Edge.", flush=True)
print("Keep this window open while using the app. Press Ctrl+C to stop.", flush=True)

def launch_browser():
    try:
        if os.name == "nt":
            os.startfile(url)
        elif not webbrowser.open(url):
            print("Open the URL above manually.", flush=True)
    except Exception as error:
        print("Browser could not open automatically:", error, flush=True)

threading.Thread(target=launch_browser, daemon=True).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
