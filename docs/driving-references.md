# What the driver can see

I used Horizon 6 to set the pace of a linked slide and Horizon 5 to study what drivers did with the controls. I watched continuous clips from Medal and sampled the public preview frames on YouTube. The YouTube frames are several seconds apart. They show the sequence of actions, but they cannot resolve the duration of a flick. No video, sound or graphics from these sources are part of the game.

## Measurements from continuous footage

For the [Horizon 6 Silvia at Meihan](https://medal.tv/games/forza-horizon-6/clips/mVRLKr8zo8eCoQmzP), I stepped through the 1280 × 720 chase view at 30 video frames per second. I tracked the horizontal centre of the bright rear plate against the centre of the frame and checked the endpoints visually. The table uses the closest clean frames to 110 pixels on either side. I excluded obscured plates. There are repeated frames in the clip.

| Frame numbers, starting at 0 | Plate offset in pixels | Elapsed |
| --- | --- | --- |
| 348 to 364 | −105 to +116 | 0.53 s |
| 608 to 619 | −107 to +106 | 0.37 s |
| 928 to 940 | +110 to −105 | 0.40 s |

The car stays sideways for several seconds, swings through centre once, then settles onto the other side. In the first change the wing is nearly level at frame 355. These times measure the middle of the swing **relative to the camera**. Camera lag, look-ahead and projection all matter. They tell us what a quick change looks like. They cannot give us tire slip, vehicle sideslip, yaw rate or steering delay.

In the [Horizon 5 wheel and chase views of a modified 240SX](https://medal.tv/games/forza-horizon-5/clips/1mY3ihFgT1BQEx) the HUD shows third gear, mph and an ABS indicator. I read these frames directly at 30 fps.

| Phase | Seconds | HUD mph | End / start |
| --- | --- | --- | --- |
| Speed build | 6, 7, 8 | 58, 63, 70 | 121% |
| Entry | 8, 8.5, 9 | 70, 61, 51 | 73% |
| Working the wheel under power | 9, 10, 11, 12, 13, 14 | 51, 53, 55, 56, 58, 59 | 116% |
| Change of direction | 15, 15.5, 16, 16.5 | 57, 56, 54, 53 | 93% |
| Back on line | 16.5, 17, 17.5 | 53, 54, 59 | 111% |

The driver feeds the wheel through while the tail swings, then catches it as the other front tire comes into view. The wheel camera shows changes of hand position. It does not expose pedal travel or the brake used for entry. Rounded HUD values carry at least one displayed unit of uncertainty. A stock AE86 should have a smaller power reserve than this modified car.

Two contrasting Horizon 5 runs help separate conditions. The [snow descent](https://medal.tv/games/forza-horizon-5/clips/i2EuFJjsuH_b80Nn0) shows 107, 99, 104, 104, 99 and 94 km/h in fourth at seconds 31–36. In fifth the HUD reads 93, 110, 122, 127 and 129 km/h at seconds 37–41. Grade, snow, a shift and a different setup confound a grip comparison. The [fast cockpit recovery](https://medal.tv/games/forza-horizon-5/clips/1V2Jl6G78bArvS) shows 154, 167, 161, 146 and 158 mph at 0, 3, 4, 7 and 10 seconds. Hands correct the slide at speed. There is a downshift and a return to sixth. This is a useful reason to test small corrections at high speed separately from a low-speed hairpin.

## YouTube observations

* [Mjay’s Silvia setup and controller display](https://www.youtube.com/watch?v=LTFNTl2oz4Q&t=120s) show a tuned Spec-R, ABS, traction and stability aids off, and manual shifting selected. The [later sequence](https://www.youtube.com/watch?v=LTFNTl2oz4Q&t=550s) includes a smoking slide, a straightening car, then another slide. At 550, 560 and 570 seconds the speed display reads 47, 46 and 43. The right trigger changes while the gear stays at 4. I did not infer a throttle percentage or unit from that small overlay. A [second controller demonstration at night](https://www.youtube.com/watch?v=BGKisrMHp50&t=230s) shows a much tighter low-gear manoeuvre. Holding one gear and modulating power is a better test of throttle control than comparing unrelated upshifts.
* The [AE86 cockpit run](https://www.youtube.com/watch?v=QsLj8rLQWPE&t=170s) shows indicated speeds 53, 50, 42, 61 and 75 at 170, 175, 180, 185 and 190 seconds. The driver slows for a bend and builds speed again as the road opens. I use this to check that a normal corner still flows without needing a handbrake. Setup, units and exact braking points are uncertain.
* The [RX-7 Spirit R test](https://www.youtube.com/watch?v=kAA83TGsO4o) shows runs on either side of upgrades. It is a different variant from our Type R. The [keyboard, controller and wheel comparison](https://www.youtube.com/watch?v=1oXBnKB-RMY&t=410s) shows the difference between alternating full key presses and changing steering position continuously. It motivates separate input traces. Driver skill and equipment prevent attributing the result to a single control setting.
* [Horizon 5 telemetry views](https://www.youtube.com/watch?v=PhPFS0M0ljU&t=210s) show changes in load, motion through a friction display and independent wheel travel. The small readouts do not support numerical tire fitting. I used our own per-wheel telemetry for that. The [Horizon 6 wheel tuning guide](https://support.forza.net/hc/en-us/articles/51642814113427-Forza-Horizon-6-on-Wheel-Advanced-Wheel-Tuning) also distinguishes steering feel from the physical grip limit.

## What these observations can constrain

The handling targets for Initial Midnight are **design estimates**. The footage supports separating a costly entry from a faster direction change, testing how long a slide lasts under power, and checking that steering recovers without a second swing. It does not reveal the reference games’ equations or tire coefficients. The simulator measures body sideslip at the centre of mass, wheel slip at each contact patch and yaw rate about the vertical axis separately. None of those are measured from chase footage.

## Cross-checks on setup and ordinary driving

The [Horizon 6 Silvia controller lesson](https://www.youtube.com/watch?v=52emkChQCT8&t=50s) shows Simulation steering, ABS on, traction and stability control off, and Manual shifting. In the [hairpins](https://www.youtube.com/watch?v=52emkChQCT8&t=415s), the 415, 420 and 425 second samples show second gear and indicated speeds of 49, 40 and 49. The stick and trigger overlay changes as the car changes direction. The earlier sequence at [235 seconds](https://www.youtube.com/watch?v=52emkChQCT8&t=235s) includes stopped attempts as well as fast approaches. These are edited examples. The takeaway for a stock S15 is to test a second-gear link with the same assists and a wider entry error window. The reference settings do not establish an equivalent percentage for our rack assist.

The [Horizon 5 R32 wheel run](https://www.youtube.com/watch?v=yq7iKKApm-0&t=90s) shows indicated 217, 207, 176, 225 and 262 at 90, 95, 100, 105 and 110 seconds. There is a brief rear displacement on the bend, then a rapid return to a nearly straight line. The roll cage and the later top speed make it a poor proxy for stock acceleration. I kept the added high-speed grip tests independent of any presumed power or differential setup.

## Responding to the floating sensation

I checked two GTA VI controller demonstrations after the report that the cars felt like they were sliding on ice. The [90°](https://www.youtube.com/watch?v=PE0BfBzIhHw&t=111s) and [180°](https://www.youtube.com/watch?v=PE0BfBzIhHw&t=251s) exercises use a pillar in an open lot. The side views show the rear stepping around the front. In [the throttle exercise](https://www.youtube.com/watch?v=PE0BfBzIhHw&t=461s) the car works around the same reference point with visibly different right-trigger positions, steering corrections and tire smoke. The [figure eight](https://www.youtube.com/watch?v=kYKzZ3UlHqY&t=493s) and [braking examples](https://www.youtube.com/watch?v=kYKzZ3UlHqY&t=739s) include both broad and tight exits. The car is modified in the introductory guide. I did not assume identical tires, power or assists across the two videos.

These are observations from public YouTube preview frames sampled at 5 and 10 second intervals respectively. They help choose maneuvers. They cannot measure how many milliseconds it takes a tire to regain grip. In the game I compare continuing the turn, unwinding on power, briefly countersteering, easing the trigger and lifting completely from the same slide. I check lateral acceleration along the path as well as yaw. A car can rotate back toward its direction of travel while its path still runs wide. I also measure the time both rear tires take to return inside a wheel-slip band and integrate absolute sideways speed in the car's moving frame. The latter is a measure of how long the car keeps scrubbing sideways. It is different from the distance to a guardrail.

## What I used for tuning

[Forza Support describes Normal steering](https://support.forza.net/hc/en-us/articles/51642814113427-Forza-Horizon-6-on-Wheel-Advanced-Wheel-Tuning) as a combination of input processing and vehicle response. It also describes extra stability during a quick change of lock. For Initial Midnight, I tested how a short opposite input changes the steering rack while the rear wheels still have power. Holding the opposite input lets the front tires come around for a transition. At zero steering assist, the correction has no effect. This preserves direct steering with the same physical suspension and differential.

I used the following **design estimates**. The angles, forces and timings in this table are targets for our simulated cars. The reference footage did not provide these numbers. The [base tests](../tools/handling/fitness.ts), [circle tests](../tools/handling/sustained.ts) and [correction tests](../tools/handling/trim.ts) contain the full ranges and weights.

| Action | Measure | Preferred range |
| --- | --- | --- |
| Enter a rear-drive slide | Time to 10° of body sideslip, then peak angle | 0.34 to 0.57 s, then 22° to 35° |
| Hold full power on keys | Mean angle in the measured part of a dry AE86 circle | 21° to 26.5° |
| Use the trigger on a rear-drive car | Change in mean angle between 36% and full throttle on the same steering input | 14° to 32° |
| Make a brief correction while staying on power | Angle removed by 0.225 s of opposite steering | About 11° to 16°, with room to resume the slide |
| Release the throttle and steering | Last sample outside 3° sideslip or 6°/s yaw rate | Within about 0.9 s |
| Link two turns | Last sample above +10° to first below −10° with steering assist | 0.26 to 0.54 s |
| Keep momentum during the link | Speed at the second threshold relative to speed before the change | 85% to 107% |
| Take a steady grip corner | Time to 90% of late-corner yaw rate at a partial stick position | 0.13 to 0.26 s |
| Brake into a bend | Time with either rear tire more than 29% below rolling speed under braking | Below about 0.03 s |

### Separating camera motion and tire motion

[The camera check](../tools/handling/visible.ts) projects the S15's rear plate through the actual game camera at 16:9. It samples at 30 Hz on an unobstructed flat course. The car starts at 64.8 km/h. One driver steers a manual, second-gear car without assist and the other uses the normal assisted steering. Both use a wider steering lock. The speed, field of view, driver and suspension can differ from the reference. If the plate never reaches both 110-pixel offsets, the result is empty. This check is independent of the optimization. Changing the chase camera could change the measured crossing time without any improvement at the wheels.

[The circle check](../tools/handling/arc.ts) uses a different measurement. It integrates the direction of world velocity and divides distance travelled by the turn in radians. This gives the actual path radius, even if the car rotates faster than its path bends. The 29 m comparison circle is tangent at the start of the measurement. Its radius is a test choice. Nanase 01 itself has a 33 m radius and a downhill grade.
