# Bangkarera: notes for Claude Code

3D web boat racing game set in flooded Navotas. Everything is in `index.html`: plain JavaScript, Three.js r160 (UMD build from jsDelivr), no build step.

## Decisions already made

- 3D, in the browser, for phones and desktop.
- **The owner approved the boat handling. Do not change `TUNE.thrust`, `drag`, `grip`, `turn` or `turnSnap` unless asked.**
- The rising tide that changes the route is the main hook. Keep it.
- Residents are resourceful and never the joke. Floods hurt real people.
- UI is English with Filipino flavor in the short callouts.

## Where things are in `index.html`

Sections are marked with `/* ---------- name ---------- */` comments.

- `TUNE`: boat physics, laps, water levels. `FUN`: drift, near miss, surge. `POWER`: power-ups. `RIVALS`: names, colors, pace, style.
- `CORNERS`, `PATHS`, `ROUTES`: the track, the two shortcuts, and the routes rivals can follow.
- `WAVES`, `waveY()`, `surgeY()`: one wave formula used by both the JavaScript and the shaders. Change them together or boats stop matching the water.
- `Mesher`: builds low-poly geometry. The whole town is one mesh, to keep draw calls low.
- `solids`: obstacles with an `on()` test that depends on the water level.
- `drive()`: physics for every boat. `pilot()`: rival steering. `powers()`: power-ups. `step()`: one 1/60 s tick. `draw()`: camera and rendering.
- `window.bangka`: debug handle used by the test.

## Gotchas

- A blocked shortcut must start flush with the street edge. A gap there traps boats.
- Run `python3 tests/simulate.py` after changing physics, the track or rivals.
- The best time is saved in localStorage as `bangka-best`. Keep the key.

## Not verified

Frame rate on real phones. The game lowers its resolution when frames are slow, but nobody has measured it on a budget Android.

## Ideas not built yet

Ghost races by link, more boats (batya, styrofoam raft), daily track and leaderboard, Rescue Run mode, roof jump ramps, currents, a closing floodgate, splitting `index.html` into Vite modules.
