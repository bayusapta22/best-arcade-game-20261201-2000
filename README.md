# Starfall Salvage

A 2D canvas arcade game for the make.fun **best arcade game** bounty.
Fly a salvage drone along the bottom of a falling starfield: catch the
glowing gold star-cores, dodge the dark-red scrap, and ride your combo to
a x5 multiplier.

## How to play

- **Move:** Arrow keys / A D, or the mouse. The drone follows your pointer.
- **Catch gold star-cores:** +10 points times your combo (x1 → x5).
  Consecutive cores raise the combo; a hit resets it.
- **Dodge dark-red scrap:** a hit costs 1 life and resets the combo.
  You have 3 lives.
- **Near-miss a scrap** (within 12 px of the drone): **RISKY +5** bonus.
- **Shield cell** (rare, green): repairs 1 life, max 3.
- **Surge star** (rare, magenta): 2x points for 10 seconds.
- **Waves:** every 25 cores caught, or every 30 seconds, the wave rises —
  fall speed +8%, spawn rate +10%, zigzag scrap from wave 2, fast comets
  from wave 3.
- **P** pauses. **R** restarts instantly. **Enter** starts from the title.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no libraries: `game/index.html` and its ES
modules only, all art drawn procedurally on canvas, all sound synthesized
with WebAudio.

## Screenshot scenes

Deterministic scenes behind `?shot=` (seeded, fixed-step, autopilot):

- `?shot=start&seed=1` — title screen
- `?shot=play&seed=1` — mid-wave play, combo x3+
- `?shot=surge&seed=1` — surge star active + near-miss flash
- `?shot=end&seed=1` — game over with the final score

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.
