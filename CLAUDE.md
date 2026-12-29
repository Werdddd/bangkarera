# Bangkarera: notes for Claude Code

3D web boat racing game set in flooded Navotas. Plain JavaScript modules in `src/`, Three.js r160 from npm (pinned to 0.160.0), built with Vite. `npm run dev` to work, `npm run build` for `dist/`.

## Decisions already made

- 3D, in the browser, for phones and desktop.
- **The owner approved the boat handling. Do not change `TUNE.thrust`, `drag`, `grip`, `turn` or `turnSnap` unless asked.**
- The rising tide that changes the route is the main hook. Keep it.
- Residents are resourceful and never the joke. Floods hurt real people.
- UI is English with Filipino flavor in the short callouts.

## Where things are in `src/`

`index.html` holds only the markup; styles are in `style.css`. Each screen is a `<section class="screen" id="s-NAME">`.

- `main.js`: checks for WebGL (`renderer.js`), then loads `game.js`, which has the frame loop and `window.bangka`, the debug handle used by the test.
- `config.js`: `TUNE` (boat physics, laps, water levels), `FUN` (drift, near miss, surge), `POWER` (power-ups), `RIVALS` (names, boat, rider, colors, pace, style).
- `state.js`: `state`, everything that changes during a race and is shared (`state.b` is your boat, `state.level` the water), and `input`.
- `maps.json`: every map: corners, shortcuts (`cuts`, in racing order), checkpoints, landmark, and where it is in the real world. `map.js`: which one is chosen, and helpers. Changing the map reloads the page; the menus then continue at the rider step.
- `screens.js`: `show(name)`, which screen is on. `menus.js`: every button outside the race. Order: load, title, mode, map, rider, boat, race. `settings.js`: `SET` (saved settings) and `MODES` (Race, Time Trial, Practice). `coach.js`: the lessons in Practice.
- `src/img/`: the logo, and card pictures taken from the game by `tools/make_pictures.py`. Run it after changing a landmark, rider or boat.
- `houses.js`: the real buildings and street names for each map, made by `tools/build_map.py` from OpenStreetMap. Do not edit by hand; run the tool after changing `maps.json`.
- `landmarks.js`: City Hall, San Jose Church, M/S Noah and San Roque Church, modelled after photos.
- `track.js`: `CORNERS`, `PATHS`, `ROUTES`: the track, the two shortcuts, and the routes rivals can follow.
- `waves.js`: `WAVES`, `waveY()`, `surgeY()`: one wave formula used by both the JavaScript and the shaders. Change them together or boats stop matching the water.
- `surface.js`: the noise picture used by walls, water and clouds. `mirror.js`: water reflections.
- `mesher.js`: `Mesher` builds the geometry; `mat()` picks the surface that `townMat` weathers. `house.js`: `house()`, one lot of Navotas houses (painted, bare block, modern, a few timber or sheet) with its own random numbers. It returns where people can stand and where shop signs fit. `town.js`: the whole town as one mesh, to keep draw calls low, and `solids`, obstacles with an `on()` test that depends on the water level.
- `hulls.js`: `HULLS`, the boats you can choose. `riders.js`: `RIDERS`, the people; `face` sets each person's features. `hair.js`: `HAIR`, the hair styles, made of separate locks, and the beards. Add an entry to either list and it shows up in the menu. `sculpt.js`: melts simple shapes into smooth bodies. `finish.js`: the surfaces (`M`) of boats and riders. `boats.js`: puts them together (`setRide()`, `PICK`). `garage.js`: the camera on the choosing screens and the opening shot.
- `scene.js`, `signs.js`, `crowd.js`, `floaters.js`, `powerups.js` (models), `particles.js`: the rest of what you see.
- `physics.js`: `drive()`, physics for every boat. `pilot.js`: rival steering. `powers.js`: power-up effects, and `ODDS`, the chances by race position. `reel.js`: the spinning picker at the top. `surge.js`: the surge wave. `race.js`: reset, laps, finish.
- `arrows.js`: yellow arrow boards on the far wall of every corner and at shortcut exits, and bent arrows on the water before each turn. Made from `CORNERS` and `CUTS`, so a new map gets them by itself.
- `station.js`: `STATION`, where the pumping station stands. `pumps.js`: the Bombastik pumping station (`PUMP` in `config.js`, `pump` in `maps.json`, building in `landmarks.js`), one on every map. It stands after the rooftops and before the bridge comes round again, so starting it on lap 2 shuts the rooftops behind you, and the bridge ahead is open on lap 3.
- `ghost.js`: records your race, replays the fastest one as a see-through boat, and works out the time gap.
- `link.js`: packs a race into a challenge link (`#c=map.data`) and back. `duel` in `ghost.js` is the challenge being raced.
- `storm.js`: `SKIES`, the weather of each lap (cloudy, heavy rain, dusk with lightning), rain, drops on the camera, lightning and street lamps. It writes `uW` (clouds, dusk, flash, rain), which `SKY` and every surface read. `shade.js`: turns the baked town shadow into a soft picture for the water.
- `particles.js`: `puff()`, `burst()`, `confetti()`: spray that stretches the way it flies. `wake.js`: the foam trail behind each boat.
- `hazards.js`: refrigerators (lap 1), a jeepney adrift (lap 2), a barge (lap 3): where they float, how they move, and `around()`, how rivals avoid them.
- `party.js`: the finish. Slow motion (`state.pace`), the crowd on bamboo walkways, the podium (`state.stage` holds its camera), then the results card. `dancer()` in `boats.js` makes a standing rider.
- `scores.js`: the leaderboard screens and posting a time. `../api/scores.js`: the function on Vercel that checks runs (`honest()`) and keeps them in Upstash Redis. It uses `src/link.js` and `src/maps.json`, so keep `link.js` free of browser code. A player is a random id in `bangka-player`; never send it to other players.
- `visits.js`: `count()`, visits and races for Vercel Web Analytics, only on the live site. Challenge links hold names, so it sends only the path, never the address after `?` or `#`.
- `step.js`: one 1/60 s tick. `camera.js`: `draw()`, camera and rendering. `hud.js`, `messages.js`, `standings.js`, `input.js`: interface.
- `sound.js`: motor, water, crowd and effects. All made in code. `music.js`: plays two song clips from `src/audio/` (beat and chorus) plus claps made in code, and picks what plays each lap.

## Gotchas

- The owner wants a mix of houses: mostly painted concrete, some modern, few in wood. People only stand on spots that `house()` returns; `tests/simulate.py` checks there is a roof under each one.
- Tracks are real Navotas streets, gently straightened to run along x and z. Street sides must stay parallel to the axes: collisions use upright boxes.
- To add a map: add it to `maps.json`, run `tools/build_map.py`, then `tests/simulate.py`. The start straight must be x = 0, heading to -z.
- Rivals are always in `RIVALS`, but use `rivals()` from `state.js` for who is really racing: it is empty in Time Trial and Practice.
- The OpenStreetMap credit is at the bottom of Settings: the owner did not want it on the title. Its license requires it, so keep it somewhere players can find it.
- Touch: the left thumb steers on one pad (`#S`, it may slide), the right thumb has Boost (its ring is the boost gauge), Brake and the power-up. Nothing should need both thumbs.
- Town shadows are drawn once at load. Anything that moves does not cast one; boats get a dark patch in the water shader (`uB`).
- Layer 1 is for things the water does not reflect.
- The world modules build the scene as they load, and share one seeded random sequence (`rnd` in `utils.js`). The import order at the top of `game.js` decides how the town looks. Keep it.
- Some modules import each other. The built game and `npm run dev` load them in a different order, so code that runs while a module loads must not use values from such a loop ("Cannot access X before initialization"). `tests/simulate.py` only checks the built game: also open the dev server.
- A module cannot reassign a variable it imported. If two modules need to write a value, put it on `state`.
- The water can fall during a race. `lowest()` in `pumps.js` holds it up while a boat is over the low roofs or a jeepney; anything new that boats float over needs the same.
- In Time Trial and challenges the pumps start by themselves when you reach the station, so times stay fair. The ring is only for races and Practice.
- A blocked shortcut must start flush with the street edge. A gap there traps boats.
- Run `python3 tests/simulate.py` after changing physics, the track or rivals.
- To add a power-up: icon, label and note in `powerups.js`, chances in `ODDS`, effect in `useItem()`. Add it to `ALONE` only if it is useful with no rivals. Attacks must go through `blocked()` and, when aimed at the player, `rested()`.
- Boats only look different. Physics is the same for all, so best times and ghosts stay fair. The choice is saved as `bangka-ride`.
- Every rider sits at `SEAT` with both hands on `WHEEL` (`riders.js`), so any rider fits any boat. New hulls must keep the seat there and call `helm()` for the steering wheel.
- `sculpt()` cannot make walls thinner than about one cell: they come out torn. Keep hats and sleeves solid.
- A rival changes rider when you pick the same one. Rivals are built after the menu appears (`todo`).
- The best time is saved in localStorage as `bangka-best`. Keep the key.
- The clips in `src/audio/` come from a song the owner says they have permission to use. Never commit the full song. The clips are cut to exact 1.6 s bars with 0.25 s of padding on both sides; `music.js` depends on that.
- Connect new sounds to `bus` and music to `band`, not `master`, so the limiter and the volume settings work.
- Challenge links store the rider and boat by their place in `RIDERS` and `HULLS`: add new ones at the end. Changing what a link holds needs a new `FORMAT` in `link.js`. Raising `TRACK` makes old links show the broken link message.
- The ghost is saved as `bangka-ghost`. Maps after the first add their id to both keys, and Time Trial adds `-trial` (`slot()` in `map.js`). Raise `TRACK` in `link.js` when a track changes, or old ghosts drive through the new walls. That also starts a new leaderboard.

- The weather is only for the eyes and ears. It must never change how boats move.
- Hazards move by the race clock alone (`state.time`), never by chance, so Time Trial and challenges are the same for everybody. They pick their own place on each map, and `squeeze()` keeps them from pinning a boat to a wall.
- `finish()` sets the mode and the result at once; the results card comes later, from `party.js`. Tests can call `bangka.skipParty()`.
- Lightning must respect the Lightning flashes setting and reduced motion.
- Slow motion uses 1/240 s steps, so it stays smooth. Races always use 1/60 s.

- Run `python3 tests/scores.py` after changing boat speed, the track, `link.js` or `api/`: faster boats need new limits in `honest()`.

## Not verified

Frame rate on real phones. The game lowers its resolution when frames are slow, but nobody has measured it on a budget Android.

## Ideas not built yet

A batya boat, daily track, Rescue Run mode, roof jump ramps, currents, a closing floodgate.
