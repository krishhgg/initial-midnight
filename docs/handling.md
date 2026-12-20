# Initial Midnight driving test

> B13 is now the game's default handling. These notes record the tests behind that choice, when a normal launch still started on the original A model. The builds, videos and telemetry linked under `release/` are local build outputs and are not stored in the repository. Run `npm run build`, then open `release/Play.html#lab` for the Handling test menu.

[Open the latest game](../release/Play.html) in Chrome or Edge with WebGPU and hardware acceleration enabled. It runs offline. The [website bundle](../release/Kasane-Site.zip) contains the deployable site. Both start on **A**, the original physics. B13 is the newest optional comparison. The test uses separate garage, record and ghost storage. The original game stays in its own worktree.

## Try the AE86

[Start B05 vs B13](../release/AE86.html) opens the dry test with B13 on the Drive button. Press **Enter** or the controller's **A** button. Use **V** or **Y** to restart on B05 and switch back. The normal game and the archived versions still start on A.

In one successful keyboard run I coasted until the road started to turn, about 2.33 seconds after GO. I pressed **D + Space** for 0.23 seconds, then **D + W** for 4.14 seconds. I released D and kept W down to the finish. B13 scored 4,347 points. B05 touched the outside rail with the same inputs. Use the bend and the exit markers as cues. Small timing differences can change the line.

[Compare any two versions](../release/Compare.html) by picking a car, weather and two names above the graph. **Drive** opens that setup in another tab. The right side of the graph starts on the Drive button. **Back** cancels the draft. The website has the same viewer at `Compare.html` next to `index.html`.

### Set up a test in the game

1. Choose **Handling test** on the home screen. Pick AE86, Nanase 01, Auto entry speed, Clear, Full steering assist, Automatic and Factory. If your saved tune is already Factory, leave **Garage · Factory** selected.
2. Pick B13 on the **B version** row. **Compare with** selects A or another saved version. Press **V** or **Y** to choose the side you want to drive. Check the label on the Drive button. Confirm with Enter or the controller's A button.
3. Coast to the first right bend. Steer right as you tap the handbrake for roughly a quarter of a second. Let go of the handbrake and hold the throttle while keeping the steering in. On keys, use D with Space, then D with W. On a pad, use the left stick with X, then the stick with RT.
4. On the next attempt, briefly steer left with the throttle still down. Then try a short lift while keeping the wheel turned. The longer you lift, the more the angle should close. Ease the steering when the road opens.
5. Use **V** or **Y** on the road to restart the same approach on the other model. Use **R** or click the left stick to retry. To compare directly against B05, choose **Test setup** while paused or on the results screen and set **Compare with** to B05.

| During the test | Keyboard | Gamepad |
| --- | --- | --- |
| Restart the same corner on the other model | V | Y |
| Restart on this model | R | Left stick click |
| Cycle paired car, instructor and hidden guide | K | View |
| Swap between the two replays at the same time | K | View |
| In free roam, save or clear a moving start | K | LB + View |
| In free roam, switch model and return to a saved start | V | LB + Y |
| Show telemetry | I | Use the options menu |

In free roam, set the marker before braking. It captures momentum, wheel speeds, steering input, spring motion, traffic, weather and the clock. Without a marker, changing models in free roam keeps the car moving. A test tune lasts only for that hairpin. Running the experiment does not promote the B model to the startup default.

## Read a run

The second car gets the exact same processed controls at 120 Hz. It cannot collide with you. After the run choose **Compare replays**. Pause at a correction and switch views to see where the same input put the other car. The paired statistics end at the first barrier touch or when either run finishes. A light brush counts even when it causes no damage. The CSV retains the first contact row with `clean=0` so the end is explicit.

Choose **Save telemetry**, then [open the offline viewer](../release/Compare.html) and select **Open game CSV**. The file stays local. Drag along the chart or use the range slider to check the controls at each sample. The built-in runs compare any two models on the first hairpin in the dry or rain. The CSV view shows the two models that actually ran. It opens about 1.2 seconds after handbrake release when the file contains a tap.

The most useful feedback is the car and version, how long you held the handbrake, whether you used a keyboard or pad, and where the car went when you lifted or countersteered. The CSV can supply the exact control timing. Its `driven` field marks the car you controlled. The `a_` and `b_` measurements always refer to `baseline` and `candidate` respectively, even after a swap. The viewer reads old exports without a baseline column as comparisons against A.

### Watch the same inputs in the game

* [AE86 full three-star run](../release/AE86-finish.mp4) with the standard game HUD, key indicators and finish screen. The [recorded CSV](../release/AE86-live.csv) covers the shared interval up to the first B05 contact. After steering release, W stayed down through the B13 finish. The replay matched all 1,167 simulation steps on the driven car.
* [AE86 in the dry and rain, B05 vs B13](../release/AE86-B05-B13.mp4). A 0.225 second tap followed by full throttle and steering on Nanase 01 and 06.
* [A vs B13 in three cars](../release/Kasane-A-B13.mp4). An AE86 keyboard run after rain, Evo IV in the wet on simulated gamepad input and S15 in the dry on keys.
* [AE86 correction, B12 vs B13](../release/AE86-correction.mp4). A brief steering reversal while the throttle stays down.

The side-by-side films show the game rendered at 60 frames per second with an instrument strip for each car. Both sides receive the same 120 Hz controls. The first clip of A vs B13 replays keyboard events from the offline game. The other clips use scripted controls. The video tool checks speed, angle, yaw, rack, gear and road offset against separate simulations and rejects contact in these clips. They show selected portions of corners. The event tests below run to the finish.

## Playable history

Each link opens its own saved offline build. Early builds have fewer comparison tools. [Play.html](../release/Play.html) contains all thirteen editions and supports direct comparisons between any two of them.

| File | Main change |
| --- | --- |
| [A in the current game](../release/Play.html) | Original handling, selected at launch |
| [B01](../release/Kasane-B01.html) | First steering and grip experiment |
| [B02](../release/Kasane-B02.html) | Gear protection, rack response and differential |
| [B03](../release/Kasane-B03.html) | Progressive tire force near the grip limit and damped load transfer |
| [B04](../release/Kasane-B04.html) | Front clutch response and torque distribution in all-wheel drive |
| [B05](../release/Kasane-B05.html) | Earlier calibration that felt floaty in an AE86 slide |
| [B06](../release/Kasane-B06.html) | Power delivery at the start of a slide |
| [B07](../release/Kasane-B07.html) | Lateral force reserve and lift response |
| [B08](../release/Kasane-B08.html) | Rear wheel slip and recovery tuning |
| [B09](../release/Kasane-B09.html) | Power and steering limits during ordinary grip driving |
| [B10](../release/Kasane-B10.html) | Greater rear support under sustained power |
| [B11](../release/Kasane-B11.html) | Calibration on held-input mountain runs |
| [B12](../release/Kasane-B12.html) | Long dry and wet slides, with a sharper response to opposite lock |
| [B13](../release/Kasane-B13.html) | Finer powered corrections, partial assist response and all-wheel clutch timing |

## What changed in the car

The force solver follows each wheel's rotational speed and contact velocity. The B models let lateral force build over tire travel and smooth the approach to the combined force limit. The suspension carries part of a load change immediately. The rest follows the roll and pitch response of the sprung body. The limited-slip differential exchanges torque across an axle. It has a separate response under drive and coast.

In B05 the rear wheels could keep spinning fast after a handbrake release. The car rotated, but the rear axle contributed less force to bending its path. B13 reserves some tire force for cornering while both driven tires are slipping. Full power can sustain a drift. A lift reduces the drive torque and brings the rear tires back into grip. The speed cost is visible in the data below.

When the driver taps opposite lock under power, front-wheel alignment now softens the initial correction. Keeping the input held gives a stronger change of direction. Sport steering gains extra alignment as the tires load up. Full and Off get no contribution from that extra term. Off still uses the physical steering rack, suspension and tire model. Automatic shifting can hold a gear through a slide. The manual gearbox stays under driver control.

The R32 and Evo IV use different front torque shares. Pulling the handbrake uncouples the front axle, then torque returns as the clutch closes. The Evo calibration lets it finish rotating through a wet entry before the front tires pull it straight. There is no road-following target in the car solver. The test driver that knows the road is separate.

## What the tests measured

All figures below come from Initial Midnight. The [source observations and estimated targets](driving-references.md) separate things visible in outside footage from design choices. The Forza and GTA clips do not reveal their tire coefficients, assistance settings in every case or underlying algorithms.

### Holding a drift in the AE86

On Nanase 01 in the dry, coast to 1 m past the bend marker at 66.7 km/h. Apply full right steering and the handbrake for 27 ticks, then keep the steering held with full throttle. The 3.5 second interval starts with the first tap. The means use samples from tick 145 onward to isolate the sustained slide. Positive offset is toward the inside of this bend. No car touched a rail during this interval.

| Measurement | A | B05 | B12 | B13 |
| --- | ---: | ---: | ---: | ---: |
| Mean sideslip | 30.9° | 32.3° | 25.3° | 25.6° |
| Peak sideslip | 33.0° | 37.4° | 31.2° | 31.4° |
| Peak yaw rate | 81.6°/s | 70.7°/s | 72.0°/s | 72.2°/s |
| Mean rear longitudinal slip ratio | 0.620 | 0.732 | 0.321 | 0.321 |
| Mean rear lateral force divided by rear load | 0.516 | 0.516 | 0.659 | 0.655 |
| Mean acceleration across the path | 0.807 g | 0.821 g | 0.880 g | 0.879 g |
| Speed after 3.5 s | 69.8 km/h | 67.2 km/h | 61.8 km/h | 62.1 km/h |
| Speed retained | 104.7% | 100.7% | 92.7% | 93.0% |
| Final offset from centre | −2.16 m | +0.27 m | +1.49 m | +1.50 m |

The rear of B13 carries more of the lateral load and the path bends more sharply. The trade is 5.1 km/h less speed than B05 at the end of this interval. The slip ratio here is the magnitude of the mean signed rear wheel slip. The viewer reports mean absolute slip per wheel, expressed as a percentage. Path acceleration uses the direction of travel so turning the body alone cannot improve it.

In steady rain, the same right turn started at 57.7 km/h. B05 averaged 35.6° and reached 62.8 km/h. B13 averaged 26.6° and reached 56.2 km/h. The second corner in the film is a different test, Nanase 06 in rain.

### Adjusting the line

* **Throttle.** A flat-course AE86 trial at 64.8 km/h used the same partial stick input and a handbrake entry. Throttle of 36%, 52%, 68%, 84% and 100% produced mean angles of 0.3°, 0.7°, 7.8°, 14.6° and 20.9° in B13. Below roughly half throttle this particular slide closes. The break point changes with gear, speed, tires and steering.
* **Countersteer.** On the flat, reverse steering for 0.225 s at 2.15 s while holding full power, then turn in again. B12 fell to 4.5° and reached only 5.7° after 2.4 s. B13 fell from 24.6° to 12.9° and returned to 25.7°. The filmed correction uses a different road and a shorter 0.18 s input.
* **Lift.** In a damp offline run the handbrake stayed on for 28 ticks. I replayed the next 204 ticks of throttle and right steering, then released both. At 0.60 s after release the AE86 still had 21.3° in A, 22.9° in B05 and 5.1° in B13. A separate dry flat test measured 0.62 s to settle in B13, using 3° of slip and 6°/s of yaw as the limits.
* **Steering and transitions.** A partial stick command at 86.4 km/h reached 90% of steady yaw rate in 0.25 s on the AE86. In a linked entry the body crossed from +10° to −10° in 0.40 s and kept 92.7% of its speed. A separate S15 test in direct steering took 0.63 s for the rear plate to cross the central screen band, down from 0.77 s in B05. That is still slower than the sampled 0.37–0.53 s in the [Meihan clip](https://medal.tv/games/forza-horizon-6/clips/mVRLKr8zo8eCoQmzP). Camera motion and vehicle sideslip measure different things.

### Differences across the garage

These are in-game measurements with the factory setup. The acceleration test uses launch assist. The stop begins at 100 km/h and ends when the car falls below 0.25 m/s. The held angle is a dry flat-course keyboard test at 64.8 km/h, sampled from 1.4 to 3.6 s. The link uses a separate partial stick sequence at 91% throttle.

| Car | 0–100 km/h | Dry stop | Rain stop | Held angle | Linked transition |
| --- | ---: | ---: | ---: | ---: | ---: |
| AE86 | 7.87 s | 41.8 m | 54.0 m | 26.3° | 0.40 s |
| RX-7 FD | 5.43 s | 39.5 m | 49.8 m | 25.5° | 0.40 s |
| GT-R R32 | 5.22 s | 40.3 m | 50.8 m | 21.6° | First slide faded |
| Evo IV | 4.91 s | 39.6 m | 50.6 m | 22.5° | 0.44 s |
| NSX | 5.87 s | 38.3 m | 47.6 m | 24.1° | 0.45 s |
| Silvia S15 | 6.08 s | 41.4 m | 54.1 m | 27.1° | 0.39 s |
| Supra | 5.73 s | 40.2 m | 52.4 m | 25.4° | 0.40 s |

The R32 straightened below 10° before the reversal on that stick input. It reached the other side, but the test does not count it as a continuous link. It did link in manual second gear with steering assist off and the Drift tune. The [measurement file](handling/measurements.json) also contains the front load under trail braking, steering rise time and per-car recovery.

### Wider validation

| Scenario | A | B05 | B12 | B13 |
| --- | ---: | ---: | ---: | ---: |
| AE86, up to 3.5 s held, no contact out of 84 | 69 | 80 | 84 | 84 |
| AE86, up to 5 s held, no contact out of 84 | 27 | 19 | 73 | 73 |
| AE86, randomized tap and entry, no contact out of 112 | 79 | 88 | 90 | 90 |
| Standard hairpins cleared out of 294 | 248 | 294 | 294 | 294 |
| Shifted input timings cleared out of 882 | 817 | 865 | 880 | 882 |
| Randomized hairpins cleared out of 392 | 317 | 364 | 389 | 389 |
| Runs with any rail touch in the same 392 | 50 | 28 | 5 | 5 |
| Runs with a hard impact in the same 392 | 40 | 14 | 1 | 1 |
| Grip runs over 10° peak slip out of 224 | 172 | 117 | 0 | 0 |

The 84 held runs use seven bends, three surfaces and taps of 0.15, 0.225, 0.29 and 0.35 s, rounded to 120 Hz ticks. Measurement stops at the bend exit if it comes first. The 112 uncorrected runs also vary entry speed by up to 4.5 km/h, turn-in, water and throttle overlap. B13 still had 20 hard impacts there, one more than B12. Holding full lock for too long can drive the car into a barrier.

The school driver responds to the road at fixed intervals, so its controls can diverge between versions. A pass requires the corner score and no spin or hard impact. It can include a light brush. B13 recorded zero touches on the standard and shifted tests. The separate 392 trials use seed 9081567, seven cars, seven corners, four tunes, keyboard and simulated gamepad, varied water, entry speeds, reaction times and three steering assists. That seed was excluded from calibration. The grip runs use powered turns and lane changes at 79 to 169 km/h with no handbrake.

The [event runs](handling/events.json) use the existing gameplay driver. Each of A, B12 and B13 won 55 runs covering all 54 events with one repeat in different weather. A touched the rail 18 times across three routes. B12 and B13 recorded no rail touches or spins. The course-following driver is separate from the player controls.

### Input and frame checks

The release tests used Chromium with the normal Gamepad API and a simulated standard controller. The AE86 scored 716 points in the dry and the R32 scored 382 in rain. Their CSVs covered 1,022 and 656 clean control samples respectively before the paired recording stopped. The tests verified 56 steering values and 63 throttle values on the AE86, and 46 and 34 on the R32, rounded to three decimals. They also checked dual-motor vibration requests. Actual controller hardware, stick feel and vibration strength still need hands-on testing.

The [frame test](handling/timing.json) ran on an Apple M6 with 16 GB RAM, headless Chromium 159.0.8154.6, Metal WebGPU and the default adaptive quality setting. It counted 3,555 rendered frames in A and 3,556 in B13. Internal resolution stayed at 1920 × 1080. I ran each case in A, B13, B13, A order. The dry S15 and wet AE86 used matching control tapes with the paired simulation active. The third case was a race in the RX-7 after rain.

Both versions averaged 60.0 FPS by wall time. Browser animation timestamps had a worst per-run 95th percentile of 16.8 ms. The elapsed time between actual callbacks varied more. The largest per-run 95th percentile was 24.0 ms for A and 22.6 ms for B13. No measured interval exceeded 25 ms. The simulation portion of B13 had a 95th percentile of at most 0.1 ms per frame. The browser's 60 Hz schedule limits this test. It excludes loading, shader warm-up and offline video encoding. Performance on other laptops remains unmeasured.

## How B13 was chosen

The optimizer mutates groups of tire, steering, body and drivetrain settings, keeps a small set of best scores, then shrinks its search radius. Candidate order and random draws come from the seed. A checkpoint includes the starting model, current best, recent finalists and random draw count. Training and independent checks use separate driving cases. A lower penalty is better. Absolute scores cannot be compared across levels with different objectives.

* The [long slide search](handling/B12.json) included 4,199 proposals with seed 48719. Its training penalty fell from 8.897 to 2.761. B12 held the slide well, but a short steering reversal could end it.
* The [steering search](handling/B13.json) added a load-sensitive response to short powered corrections. Seed 70837 ran 154 generations of 15 proposals. The penalty fell from 4.382 to 3.528. The last 26 generations reduced it by 0.41%. The independent score worsened from 3.449 to 3.556. The starting point already included a new alignment term. The file records the parent name during the search.
* The [clutch and assist tests](handling/B13-final.json) screened 113 front clutch settings. After the coarse grid, eight progressively smaller searches found no additional reduction. The independent clutch penalty fell from 0.859 to 0.127. The overall independent score recovered to 3.474. A further Sport adjustment reduced touches from 61 to one in 882 shifted Sport trials and raised clears from 864 to 882. Drift assist had one fewer clear, 881 out of 882, with no contact. The [released model](../src/sim/B13.json) includes these settings.
* I checked [406 more proposals](handling/B13-trial.json) close to B13. The best improved its training score by 0.17% but worsened the independent score from 3.4741 to 3.4750. It cleared 388 out of 392 on a fresh randomized suite with seed 1203157, against 389 for B13. The mean dry circle angle changed by 0.002°. I kept B13 as the optional model and saved the trial separately.

The original A still starts every normal launch. The [comparison with the preserved simulation](handling/original.json) found matching state over 340,883 steps in 231 drives, including wheel arrays and spring state. The experiment uses separate browser storage.

I also loaded the [archived simulations](handling/editions.json) from their saved Git revisions. I compared each edition with its current selectable version using the same 231 drives. The first pass found a rounding difference in B01 during a partial-assist steering input. Restoring its original yaw damping multiplication order removed it. The separate three-star AE86 input sequence reached B05's outside rail on the same tick in the archived and current versions. Both B12 and B13 cleared the bend with that sequence. Other inputs and other cars can produce different results.

## Repeat the checks

Run these commands from the game directory. The browser checks use Playwright Chromium with WebGPU. The film tools also require FFmpeg. The release directory holds the local builds and recordings. The numbered builds stay intact when the current game is rebuilt.

```sh
npm run build
npm test
npm run check:handling
npm run check:editions
npm run check:release
npm run check:game
npm run handling:measure
npm run handling:refine
ALL=1 node_modules/.bin/tsx tools/handling/stages.ts
node_modules/.bin/tsx tools/handling/performance.mjs
node tools/handling/direct.mjs
TAG=direct node tools/handling/viewer-test.mjs
node_modules/.bin/tsx tools/handling/pad.mjs
node_modules/.bin/tsx tools/handling/finish.mjs
```

The archive check reads the saved simulation revisions from Git. Use a full checkout with the experiment history. The measurement command writes `artifacts/measurements.json`. The refinement command keeps its checkpoint in `artifacts/B13-nearby.json`. Run it with `RESUME=1` to resume a partial search. The comparison against a fresh seed goes to `artifacts/B13-nearby-check.json`. These tools leave the active physics and the selected experiment unchanged. The real-time browser checks allow input timing to vary with the frame clock. The films use fixed steps for repeatability.
