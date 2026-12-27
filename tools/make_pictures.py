"""Take the pictures used in the menus (maps, riders, boats) from the game itself.
Usage: npm run build && python3 tools/make_pictures.py [maps|riders|boats]
Needs: pip install playwright pillow, and Google Chrome. Run it again after changing a landmark, rider or boat."""
import functools, http.server, io, pathlib, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "src/img"
want = sys.argv[1:] or ["maps", "riders", "boats"]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / "dist")))
threading.Thread(target=server.serve_forever, daemon=True).start()
# where your boat stands for each map picture: x, z, angle
VIEWS = {"kaunlaran": (0, -20, 0), "sipac": (0, -112, 0), "sanjose": (0, 34, -.35), "tanza": (-148, -59.5, -1.75), "sanroque": (0, -140, 0)}

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", args=["--use-angle=metal"])

    def open_map(name, w, h):
        page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=2)
        page.goto(f"http://127.0.0.1:{server.server_port}/?map={name}")
        page.wait_for_function("window.bangka && !bangka.todo.size", timeout=60000)
        page.add_style_tag(content="body>*:not(#c){display:none!important}")
        page.evaluate("bangka.hold(true);bangka.begin();for(let i=0;i<200;i++)bangka.step(1/60)")
        return page

    def shoot(page, name, w, h):
        image = Image.open(io.BytesIO(page.screenshot())).convert("RGB").resize((w, h), Image.LANCZOS)
        image.save(out / f"{name}.webp", quality=80, method=6)
        print(name, (out / f"{name}.webp").stat().st_size)

    if "maps" in want:
        for name, (x, z, a) in VIEWS.items():
            page = open_map(name, 640, 400)
            page.evaluate("a=>{bangka.put(...a,1,1);for(let i=0;i<4;i++)bangka.step(1/60);bangka.put(...a,1,1);for(let i=0;i<30;i++)bangka.draw(.03)}", [x, z, a])
            shoot(page, "map-" + name, 640, 400)
            page.close()
    for kind, key, ids, view, w, h in (("riders", "rider", "RIDERS", [.42, 1.62, 1.75, 1.5, .98], 240, 240), ("boats", "hull", "HULLS", [.95, 2.2, 8.4, .35, 0], 330, 220)):
        if kind not in want:
            continue
        page = open_map("kaunlaran", w, h)
        for i in page.evaluate(f"bangka.{ids}.map(v=>v.id)"):
            page.evaluate("""([k,i,v])=>{const B=bangka;B.setRide({hull:'klasiko',rider:'nestor',[k]:i});B.SET.kind='trial';B.begin();
              B.put(0,6,0,1,1);B.step(1/60);B.put(0,6,0,1,1);B.look(v);B.draw(.016);B.draw(.016)}""", [key, i, view])
            shoot(page, f"{key}-{i}", w, h)
        page.close()
    browser.close()
