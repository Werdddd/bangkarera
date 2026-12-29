"""Test the leaderboard on this computer: real runs on every map must be accepted, faked ones refused. Usage: npm run build && python3 tests/scores.py [map id]
The database is a stand-in (scores_server.mjs), so the real leaderboard is never touched."""
import json, os, pathlib, subprocess, sys, urllib.error, urllib.request, uuid
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
server = subprocess.Popen(["node", "tests/scores_server.mjs"], cwd=root, stdout=subprocess.PIPE, text=True)
base = f"http://127.0.0.1:{int(server.stdout.readline())}"
bad, calls = [], 0


def check(name, ok, seen=""):
    print("ok  " if ok else "FAIL", name, seen if not ok else "")
    if not ok:
        bad.append(name)


def post(run, map_id, name="Test", who=None, ip=None):
    global calls
    calls += 1
    body = json.dumps({"map": map_id, "id": who or str(uuid.uuid4()), "name": name, "run": run}).encode()
    request = urllib.request.Request(base + "/api/scores", body, {"content-type": "application/json", "x-real-ip": ip or f"10.0.0.{calls}"})
    try:
        return 200, json.load(urllib.request.urlopen(request))
    except urllib.error.HTTPError as e:
        return e.code, json.load(e).get("error")


def fake(run, map_id, change):  # unpack, change the run and pack it again, as a cheater could
    code = f"""import {{pack,unpack}} from './src/link.js';const r=unpack(process.argv[1],'{map_id}'),d=r.d,n=d.length/4;let o={{...r,map:'{map_id}',name:''}};{change};console.log(pack(o))"""
    return subprocess.run(["node", "--input-type=module", "-e", code, run], cwd=root, capture_output=True, text=True, check=True).stdout.strip()


RUN = """fast => { const B = bangka; B.hold(true); B.SET.kind = 'trial'; B.begin();
  for (let i = 0; i < 60 * 240 && B.s.mode !== 'done'; i++) { const a = B.pilot(B.s.b); B.input.l = a.steer > .12 ? 1 : 0; B.input.r = a.steer < -.12 ? 1 : 0; B.input.boost = fast && B.s.b.boost > .05 ? 1 : 0; B.step(1 / 60) }
  B.skipParty(); return B.s.time }"""
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", args=["--use-angle=metal"])
        for m in json.loads((root / "src/maps.json").read_text()):
            if len(sys.argv) > 1 and m["id"] != sys.argv[1]:
                continue
            sent = []
            page = browser.new_context(viewport={"width": 390, "height": 780}).new_page()
            page.on("pageerror", lambda e: bad.append(str(e)))
            page.on("request", lambda r: r.method == "POST" and sent.append(json.loads(r.post_data)))
            page.goto(base + "/?map=" + m["id"])
            page.wait_for_function("window.bangka && !bangka.todo.size", timeout=60000)
            times = []
            for fast, name in ((False, "Slow"), (True, "Niña")):
                times.append(page.evaluate(RUN, fast))
                page.click("#post")
                page.fill("#racer", name)
                page.click("#postgo")
                page.wait_for_function("bangka.screen()==='scores'||/not|cannot|pick/.test(document.querySelector('#posted').textContent)", timeout=15000)
                check(f"{m['name']}: a real run of {times[-1]:.1f} s is posted", page.evaluate("bangka.screen()") == "scores", page.inner_text("#posted"))
            rows = page.locator("#scorelist li")
            check(f"{m['name']}: one row with the best time and the new name", rows.count() == 1 and "Niña (you)" in rows.first.inner_text(), rows.all_inner_texts())
            if os.environ.get("SHOT"):
                page.screenshot(path=os.environ["SHOT"])
            run, slow, i = sent[-1]["run"], sent[0]["run"], m["id"]
            check("somebody else cannot post the same run", post(run, i) == (422, "taken"))
            check("the secret id is never sent back", sent[-1]["id"] not in json.dumps(post(run, i, who=sent[-1]["id"])[1]))
            for name, change in {
                "a run played twice as fast": "o.time=r.time/2;o.d=d.filter((_,i)=>(i>>2)%2===0);while(o.d.length/4>Math.ceil(o.time*10)+1)o.d.splice(-4,4)",
                "a run cut to one lap": "const k=Math.floor(n/3);o.time=(k-1)/10;o.d=d.slice(0,k*4)",
                "a boat standing still": "o.d=d.map((v,i)=>i%4===3?v:d[i%4])",
                "a straight line through the houses": "for(let i=0;i<n;i++)o.d[i*4]=d[i*4]*.5",
                "a race with rivals": "o.kind='race'",
                "a run from an old track": "o.track=1",
            }.items():
                got = post(fake(slow, i, change), i)
                check("refused: " + name, got == (422, "run"), got)
            check("refused: damaged letters", post(run[:200] + ("A" if run[200] != "A" else "B") + run[201:], i) == (422, "run"))
            other = "tanza" if i != "tanza" else "sipac"
            check("refused: a run from another map", post(run, other)[0] == 422)
            for name in ("", "  ", "P0t4 fuck", "Putang1na"):
                check(f"refused: the name {name!r}", post(run, i, name)[0] == 422)
            check("refused: too many tries", [post("x", i, ip="9.9.9.9")[0] for _ in range(14)][-1] == 429)
            urllib.request.urlopen(base + "/down?1")
            page.evaluate("bangka.show('title')")
            page.click("[data-open=scores]")
            page.wait_for_function("/reached|live site/.test(document.querySelector('#scorenote').textContent)", timeout=15000)
            check("a database that is down shows a message", True)
            urllib.request.urlopen(base + "/down?0")
        browser.close()
finally:
    server.kill()
sys.exit(f"FAILED: {bad}" if bad else print("OK"))
