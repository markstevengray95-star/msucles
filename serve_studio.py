"""Serve the Blender-enabled studio locally. No packages required."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import os
import threading
import webbrowser

root = Path(__file__).resolve().parent
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
url = f"http://127.0.0.1:{server.server_port}/index.html"
view = os.environ.get("ANATOMY_START_VIEW")
if view in {"lungs", "digestive", "nervous", "kidneys", "joints"}:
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
