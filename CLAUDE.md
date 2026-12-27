# Bangkarera: notes for Claude Code

3D web boat racing game set in flooded Navotas. Plain JavaScript modules in `src/`, Three.js r160 from npm (pinned to 0.160.0), built with Vite. `npm run dev` to work, `npm run build` for `dist/`.

## Decisions already made

- 3D, in the browser, for phones and desktop.
- **The owner approved the boat handling. Do not change `TUNE.thrust`, `drag`, `grip`, `turn` or `turnSnap` unless asked.**
- The rising tide that changes the route is the main hook. Keep it.
- Residents are resourceful and never the joke. Floods hurt real people.
- UI is English with Filipino flavor in the short callouts.

## Where things are in `src/`

`index.html` holds only the markup; styles are in `style.css`.

- `main.js`: checks for WebGL (`renderer.js`), then loads `game.js`, which has the frame loop and `window.bangka`, the debug handle used by the test.
- `config.js`: `TUNE` (boat physics, laps, water levels), `FUN` (drift, near miss, surge), `POWER` (power-ups), `RIVALS` (names, colors, pace, style).
- `state.js`: `state`, everything that changes during a race and is shared (`state.b` is your boat, `state.level` the water), and `input`.
- `track.js`: `CORNERS`, `PATHS`, `ROUTES`: the track, the two shortcuts, and the routes rivals can follow.
- `waves.js`: `WAVES`, `waveY()`, `surgeY()`: one wave formula used by both the JavaScript and the shaders. Change them together or boats stop matching the water.
- `mesher.js`: `Mesher` builds low-poly geometry. `town.js`: the whole town as one mesh, to keep draw calls low, and `solids`, obstacles with an `on()` test that depends on the water level.
- `scene.js`, `signs.js`, `crowd.js`, `boats.js`, `floaters.js`, `powerups.js` (models), `particles.js`: the rest of what you see.
- `physics.js`: `drive()`, physics for every boat. `pilot.js`: rival steering. `powers.js`: power-up effects. `surge.js`: the surge wave. `race.js`: reset, laps, finish.
- `ghost.js`: records your race, replays the fastest one as a see-through boat, and works out the time gap.
- `step.js`: one 1/60 s tick. `camera.js`: `draw()`, camera and rendering. `hud.js`, `messages.js`, `standings.js`, `input.js`: interface.
- `sound.js`: motor, water, crowd and effects. All made in code. `music.js`: plays two song clips from `src/audio/` (beat and chorus) plus claps made in code, and picks what plays each lap.

## Gotchas

- The world modules build the scene as they load, and share one seeded random sequence (`rnd` in `utils.js`). The import order at the top of `game.js` decides how the town looks. Keep it.
- A module cannot reassign a variable it imported. If two modules need to write a value, put it on `state`.
- A blocked shortcut must start flush with the street edge. A gap there traps boats.
- Run `python3 tests/simulate.py` after changing physics, the track or rivals.
- The best time is saved in localStorage as `bangka-best`. Keep the key.
- The clips in `src/audio/` come from a song the owner says they have permission to use. Never commit the full song. The clips are cut to exact 1.6 s bars with 0.25 s of padding on both sides; `music.js` depends on that.
- Connect new sounds to `bus`, not `master`, so the limiter catches them.
- The ghost is saved as `bangka-ghost`. Raise `V` in `ghost.js` when the track changes, or old ghosts drive through the new walls.

## Not verified

Frame rate on real phones. The game lowers its resolution when frames are slow, but nobody has measured it on a budget Android.

## Ideas not built yet

Sharing a ghost by link (the local ghost is built), more boats (batya, styrofoam raft), daily track and leaderboard, Rescue Run mode, roof jump ramps, currents, a closing floodgate.
