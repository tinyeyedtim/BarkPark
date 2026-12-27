// Every trick in the game: its name, points and look. Change a name here and it changes everywhere.
// Directions: none, left, right, up, down, upleft, upright, downleft, downright.

// roll, yaw, pitch: how many full turns the board makes under the dog. time: how long it takes compared with a kickflip.
export const FLIPS = {
  left:      { name: 'Kickflip',       pts: 100, roll: -1 },
  right:     { name: 'Heelflip',       pts: 100, roll: 1 },
  down:      { name: 'Shuvit',         pts: 90,  yaw: .5 },
  up:        { name: 'Loop the Pup',   pts: 130, pitch: 1, time: 1.1 },
  upleft:    { name: 'Biscuit Flip',   pts: 150, roll: -1, yaw: -.5, time: 1.1 },
  upright:   { name: 'Heel Boy',       pts: 150, roll: 1, yaw: .5, time: 1.1 },
  downleft:  { name: 'Tail Spin',      pts: 140, roll: -1, yaw: .5, time: 1.05 },
  downright: { name: 'Dizzy Dog',      pts: 140, roll: 1, yaw: -.5, time: 1.05 }
};
FLIPS.none = FLIPS.left;                                                             // no direction is a kickflip
// The same direction and button again, quickly: the double. Exactly twice the turns of the single, so the board just keeps going. pose: what the dog does meanwhile.
export const FLIPS2 = {
  left:      { name: 'Double Treat',      pts: 260, roll: -2, time: 1.5 },
  right:     { name: 'Second Helping',    pts: 260, roll: 2, time: 1.5, pose: 'helping' },
  down:      { name: 'Merry-Go-Hound',    pts: 240, yaw: 1, time: 1.4, pose: 'merry' },
  up:        { name: 'Loop-de-Woof',      pts: 340, pitch: 2, time: 1.6, pose: 'loop' },
  upleft:    { name: 'Double Biscuit',    pts: 390, roll: -2, yaw: -1, time: 1.6, pose: 'snap' },
  upright:   { name: 'Heel, Boy, Heel!',  pts: 390, roll: 2, yaw: 1, time: 1.6, pose: 'heel' },
  downleft:  { name: 'Half Zoomies',      pts: 365, roll: -2, yaw: 1, time: 1.55, pose: 'scramble' },
  downright: { name: 'Dog Daze',          pts: 365, roll: 2, yaw: -1, time: 1.55, pose: 'daze' }
};

export const GRABS = {
  none:      { name: 'Good Boy Grab',  pose: 'none' },
  up:        { name: 'Nose Boop',      pose: 'up' },
  down:      { name: 'Tail Chaser',    pose: 'down' },
  left:      { name: 'Shake Paw',      pose: 'left' },
  right:     { name: 'Belly Rub',      pose: 'right' },
  upleft:    { name: 'Bow',            pose: 'playbow',  k: 1.15 },
  upright:   { name: 'Fire Hydrant',   pose: 'hydrant',  k: 1.15 },
  downleft:  { name: 'Dig It',         pose: 'dig',      k: 1.15 },
  downright: { name: 'Squirrel Chase', pose: 'chase',    k: 1.15 }
};
export const GRABS2 = {
  none:      { name: 'Nap Time',          pose: 'nap',      k: 2.2 },
  up:        { name: 'Rocket Dog',        pose: 'rocket',   k: 2.3 },
  down:      { name: 'Tail Catcher',      pose: 'catcher',  k: 2.3 },
  left:      { name: 'Other Paw!',        pose: 'otherpaw', k: 2.3 },
  right:     { name: 'Happy Leg',         pose: 'happyleg', k: 2.3 },
  upleft:    { name: 'Gravy Grab',        pose: 'gravy',    k: 2.5 },
  upright:   { name: 'Roll Over',         pose: 'rollover', k: 2.5 },
  downleft:  { name: 'Buried Treasure',   pose: 'treasure', k: 2.5 },
  downright: { name: 'Gotcha, Squirrel!', pose: 'gotcha',   k: 2.5 }
};

// yaw: how far the dog turns across the rail. tip: nose up (+) or down (-). at: which part of the board sits on the rail (- tail, + nose).
export const GRINDS = {
  none:      { name: 'Four on the Floor' },
  up:        { name: 'Sniffer',        tip: -15, pose: 'sniffer' },
  down:      { name: 'Sit Pretty',     tip: 17,  pose: 'sitpretty' },
  left:      { name: 'Snoot Scoot',    yaw: 78,  at: .33 },
  right:     { name: 'Tail Wagger',    yaw: -78, at: -.33, pose: 'wagger' },
  upleft:    { name: 'Crooked Snoot',  yaw: -24, tip: -14, pose: 'sniffer', k: 1.1 },
  upright:   { name: 'Dog Leg',        yaw: 24,  tip: -14, pose: 'dogleg', k: 1.1 },
  downleft:  { name: 'Lazy Dog',       yaw: 22,  tip: 9,  roll: -7, pose: 'lazy', k: 1.1 },
  downright: { name: 'Bone Grinder',   yaw: -22, tip: 9,  roll: 7, k: 1.1 },
  slide:     { name: 'Rug Scoot',      yaw: 74 }                                     // riding in sideways with no direction
};

export const GRINDS2 = {
  up:        { name: 'Wheelbarrow',         tip: -12, pose: 'wheelbarrow', k: 2.2 },
  down:      { name: 'Treat Dance',         tip: 12,  pose: 'treatdance',  k: 2.2 },
  left:      { name: 'Snow Plow',           yaw: 78,  at: .33,  pose: 'snowplow',   k: 2.2 },
  right:     { name: 'Helicopter',          yaw: -78, at: -.33, pose: 'helicopter', k: 2.2 },
  upleft:    { name: 'Head Out the Window', yaw: -14, tip: -10, pose: 'window',     k: 2.4 },
  upright:   { name: 'Tug of War',          yaw: 24,  tip: 12,  pose: 'tugofwar',   k: 2.4 },
  downleft:  { name: 'Couch Potato',        yaw: 22,  tip: 5,   pose: 'couch',      k: 2.4 },
  downright: { name: 'Belly Up',            yaw: -10, pose: 'bellyup',    k: 2.4 }
};

// The same direction twice, then the button. Always there, no meter needed. front: the whole dog flips over forward.
export const TWICE = {
  flip:  { up: { name: 'Paw Flip', pts: 230, pitch: -1, yaw: .5, time: 1.25, pose: 'pawflip' }, down: { name: 'Ghost Walk', pts: 400, roll: -1, kick: 1, time: 1.6, pose: 'ghostwalk' } },
  grab:  { up: { name: 'Big Stretch', pose: 'stretch', k: 2.3 }, down: { name: 'McTreat Flip', pts: 950, front: 1, time: 1.8, pose: 'mctreat' } },
  grind: { up: { name: 'Nose Dive', tip: -24, at: .2, pose: 'nosedive', k: 1.8 }, down: { name: 'Bum Scoot', tip: 26, at: -.2, pose: 'bumscoot', k: 1.8 } }
};
// Both in one combo, in any order
export const SECRET = { name: 'Biscuits and Gravy!', pts: 1500, a: ['Biscuit Flip', 'Double Biscuit'], b: ['Gravy Grab'] };

export const MANUALS = { down: { name: 'Wheelie Good Boy', tip: 15 }, up: { name: 'Follow Your Nose', tip: -15 } };   // up then down, down then up

// Two buttons in a row during a manual.
export const FLAT = {
  'grind,grind': { name: 'Pogo Pup',     pose: 'pogo' },
  'flip,flip':   { name: 'Leash Wrap',   pose: 'wrap',    time: .8 },
  'grab,grab':   { name: 'Paw Stand',    pose: 'pawstand' },
  'flip,grind':  { name: 'Play Dead',    pose: 'playdead' },
  'grind,flip':  { name: 'Stay!',        pose: 'stay' },
  'flip,grab':   { name: 'Good Ghost',   pose: 'ghost' },
  'grab,flip':   { name: 'Fence Sitter', pose: 'sitter' },
  'grind,grab':  { name: 'Paw Swap',     pose: 'swap' },
  'grab,grind':  { name: 'High Five',    pose: 'highfive' }
};
export const LIPS = {
  none:      { name: 'Top Dog',      pose: 'topdog' },
  up:        { name: 'Paws Up',      pose: 'pawsup' },
  down:      { name: 'Lookout',      pose: 'lookout' },
  left:      { name: 'Lie Down',     pose: 'liedown' },
  right:     { name: 'Paw Plant',    pose: 'pawplant',    k: 1.2 },
  upleft:    { name: 'Cliffhanger',  pose: 'cliffhanger', k: 1.2 },
  upright:   { name: 'Weather Vane', pose: 'weathervane', k: 1.2 },
  downleft:  { name: 'Sunbather',    pose: 'sunbather',   k: 1.2 },
  downright: { name: 'Mailman!',     pose: 'mailman', bark: true, k: 1.2 }
};
export const MOVES = { nollie: 'Snoot Pop', revert: 'U-Turn', wallride: 'Fence Runner', walljump: 'Fence Jumper', wallplant: 'Door Scratch', bigair: 'Big Air', high: 'High Road' };

// Specials need a full Zoomies meter: two directions, then the button.
export const SPECIALS = {
  flip:  { name: 'Full Zoomies',      seq: ['up', 'down'],    pts: 1500, roll: -2, yaw: 1, time: 1.75, pose: 'zoomies' },
  grab:  { name: 'Best in Show',      seq: ['down', 'up'],    pose: 'show', k: 5 },
  own:   { seq: ['left', 'right'], k: 6 },   // every dog's own one, with the grab button. Its name and pose are in DOGS in config.js
  grind: { name: "Who's a Good Boy",  seq: ['left', 'right'], pose: 'goodboy', k: 3.5 }
};

// Eight directions. Straight ones get a little more room than diagonals, so a sloppy left is still a left.
export function dir8(x, y, dead = .38) {
  if (Math.hypot(x, y) < dead) return 'none'; const a = Math.abs(x), b = Math.abs(y), h = x < 0 ? 'left' : 'right', v = y < 0 ? 'down' : 'up';
  return b < a * .55 ? h : a < b * .55 ? v : v + h;
}
