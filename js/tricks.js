// Every trick in the game: its name, points and look. Change a name here and it changes everywhere.
// Directions: none, left, right, up, down, upleft, upright, downleft, downright.

// roll, yaw, pitch: how many full turns the board makes under the dog. time: how long it takes compared with a kickflip.
export const FLIPS = {
  left:      { name: 'Kickflip',       pts: 100, roll: -1 },
  right:     { name: 'Heelflip',       pts: 100, roll: 1 },
  down:      { name: 'Shuvit',         pts: 90,  yaw: .5 },
  up:        { name: 'Loop the Pup',   pts: 130, pitch: 1, time: 1.1 },
  upleft:    { name: 'Hard Biscuit',   pts: 150, roll: -1, yaw: -.5, time: 1.1 },
  upright:   { name: 'Heel Boy',       pts: 150, roll: 1, yaw: .5, time: 1.1 },
  downleft:  { name: 'Tail Spin',      pts: 140, roll: -1, yaw: .5, time: 1.05 },
  downright: { name: 'Dizzy Dog',      pts: 140, roll: 1, yaw: -.5, time: 1.05 }
};
FLIPS.none = FLIPS.left;                                                             // no direction is a kickflip
export const DOUBLE = { name: 'Double Treat', pts: 260, roll: -2, time: 1.5 };       // kickflip, then flip again

export const GRABS = {
  none:      { name: 'Good Boy Grab',  pose: 'none' },
  up:        { name: 'Nose Boop',      pose: 'up' },
  down:      { name: 'Tail Chaser',    pose: 'down' },
  left:      { name: 'Shake Paw',      pose: 'left' },
  right:     { name: 'Belly Rub',      pose: 'right' },
  upleft:    { name: 'Play Bow',       pose: 'playbow',  k: 1.15 },
  upright:   { name: 'Fire Hydrant',   pose: 'hydrant',  k: 1.15 },
  downleft:  { name: 'Flea Scratch',   pose: 'scratch',  k: 1.15 },
  downright: { name: 'Squirrel Chase', pose: 'chase',    k: 1.15 }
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
export const LIPS = { none: { name: 'Top Dog', pose: 'topdog' }, up: { name: 'Paws Up', pose: 'pawsup' }, down: { name: 'Lookout', pose: 'lookout' } };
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
