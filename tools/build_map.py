"""Turn OpenStreetMap data into src/houses.js: the real buildings around each race loop in src/maps.json.
Usage: python3 tools/build_map.py [folder]   (downloads each area; with a folder, reads <map id>.json from it)
Map data (c) OpenStreetMap contributors, ODbL. The menu must keep showing that credit."""
import json, math, pathlib, sys, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
HALF, CUT, GAP, FAR = 7, 4.4, .25, 40

def load(m):
    if len(sys.argv) > 1: return json.load(open(pathlib.Path(sys.argv[1]) / (m["id"] + ".json")))
    b = ",".join(map(str, m["real"]["box"])); q = f'[out:json][timeout:50];(way["building"]({b});way["highway"]["name"]({b}););out geom;'
    req = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": q}).encode(), {"User-Agent": "map-build-script"})
    time.sleep(2); return json.load(urllib.request.urlopen(req, timeout=90))

def placer(m):
    """From latitude and longitude to game units: turn, scale, then nudge so the real streets land on the loop."""
    r = m["real"]; A = math.radians(r["angle"]); S = r["scale"]; ox, oz = r["origin"]
    base = lambda u, v: ((u - ox) * S, (v - oz) * S)
    real, loop, marks = [base(*p) for p in r["points"]], m["corners"], []
    if real:
        for k in range(len(real)):             # matching points every few metres along both loops
            a, b, c, d = real[k - 1], real[k], loop[k - 1], loop[k]; n = max(2, int(math.dist(c, d) / 8))
            marks += [((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), (c[0] + (d[0] - c[0]) * i / n, c[1] + (d[1] - c[1]) * i / n)) for i in range(n)]
        marks += [(base(u, v), (x, z)) for u, v, x, z in r.get("also", [])]
    def place(g):
        x, z = (g["lon"] - r["centre"][1]) * 107700, -(g["lat"] - r["centre"][0]) * 110600
        p = base(x * math.cos(A) + z * math.sin(A), -x * math.sin(A) + z * math.cos(A)); w = sx = sz = 0
        for a, b in marks:
            k = 1 / (math.dist(p, a) ** 2 + 4) ** 1.5; w += k; sx += k * (b[0] - a[0]); sz += k * (b[1] - a[1])
        return (p[0] + sx / w, p[1] + sz / w) if w else p
    return place

def corridor(x0, z0, x1, z1, h):
    h += GAP
    return [min(x0, x1) - h, min(z0, z1) - h, max(x0, x1) + h, max(z0, z1) + h]

hits = lambda a, b: a[0] < b[2] - .01 and a[2] > b[0] + .01 and a[1] < b[3] - .01 and a[3] > b[1] + .01
dist = lambda a, b: math.hypot(max(b[0] - a[2], a[0] - b[2], 0), max(b[1] - a[3], a[1] - b[3], 0))

def trim(r, s):                                # cut the part of r that stands in s, along the shallowest side
    if not hits(r, s): return
    i = min(range(4), key=lambda i: [r[2] - s[0], r[3] - s[1], s[2] - r[0], s[3] - r[1]][i])
    r[[2, 3, 0, 1][i]] = s[i]


def build(m):
    LOOP, game, data = m["corners"], placer(m), load(m)
    streets = [corridor(*a, *b, HALF) for a, b in zip(LOOP, LOOP[1:] + LOOP[:1])] + [corridor(*c, CUT) for c in [q["line"] for q in m["cuts"]]]
    roads = streets[:]
    if m.get("landmark"): streets.append(m["landmark"]["clear"])   # modelled by hand in landmarks.js, so leave its ground free
    houses, names = [], {}
    for e in data["elements"]:
        t = e.get("tags", {})
        if "geometry" not in e: continue
        p = [game(g) for g in e["geometry"]]
        if "highway" in t and "name" in t:
            for a, b in zip(p, p[1:]):
                q = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                for k, (c, d) in enumerate(zip(LOOP, LOOP[1:] + LOOP[:1])):
                    along = abs(a[0] - b[0]) > abs(a[1] - b[1]) if c[1] == d[1] else abs(a[0] - b[0]) < abs(a[1] - b[1])
                    if along and hits([*q, q[0] + .1, q[1] + .1], corridor(*c, *d, 2)): names.setdefault(k, {}).setdefault(t["name"], 0); names[k][t["name"]] += math.dist(a, b)
        if "building" not in t: continue
        r = [min(q[0] for q in p), min(q[1] for q in p), max(q[0] for q in p), max(q[1] for q in p)]
        if min(dist(r, s) for s in streets) > FAR: continue
        for s in streets: trim(r, s)
        houses.append([r, int(float(t.get("building:levels", 0)))])
    big = lambda r: r[2] - r[0] >= 2.6 and r[3] - r[1] >= 2.6
    houses = sorted((h for h in houses if big(h[0]) and not any(hits(h[0], s) for s in streets)), key=lambda h: min(dist(h[0], s) for s in streets))
    done = []
    for r, lv in houses:                           # neighbours share walls, so shave small overlaps
        for q, _ in done: trim(r, q)
        if big(r): done.append([r, lv])
    for h in done:                                 # bring fronts up to the race street, so there is no invisible wall
        r = h[0]; s = min(roads, key=lambda s: dist(r, s)); g = dist(r, s)
        if .02 < g < 7:
            n = r[:]
            if n[0] >= s[2]: n[0] = s[2]
            elif n[2] <= s[0]: n[2] = s[0]
            elif n[1] >= s[3]: n[1] = s[3]
            elif n[3] <= s[1]: n[3] = s[1]
            if not any(hits(n, q[0]) for q in done if q is not h) and not any(hits(n, q) for q in streets): h[0] = n
    name = lambda k: max(names[k], key=names[k].get) if k in names else ""
    print(m["id"], len(done), "buildings,", sum(min(dist(h[0], s) for s in roads) < .3 for h in done), "on the race street;", [name(k) for k in range(len(LOOP))])
    return done, [name(k) for k in range(len(LOOP))]

maps = json.load(open(ROOT / "src/maps.json")); built = {m["id"]: build(m) for m in maps}
num = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
rows = lambda done: ",\n".join(",".join(f"[{','.join(map(num, r))},{lv}]" for r, lv in done[i:i + 8]) for i in range(0, len(done), 8))
(ROOT / "src/houses.js").write_text("// Made by tools/build_map.py. Do not edit.\n// Map data (c) OpenStreetMap contributors, ODbL: openstreetmap.org/copyright\n"
  "// real buildings beside each race: left, top, right, bottom, floors (0: not known)\nexport const HOUSES={\n" + ",\n".join(f"{k}:[\n{rows(d)}]" for k, (d, _) in built.items())
  + "};\n// the real street under each side of the loop, in the order of the corners\nexport const STREETS=" + json.dumps({k: n for k, (_, n) in built.items()}, ensure_ascii=False) + ";\n")
