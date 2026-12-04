"""Local-only brain viewer server. Uses Blender's bundled Python; no install needed."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import functools
import webbrowser
import threading
import sys

ROOT = Path(__file__).resolve().parent.parent
PAGE = "OPEN-UNIFIED.html" if "--unified" in sys.argv else "OPEN-BRAIN.html"
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

handler = functools.partial(Handler, directory=str(ROOT))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
    url = f"http://127.0.0.1:{server.server_port}/brain-explorer/{PAGE}"
    print("Brain Explorer:", url, flush=True)
    print("Keep this window open while using the explorer. Press Ctrl+C to close.", flush=True)
    threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
