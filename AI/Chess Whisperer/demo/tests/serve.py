# Serves the demo at http://127.0.0.1:4197 for the checks. `python -m http.server` fails in the background without a terminal.
import functools, http.server, pathlib


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


demo = pathlib.Path(__file__).resolve().parent.parent
http.server.ThreadingHTTPServer(("127.0.0.1", 4197), functools.partial(Quiet, directory=str(demo))).serve_forever()
