# Bangkarera

A 3D browser racing game: painted bangkas racing through flooded streets in Navotas. The tide rises every lap, so the fastest route keeps changing.

**Status:** playable prototype. Six boats, six riders, five maps, three rivals.

## Run it

You need Node 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the address it prints. The fonts load from Google Fonts, so they need an internet connection.

To publish, run `npm run build` and upload the `dist/` folder. It works from any path. `npm run preview` serves that build locally. Opening `index.html` directly from disk does not work.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | Arrow keys or A / D | Left and right buttons |
| Brake / reverse | Down or S | Hold both steer buttons |
| Boost | Space or Shift | Boost button |
| Use power-up | E or Enter | Power-up button |
| Pause | P or Esc | Pause button |
| Restart | R | In the pause menu |

The boat drives forward by itself.

## Modes

- **Race:** three laps against three rivals, with power-ups. Rivals can be easy, normal or hard.
- **Time Trial:** three laps alone against the clock and your own ghost. It keeps its own best times.
- **Practice:** no clock and no rivals. A coach shows each move.

## Challenge a friend

After a Race or Time Trial, choose **Challenge a friend** and send the link. Your friend races your ghost on the same map, with your boat, rider and name on it. If they win, they can challenge you back.

The whole race is inside the link, so there is no server and no account. The game must be online for friends to open it: links made while running on your own computer only work there.

## How it plays

- **Rising tide:** the low bridge is open on laps 1 and 2. The rooftop shortcut opens on lap 2. On lap 3 you can ride over the jeepneys.
- **Surge wave:** a siren sounds near the end of each lap. Ride the front of the wave toward the finish line.
- **Boost:** collect bangus, skim walls, pass close to obstacles, or hold a hard turn for a drift burst.
- **Rivals:** Totoy drives clean, Bangga rams, Tsamba gambles on shortcuts.
- **Music:** short clips from a Navotas song. Lap 1 plays its beat, lap 2 adds claps and a whistle, and lap 3 brings in the chorus. Win and the chorus keeps playing.
- **Ghost:** your fastest recorded race comes back as a see-through boat. The number above the clock shows how far ahead (−) or behind (+) you are, in seconds. It is saved in your browser.
- **Power-ups** (from balikbayan boxes): a reel at the top spins and picks one. Press the button early to stop it sooner. Boats at the back get stronger ones.
  - Tabo: splash a rival's view.
  - Tsinelas: a thrown slipper that spins the boat ahead.
  - Bangus: a slippery trail behind you.
  - Walis: sweeps debris away and blocks tabo and tsinelas.
  - Sili: a hot burst of speed.
  - Payong: an umbrella that blocks the next hit.
  - Videoke: a loud note that shoves nearby boats away.
  - Brownout: halves every rival's engine power for a moment.

## Boats and riders

Choose both before a race. Drag to look around. All boats drive the same, so pick the one you like.

- **Boats:** Klasiko, Pangkarera, Pangisda, Rescue, Balsang Drum, Balsang Styro
- **Riders:** Mang Nestor, Ate Liza, Bobet, Aling Nena, Kuya Kerwin, Lola Ising

## Maps

Pick a barangay in the menu. Each keeps its own best time and ghost.

| Map | Look for |
| --- | --- |
| Kaunlaran | Riverside streets named after fish |
| Sipac-Almacen | Navotas City Hall at the end of A. Santiago Street |
| San Jose | San Jose de Navotas Church and its churchyard |
| Tanza | M/S Noah, the ship-shaped building on Sampaguita Street |
| San Roque | San Roque Church at the end of the start straight |

Streets and building outlines are real, from OpenStreetMap. Streets are widened and straightened a little so boats fit. The shortcuts, some side lanes, wall colors, most heights, and houses in the map's gaps are made up. Some landmarks were moved a short way so you can see them from the race.

Map data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). To rebuild it, run `python3 tools/build_map.py`.

## See who plays

The live site counts visits with Vercel Web Analytics. It uses no cookies and sends no names. Open the project on vercel.com and choose Analytics. The Pages list shows more than visits:

- `/`: somebody opened the game
- `/play/kaunlaran/race`: a race started, with the map and mode
- `/finish/kaunlaran/race`: a race finished
- `/challenge/kaunlaran`: somebody opened a friend's challenge link

Nothing is counted when you run the game on your own computer.

## Leaderboard

Players can post a Time Trial from the results card. There is a top 10 for each map, for this week (from Monday, Philippine time) and for all time.

`api/scores.js` runs on Vercel and keeps the times in an Upstash Redis database connected to the project. It replays every posted run and refuses one that skips a checkpoint, leaves the streets, or is faster than a boat can go. This stops simple cheating, not a determined programmer.

To remove an entry, open the database on vercel.com under Storage, find the player's id by name in `bangka:who`, and delete that id from the map's list, for example `bangka:2:kaunlaran:all`, and from the list of the week.

`npm run dev` has no server, so the leaderboard only works on the live site. `npm run build && python3 tests/scores.py` tests it with a stand-in database.

## Test

```bash
npm install
pip install playwright && playwright install chromium
python3 tests/simulate.py
```

Builds the game, runs full races with a computer driver and fails on a page error or an unfinished race.
