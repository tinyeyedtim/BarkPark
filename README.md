# Jax & Judge: Bark Park

A quick arcade skateboarding game starring very good dogs. Runs in any modern browser on a computer or phone.

**Play now: https://tinyeyedtim.github.io/BarkPark/**

On a phone, turn it sideways.

## Play on this computer and your phone
1. Double-click `PLAY.bat` (needs Python). The game opens in your browser.
2. On a phone on the same Wi-Fi, type the "On your phone" address from the black window.
3. If Windows asks, allow access on **Private networks**. Close the black window to stop.

## Parks
Pick one on the same screen as your dog. Each has its own high scores and B-A-R-K letters.
- **City Park**: the original, with a bit of everything
- **Big Dog Bowl**: a park-sized concrete bowl with four ramps out
- **Halfpipe**: 150 feet long, and taller through the middle third
- **Hydrant Plaza**: a street spot with stairs, handrails, ledges and banks down to a pyramid, and quarter pipes to send you back
- **Zoomie Run**: a snake run downhill into a bowl, with ramps and quarter pipes that carry you round again
- **The Bone Yard**: a big open concrete park with a fun box in the middle, ledges, rails and a wedge gap down the sides, and quarter pipes at both ends
- **Mega Woof**: a wooden mega park. Drop in from the tower, clear the gap (or take the bridge), hit the next jump and fly off the tall wall
- **Sunset Halfpipe**: park 8, on a beach, seen from the side like a Journey level (`LANE` in `js/park.js`, `CFG.lane`, `stepLane` in `js/skater.js`, `laneCamera` in `js/journey.js`). You only go up and down; the stick just picks tricks and Q / E or LB / RB spin. An ollie on the way up always goes off at the edge, and the closer to the edge you let go, the more swing you gain (the three bars). A bail costs half of it. Check with `tools/tests/run_lane.py`.
- **Golden Halfpipe**: level 30 of Journey and park 9. Taller than the Halfpipe, above the clouds, and everything falls a little slower. A run starts with a mega ramp: roll in, ollie at the edge to clear the 24 m gap (rolling alone falls short; a slightly early ollie waits for the edge), and up a giant quarter pipe with the golden bone over it, then on into the halfpipe. The clock starts when you land

## Two players
**2 Players** in the menu is for the parks (2-minute battle and free skate). **2 Players** on the Journey map plays the journey together, level after level (best score wins, or a race to the finish). Each player joins by pressing a button on their own controller (two are needed; browsers only show a controller after a button is pressed on it). Only player 1 picks the mode and the map: a level with up and down, or a park from the same grid of pictures (`choose` in `js/duo.js`), when both are ready or with **Change park** on the result. Then the screen splits: a top and a bottom half. Each half is this same page in its own frame (`?duo=0` and `?duo=1`), but there is one set of letters and one golden bone for both: whoever gets there first has it (`took` in `js/duo.js`), and the letters of both together count for the B-A-R-K star. `js/duo.js` is the page around them: joining, pause, sound, who won and saving. It keeps the same records as a game alone: the best score of the two is the level's high score (the map says who holds it) or goes on the park's list with initials, stars, goals and bones count when either player gets them, and a level one of them finishes opens the next. A half never saves anything itself. Test: `python tools/tests/run_duo.py URL` (add `join`, `parks`, `journey` or `fit` for one part; two parts can run side by side).

## Style
**Style** (next to Free skate) gives each dog its own board and clothes: deck, deck color, grip tape and wheels, and a hat, hat color, bandana and pattern. It is only looks. The choices, the shapes and the fitting are in `js/gear.js`: hats are fitted to each dog's own head (from the eyes and the top of the skull), and the bandana is the one on the model, recolored. Kept per dog in `bark-park-gear-v1`. To add a hat: a line in `HATS` and its name in `OPTIONS`. Test: `python tools/tests/run_style.py URL`.

## Goals
Every park and every Journey level has three score goals (High Score 50,000, Crazy Score 100,000, Sick Score 150,000: in 2-minute runs and Journey) and one golden bone, high up where only a big, well timed jump gets it (5,000 points). In the parks it hangs in the line of a straight air: a good ollie at the top gets it with any dog, and you land back in the ramp. They are ticked off for good, in `bark-park-goals-v1`. Bone spots: `BONES` in `js/park.js`, `lG` in `js/levels.js`. Test: `python tools/tests/run_goals.py URL`.

The six street parks have ten goals each, only in a 2-minute run: the three scores, the golden bone, B-A-R-K, Word Rush (take the whistle, then collect the word in 30 seconds), a trick over a gap, a trick on a spot, a big combo, and five things to find. All ten in a park win its board, all 60 the gold trail. The list is `GOALS` in `js/goals.js`.

**Free Skate** has no goals, bones or clock. It only keeps your highest combo on each map.

## Competition
A 2-minute run on the Halfpipe or the Golden Halfpipe is a competition of eight dogs (`js/contest.js`). The other seven stand on the deck, and their combos come in during your run. First place wins the gold medal or the champion's belt. Two players and level 30 have no competition. The small portraits are in `assets/rivals` (`python tools/shoot_rivals.py URL`).
- `python tools/tests/run_goals.py URL`, `run_contest.py URL` (street park goals and competitions) and `run_drop.py URL` (the mega ramp) check all of this.

## The story
"The Golden Frisbee" is told as a comic in Journey mode. Scenes play before or after some levels. The comic moves: the camera goes from panel to panel, the dogs talk and skate, and the pages turn by themselves; only the last panel waits. A tap, click or the ollie button (A) goes on sooner, ← goes back, hold to skip. **Comic: still** in Settings (or on the Comic page) makes it a normal comic, where a press turns the page. A page always fits the screen: phones get the same pages in the shape of the screen. **Comic** on the Journey map holds all the pages.
- `js/story.js` has every word, every picture and when each scene plays. Change the text there: bubbles grow with it and move out of the way of faces by themselves. `STORY.testing` opens every level and plays the scenes every time.
- `js/toons.js` draws the dogs, `js/sets.js` the backgrounds and props, `js/comic.js` is the book, `js/moving.js` makes the panels move. `python tools/shoot_comic.py URL [name]` takes the pictures of parks and levels behind the scenes (`assets/comic`).
- `python tools/tests/run_story.py URL [phone|desk|moving|moving-desk|flow|finale|ways|words]` reads through it.
- `js/wipes.js` is the way from one level to the next: fence boards, water, a cape and so on cover the screen, then open on the next level. Levels without a scene get a few words in a yellow box (`SUMMARY` in `js/story.js`). "Page turns: fade" makes all of them a simple fade.
- In the story Jax always rides red and Judge blue, whatever is picked in Style. The brothers' wall is real graffiti in Big Dog Bowl (`WALL` in `js/art.js`): only begun at first, finished there and in City Park after level 30, or right away while `STORY.testing` is on.

## The King's crew
Levels 5, 8, 10, 14, 17, 20 and 25 have enemies. In a level's `run` they are the words `pup`, `conga`, `guard` and `wheel`; each needs about 10 metres of flat ground on both sides. They always meet the player at the same spot, so a jump works the same every time. A dog who clears one in the air gets a few points.

The drawn boards, wheels and grip tapes are in `js/decks.js`: each board has a name, three colors and a small drawing (240 wide, 960 high). `START` in `js/gear.js` says which board each dog starts on. The plain boards are gone; the prize boards stay.

Prizes are won in Journey and worn in Style: Duke's helmet (level 10), the Golden Frisbee (25), the golden skateboard, Judge's old board, Athena's laurel, wings and the super cape (30), and the golden bat with a secret comic page (all 30 bones). The list is `PRIZES` in `js/gear.js`. While `STORY.testing` in `js/story.js` is on, every level, scene, prize and the golden halfpipe are open; turn it off to have them locked.
- `js/config.js`: `foes` (size, speed, points) and `bosses` (who skates ahead, how far, contest or chase).
- `js/foes.js` is what they do, `js/villains.js` how they look: the Boxer and Shepherd models, repainted, on skates.
- `python tools/tests/run_foes.py URL [levels, like 5,8]` checks that every dog can clear them and that they still hit.

## Journey
Thirty levels on three islands: 29 long side-on ones, and level 30, a normal 2-minute run on the golden halfpipe that cannot be lost. Island 3 is Castle Inline (21 to 25, the King at 25) and Skateopia (26 to 29, where `air` in `js/levels.js` makes jumps float). Island 1: City Park, Hydrant Plaza, Boardwalk Beach, Zoomie Run, Big Dog Bowl, Rooftops, The Bone Yard, Halfpipe, Subway and Mega Woof. Island 2, all wood and concrete, each with its own main obstacle: Backyard Boards (spines), Drainage Ditch (banks), Lumber Yard (stacks to hop), The Underpass (ledges and manuals), Old Barn (rainbow rails), The Spillway (kinked rails), Splinter Hills (bumps), Parking Garage (drops), Concrete Waves (bowls) and The Big Build (everything). Both islands are open from the start. Every level has at least one place with two routes: stay low, or go up to the second floor (yellow arrow signs) by a held ollie, a ramp or a rail. From level 2 on, one letter is up there. There are also double stair sets, long handrails, ledges beside stairs, ramp-to-ramp gaps, rail gaps and gaps with a wall to ride (Grind next to the wall). Any dog can skate it.
- **Hold ollie to speed up** (`side.build` in `js/config.js`: 2 seconds to top speed), let go to jump. The speed stays until a bail, which puts it back to nothing. The stick, D-pad and arrows never change your speed: they are for tricks. With a controller or keys the stick does not spin you: use LT / RT (L2 / R2), the bumpers, or Q / E. On a touch screen, hold the stick left or right in the air to spin, like in the parks; a quick press only aims the trick.
- A bail puts you back at the last checkpoint, standing still, with the score you had there.
- B, A, R and K hang in order along each level. Each level keeps its own high score and three stars: no bails, the goal score, and B-A-R-K. Finishing one opens the next.
- `js/levels.js` has the courses (short words such as `gap5` or `rl12,.65`, explained in the file) and colours (`ride` in a theme: other colours for the rails, ramps and boxes, so they stand out), `js/scenery.js` everything you see, `js/journey.js` the map, camera and saving. Progress is kept under `bark-park-journey-v1`.
- Every level has at least 60 things to ride, and chains (`line=...` and `gr` in a `run`): rail to stairs to rail, box to rail, rails over holes to grind or jump, and ramp gaps with a rail across. A manual in between keeps one combo going.
- `python tools/tests/run_journey.py URL [levels 1..4|rules|look]` rides every level with a test rider. Run it after any change to a course.

## Dogs
Each has its own speed, spin and balance, and its own special: with a full Zoomies meter, in the air, press left, right, then grab.
- **Jax**: Frisbee Legend
- **Judge**: Home Run
- **Husky**: Howl at the Moon
- **Beagle**: On the Scent
- **Dachshund**: Hot Dog
- **Labrador**: Big Splash
- **Golden**: Fetch Times Three
- **Shepherd**: Siren Patrol
- **Collie**: Round Up
- **Boxer**: Knockout
- **Jack Russell**: Jackflip
- **Aussie**: Boomerang
- **Pomeranian**: Big Fluff

Jax and Judge are always loaded. The breeds are behind the middle card, "More dogs". They are about 0.3 MB each and load quietly once that list is open.

## Controls
| Move | Keyboard | Controller (Xbox / PS) | Phone buttons | Phone Minimal |
|---|---|---|---|---|
| Steer | WASD or arrows | Left stick / D-pad | Left thumb | Left thumb |
| Ollie (hold, release) | K or Space | A / Cross | Ollie | Right thumb |
| Flips, in the air | J + direction | X / Square + direction | Flip + direction | Flick left, right or down |
| Grabs, in the air | L + direction | B / Circle + direction | Grab + direction | Flick up and hold |
| Grinds, lip tricks, wall rides | I + direction | Y / Triangle + direction | Grind + direction | Tap |
| Manual / nose manual | Up, down / down, up | Same | Same | Same |
| Revert, just after a ramp landing | O | RT / R2 | Revert | Tap |
| Switch stance | O | RT / R2 | | |
| Snoot Pop, a nollie (hold, release) | U | LT / L2 (Journey: LB / L1) | | |
| Fast spin | Q / E | LB / RB, L1 / R1 | | |
| Climb over a ramp | Hold up, or U in the air | Hold up, or LT / L2 in the air | Hold up | Hold up |
| Look around | | Right stick | | |
| Pause | Esc | Start / Options | Pause button | Pause button |

The Controls screen in the game lists every trick for whatever you are playing on. **Doubles:** the same direction and button again, quickly, turns a flip, grab or grind into a bigger one, and it counts as one trick (Flip and Grab in the air, Grind on a rail). **Double directions:** up up or down down, then Flip, Grab or Grind, is another six, with no meter. Down down + Grab is the McTreat Flip, a front flip that only starts with enough air. During a manual, two trick buttons in a row do another trick. In a grind, two different ones change the grind, and on top of a ramp any two change the lip trick. A Biscuit Flip or Double Biscuit and a Gravy Grab in one combo pay a secret bonus. Fill the Zoomies meter for specials.

Sound: most sounds are made in `js/audio.js`. Barks, howls, the grunt and the whine are free recordings (CC0) in `assets/sounds`, and `rare()` keeps them special: a bark at most every 15 seconds, or every 4 for a big moment. Songs are in `assets/music`; `js/songs.js` says which ones play in each park, level and comic scene, and who made them. A park has a few songs that take turns. Settings, Free skate songs, can play all songs mixed instead. Songs marked `by` (CC BY 4.0) must stay in Settings, Music credits. Songs are not kept for offline play: then a small beat made by the game plays. Check with `tools/tests/run_sound.py`.

Halfpipe view (Settings): on the Halfpipe and the Golden Halfpipe the camera rises and looks down while you are in the air, so you see the ramp you land on (`CFG.camera.landing`). 'normal' turns it off.

Grinding the top edge of a ramp or bowl: tip toward the ramp and you drop back in with your combo alive, tip toward the deck and you bail. Lip tricks work the same way with an up-and-down meter, where down is the ramp. Check with `tools/tests/run_edges.py`.

Phones can switch between Buttons and Minimal, and change button size and see-through, in Settings. Controller pictures can be set to Xbox or PlayStation there too.

## Xbox browser and errors
The browser on an Xbox has little memory, so it gets a light mode: smaller pictures and shadows, no building ahead, nothing kept for offline play (`LITE`, set at the top of `index.html`; add `?lite` to the address to see it on a computer). Errors show in red at the top of the page on every device, only when there is one. If the Xbox browser itself gives up, the next visit shows the last step it reached. Check with `python tools/tests/run_xbox.py`.

## Changing how it feels
Speed, gravity, pop, spin, balance, scoring and camera are all in `js/config.js`. Change a number, save, refresh. Every trick name, and the points for flips, is in `js/tricks.js`: `FLIPS2`, `GRABS2` and `GRINDS2` are the doubles, `TWICE` the double directions. How each one looks is a pose in `POSES` in `js/dog.js`; bones, dirt, Zs, the tongue and the tug rope are in `SHARED` there.

The pause menu has a Zoom button that brings the camera closer to your dog. Phones start on the closest view.

## Files
- `assets/parks/` the pictures on the Pick a park screen, which comes after choosing 2-minute run or Free skate. Take them again with `python tools/shoot_parks.py URL` when a park changes, and list a new one in `sw.js`
- `js/` game code: `park.js` (map), `skater.js` (physics), `tricks.js` (trick names), `combo.js` (scoring), `scores.js` (high scores), `input.js`, `dog.js`, `art.js`, `fx.js`, `audio.js`, `main.js`
- `js/builder.js` works out the other parks on a second processor core while you are in the menus, so changing park is quick. Check with `tools/tests/run_lag.py`
- To add a park: write its layout function in `js/park.js`, its murals in `DECOR` in `js/art.js`, and its name in `PARKS`
- To add a dog: export its model with `tools/export_breeds.py`, shrink it with `tools/shrink_glb.py`, and add it to `DOGS` in `js/config.js`; its special's pose and props are in `js/dog.js`. Check with `tools/tests/run_dogs.py`, and `run_looks.py`, which measures and photographs every pose. Do not list breed files in `sw.js`
- `assets/` the dog models (`breeds/` holds the ones loaded when picked); `fonts/` two open fonts; `lib/` Three.js
- `manifest.webmanifest`, `icons/` and `sw.js` let phones install the game from the browser menu and play offline. List new game files in `sw.js`. Check with `tools/tests/run_app.py`.
- `tools/` local server, tests, and the scripts that made the models and the Three.js file. Not needed to play.

Rebuild `lib/three.min.js`: install `three` 0.188.0, then `esbuild tools/three-entry.js --bundle --minify --format=esm --target=es2020 --outfile=lib/three.min.js`.

## Credits
The dogs, parks, art and most sound effects were made for this project. The songs, the recorded dog sounds, the fonts and Three.js come from other people: names, sources and licenses are in `CREDITS.md`. When a song or sound is added or taken out, update that file too.
