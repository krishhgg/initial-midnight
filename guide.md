# Initial Midnight

A single-player mountain driving game for desktop and laptop browsers, inspired by Initial D and Midnight Club. It is set on Kasane Pass and the towns below it. Take the AE86 from the summit shrine to the lake, drive through the shops at night, or race six cars across the bay. There are 92.8 km of connected roads, 46 map destinations and 54 events. You can drive between the different areas without a loading screen.

## Play

The game needs a recent desktop Chrome or Edge with hardware acceleration and WebGPU. It has no touch controls and no WebGL fallback. Build it first, since the repository does not store the built game.

```sh
git lfs install
git clone https://github.com/krishhgg/initial-midnight.git
cd initial-midnight
npm ci
npm run build
```

Git LFS holds the model archive and the Blender library. `npm run build` writes two versions of the game.

* `release/Play.html` is one standalone file with the scenery, cars, menus, engine synthesizer and map inside it. Open it from disk. It runs offline.
* `dist/` is the website. Copy it to an HTTPS static host and serve `index.html` at the root of that directory. Keep the names and the `assets` subdirectory intact. The game streams its model library in slices of up to 8 MiB. Serve the `.bin` files as ordinary binary data. `release/Kasane-Site.zip` holds the same files.

The first load decompresses the models, builds the region and compiles the shaders. Press **Enter** to start driving. A key press or click enables sound.

The browser saves settings, setups, records, unlocked paint and timed ghosts locally. Saves belong to the browser and origin. Private browsing, clearing site data, switching hosts or moving a standalone file can make them unavailable. There are no accounts.

## Drives to try

1. **Learn the hairpins.** Pick Drift school from the main menu. Use C or RB to watch a slow-motion demonstration with a live input display. E or X toggles the guide car. Try one corner at a time, with R or a click of the left stick to repeat a rolling start. Bank 100, 400 and 1,000 points for one, two and three stars. Lesson scores are saved separately from event records.

   **Link all seven.** Open Garage, choose the Silvia Spec-R and select Tune. Try the Drift preset. Open Events, move right to Drift and choose Seven hairpins. Brake on the straight, turn towards the apex and tap the handbrake. Release it as the rear comes around. Countersteer and use short throttle inputs to hold the slide. Each hairpin needs 100 banked points to count. The results show your score for each turn.
2. **Race the pass.** Choose Nanase downhill under Duels. Watch when the RX-7 starts rotating, then use Replay to switch cars and inspect the line. Try the uphill timed run to see how much the grade changes the braking points.
3. **Take the night route.** In free roam, open the map and travel to Sumire alley. Cycle to Night and follow the red tower. For a closed course through the same district, choose Lantern circuit. Events clear ordinary traffic and keep the chosen weather setting.
4. **Try the slalom.** Go to Hoshino Timber on the map, or turn into the driveway on the left just after the sixth bend at Nanase. In Events, choose Cedar slalom for two timed laps. Follow the arrows through the drying shed. The first turn is to the left. The next one is to the right around the logging truck. Check the minimap as you cross the middle.
5. **Cross the western range.** Start at Azami skyline and follow the climb to Katsura summit. The Four hairpins drift event alternates right and left. The red rumble strips before each bend give you a cue to brake and transfer weight. Take Katsura downhill for the full descent past the old railway arches, tea farms and fishing village.
6. **Visit Tsubaki.** Choose Tsubaki lookout on the map. Stop beside the clock, switch to Photo mode and look back along the waterfront to watch the launch return to the pier. For a night run in the other direction, try Tsubaki sprint.

7. **Climb Nanko.** Turn east from Bay Gate at the blue parking sign. All five ramps and nine return bends lead to an open rooftop. In rain, the last ramp and roof are slick. The lift lobbies and parked cars are inside the bends. Try Nanko rooftop for a timed climb, Closing time to race an NSX down or Nine right turns to link slides on the way up.

8. **Chase a drifting car.** Go to Events and select Tandem. Start on Katsura with the RX-7, the Drift setup in Garage and Drift steering in Options. Stay behind the Silvia. Watch its angle in white and yours in yellow. Let the lead car open a gap on the straight, then close it under braking. The blue-green bar below each turn shows your share of the 100 available points. Contact, a recovery or an overtake in the turn wipes that turn. Try Nanase for longer slides and Nanko for nine tight turns in a row.

9. **Follow the river into town.** Set the weather to After rain and choose Shiro falls. The road crosses the river under the blue-green steelwork of Tokiwa Bridge about 1.1 km from the start of the time trial. Follow the road into Mizuno and look for the bathhouse, the laundry and the car on the lift in the workshop. Drive back over the bridge at night for the reflections on the deck.

In free roam, watch the lower doors after putting two wheels on a soft shoulder. A wet shoulder throws mud and the high snow roads pack slush around the arches. Stop under the fuel-station canopy to refuel and clean the car. Each event starts clean. Impacts bend the sheet metal and mark the paint at the point of contact. Recover with R or click the left stick to straighten the car. Body damage is cosmetic. In rain, switch to cockpit view and look across a door while you lower and raise the window.

The map also has a practice yard, snow roads, the Mio car meet and the elevated expressway. Set a route to drive there yourself. At Mio, stop beside a driver's car for their challenge. Wins unlock additional paint choices.

## Controls

Controller names follow the standard Xbox layout. Connect the controller and press a button while the game has focus. Open Controls to see current button prompts and calibrate steering, dead zones, pedals and vibration.

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Accelerate | W or ↑ | RT |
| Brake, then reverse | S or ↓ | LT |
| Steer | A/D or ←/→ | Left stick |
| Handbrake | Space | X or A |
| Switch manual / automatic | B | Options |
| Shift down / up | Q / F | D-pad left / right |
| Clutch | Hold X | D-pad up |
| Change camera | C | RB |
| Look left / right | Comma / period | Right stick |
| Look back | Hold Shift or Z | LB |
| Recover on the road | R | Press left stick |
| Headlights | L | D-pad down |
| Front windows | J | Options, Side windows |
| Weather in free roam | T | Options |
| Garage | G | Y |
| Map | M | View |
| Events / road records | E / U | Pause menu |
| Telemetry | I | Options |
| Photo mode | P | Press right stick |
| Pause / resume | Esc | Menu |
| Mute / restore audio | N | Options |
| Controls / options | H / O | Pause menu |

* **Day cycle** · Open Options and choose Day cycle under Weather. Set Local time with left and right. Each second of driving advances the clock one minute. Try the lakeside at 16:45 and stay until the street lights come on. The pass gets foggy near sunrise and a shower crosses the region after 13:00. Time pauses with the game.
* **Garage** · Change cars and paint with the arrows. Drag to orbit the car, press W to rev and T to tune. Each car retains its own setup.
* **Map** · Drag to pan, scroll to zoom and click a road to drop a pin. F toggles guidance and Enter travels to the selection.
* **Replay** · Space plays or pauses. C cycles camera angles, G changes cars, V hides controls and P opens the camera. Use left and right for five-second jumps, hold Shift for individual frames and use up and down to change playback speed.
* **Photos** · Drag to compose and scroll to zoom. O opens the lens controls. H toggles the guide, V hides the interface and F saves the photo. Let the exposure finish before closing the tab.

## Performance

Balanced targets smooth driving by adjusting internal resolution. Try Performance on a lower-power laptop and High for additional detail. The simulation advances in fixed 1/120-second steps. Frame rates depend on GPU, browser, display refresh, power mode, resolution, traffic and weather. See the [frame timings and repeatable drives](docs/performance.md) for measured results. There is no WebGL fallback. If the launch screen reports that WebGPU is unavailable, check hardware acceleration and use HTTPS or localhost for the hosted version.

## Build

The tested toolchain is Node.js 26, npm, Blender 4.5 LTS and Playwright Chromium. The checked-in model archive and texture bakes are sufficient for local play and website builds. Run commands from this directory.

```sh
npm ci
npm run dev
```

The local site uses `http://127.0.0.1:5194/`. To package the standalone file and website and check both builds, run the following.

```sh
npx playwright install chromium
npm test
npm run check:game
npm run build
npm run check:release
```

The website is in `dist/`. The two portable builds are in `release/`. The release check loads the single-file build offline, then serves the site files through an intercepted HTTPS request at a nested path. It checks startup, actual driving, audio and the absence of development hooks. This test does not publish the game.

## Art and simulation

* [Kasane.blend](models/Kasane.blend) contains the model library. The [Blender scripts](tools/blender/) build the meshes from profiles, curves, hand-specified landmarks and deterministic seeds. Changes to those scripts survive a full rebuild. A rebuild replaces the saved library.
* [Roads](src/sim/roads.ts) define the route geometry and elevation used by the surface mesh, navigation, vehicles, rivals and roadside objects. Three.js supplies geometry, transforms, spatial maths, cameras and frustum operations. [The renderer](src/render/renderer.ts) submits WebGPU passes directly.
* [The simulation](src/sim/dynamics.ts) uses individual wheel speeds, load transfer, combined slip, spring travel, dampers and a speed-sensitive steering rack. The player's car uses the B13 handling profile, the last of 13 tuning rounds recorded in the [handling test notes](docs/handling.md). Add `#lab` to the game's address to bring back the Handling test menu, which compares any two rounds or the original model on the same corner. The [research notes](docs/research.md) show the footage, photographs, vehicle references, assumptions and modelling limits.
* [The sound processor](src/sim/motor.worklet.js) synthesizes the engines. The [weather system](src/sim/weather.ts), road surface and traffic affect sound and grip.

To rebuild models, signs, contours and water data, point `BLENDER` at your Blender executable or put `blender` on PATH. The paint step uses locally installed Japanese fonts.

```sh
npm run models -- --blend
npm run paint
npm run cove
npm run relief
npm run soundings
npm run build
```

To regenerate the slower material bakes, run each script headless. Rebuild the model archive afterwards if you changed tree dimensions.

The game loads every bake except `signs.png` and `names.png` as WebP, and the scripts write PNG. Convert a fresh bake with `cwebp` from libwebp before building. Use `cwebp -lossless -z 9 -exact` for normal, slope and other data maps and for the flat sign sheets. Use `cwebp -q 90 -m 6 -sharp_yuv` for the colour sheets and add `-alpha_q 100` for the tree and branch cutouts. Lossy compression on a normal map shows up as speckle on wet asphalt.

```sh
for bake in stone duff bark firn aggregate nursery canopy matcha yakisugi silt gouge
do
  "${BLENDER:-blender}" -b --factory-startup --python-exit-code 1 -P "tools/blender/$bake.py" --
done
```

## Repeatable driving checks

Run `npx tsx tools/footpaths.ts` to check the paths of the Tsubaki residents against the rebuilt scenery. Use `npx tsx tools/four.ts` to try the Four hairpins event with simulated keyboard controls or `ROOF=1 npx tsx tools/four.ts` for Nine right turns. Run `node tools/deck.mjs` to test the indoor drift event, results and replay in the browser. Run `node tools/day.mjs` for the day cycle controls and `node tools/grove.mjs` for a four-angle comparison of the 14 tree models and their distant views. Run `node tools/school.mjs` for the lesson, demo, feedback and retry screens. Run `node tools/pad.mjs` for standard gamepad input, `node tools/garage.mjs` for model framing, `npm run drive -- start turn town rain night` for fixed reference views and `node tools/benchmark.mjs` for a real-time drive. The benchmark uses a driving controller and the normal simulation, renderer, sound and HUD. Set `STAGE`, `CAR`, `WEATHER`, `VIEW`, `WIDTH`, `HEIGHT` and `NAME` to choose a run. Reports and test images go in `artifacts/`. Stage and car indices start at zero.

```sh
STAGE=42 CAR=5 WEATHER=3 VIEW=0 NAME=lantern node tools/benchmark.mjs
STAGE=26 CAR=2 WEATHER=2 VIEW=3 NAME=rain node tools/benchmark.mjs
npx tsx tools/traffic-density.ts
npx tsx tools/intersections.ts
```

## License

The code and the artwork in this repository are under the [MIT License](LICENSE). The game bundles [three.js](https://threejs.org/), also MIT. Its notice ships in `dist/NOTICE.txt` and inside `Play.html`.

Initial Midnight is a free fan project. The car makes and model names belong to their owners. No manufacturer or game publisher is affiliated with it or endorses it.
