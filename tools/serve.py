"""Starts the game on this computer and on your home Wi-Fi. Only the game folder is shared. Close the window to stop."""
import http.server, socket, sys, os, functools, webbrowser
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2'}
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
    def send_head(self):
        if any(p.startswith('.') for p in self.path.split('?')[0].split('/')): self.send_error(404); return None
        return super().send_head()
    def list_directory(self, path): self.send_error(404); return None
def lan():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(('192.168.0.1', 9)); return s.getsockname()[0]
    except OSError: return None
    finally: s.close()
class Server(http.server.ThreadingHTTPServer): request_queue_size = 128; daemon_threads = True
if __name__ == '__main__':
    srv = Server(('0.0.0.0', port), functools.partial(H, directory=root)); ip = lan()
    print(f'\n  On this computer:  http://localhost:{port}/'); print(f'  On your phone:     http://{ip}:{port}/   (same Wi-Fi)\n' if ip else '  No Wi-Fi address found.\n'); print('  If Windows asks, allow access on Private networks.\n  Leave this window open while you play. Close it to stop.', flush=True)
    if '--quiet' not in sys.argv: webbrowser.open(f'http://localhost:{port}/')
    srv.serve_forever()
