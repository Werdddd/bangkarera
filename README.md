# Bangkarera

A 3D browser racing game: painted bangkas racing through flooded streets in Navotas. The tide rises every lap, so the fastest route keeps changing.

**Status:** playable prototype. One boat, one track, three rivals.

## Run it

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. There is no build step. Three.js and the fonts load from a CDN, so you need an internet connection.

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
- **Power-ups** (from balikbayan boxes): tabo splashes a rival's view, bangus leaves a slippery trail, walis tingting sweeps debris and blocks a tabo.

The streets are an invented layout, not a map of Navotas.

## Test

```bash
pip install playwright && playwright install chromium
python3 tests/simulate.py
```

Runs full races with a computer driver and fails on a page error or an unfinished race.
