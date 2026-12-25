# Jax & Judge: Bark Park

A quick arcade skateboarding game starring two very good dogs. Runs in any modern browser on a computer or phone.

**Play now: https://tinyeyedtim.github.io/BarkPark/**

On a phone, turn it sideways.

## Play on this computer and your phone
1. Double-click `PLAY.bat` (needs Python). The game opens in your browser.
2. On a phone on the same Wi-Fi, type the "On your phone" address from the black window.
3. If Windows asks, allow access on **Private networks**. Close the black window to stop.

## Parks
Pick one on the same screen as your dog: **City Park**, **Big Dog Bowl** (a park-sized concrete bowl with four ramps out) or **50-Foot Pipe** (one big half-pipe). Each has its own high scores and B-A-R-K letters.

## Controls
| Move | Keyboard | Controller (Xbox / PS) | Phone |
|---|---|---|---|
| Steer | WASD or arrows | Left stick / D-pad | Left thumb |
| Ollie | Hold, release K or Space | Hold, release A / Cross | Hold, release right thumb |
| Kickflip / Heelflip / Shuvit | Air: left / right / down + J | Air: left / right / down + X / Square, or flick right stick | Air: flick left / right / down |
| Grab | Air: L + direction | Air: B / Circle + direction | Air: flick up and hold |
| Grind | I near a rail | Y / Triangle near a rail | Tap right side near a rail |
| Manual | Up, down quickly | Up, down quickly | Left thumb up, down quickly |
| Pause | Esc | Start | Pause button |

On a phone you can also hold, then flick off the screen, to ollie and do a trick in one move.

Hold left or right in the air to spin. Hold down to brake. Hold up as you leave a steep ramp to clear the top.

## Changing how it feels
Speed, gravity, pop, spin, balance, scoring and camera are all in `js/config.js`. Change a number, save, refresh.

The pause menu has a Zoom button that brings the camera closer to your dog. Phones start on the closest view.

## Files
- `js/` game code: `park.js` (map), `skater.js` (physics), `combo.js` (scoring), `scores.js` (high scores), `input.js`, `dog.js`, `art.js`, `fx.js`, `audio.js`, `main.js`
- To add a park: write its layout function in `js/park.js`, its murals in `DECOR` in `js/art.js`, and its name in `PARKS`
- `assets/` the two dog models; `fonts/` two open fonts; `lib/` Three.js
- `tools/` local server, tests, and the scripts that made the models and the Three.js file. Not needed to play.

Rebuild `lib/three.min.js`: install `three` 0.188.0, then `esbuild tools/three-entry.js --bundle --minify --format=esm --target=es2020 --outfile=lib/three.min.js`.

## Credits
Dogs, park, art, music and sound were made for this project. [Three.js](https://threejs.org) (MIT). Fonts: Bowlby One and Sedgwick Ave Display (SIL Open Font License). Licenses sit next to the files.
