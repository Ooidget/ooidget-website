# One themed control rendered alone and saved as a PNG - for comparing with a screenshot of the platform's own control.
# Serves the website folder itself (a plain static server: no live reload, so headless Chrome finishes) and drives
# headless Chrome on demo/themes-one.html. Run from the website folder:
#   python tools/themes-shot.py out.png "style=fluent&mode=light&c=ctl_button&w=120&h=44&scale=2&state={\"label\":\"Save\"}"
#   (several: python tools/themes-shot.py --batch jobs.json   - jobs.json: [{"out": "...", "query": "..."}])
import http.server, json, os, socketserver, subprocess, sys, threading, urllib.parse

CHROME = os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
ROOT = os.path.abspath(".")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


def serve():
    s = socketserver.TCPServer(("127.0.0.1", 0), Quiet)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def shot(port, out, query, size="900,600"):
    q = urllib.parse.quote(query, safe="=&")
    url = f"http://127.0.0.1:{port}/demo/themes-one.html?{q}"
    subprocess.run(
        [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={size}",
            "--virtual-time-budget=5000",
            f"--screenshot={os.path.abspath(out)}",
            url,
        ],
        check=True,
        timeout=90,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    # (cropped to what was drawn: the page's colour is the window's, so the control and a margin stay)
    from PIL import Image, ImageChops

    im = Image.open(out).convert("RGB")
    bg = Image.new("RGB", im.size, im.getpixel((2, 2)))
    box = ImageChops.difference(im, bg).getbbox()
    if box:
        im.crop((max(0, box[0] - 8), max(0, box[1] - 8), min(im.width, box[2] + 8), min(im.height, box[3] + 8))).save(
            out
        )


if __name__ == "__main__":
    srv = serve()
    port = srv.server_address[1]
    if sys.argv[1] == "--batch":
        for j in json.load(open(sys.argv[2], encoding="utf-8")):
            shot(port, j["out"], j["query"], j.get("size", "900,600"))
            print(j["out"])
    else:
        shot(port, sys.argv[1], sys.argv[2])
        print(sys.argv[1])
    srv.shutdown()
