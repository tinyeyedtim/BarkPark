// The music: which song plays where. All songs are free to use. The ones marked 'by' ask for the maker's name: it is in Settings, Music credits
export const SONGS = {
  punk: { file: 'cheerful-punk', name: 'Fast cheerful punk rock', who: 'annandistance' }, blood: { file: 'flesh-and-blood', name: 'Flesh and Blood', who: 'Pro Sensory' }, jams: { file: 'jams', name: 'Jams', who: 'HoliznaCC0' },
  funky: { file: 'funky-jam', name: 'Funky hip hop jam', who: 'omfgdude' }, grip: { file: 'griphop', name: 'Griphop', who: 'Kevin MacLeod', by: 'incompetech.com' }, pyro: { file: 'pyro-flow', name: 'Pyro Flow', who: 'Kevin MacLeod', by: 'incompetech.com' },
  stylish: { file: 'stylish', name: 'Stylish hip hop', who: 'Melatronic', by: 'freemusicarchive.org' }, dubs: { file: 'dubs', name: 'Hip Hop Dubs', who: 'Joseph Sacco', by: 'freemusicarchive.org' }, groovy: { file: 'groovy-techno', name: 'Groovy Techno', who: 'Playsound', by: 'freemusicarchive.org' },
  neon: { file: 'neon-sign', name: 'Neon Sign Circuit', who: 'MintoDog' }, sewer: { file: 'sewer-nightclub', name: 'Sewer Nightclub', who: 'section31' },
  surf: { file: 'ghost-surf', name: 'Ghost Surf Rock', who: 'Loyalty Freak Music' }, bap: { file: 'bap-boom', name: 'Bap Boom', who: 'Ketsa', by: 'freemusicarchive.org' }, dope: { file: 'dope-beatz', name: 'Dope Beatz', who: 'Ketsa', by: 'freemusicarchive.org' },
  illest: { file: 'who-da-illest', name: 'Who da Illest', who: 'Ketsa', by: 'freemusicarchive.org' }, stake: { file: 'at-stake', name: 'At Stake', who: 'Ketsa', by: 'freemusicarchive.org' }, soul: { file: 'soul-run', name: 'Soul Run', who: 'Ketsa', by: 'freemusicarchive.org' },
  road: { file: 'on-dat-road', name: 'On Dat Road', who: 'Ketsa', by: 'freemusicarchive.org' }, phonk: { file: 'phonk-ish', name: 'Phonk ish', who: 'HoliznaCC0' }, flip: { file: 'flipping-in', name: 'Flipping In', who: 'Wax Lyricist' },
  sunny: { file: 'sunny-side', name: 'Sunny Side Groove', who: 'Veslair music', by: 'freemusicarchive.org' }, pocket: { file: 'pocket-sunshine', name: 'Pocket Full of Sunshine', who: 'Veslair music', by: 'freemusicarchive.org' }, funked: { file: 'funked-up', name: 'Funked Up', who: 'Joth' },
  propulsion: { file: 'propulsion', name: 'Propulsion', who: 'Musca', by: 'freemusicarchive.org' }, trance: { file: 'trance-wave', name: 'Trance Wave', who: 'Joseph Sacco', by: 'freemusicarchive.org' }, riding: { file: 'riding-high', name: 'Riding High', who: 'Joseph Sacco', by: 'freemusicarchive.org' }, topgun: { file: 'top-gun', name: 'Top Gun', who: '1000 Handz', by: 'freemusicarchive.org' }
};
// one song goes round and round. More songs take turns, and the next visit starts with the next one
export const PLAYS = {
  menu: ['funky', 'stylish', 'flip'],
  // the parks
  city: ['punk', 'sunny', 'bap'],                  // sunny and friendly
  bowl: ['funky', 'pocket', 'funked'],             // round and bouncy
  pipe: ['jams', 'illest', 'blood'],               // the contest
  plaza: ['stylish', 'flip', 'road'],              // smooth street skating
  flow: ['blood', 'propulsion', 'punk'],           // fast
  yard: ['grip', 'phonk', 'sewer', 'stake'],       // dark and dusty
  mega: ['neon', 'topgun', 'dope', 'pyro'],        // huge
  beach: ['surf', 'riding', 'dubs', 'soul'],       // the sun goes down
  gold: ['groovy', 'trance', 'sunny'],             // up in heaven
  // Barkside: sunny punk, surf rock and hip hop. Duke at level 10
  j1: 'punk', j2: 'stylish', j3: 'surf', j4: 'blood', j5: 'pocket', j6: 'flip', j7: 'grip', j8: 'jams', j9: 'propulsion', j10: 'illest',
  // Rollerdonia: harder beats. The chase at 20
  j11: 'sunny', j12: 'bap', j13: 'dope', j14: 'dubs', j15: 'funked', j16: 'groovy', j17: 'punk', j18: 'road', j19: 'soul', j20: 'topgun',
  // Castle Inline: dark. The King at 25
  j21: 'stake', j22: 'sewer', j23: 'phonk', j24: 'pyro', j25: 'neon',
  // Cloud 900 and heaven: light and happy
  j26: 'riding', j27: 'trance', j28: 'funky', j29: 'pocket', j30: 'groovy'
};
// the comic. Phonk ish belongs to the King and At Stake to Duke: you hear them coming
export const SCENE_SONGS = {
  cover: 'funky', opening: 'sunny', tracks: 'sewer', rollerpup: 'funked', glow: 'trance', orders: 'phonk', champion: 'stake', duke: 'bap',
  ferry: 'riding', halt: 'dope', campfire: 'soul', wanted: 'grip', doubt: 'jams', factory: 'propulsion', sail: 'phonk',
  castle: 'stake', trophies: 'sewer', showdown: 'phonk', king: 'topgun',
  climb: 'trance', listen: 'dubs', gates: 'riding', heaven: 'pocket', credits: 'punk', secret: 'funked'
};
