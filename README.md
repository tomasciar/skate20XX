# skate20XX

An endless downhill skateboarding game for the browser. Drop onto a New York avenue, catch a granite ledge or follow a back road through Cedar Grove. In snowboard mode, you can ride the same lines through fresh snow.

**[Play skate20XX](https://skate20xx.com/)** · [Drop into New York](https://skate20xx.com/?course=nyc) · [Run locally](#run-locally)

[![A skater above the opening avenue in the New York City course](docs/images/downhill.webp)](https://skate20xx.com/?course=nyc)

## Your first run

Use a keyboard. On **Session setup**, pick a rider, a deck, a course and either **Skate** or **Snowboard**. The run starts when you select **Drop in**.

1. **Find your line.** Push with **W** at low speed. Use **A** and **D** to carve. Start a wide turn early as the hill gets faster.
2. **Try a kickflip.** Line up a jump, hold **Space** on the approach and release to ollie. In the air, tap **Shift + ←**. Give the board time to come back under your feet and point it along your travel to land.
3. **Ride it again.** Press **Tab** to return to the same start and practice the same line. Press **Esc** to pause and open **Keyboard controls** or **Options**. Switching tabs also pauses the run.

## Choose a course

| Classic downhill | New York City |
| --- | --- |
| ![A skater riding through Cedar Grove on the Classic downhill course](docs/images/classic.webp) | ![The wedge-shaped Flatiron Building seen from the avenue](docs/images/flatiron.webp) |
| Start among the trees in Cedar Grove. Take a paved fork into the Foundry Quarter, climb the spiral to the parking deck or stay on the main road. The course streams through ten districts, including a harbor, canyon and alpine village. | Drop past the Metro cinema as a three-car subway train crosses the avenue overhead. Look for the Fifth Avenue sidewalk clock by the Flatiron Building and the entrance to Madison Square Park opposite. Farther down, brick banks, low granite ledges and a handball court line the avenue. |
| [Ride Classic downhill](https://skate20xx.com/?course=classic) | [Ride New York City](https://skate20xx.com/?course=nyc) · [Watch the train cross](docs/images/subway.webp) |

Both courses use the same layout in skate and snow. Switching to **Snowboard** covers the road and rooftops in snow, changes your equipment and gives the board a soft glide. Changing the **Course** opens a fresh session.

## Controls

| Input | On the ground | In the air |
| --- | --- | --- |
| **W / S** | Push / brake into a boardslide | Frontflip / backflip in flip mode |
| **A / D** | Carve or balance a grind | Spin, or barrel roll in flip mode |
| **Space** | Hold to crouch, release to ollie | Toggle flip mode |
| **Arrows** | ↑ nose manual, ↓ manual, ← or → riding grab | Hold a direction to grab. Diagonals count. |
| **Shift + arrows** | — | Start a board trick. Hold for more rotations. |
| **R** | Two-second downhill nitro boost | Same boost in the air |

**Esc** pauses or resumes. **Tab** restarts. **V** switches between chase and first person. **M** mutes the sound. In **Options**, adjust volume, trick names, midair hints and the sensitivity of carves, flips and turns.

Land a trick to bank its points. A 50-50 pays by the metre, so a long rail can be worth as much as a flip. Best scores save in this browser separately for skateboarding and snowboarding. [Trick list, grind techniques and scoring](docs/riding-guide.md)

## Run locally

Use Node.js 22.19 or later. From the repository root, install the locked dependencies and start Vite.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. The following paths work in development and in the production build.

| Path | What opens |
| --- | --- |
| `/` | Session setup for the regular game. The default course is Classic downhill. |
| `/?course=nyc` | New York City with the regular riders and decks. |
| `/ramp/` | The Ramp guest edition. It opens in New York with Tony Stock, the Ramp Yellow deck and **Beat Eric’s time**, a 250 m run against 7.5 seconds. |

The guest edition adds its riders, deck and rooftop posters through overrides in this repository. [Ramp edition notes and artwork credits](editions/ramp/README.md)

### Build and preview

```sh
npm run build
npm run preview
```

The build type-checks both editions and writes the regular game to `dist/` and the guest game to `dist/ramp/`. Open either route on the preview URL. Cloudflare serves the entire `dist/` directory. For a fresh build and a preview of both routes at `http://127.0.0.1:8787`, run `npm run preview:ramp`.

<details>
<summary>Work with the optional private DLC roster</summary>

Place the companion checkout at `../skate20XX-dlc`, or set `SKATE_DLC_DIR` to its path. From the game checkout, run `npm run dev:dlc` to play it, `npm run test:dlc` to check it or `npm run build:dlc` to write a standalone build to `.local/dist-dlc/`. The regular game and Ramp edition build directly from this repository.

</details>

## Tests and benchmarks

Run `npm test` for the full regular-game suite and `npm run test:ramp` for the guest edition. For a change confined to one system, choose a focused group.

| Command | Coverage |
| --- | --- |
| `npm run test:movement` | Carving, board tricks, rails, landings and crash recovery |
| `npm run test:characters` | Riders, decks, portraits and animation |
| `npm run test:world` | Course generation, structures, scenery, collision and streaming |
| `npm run test:ui` | Session setup, options, HUD, camera, audio and scoring |
| `npm run test:game` | Input handling, seeded layouts and a sustained physics run |

Use `npm run bench` for a timed downhill simulation, `npm run bench:rider` for rider construction and posing, and `npm run bench:world` for chunk preparation, triangle counts and batching.

## Inside the game

Three.js draws the scene. Rapier advances physics at 120 Hz, and the renderer interpolates the rider between steps. The world streams in sections as you descend. Web Audio synthesizes the wheels, trucks, rails and snow under the board.

| Working on | Start here |
| --- | --- |
| Riders, trick animation and board movement | [Player code and character authoring](src/player/README.md) · [Rider balance and arm motion](docs/rider-cruising.md) |
| New streets, districts and rideable buildings | [World code](src/world/README.md) · [Environment authoring](docs/environments.md) · [Architecture as riding terrain](docs/world-interactions.md) |
| Terrain contact, wall rides and measurements | [Riding surfaces and world scale](docs/physics-surfaces.md) |
