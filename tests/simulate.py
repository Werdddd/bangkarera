"""Race the game with a computer driver. Usage: python3 tests/simulate.py [races]
Set THREE_FILE to a local three.min.js to run offline."""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

page_url = (pathlib.Path(__file__).parent.parent / "index.html").resolve().as_uri()
races = int(sys.argv[1]) if len(sys.argv) > 1 else 3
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

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 760})
    page.on("pageerror", lambda e: errors.append(str(e)))
    if os.environ.get("THREE_FILE"):
        page.route("**/three.min.js", lambda r: r.fulfill(path=os.environ["THREE_FILE"], content_type="text/javascript"))
    page.goto(page_url, wait_until="domcontentloaded")
    page.wait_for_function("window.bangka")
    page.evaluate("bangka.hold(true)")
    for n in range(races):
        result = page.evaluate(RACE)
        print(f"Race {n + 1}: {result['mode']}, {result['time']} s, {result['place']}")
        bad += result["mode"] != "done"
    if os.environ.get("SHOT"):
        page.evaluate("()=>{bangka.begin();for(let i=0;i<150;i++)bangka.step(1/60);bangka.draw(1);bangka.hud()}")
        page.screenshot(path=os.environ["SHOT"])
    browser.close()

if errors or bad:
    sys.exit(f"FAILED: {bad} unfinished, errors: {errors}")
print("OK")
