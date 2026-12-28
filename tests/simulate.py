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
  const B = bangka; B.begin(); let pumps = 0, was = 0, caught = 0;
  for (let i = 0; i < 60 * 220 && B.s.mode !== 'done'; i++) {
    const a = B.pilot(B.s.b);
    B.input.l = a.steer > .12 ? 1 : 0; B.input.r = a.steer < -.12 ? 1 : 0;
    if (B.s.b.item && i % 90 === 0) B.useItem(B.s.b);
    B.step(1 / 60);
    if (B.s.pump > was + 5) pumps++; was = B.s.pump;
    if (B.trapped()) caught++;
  }
  return { pumps, caught, mode: B.s.mode, time: +B.s.time.toFixed(1), place: document.getElementById('total').textContent };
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

# start the pumps while a boat waits over the low roofs, a jeepney or the open street. Returns the lowest water level each time
DRAIN = """() => {
  const B = bangka, out = {}, S = B.STATION, run = (name, x, z, lap) => {
    B.begin(); for (let i = 0; i < 200; i++) B.step(1 / 60);
    B.put(...S.ring, 0, B.TUNE.level[lap - 1], lap); B.step(1 / 60); if (!B.s.pump) throw Error('the pumps did not start');
    let low = 9; for (let i = 0; i < 300; i++) { const b = B.s.b; b.x = x; b.z = z; b.vx = b.vz = 0; b.lap = lap; B.step(1 / 60); low = Math.min(low, B.s.level); }
    out[name] = low; };
  const r = B.ROOFS, j = B.JEEPS[2];
  run('roofs', ...r.at((r.lo + r.hi) / 2), 2); run('jeepney', j[0], j[1], 3); run('street', 0, B.MAP.start, 2); return out;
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
        if m.get("pump"):
            for where, level in page.evaluate(DRAIN).items():
                if level < {"roofs": 1.95, "jeepney": 2.85, "street": 0}[where] or (where == "street" and level > 1.05):
                    errors.append(f"pumps in {m['name']}: water at {level} with a boat over the {where}")
        for n in range(races):
            result = page.evaluate(RACE)
            if result["caught"]:
                errors.append(f"{result['caught']} ticks with a boat inside something solid in {m['name']}")
            print(f"{m['name']} {n + 1}: {result['mode']}, {result['time']} s, {result['place']}")
            bad += result["mode"] != "done"
    if os.environ.get("SHOT"):
        page.evaluate("()=>{bangka.begin();for(let i=0;i<150;i++)bangka.step(1/60);bangka.draw(1);bangka.hud()}")
        page.screenshot(path=os.environ["SHOT"])
    browser.close()

if errors or bad:
    sys.exit(f"FAILED: {bad} unfinished, errors: {errors}")
print("OK")
