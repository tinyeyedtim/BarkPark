// Every tuning number lives here. Distances are metres, speeds metres per second, angles degrees.
export const CFG = {
  step: 1 / 120,            // fixed physics step
  gravity: 23,
  slopeGravity: .55,        // how much hills slow you down / speed you up (1 = realistic)

  speed: { cruise: 11.5, pushAccel: 9, fastBoost: 1.18, brakeTo: 3.5, brakeForce: 14, drag: .35, max: 21, afterBail: 6 },
  turn: { rate: 135, brakeRate: 200, lean: 24 },
  pop: { min: 5.6, max: 9.4, chargeTime: .55, vertShare: .5, coyote: .14 },
  air: { spin: 400, fast: 1.5, over: 3.4, spinDelay: .11, alignRate: 260, launchSpeed: 2.2, vertAngle: 65, maxLandAngle: 62 },
  tricks: { flipTime: .42, finishAt: .6, buffer: .28, pairTime: .55, again: .5, minAgain: .32 },   // pairTime: longest gap between the two buttons of a two-button trick. again: how soon the second press of a double grab or grind must come. minAgain: a double grab lasts at least this long
  grind: { snap: 1.7, snapTouch: 2.5, below: 1.0, above: 1.7, minSpeed: 7, buffer: .4, exitHop: 2.4, dropIn: 2.5, control: 2.3, drift: .8, grow: .17 },   // snap: how far a rail can grab you (snapTouch on phones). dropIn: push into the ramp when you tip that way on its edge
  manual: { window: .5, landWindow: .6, control: 2.3, drift: .75, grow: .16, flatTime: 1.5 },   // window: longest gap between up and down; landWindow: how early before landing it still counts
  lip: { straight: .3, min: .55, max: 5, control: 2.3, drift: .7, grow: .2 },   // straight: how straight up you must ride for a lip trick instead of a grind
  wall: { early: .65, late: .2, need: .8, time: 1.5, fall: .3, kick: .3, kickUp: 6.5 },   // early, late: how long before or after touching a wall the grind button still starts a run along it
  revert: { early: .35, late: .5, extra: .35 },   // seconds before and after landing on a ramp that a revert counts, and the extra time it keeps a combo alive
  // Balance meter: 0 is the middle, 1 is the edge. control = meter halves per second at full push. drift = pull after the calm start, grow = extra pull each second.
  balance: { calm: .5, calmDrift: .1, maxDrift: 1.6, grace: .35, ignore: .45, tap: .45, ramp: .16, phoneHelp: .75, warn: .6, danger: .82 },   // grace: time at the edge before a bail. ignore: how long the press that started it is ignored. tap, ramp: a key starts at this strength and reaches full after this long
  touch: { radius: 50, dead: .08, full: .9, flick: 26, flickMs: 130, sizes: [['small', .85], ['medium', 1], ['large', 1.18]], fades: [['faint', .4], ['half', .6], ['strong', .8], ['solid', 1]], reach: 1.5 },   // sizes, fades: choices for the phone buttons. reach: how far outside a button a thumb still counts. stick size, dead middle, where full steering starts, flick distance (screen points) and time
  pad: { dead: .1 },        // controller stick dead middle
  bail: { time: 1.05, wallSpeed: 13 },
  wallDepth: .28, stepUp: .14, ledgeForgive: .5,

  score: { spin180: 100, vertAir: 150, grab: 60, grabPerSec: 260, grindStart: 100, grindPerSec: 320, manualStart: 50, manualPerSec: 190, flat: 150, flatBoost: 1.5, nollie: 60, revert: 100, lipStart: 200, lipPerSec: 380, wallStart: 150, wallPerSec: 350, walljump: 200, wallplant: 200, high: 400, switchBonus: 1.2,
           meterTrick: .04, meterBank: [.45, 7000],   // Zoomies meter: how much each trick adds, and the most a banked combo adds (reached at this many points)
          
           repeat: [1, .75, .5, .35, .25], comboGrace: .42, letter: 750, bone: 5000, allLetters: 7500 },
  goals: [[50000, 'High Score'], [100000, 'Crazy Score'], [150000, 'Sick Score']],   // for every Journey level and every 2-minute run
  run: { seconds: 120 }, word: 30, goalPoints: { gap: 2000, spot: 2000, word: 5000, find: 5000 },   // word: seconds for a Word Rush. goalPoints: what those goals add to your score
  ranks: [[90000, 'Best in Show'], [25000, 'Very Good Boy'], [0, 'Good Boy']],

  // Journey: side-on courses. Holding ollie builds speed: from = the part of top you start with, build = seconds of holding to reach top. dogs: how much a dog's own speed counts here. climb: never slower than this part of your speed uphill
  side: { from: .35, build: 2, top: 11, dogs: .35, accel: 13, drag: .7, max: 15.5, climb: .6, bailTime: 1, minGrind: 3,
          cam: { fov: 40, dist: 11.4, height: 3, look: 1.25, back: 1.1, lead: [1.6, 3.4] } },

  // Sunset Halfpipe: you only go up and down. flow (0 to 1) is how much swing you have. speed: at the bottom, with no and with full flow. start: flow at the beginning. An ollie let go this many seconds before the edge or less is perfect or good. The rest: what flow gains or loses. goodTop: only perfect ones take you higher than this. bail: what is left of it
  lane: { speed: [12, 16.6], dogs: .3, start: .25, perfect: .13, good: .3, goodTop: .65, gain: { perfect: .15, good: .08, early: -.03, none: -.12, lip: 0 }, trick: .03, bail: .5, push: 34, slow: 14,
          cam: { fov: 40, dist: 11.6, back: .55, x: .8, low: 2.3, follow: .64, up: 1.4 } },

  // the King's crew. In a level's run: pup, conga, guard and wheel. They always meet you at the same spot. w: flat ground they take, high: clear this height, half: half their length, meet: how fast they roll at you (part of your speed), from: how far away they start, pts: for clearing one in the air
  foes: { pup: { w: 1, high: .5, half: .5, meet: .3, from: 13, name: 'Roller Pup', bonus: 'Pup Hop', pts: 150 },
          conga: { w: 2.6, high: .55, half: 1.35, meet: .16, from: 14, name: 'Conga Line', bonus: 'Conga Hop', pts: 350 },
          guard: { w: 1, high: .85, half: .55, meet: .4, from: 16, name: 'Blade Guard', bonus: 'Guard Dodge', pts: 300 },
          wheel: { w: 1, high: .5, half: .4, meet: .55, from: 15, name: 'Loose wheel', bonus: 'Wheel Hop', pts: 200 }, warn: 24 },   // warn: metres before the meeting spot that the warning shows
  // who skates ahead of you, how far, and whether it is a contest (their score counts up to the level's goal) or a chase. panic: part of the course after which they lose their cool
  bosses: { j10: { who: 'duke', name: 'Duke', lead: 5.6 }, j20: { who: 'king', name: 'The King', lead: 6.2, chase: true, panic: .72 }, j25: { who: 'king', name: 'The King', lead: 5.8, panic: .66 } },

  camera: { landing: { full: 1.6, rise: 3.2, down: 2.2, back: 1.2, in: 7, out: 5 },   // halfpipe view 'landing': how high above the edge it is fully on, how much the camera goes up and back, how far down it looks, and how fast it comes and goes
            duo: [40, 1.35],   // two players, half the height each: how wide the view is, and how far back
            fov: 64, dist: 4.5, height: 2.05, look: .9, follow: 3.6, airFollow: 1.5,
            zooms: [['far', 1], ['close', 1.2], ['closer', 1.4], ['closest', 1.65]], zoomPhone: 3, zoomComputer: 0, zoomPipe: 1, zoomLane: 2 },   // how much bigger the dog looks, and which one each device starts on. zoomPipe: the two halfpipe maps, on every device, so you see the ramp and your landing. They remember their own choice. zoomLane: the Sunset Halfpipe
  quality: { goodMs: 18.5, checkEvery: 1.6, levels: [ { ratio: 2, outline: true }, { ratio: 1.5, outline: true }, { ratio: 1.15, outline: true }, { ratio: .85, outline: false }, { ratio: .65, outline: false } ] }
};

// Stats go from 1 to 5. speed: top speed. spin: turning in the air and flip speed. balance: how calm the meters are.
const RIDE = { speed: [.86, .9, .95, 1, 1.065, 1.13], spin: [.8, .86, .93, 1, 1.14, 1.28], flip: [.85, .9, .95, 1, 1.12, 1.25], balance: [1.4, 1.3, 1.15, 1, .84, .68] };
const ride = (Speed, Spin, Balance) => ({ speed: RIDE.speed[Speed], spin: RIDE.spin[Spin], flip: RIDE.flip[Spin], balance: RIDE.balance[Balance], stats: { Speed, Spin, Balance } });
// back: extra room for a fluffy back in upside-down tricks. trick: this dog's own special (its look is in dog.js). bark: which recording and how high. band: the colour of the bandana, if not the one on the model. star: always loaded. The others load the first time they are picked.
export const DOGS = {
  jax:   { name: 'Jax',   star: true, file: 'assets/jax.glb',   scale: 1.62, ...ride(5, 5, 5), bark: ['big1', 1.12], color: '#e8344e', color2: '#ffd23e', band: '#e8344e', line: 'Frisbee champion of the world', trick: { name: 'Frisbee Legend', pose: 'frisbee' } },
  judge: { name: 'Judge', star: true, file: 'assets/judge.glb', scale: 1.82, ...ride(5, 3, 5), bark: ['deep1', 1], color: '#2f7fe0', color2: '#8fd8ff', band: '#2f7fe0', line: 'Home run hitter, very smooth', trick: { name: 'Home Run', pose: 'homerun' } },
  husky: { name: 'Husky', file: 'assets/breeds/husky.glb', scale: 1.7, ...ride(5, 3, 3), bark: ['sled1', 1], howl: true, color: '#3f7fb5', color2: '#8fd3f0', line: 'Born to pull, happy to push', trick: { name: 'Howl at the Moon', pose: 'howl' } },
  beagle: { name: 'Beagle', file: 'assets/breeds/beagle.glb', scale: 1.55, ...ride(3, 4, 4), bark: ['big1', 1.25], color: '#e8622a', color2: '#ffd23e', line: 'Follows the nose, finds the line', trick: { name: 'On the Scent', pose: 'scent' } },
  dachshund: { name: 'Dachshund', file: 'assets/breeds/dachshund.glb', scale: 1.42, ...ride(2, 4, 5), bark: ['big1', 1.45], color: '#f0b33a', color2: '#d23b2f', line: 'Long, low and hard to knock over', trick: { name: 'Hot Dog', pose: 'hotdog' } },
  labrador: { name: 'Labrador', file: 'assets/breeds/labrador.glb', scale: 1.76, ...ride(4, 3, 4), bark: ['deep1', 1.1], color: '#3f9a4a', color2: '#ffd23e', line: 'Will do anything for a snack', trick: { name: 'Big Splash', pose: 'splash' } },
  golden: { name: 'Golden', file: 'assets/breeds/golden.glb', scale: 1.7, ...ride(3, 3, 5), bark: ['sled1', .92], color: '#3b6fbf', color2: '#ffd23e', line: 'Everybody is a best friend', trick: { name: 'Fetch Times Three', pose: 'juggle' } },
  shepherd: { name: 'Shepherd', file: 'assets/breeds/shepherd.glb', scale: 1.8, ...ride(4, 3, 4), bark: ['big1', .9], color: '#c23030', color2: '#f3e2c2', line: 'Keeping this park safe', trick: { name: 'Siren Patrol', pose: 'siren' } },
  collie: { name: 'Collie', file: 'assets/breeds/collie.glb', scale: 1.6, ...ride(5, 4, 2), bark: ['sled1', 1.3], color: '#cf5a2e', color2: '#27c4b6', line: 'Too clever, never tired', trick: { name: 'Round Up', pose: 'herd' } },
  boxer: { name: 'Boxer', file: 'assets/breeds/boxer.glb', scale: 1.74, ...ride(4, 3, 3), bark: ['big1', 1], color: '#38629c', color2: '#ff5a3c', line: 'Light on the paws', trick: { name: 'Knockout', pose: 'punch' } },
  jackrussell: { name: 'Jack Russell', file: 'assets/breeds/jackrussell.glb', scale: 1.48, ...ride(4, 5, 2), bark: ['big1', 1.6], color: '#cc2f42', color2: '#8fd3f0', line: 'Small dog, huge springs', trick: { name: 'Jackflip', pose: 'jackflip' } },
  aussie: { name: 'Aussie', file: 'assets/breeds/aussie.glb', scale: 1.64, ...ride(4, 4, 3), bark: ['sled1', 1.18], color: '#4f9a9a', color2: '#ff8a2b', line: 'What goes around comes around', trick: { name: 'Boomerang', pose: 'boomerang' } },
  pomeranian: { name: 'Pomeranian', file: 'assets/breeds/pomeranian.glb', scale: 1.4, back: .1, ...ride(2, 5, 3), bark: ['sled1', 1.75], color: '#9259b5', color2: '#ff9ecb', line: 'Mostly fluff, all attitude', trick: { name: 'Big Fluff', pose: 'fluff' } }
};
// the colors for boards, hats and bandanas
export const COLORS = { red: ['Red', '#e8344e'], orange: ['Orange', '#ff8a2b'], yellow: ['Yellow', '#ffd23e'], green: ['Green', '#3fae4f'], teal: ['Teal', '#27c4b6'], blue: ['Blue', '#2f7fe0'], purple: ['Purple', '#8a4fd0'], pink: ['Pink', '#ff6fb0'], white: ['White', '#fff6e6'], black: ['Black', '#2b2733'] };
