# Frame timing

These runs used a 16 GB Apple M6, the Metal WebGPU backend and Playwright Chromium 159.0.8154.6 in headless mode. The browser scheduled frames at 60 Hz. These runs were on Balanced at 1920 × 1080, with device scale 1. The internal render width stayed at 1920 throughout. The means ranged from 59.98 to 60.00 FPS. The 99th percentile frame interval was 16.8 ms in each run.

| Event | Car | Weather | Camera | Frames | Over 25 ms | Longest, ms |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Moon over Tsukimi | R32 | Storm | Chase | 18,525 | 2 | 33.4 |
| Aoi Cup | NSX | After rain | Chase | 12,750 | 0 | 16.8 |
| Ginza street race | RX-7 | Night | Chase | 15,094 | 1 | 33.3 |
| Over the rooftops | S15 | Storm | Chase | 5,568 | 0 | 16.8 |
| Lantern circuit | S15 | Night | Chase | 13,315 | 0 | 16.8 |
| Nanko Grand Prix | R32 | Storm | Cockpit | 18,285 | 1 | 33.3 |
| Nanko Grand Prix | R32 | Night | Cockpit | 18,325 | 0 | 16.8 |
| Seven hairpins | S15 | Clear | Chase | 6,671 | 0 | 16.8 |
| Nanase downhill | RX-7 | Storm | Chase | 6,908 | 0 | 16.8 |
| Cedar slalom | S15 | Storm | Chase | 3,036 | 0 | 16.8 |
| Kasane downhill | AE86 | Clear | Chase | 10,176 | 1 | 33.4 |
| Tsubaki sprint | Evo IV | Night | Chase | 7,412 | 1 | 33.3 |
| Closing time | Evo IV | Night | Chase | 5,245 | 2 | 33.3 |
| Nanase tandem | S15 | After rain | Chase | 6,639 | 1 | 33.4 |
| Ginza with damaged bodywork | RX-7 | Night | Chase | 14,836 | 2 | 66.6 |

The table records development builds as each area was tested. It measures the interval between browser animation callbacks from the race start signal through the finish. It excludes loading and countdown. It does not establish input latency, physical display timing, maximum uncapped FPS or performance on other GPUs. The six-car races include mirrors in cockpit view. The drift run used Expert difficulty and a controller that initiates slides at corner entry. It scored 33,055 points across the seven turns.

## Six cars on wet asphalt

After the interior rebuild, Ginza averaged 59.92 FPS with 20 intervals above 25 ms. Nineteen occurred at the start or approaching the first corner. I replayed those positions with identical steering inputs and a fixed camera. At 377 m, the GPU took 16.64 ms on average.

In that build the renderer kept full bodywork at middle distances while switching the cabin to its simpler mesh. The vehicle shaders skip the movement code for scenery and pedestrians. The road pass tests where reflective pavement is visible and writes the nearest reflected surface to the depth buffer before evaluating the lighting. In the same bend, GPU time fell to 15.13 ms. The two depth tests together saved 1.2 ms in a separate comparison. In that image, 19 of 2,073,600 pixels changed by more than 25 levels in any colour channel.

I repeated the driving test. Both runs took 251.59 seconds of simulation time. The second run averaged 60.00 FPS, rounded to two decimal places. One frame took 33.3 ms, about 1,974 m into the race. Frame intervals at the start and first corner all stayed under 25 ms.

## Tsubaki sprint

The first 3.59 km run through the new village averaged 58.61 FPS. The render width fell to 1,764 pixels, and 171 frames took more than 25 ms. The 99th percentile was 33.3 ms. The lake reflection pass drew hundreds of thousands of triangles even where boathouses hid the water.

The renderer now checks water coverage in the previous frame's light meter. It restricts the reflection camera to the visible area with a margin for motion and waves. A depth pass draws the opaque house walls before shading. A separate pipeline renders the trees and ground cover with the same lighting model.

With those changes, the same controller and car completed the race in the same 123.56 seconds. The second run averaged 59.99 FPS. One frame at 2,931 m took 33.3 ms. The other 7,411 were below 25 ms. Both runs include the HUD, driving effects, opponent and synthesized audio.

## Inside Nanko

The first four stationary views of the night descent ran at 46.9 to 58.1 FPS. The garage was drawing parked cars and structural steel through the concrete floors. The [visibility tests](../src/render/park-sight.ts) project each part's bounds against the slabs, the central wall and the inclined ramp. Ramps use a flat plane only over their stretch of constant grade. The stairwell stays open. Secondary views also use simpler meshes for the frame away from the camera.

The same four positions reached 58.7 to 60.0 FPS. For a separate check of the visibility change I compared 23 pairs of stills with the same weather, time and sampling pattern. Nineteen matched exactly. In the other four, seven pixels had a channel difference above 25 on a scale of 0 to 255. A complete night descent took 87.47 seconds. Two frames near the third ramp took 33.3 ms.

## Nanase tandem

Two drifting cars on the wet descent took 110.66 seconds. The first run averaged 59.06 FPS and 104 frames exceeded 25 ms. A fixed camera 558 m into the stage took 18.61 ms per frame on the GPU. In the forest, close branches and the bamboo understory were drawn again for each shadow and reflection.

Distant bamboo now keeps the silhouette and uses fewer leaves. Balanced reuses a depth map of densely wooded areas for up to four frames. It refreshes sooner for changes in light or viewpoint. Cars and the other moving shadows still update every frame. At the same camera the mean GPU time fell to 14.86 ms. High detail and Photo mode redraw the trees.

The next complete drive averaged 59.99 FPS. Another run with the six spectator terraces built and the event crowd present produced the same result. Both had one 33.4 ms interval near the entry to the last bend. All three runs scored 597 points out of 700 with no contact.

## A wet start in the cockpit

The R32 with the new windscreen averaged 59.76 FPS on the 6.22 km Nanko race. Of 65 intervals over 25 ms, 64 occurred in the first 600 metres. The first interval above 25 ms lasted 183 ms. Switching off the glass effect saved 0.11 ms of GPU time at 298 metres. The significant cost came from rasterising the player's own car behind the dashboard.

Cockpit and hood views now draw from [a shorter list of triangles](../src/render/saloon.ts). The renderer keeps every triangle crossing the cut at the cowl. The GPU still clips their edges. All 28 comparisons at 1280 × 720 matched pixel for pixel. They included both forward views in all seven cars.

| Position on course | Mean GPU time before | Mean GPU time after |
| --- | ---: | ---: |
| 5 m | 17.44 ms | 14.34 ms |
| 298 m | 17.34 ms | 14.15 ms |
| 570 m | 18.05 ms | 14.66 ms |

The repeat run added water on both door panes. It averaged 60.00 FPS at 1920 × 1080 over 304.75 seconds. The longest interval was 33.3 ms at 1,665 m. The launch hitch did not repeat, so the timings do not establish its cause.

## Panel and wheel detail

The [impact check](../tools/impact.mjs) drives into both rails, restores particle motion from the recording and reads back two drivers' panel geometry. The [GPU cache](../src/render/sheets.ts) stores positions and surface normals. It refreshes after hits, car changes and movement of the retractable lights. A second index list, built in [Blender](../tools/blender/panels.py), keeps the panel seams fixed as a car moves away. Each of the seven lighter [wheel castings](../tools/blender/rolling.py) matches its full-size counterpart's tyre radius and spoke profile.

To test a busy frame I applied five cosmetic impacts to each of six cars. At 377 m in the night race, the mean GPU frame time went from 16.25 to 15.75 ms. In the chase view at the wet start of Nanko Grand Prix the mean fell from 16.20 to 15.76 ms. Both fixed views went from 58.29 to 60.00 FPS. These measurements each cover 101 frames after warm-up. The second set of tests included the smaller wheels, cached panel shapes and intermediate bodywork.

With all 30 impacts in place, a complete 4.97 km run through Ginza averaged 59.99 FPS. The two longer intervals fell at the start and at 2,040 m. The trace showed no main-thread task over 50 ms or individual simulation step, render submission or visibility pass over 12 ms. I repeated the stretch from 1,800 to 2,333 m with the same controller and damage. All 1,633 intervals were at most 16.8 ms.

## A missed frame at the market

After the shop rebuild I measured another long interval near 2,040 m. It only appeared after starting from the grid. A Chromium timeline at 101.65 seconds caught a major garbage collection taking 57.0 ms on the main thread. It reduced the JavaScript heap from 499 MB to 323 MB. The simulation and GPU command recording took 3.6 ms on the next frame. That identifies one stall at the corner. It does not tell us what delayed the start.

The [scenery cache](../src/render/scenery.ts) now stores the map in numeric arrays and recycles Three.js objects as their cells leave view. It retains double precision for positions, bounding spheres and the distances used for tree transitions. The 14 before and after views at 1440 × 810 matched byte for byte, including the forest, the wet bridge, the cockpit and both levels of a parking ramp. In the same six-second tracing window, major collections fell from one to zero and minor collections from 16 to five.

## Starting a drive

A [worker](../src/render/assemble.worker.ts) now builds the roads, places scenery and prepares the canopy shadows. It transfers the packed objects back to the browser, where the renderer releases each source buffer when its GPU upload finishes. I compared 22 fixed views before and after the move, including the driving seat, shop fronts, mist and spectator terraces. They matched pixel for pixel.

I measured the main browser target at the menu with [the startup test](../tools/startup.mjs). The JavaScript heap fell from 468 MB to 67 MB and the backing stores for arrays and other external data fell from 1,315 MB to 202 MB. These measurements exclude GPU allocations, the worker's own memory during construction and the rest of the browser. The release check exercised the same code through a local web server and as a standalone file with networking disabled.

With 30 impacts across the Ginza grid, the next full run averaged 60.00 FPS over 14,839 frames. The one interval over 25 ms lasted 33.3 ms, 83 ms after the signal. The 99th percentile interval was 16.8 ms. The main target's backing stores rose from 202 MB to 220 MB over the four-minute run, which includes recording the race.

## Pass specialization, startup and packaging

A second pass cut GPU frame times at busy views, shortened startup, reduced backing-store memory and shrank the website and offline downloads. Each timing below is the median of three runs on the same 16 GB Apple M6 in Playwright Chromium 159.0.8154.6 with the Metal WebGPU backend at 1920 x 1080 on Balanced, except the baseline rain town view which was a single run. These measurements do not cover other GPUs, GPU-side VRAM allocations or real internet transfer latency.

Solid shadow casters now use depth-only pipelines and static vertex shaders. The main pass and water reflection pass run a depth pre-pass before discard-free solid opaque pipelines, with dedicated pipelines for road, urban, terrain and glass batches and a switch table in the built material shader.

| Fixed view (`FRAMES=101`) | Mean GPU before | Mean GPU after | Speedup |
| --- | ---: | ---: | ---: |
| Ginza night, six cars, 377 m | 16.71 ms | 13.36 ms | 1.25x |
| Bridge forest water, 152 m | 18.35 ms | 12.11 ms | 1.52x |
| Nanko wet cockpit, 298 m | 14.35 ms | 11.27 ms | 1.27x |
| Rain town, 636 m | 11.40 ms | 8.35 ms | 1.37x |

On the CPU side, normal Drift school lessons now skip constructing and ticking the hidden comparison vehicle unless the lab mode is active. Seven runs of 600 ticks in Node fell from 3.40 ms to 0.92 ms (5.67 to 1.53 us per tick, including road query optimizations; paired comparison mode on the same build took 2.55 ms). Removing per-frame allocations and string lookups in `DrawList` and `Renderer` lowered 60-frame mean render CPU time from 0.86 to 0.78 ms on Ginza and from 1.45 to 1.38 ms on Bridge, with `prepare()` falling from 0.673 to 0.613 ms and from 1.317 to 1.14 ms.

For startup and memory, [unpack.worker.ts](../src/render/unpack.worker.ts) now downloads or decodes and unpacks the model archive off the main thread while parallel workers compute 16-row stripes of the 3.9M-cell elevation grid. Terrain elevation, road queries, storefront placement, bird obstruction checks and scenery packing were also tightened. On-the-fly terrain ridge bounds, a single-byte water depth cache, a smaller initial `DrawList` buffer and compact per-cell scenery packing reduced external `backingStorageSize` at the menu from 196.57 MB to 133.33 MB (1.47x smaller, measured by `NO_SHOT=1 node tools/startup.mjs`). Startup time to the ready menu fell from 5,980 ms to 4,652 ms in dev mode, from 6,134 ms to 4,573 ms in `check:release` site mode and from 6,873 ms to 5,334 ms in `check:release` offline mode.

For download size, lossless WebP and adaptive PNG recompression, gzip level 9 for the KSM3 mesh stream, Base122 encoding with asset deduplication in `Play.html`, and stored ZIP entries for precompressed assets reduced `dist/` from 135.72 MB to 114.38 MB, `Play.html` from 173.27 MB to 132.46 MB and `Kasane-Site.zip` from 128.31 MB to 108.19 MB with zero extra pixel diffs across all eight fixed reference views. A separate, isolated lossy WebP pass on 13 pure-RGB albedo bakes and 37 foliage cutouts (keeping all 15 non-color slope, normal and data maps plus `signs.png` and `names.png` lossless) further reduced `dist/` to 97.85 MB (89.20 MB excluding `Compare.html`), `Play.html` to 108.66 MB (1.59x smaller) and `Kasane-Site.zip` to 91.65 MB, with 52.61 to 70.06 dB PSNR across the eight reference views.

## Repeat a run

From the game directory, with dependencies and Playwright Chromium installed, run one command at a time. Leave the machine on power and close other GPU-intensive applications.

```sh
STAGE=0 CAR=0 WEATHER=1 DIFFICULTY=2 PACE=.92 NAME=woodland node tools/benchmark.mjs
STAGE=15 CAR=2 WEATHER=2 NAME=forest node tools/benchmark.mjs
STAGE=19 CAR=4 WEATHER=0 NAME=lake node tools/benchmark.mjs
STAGE=20 CAR=1 WEATHER=3 DIFFICULTY=2 PACE=.929 NAME=finishLine node tools/benchmark.mjs
STAGE=20 CAR=1 WEATHER=3 DIFFICULTY=2 PACE=.929 SCARS=1 TRACE=1 NAME=panelStreet node tools/benchmark.mjs
STAGE=20 CAR=1 WEATHER=3 DIFFICULTY=2 PACE=.929 SCARS=1 TRACE=1 HEAP=1 NAME=streetWorker node tools/benchmark.mjs
node tools/startup.mjs
STAGE=20 CAR=1 WEATHER=3 DIFFICULTY=2 PACE=.929 SCARS=1 TRACE=1 FROM=1800 UNTIL=2333 NAME=panelMarket node tools/benchmark.mjs
STAGE=20 CAR=1 WEATHER=3 DIFFICULTY=2 PACE=.929 SCARS=1 PASSTRACE=1 TIMELINE=98,104 HEAP=1 NAME=streetHeap node tools/benchmark.mjs
STAGE=20 CAR=1 WEATHER=3 PACE=.929 DIFFICULTY=2 VIEW=chase PLUME=1 AT=377 VARIANT=contacts FRAMES=101 node tools/profile.mjs
STAGE=32 CAR=5 WEATHER=2 NAME=roofs node tools/benchmark.mjs
STAGE=42 CAR=5 WEATHER=3 NAME=lantern node tools/benchmark.mjs
STAGE=26 CAR=2 WEATHER=2 VIEW=3 NAME=storm node tools/benchmark.mjs
STAGE=26 CAR=2 WEATHER=3 VIEW=3 NAME=nanko node tools/benchmark.mjs
STAGE=29 CAR=5 WEATHER=1 DIFFICULTY=2 PACE=.82 NAME=nanase node tools/benchmark.mjs
STAGE=30 CAR=1 WEATHER=2 DIFFICULTY=2 PACE=.935 NAME=stream node tools/benchmark.mjs
STAGE=43 CAR=5 WEATHER=2 DIFFICULTY=2 PACE=.839 NAME=mill node tools/benchmark.mjs
STAGE=47 CAR=3 WEATHER=3 VIEW=0 DIFFICULTY=2 PACE=.916 NAME=westVillage2 node tools/benchmark.mjs
STAGE=49 CAR=3 WEATHER=3 VIEW=0 DIFFICULTY=2 PACE=.961 NAME=deckNightA node tools/benchmark.mjs
STAGE=52 CAR=5 WEATHER=0 PACE=.824 DIFFICULTY=1 NAME=standsDuoA node tools/benchmark.mjs
```

The [benchmark](../tools/benchmark.mjs) records timing, resolution, slow frames and local peaks in the number of visible objects, triangles and draw calls. Find each JSON report under `artifacts/` with the name supplied on the command line. The [film recorder](../tools/film.mjs) advances at fixed intervals so that a slow frame never changes the driving line in a shot. Use the real-time benchmark for speed comparisons.
