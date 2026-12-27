# Bangkarera

A 3D browser racing game: painted bangkas racing through flooded streets in Navotas. The tide rises every lap, so the fastest route keeps changing.

**Status:** playable prototype. One boat, one track, three rivals.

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
| Restart | R | Restart button |

The boat drives forward by itself.

## How it plays

- **Rising tide:** the low bridge is open on laps 1 and 2. The rooftop shortcut opens on lap 2. On lap 3 you can ride over the jeepneys.
- **Surge wave:** a siren sounds near the end of each lap. Ride the front of the wave toward the finish line.
- **Boost:** collect bangus, skim walls, pass close to obstacles, or hold a hard turn for a drift burst.
- **Rivals:** Totoy drives clean, Bangga rams, Tsamba gambles on shortcuts.
- **Music:** short clips from a Navotas song. Lap 1 plays its beat, lap 2 adds claps and a whistle, and lap 3 brings in the chorus. Win and the chorus keeps playing.
- **Ghost:** your fastest recorded race comes back as a see-through boat. The number above the clock shows how far ahead (−) or behind (+) you are, in seconds. It is saved in your browser.
- **Power-ups** (from balikbayan boxes): tabo splashes a rival's view, bangus leaves a slippery trail, walis tingting sweeps debris and blocks a tabo.

The race runs on a real block in NBBS Kaunlaran, Navotas, along Kanduli, Langaray and Dalag streets, with real building outlines from OpenStreetMap. It is 15% larger than life and the streets are wider so boats fit. The shortcuts, colors, heights of most houses, and houses in the map's gaps are made up.

Map data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). To rebuild it, run `python3 tools/build_map.py`.

## Test

```bash
npm install
pip install playwright && playwright install chromium
python3 tests/simulate.py
```

Builds the game, runs full races with a computer driver and fails on a page error or an unfinished race.
