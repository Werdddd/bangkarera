"""Build the game, then race every map with a computer driver. Usage: python3 tests/simulate.py [races per map] [map id]
Run npm install first."""
import functools, http.server, json, os, pathlib, subprocess, sys, threading
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
subprocess.run(["npm", "run", "build", "--silent", "--", "--logLevel", "warn"], cwd=root, check=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# modules do not load from file://, so serve the build on a free port
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / "dist")))
threading.Thread(target=server.serve_forever, daemon=True).start()
page_url = f"http://127.0.0.1:{server.server_port}/"
races = int(sys.argv[1]) if len(sys.argv) > 1 else 1
errors, bad = [], 0

RACE = """() => {
  const B = bangka; B.begin();
  for (let i = 0; i < 60 * 220 && B.s.mode !== 'done'; i++) {
    const a = B.pilot(B.s.b);
    B.input.l = a.steer > .12 ? 1 : 0; B.input.r = a.steer < -.12 ? 1 : 0;
    if (B.s.b.item && i % 90 === 0) B.useItem(B.s.b);
    B.step(1 / 60);
  }
  return { mode: B.s.mode, time: +B.s.time.toFixed(1), place: document.getElementById('total').textContent };
}"""

# people on the roofs who have nothing right under their feet
FLOATING = """() => {
  const B = bangka; let town = null;
  B.scene.traverse(o => { if (o.isMesh && o.castShadow && o.geometry.attributes.aM && (!town || o.geometry.attributes.position.count > town.geometry.attributes.position.count)) town = o; });
  const p = town.geometry.attributes.position.array, side = (i, j, x, z) => (p[j] - p[i]) * (z - p[i + 2]) - (p[j + 2] - p[i + 2]) * (x - p[i]);
  return B.crowd.filter(c => {
    const { x, z } = c.position, y = c.userData.y;
    for (let i = 0; i < p.length; i += 9) {
      const a = side(i, i + 3, x, z), b = side(i + 3, i + 6, x, z), d = side(i + 6, i, x, z), s = a + b + d;
      if (Math.abs(s) < 1e-9 || !((a >= 0 && b >= 0 && d >= 0) || (a <= 0 && b <= 0 && d <= 0))) continue;
      if (Math.abs((b * p[i + 1] + d * p[i + 4] + a * p[i + 7]) / s - y) < .08) return false;
    }
    return true;
  }).length;
}"""

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 760})
    page.on("pageerror", lambda e: errors.append(str(e)))
    for m in json.loads((root / "src/maps.json").read_text()):
        if len(sys.argv) > 2 and m["id"] != sys.argv[2]:
            continue
        page.goto(page_url + "?map=" + m["id"], wait_until="domcontentloaded")
        page.wait_for_function("window.bangka && !bangka.todo.size")
        page.evaluate("bangka.hold(true)")
        floating = page.evaluate(FLOATING)
        if floating:
            errors.append(f"{floating} people float in {m['name']}")
        for n in range(races):
            result = page.evaluate(RACE)
            print(f"{m['name']} {n + 1}: {result['mode']}, {result['time']} s, {result['place']}")
            bad += result["mode"] != "done"
    if os.environ.get("SHOT"):
        page.evaluate("()=>{bangka.begin();for(let i=0;i<150;i++)bangka.step(1/60);bangka.draw(1);bangka.hud()}")
        page.screenshot(path=os.environ["SHOT"])
    browser.close()

if errors or bad:
    sys.exit(f"FAILED: {bad} unfinished, errors: {errors}")
print("OK")
