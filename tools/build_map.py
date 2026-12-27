"""Turn OpenStreetMap data into src/navotas.js: the real buildings around the race loop.
Usage: python3 tools/build_map.py          (downloads the area, needs internet, no packages)
Map data (c) OpenStreetMap contributors, ODbL. The menu must keep showing that credit."""
import json, math, pathlib, sys, urllib.parse, urllib.request

BOX = "14.6430,120.9555,14.6500,120.9615"      # NBBS Kaunlaran, the streets named after fish
QUERY = f'[out:json][timeout:50];(way["building"]({BOX});way["highway"]["name"]({BOX}););out geom;'
ANGLE, SCALE = math.radians(48.1165), 1.15     # turn the street grid to the game's axes; a little larger so boats fit
CX, CZ = 1200, 1340                            # metres from 14.6590 N, 120.9475 E
# the race loop on real streets, in game units. Keep in step with CORNERS and PATHS in src/track.js
LOOP = [[0,55],[0,-118],[63,-118],[63,-85],[95,-85],[95,-150],[163,-150],[163,-85],[197,-85],[197,-45],[163,-45],[163,55]]
CUTS = [[163,-97,163,-33],[51,-118,95,-118]]
HALF, CUT, GAP, FAR = 7, 4.4, .25, 40

def game(g):
    x, z = (g["lon"] - 120.9475) * 107700 - CX, -(g["lat"] - 14.6590) * 110600 - CZ
    u, v = x * math.cos(ANGLE) + z * math.sin(ANGLE), -x * math.sin(ANGLE) + z * math.cos(ANGLE)
    return (u + 7) * SCALE, v * SCALE - 17

def corridor(x0, z0, x1, z1, h):
    h += GAP
    return [min(x0, x1) - h, min(z0, z1) - h, max(x0, x1) + h, max(z0, z1) + h]

streets = [corridor(*a, *b, HALF) for a, b in zip(LOOP, LOOP[1:] + LOOP[:1])] + [corridor(*c, CUT) for c in CUTS]
hits = lambda a, b: a[0] < b[2] - .01 and a[2] > b[0] + .01 and a[1] < b[3] - .01 and a[3] > b[1] + .01
dist = lambda a, b: math.hypot(max(b[0] - a[2], a[0] - b[2], 0), max(b[1] - a[3], a[1] - b[3], 0))

def trim(r, s):                                # cut the part of r that stands in s, along the shallowest side
    if not hits(r, s): return
    i = min(range(4), key=lambda i: [r[2] - s[0], r[3] - s[1], s[2] - r[0], s[3] - r[1]][i])
    r[[2, 3, 0, 1][i]] = s[i]

if len(sys.argv) > 1: data = json.load(open(sys.argv[1]))
else:
    req = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": QUERY}).encode(), {"User-Agent": "map-build-script"})
    data = json.load(urllib.request.urlopen(req, timeout=90))
houses, names = [], {}
for e in data["elements"]:
    t = e.get("tags", {})
    if "geometry" not in e: continue
    p = [game(g) for g in e["geometry"]]
    if "highway" in t and "name" in t:
        for a, b in zip(p, p[1:]):
            m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            for k, (c, d) in enumerate(zip(LOOP, LOOP[1:] + LOOP[:1])):
                along = abs(a[0] - b[0]) > abs(a[1] - b[1]) if c[1] == d[1] else abs(a[0] - b[0]) < abs(a[1] - b[1])
                if along and hits([*m, m[0] + .1, m[1] + .1], corridor(*c, *d, 2)): names.setdefault(k, {}).setdefault(t["name"], 0); names[k][t["name"]] += math.dist(a, b)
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
    r = h[0]; s = min(streets, key=lambda s: dist(r, s)); g = dist(r, s)
    if .02 < g < 7:
        n = r[:]
        if n[0] >= s[2]: n[0] = s[2]
        elif n[2] <= s[0]: n[2] = s[0]
        elif n[1] >= s[3]: n[1] = s[3]
        elif n[3] <= s[1]: n[3] = s[1]
        if not any(hits(n, q[0]) for q in done if q is not h) and not any(hits(n, q) for q in streets): h[0] = n
name = lambda k: max(names[k], key=names[k].get) if k in names else ""
out = pathlib.Path(__file__).resolve().parent.parent / "src/navotas.js"
out.write_text("// Made by tools/build_map.py. Do not edit.\n// Map data (c) OpenStreetMap contributors, ODbL: openstreetmap.org/copyright\n"
  "// real buildings beside the race: left, top, right, bottom, floors (0: not known)\nexport const HOUSES=[\n"
  + ",\n".join(",".join(f"[{','.join(f'{v:.1f}'.rstrip('0').rstrip('.') for v in r)},{lv}]" for r, lv in done[i:i + 8]) for i in range(0, len(done), 8))
  + "];\n// the real street under each side of the loop, in the order of CORNERS\nexport const STREETS=" + json.dumps([name(k) for k in range(len(LOOP))], ensure_ascii=False) + ";\n")
print(len(done), "buildings", sum(min(dist(h[0], s) for s in streets) < .3 for h in done), "on the race street;", [name(k) for k in range(len(LOOP))])
