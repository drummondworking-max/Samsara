/* Darwin's Room: all content. Traits are small integers; parity between two species means an even contest. */
(() => {
const TRAITS = {
  size:   ['Size', 'Bigger animals shrug off small hunters, but eat more'],
  speed:  ['Speed', 'Catches prey, outruns hunters. Of Speed, Stealth, Armour and Toxin, only your best defence counts in full'],
  sense:  ['Senses', 'Finds food and hidden prey. Each point also saves 4% of those a pack hunt would take'],
  stealth:['Stealth', 'Harder for hunters to find. At 7, Hide raises young like a den, and the biome watches you less'],
  bite:   ['Bite', 'Gets through hide, shell and thorn. Past 5, hunters are wary of it too'],
  armor:  ['Armour', 'Turns aside bites. From 5 you are shelled: hunters with less Bite than your Armour catch far fewer'],
  toxin:  ['Toxin', 'Makes you a poor meal, until hunters grow Detox'],
  detox:  ['Detox', 'Lets you eat poisonous things'],
  gut:    ['Gut', 'More food from every mouthful of plant'],
  heat:   ['Heat', 'Tolerates hot turns'],
  cold:   ['Cold', 'Tolerates cold turns'],
  immune: ['Immunity', 'Resists parasites'],
  fert:   ['Fertility', '9% more young each turn. Young also depend on food in store: a full larder more than doubles a hungry one'],
};

/* ---- Parts. t = traits, up = what one upgrade level adds, cost = upkeep, lv = lineage level that unlocks it (from 2 on, GIFTS below has the last word) ---- */
const P = (name, lv, cost, t, upName, up, note, extra) => ({ name, lv, cost, t, upName, up, note, ...extra });
const PARTS = {
  body: {
    puff:  P('Puffball', 1, 2, { size: 2, fert: 4, stealth: 3, cold: 1 }, 'Rounder still', { fert: 1, cold: 1 }, 'Small, warm, breeds fast'),
    lope:  P('Loper', 1, 3, { size: 3, speed: 4, sense: 1, fert: 1 }, 'Longer stride', { speed: 2 }, 'Lean runner'),
    slink: P('Slinker', 1, 2, { size: 2, stealth: 5, speed: 1, heat: 1, fert: 1 }, 'Lower profile', { stealth: 2 }, 'Long, low, hard to spot'),
    hunch: P('Bruiser', 6, 4, { size: 5, armor: 3, bite: 2, fert: 2, gut: 1 }, 'Heavier shoulders', { size: 1, armor: 1, bite: 1 }, 'Front-heavy and stubborn'),
    strut: P('Strider', 11, 4, { size: 3, speed: 2, sense: 3, heat: 1, fert: 3 }, 'Higher vantage', { sense: 1, speed: 1, fert: 1 }, 'Two legs, long view'),
    titan: P('Titan', 24, 8, { size: 8, armor: 2, bite: 2, fert: -3 }, 'Mountainous', { size: 1, armor: 2 }, 'Too big to hunt, always hungry'),
    ape:   P('Knuckler', 9, 3, { size: 3, speed: 2, bite: 1, sense: 1, gut: 2, fert: 2, stealth: 2 }, 'Longer reach', { bite: 1, gut: 1 }, 'Long arms, short temper'),
    apple: P('Windfall', 0, 3, { size: 3, armor: 2, gut: 2, fert: 3 }, 'Riper', { gut: 1, armor: 1 }, 'You are, structurally, an apple', { from: 'Crabapple' }),
    octo:  P('Mantle', 0, 3, { size: 3, sense: 2, detox: 2, stealth: 2, fert: 1 }, 'Deeper mantle', { stealth: 1, sense: 1 }, 'Boneless and brilliant', { from: 'Kraquila' }),
  },
  mouth: {
    molar: P('Millstones', 1, 1, { gut: 3, bite: 1 }, 'Grinding ridges', { gut: 2 }, 'Flat teeth for tough leaves', { diet: 'herb' }),
    fang:  P('Needle fangs', 1, 2, { bite: 3, sense: 1 }, 'Longer fangs', { bite: 2 }, 'Made for flesh', { diet: 'carn' }),
    mixed: P('Mixed teeth', 1, 1, { bite: 2, gut: 1, detox: 1 }, 'Every tool', { bite: 1, gut: 1, detox: 1 }, 'Eats whatever turns up', { diet: 'omni' }),
    beak:  P('Shearing beak', 5, 2, { bite: 3, gut: 1, detox: 1 }, 'Hooked tip', { bite: 1, gut: 1 }, 'Cracks shells at Bite 4 instead of 6', { diet: 'omni' }),
    tusk:  P('Tusks', 10, 3, { gut: 2, bite: 3, armor: 2 }, 'Curling tusks', { armor: 1, bite: 1 }, 'A grazer that fights back', { diet: 'herb' }),
    tongue:P('Slingshot tongue', 8, 2, { bite: 2, speed: 1, sense: 1 }, 'Stickier tip', { bite: 1, speed: 1 }, 'Lunch is closer than it thinks', { diet: 'carn' }),
    star:  P('Star nose', 12, 2, { sense: 3, gut: 1, bite: 1 }, 'Quicker fingers', { sense: 1, gut: 1 }, 'Sees with its nose, eats before you blink', { diet: 'omni' }),
    saber: P('Sabres', 15, 3, { bite: 6 }, 'Serrated edge', { bite: 3 }, 'Opens the thickest hide', { diet: 'carn' }),
    trunk: P('Trunk', 0, 2, { gut: 3, bite: 1, heat: 1 }, 'Longer reach', { gut: 1, heat: 1 }, 'A hand where the nose was', { diet: 'herb', from: 'Watermelephant' }),
    sieve: P('Venom siphon', 20, 3, { bite: 2, toxin: 3, detox: 3 }, 'Stronger venom', { toxin: 2, detox: 1 }, 'Drinks poison, keeps some', { diet: 'carn' }),
  },
  eyes: {
    bead:  P('Bead eyes', 1, 0, { sense: 1 }, 'Brighter beads', { sense: 1, speed: 1 }, 'Cheap and good enough'),
    wide:  P('Moon eyes', 3, 1, { sense: 2 }, 'Mirror retinas', { sense: 2, stealth: 1 }, 'Double Senses at night', { night: 2 }),
    hunter:P('Forward eyes', 7, 2, { sense: 3, bite: 1 }, 'Locked gaze', { sense: 1, bite: 1 }, 'Judges the pounce'),
    comp:  P('Compound eyes', 14, 2, { sense: 3, speed: 2 }, 'More facets', { sense: 1, speed: 1 }, 'Sees every twitch'),
    third: P('Third eye', 22, 3, { sense: 5, immune: 1 }, 'It opens wider', { sense: 2, immune: 1 }, 'Notices what others miss'),
    human: P('Human eyes', 0, 2, { sense: 4, detox: 1, fert: 1 }, 'More knowing', { sense: 2 }, 'They follow you around the room', { from: 'Crabapple' }),
  },
  ears: {
    nub:   P('Ear nubs', 1, 0, { cold: 1 }, 'Tufted nubs', { cold: 1, immune: 1, sense: 1 }, 'Nothing to freeze'),
    tall:  P('Tall ears', 2, 1, { sense: 1, heat: 1, speed: 1 }, 'Swivelling ears', { sense: 1, heat: 1 }, 'Hears it first'),
    fan:   P('Fan ears', 8, 2, { heat: 3, sense: 1, cold: -1 }, 'Veined fans', { heat: 2 }, 'Sheds heat like a sail'),
    gill:  P('Feather gills', 10, 2, { detox: 2, immune: 2 }, 'Longer plumes', { immune: 1, detox: 1 }, 'Never quite grew up, never quite got ill'),
    antler:P('Antlers', 13, 3, { armor: 2, bite: 1, fert: 1 }, 'More tines', { armor: 1, fert: 1 }, 'For show, and for shoving'),
    lure:  P('Angler light', 19, 2, { bite: 1, sense: 2, stealth: -1 }, 'Brighter light', { bite: 1, sense: 1 }, 'Come closer'),
    feeler:P('Feelers', 18, 1, { sense: 3, detox: 1 }, 'Finer feelers', { sense: 1, detox: 1 }, 'Tastes the air'),
    cap:   P('Toadstool cap', 0, 3, { toxin: 2, immune: 2 }, 'Wider cap', { toxin: 1, immune: 1 }, 'Grows out of you. Mostly harmless', { from: 'Toadstool' }),
    ram:   P('Ram horns', 0, 2, { armor: 2, bite: 2, cold: 1 }, 'Another curl', { armor: 1, bite: 1 }, 'A spiral argument', { from: 'Ramshell' }),
    fluff: P('Seed clock', 0, 2, { fert: 3, cold: 1 }, 'Another breath', { fert: 1, cold: 1 }, 'Everyone wants to blow on it', { from: 'Dandelion' }),
    hood:  P('Husk hood', 0, 2, { armor: 1, heat: 2, bite: 1 }, 'Wider hood', { heat: 1, armor: 1 }, 'Looks twice the size it is', { from: 'Corncobra' }),
    petal: P('Petal ruff', 0, 1, { heat: 3, gut: 2, stealth: -1 }, 'Second bloom', { heat: 1, gut: 1 }, 'Turns to follow the sun', { from: 'Sunflowl' }),
  },
  legs: {
    paw:   P('Soft paws', 1, 0, { stealth: 1, speed: 1 }, 'Silent pads', { stealth: 1, speed: 1 }, 'Quiet all-rounder'),
    hoof:  P('Hooves', 4, 1, { speed: 3 }, 'Split hooves', { speed: 2 }, 'Speed on open ground'),
    spring:P('Springers', 9, 2, { speed: 4, stealth: -1 }, 'Coiled tendons', { speed: 2 }, 'Leaps high enough to catch things in flight'),
    web:   P('Webbed feet', 12, 1, { speed: 1, heat: 1, cold: 1, detox: 1, fert: 2, gut: 2 }, 'Broad webs', { heat: 1, cold: 1 }, 'At home on mud, sand and snow'),
    stilt: P('Stilts', 17, 2, { speed: 2, heat: 2, sense: 2, stealth: -1 }, 'Longer stilts', { heat: 1, speed: 1 }, 'Head up, away from hot sand'),
    tent:  P('Tentacles', 0, 3, { stealth: 1, bite: 1, detox: 2 }, 'More suckers', { stealth: 1, bite: 1 }, 'Climbs anything. Eight opinions about where to', { from: 'Kraquila' }),
    crab:  P('Crab legs', 0, 2, { speed: 2, armor: 3 }, 'Harder joints', { armor: 1, speed: 1 }, 'Sideways is a direction', { from: 'Lobstrich' }),
  },
  arms: {
    fore:  P('Forepaws', 1, 0, { gut: 1 }, 'Nimble digits', { gut: 1, detox: 1, speed: 1 }, 'Holds its dinner'),
    claw:  P('Hook claws', 3, 1, { bite: 2 }, 'Sharper hooks', { bite: 1, armor: 1 }, 'Climbs: treetop food, and safety if you stay Size 4 or less'),
    spade: P('Digging spades', 7, 2, { heat: 1, cold: 1 }, 'Deeper digging', { stealth: 1, cold: 1, heat: 1 }, 'Buries food for later, and digs out sleepers'),
    wing:  P('Glide wings', 16, 3, { speed: 3, sense: 1, size: -1 }, 'Wider span', { speed: 1, sense: 1, gut: 1 }, 'Flies: catches winged prey, and few can follow'),
    scythe:P('Scythe arms', 21, 4, { bite: 4, stealth: 1 }, 'Honed scythes', { bite: 2 }, 'Folded until needed'),
    pincer:P('Pincers', 0, 3, { bite: 3, armor: 2 }, 'Crushing grip', { bite: 1, armor: 1 }, 'Cracks shells at Bite 4 instead of 6', { from: 'Crabapple' }),
    moth:  P('Luna wings', 0, 2, { speed: 3, cold: 2, stealth: 1 }, 'Longer trains', { speed: 1, stealth: 1 }, 'Flies, in near silence', { from: 'Lunawolf' }),
  },
  skin: {
    hide:  P('Bare hide', 1, 0, { heat: 1, immune: 1 }, 'Tougher hide', { armor: 1, immune: 1 }, 'Light and easy to clean'),
    fur:   P('Fur', 1, 1, { cold: 3, stealth: 1, heat: -1, immune: -1 }, 'Winter coat', { cold: 2, stealth: 1 }, 'Warm. Mites like it too'),
    scale: P('Scales', 1, 2, { heat: 3, armor: 2, cold: -1 }, 'Layered scales', { heat: 1, armor: 1 }, 'Throws off sun and teeth'),
    feather:P('Feathers', 9, 2, { cold: 2, heat: 1, speed: 2, armor: 1 }, 'Flight plumage', { speed: 1, cold: 1, heat: 1 }, 'Comfortable in most weather'),
    quill: P('Quills', 11, 2, { armor: 4, bite: 2, stealth: -1 }, 'Longer quills', { armor: 1, bite: 1 }, 'Backs into arguments'),
    plate: P('Bone plates', 13, 4, { armor: 5, speed: -1 }, 'Interlocked plates', { armor: 2 }, 'A walking wall'),
    star:  P('Starlight skin', 0, 2, { sense: 2, toxin: 3, stealth: 2, heat: 1, cold: 1 }, 'Brighter constellations', { sense: 1, toxin: 1 }, 'It is not reflecting anything', { from: 'The Visitor' }),
    slick: P('Poison skin', 19, 4, { toxin: 4, immune: 1, stealth: -1 }, 'Brighter warning', { toxin: 2 }, 'One bite teaches the lesson'),
    cactus:P('Cactus flesh', 0, 2, { armor: 3, heat: 4, cold: -1 }, 'More needles', { armor: 1, heat: 1 }, 'Stores water, repels hugs', { from: 'Cactupine' }),
    jelly: P('Jelly skin', 0, 3, { toxin: 2, stealth: 3, armor: -1 }, 'Clearer still', { stealth: 1, toxin: 1 }, 'Nearly not there. Stings', { from: 'Jellyhart' }),
    berry: P('Berry skin', 0, 1, { fert: 2, detox: 1, stealth: -1 }, 'Riper', { fert: 1, immune: 1 }, 'Seeds on the outside', { from: 'Strawbeary' }),
    coral: P('Coral crust', 0, 2, { armor: 4, heat: 2, speed: -1 }, 'New branches', { armor: 1, heat: 1 }, 'A reef that goes for walks', { from: 'Coralligator' }),
    cone:  P('Cone scales', 0, 3, { armor: 4, cold: 3, speed: -1 }, 'Tighter whorls', { armor: 1, cold: 1 }, 'Opens only after a fire', { from: 'Pinegolin' }),
  },
  tail: {
    stub:  P('Stub tail', 1, 0, { fert: 1 }, 'Flashing scut', { speed: 1, fert: 1 }, 'Nothing to grab'),
    brush: P('Brush tail', 2, 1, { cold: 2, speed: 1 }, 'Fuller brush', { cold: 1, stealth: 1 }, 'Balance and blanket'),
    whip:  P('Whip tail', 5, 1, { speed: 1, armor: 1, immune: 2 }, 'Fly-swatter', { immune: 2 }, 'Keeps the biters off'),
    paddle:P('Paddle tail', 8, 1, { gut: 1, cold: 1, armor: 1 }, 'Broader paddle', { gut: 1, cold: 1 }, 'Slaps the ground when it has a point'),
    club:  P('Club tail', 11, 3, { armor: 3, bite: 1 }, 'Heavier club', { armor: 2 }, 'Ask it to stop. Once'),
    fan:   P('Display fan', 23, 3, { fert: 5, speed: 1, stealth: -1 }, 'Showier fan', { fert: 2 }, 'Irresistible, to everyone'),
    train: P('Peacock train', 0, 2, { fert: 4, armor: 1, stealth: -2 }, 'A hundred eyes', { fert: 2 }, 'All those eyes, and none of them blink', { from: 'Pavobear' }),
    sting: P('Scorpion tail', 0, 3, { bite: 2, toxin: 4 }, 'Fuller sting', { toxin: 1, bite: 1 }, 'The conversation ends here', { from: 'Scorvulture' }),
    shell: P('Spiral shell', 0, 3, { armor: 5, cold: 2, speed: -2 }, 'One more whorl', { armor: 2 }, 'Home, carried', { from: 'Ramshell' }),
  },
};
const SLOTS = { body: 'Body', mouth: 'Teeth', eyes: 'Eyes', ears: 'Ears', legs: 'Legs', arms: 'Arms', skin: 'Skin', tail: 'Tail' };

/* Parts that cannot share a body, and why. */
const HEAVY = 'Too heavy to fly with', CLASH = [
  ['arms.wing arms.moth', 'skin.plate skin.cone skin.coral tail.shell tail.club body.titan', HEAVY],
  ['arms.spade', 'legs.hoof legs.stilt', 'Cannot get down to dig with'],
  ['skin.jelly', 'ears.antler ears.ram tail.shell tail.club', 'Jelly has nothing to anchor'],
  ['ears.fan', 'skin.fur', 'Fur traps the heat shed by'],
  ['legs.spring', 'skin.plate skin.coral tail.shell body.titan', 'No leaping under the weight of'],
  ['tail.train tail.fan', 'arms.spade', 'Will not fit down a burrow with'],
];
function clash(parts, slot, id) { const k = slot + '.' + id; for (const [a, b, why] of CLASH) for (const [m, n] of [[a, b], [b, a]]) if (m.split(' ').includes(k)) { const hit = n.split(' ').find(x => { const [s, i] = x.split('.'); return s !== slot && parts[s] === i; }); if (hit) { const [s, i] = hit.split('.'); return `${why} ${PARTS[s][i].name.toLowerCase()}`; } } return ''; }
const budget = lv => 9 + Math.min(9, Math.floor(lv / 4));
const spent = parts => Object.keys(parts).reduce((n, s) => n + PARTS[s][parts[s]].cost, 0);

const FOUNDERS = [
  { name: 'Tufflet', diet: 'herb', line: 'A nervous puff that out-breeds its problems', parts: { body: 'puff', mouth: 'molar', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'fur', tail: 'stub' }, hue: 0, pat: 'socks', at: { sig: 'tuft', tail: { s: 1.8 }, ears: { s: 1.15 } } },
  { name: 'Skerrit', diet: 'omni', line: 'Low, scaled, and usually behind you in the queue', parts: { body: 'slink', mouth: 'mixed', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'scale', tail: 'stub' }, hue: 1, c: ['#3cc0a4', '#fff0b0', '#f07038'], pat: 'back', at: { sig: 'newt', ears: { s: .9 }, mouth: { s: 1.15 }, tail: { s: 1.35 }, eyes: { s: 1.15 } } },
  { name: 'Vesk', diet: 'carn', line: 'A small hunter with a large opinion of itself', parts: { body: 'lope', mouth: 'fang', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'hide', tail: 'stub' }, hue: 2, pat: 'none', at: { sig: 'cub', ears: { s: 1.6 }, tail: { s: 1.6 }, mouth: { s: 1.12 } }, shape: { n: [[-10, 0, 4.6], [-4, 0, 4.6], [3, -1, 5.5], [7.6, -6.6, 3.4], [12, -10.8, 4.7]], leg: 8 } },
  /* unlock: the level they came at before each was tied to a stage (PRIZES in rules.js); only old saves need it */
  { name: 'Pockets', diet: 'omni', unlock: 4, line: 'Clean paws, black mask, no conscience', parts: { body: 'puff', mouth: 'mixed', eyes: 'wide', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'fur', tail: 'brush' }, hue: 10, pat: 'bandit', at: { sig: 'pock', tail: { s: 1.3 }, ears: { s: 1.2 } } },
  { name: 'Bibbet', diet: 'omni', unlock: 8, line: 'All ears and branches. Finds the ground overrated', parts: { body: 'puff', mouth: 'mixed', eyes: 'wide', ears: 'fan', legs: 'paw', arms: 'claw', skin: 'hide', tail: 'brush' }, hue: 15, pat: 'belt', at: { sig: 'leaf', tail: { s: 1.5 }, ears: { s: 1.15 } } },
  { name: 'Grumbo', diet: 'omni', unlock: 9, line: 'Climbs for its lunch and argues with it after', parts: { body: 'ape', mouth: 'mixed', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'claw', skin: 'hide', tail: 'stub' }, hue: 13, at: { sig: 'bruin', mouth: { s: .75 }, tail: { s: .6 } } },
  { name: 'Nettock', diet: 'herb', unlock: 11, line: 'A pincushion from the wrong side of the hedge', parts: { body: 'puff', mouth: 'molar', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'quill', tail: 'stub' }, hue: 16, pat: 'none', at: { sig: 'pin', ears: { s: .8 }, tail: { s: .8 } }, shape: { n: [[-7, 2, 5.4], [-3, 0, 7.4], [2, 1, 6.2], [6, 1.6, 4.4], [10, 2, 4]], leg: 2.4 } },
  { name: 'Waddock', diet: 'omni', unlock: 12, line: 'Dressed for a wedding, walks like the end of one', parts: { body: 'strut', mouth: 'beak', eyes: 'bead', ears: 'nub', legs: 'web', arms: 'fore', skin: 'feather', tail: 'stub' }, hue: 17, at: { sig: 'toast', ears: { s: .8 }, tail: { s: .8 } }, shape: { n: [[-3, 2.4, 7.4], [-1, 0, 8.4], [1.4, -5, 7.2], [2.6, -10.5, 5.6], [3.8, -14.6, 5]], leg: 2.6 } },
  { name: 'Dolmer', diet: 'omni', unlock: 13, line: 'Buries its dinner, then itself', parts: { body: 'hunch', mouth: 'mixed', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'spade', skin: 'plate', tail: 'stub' }, hue: 9, c: ['#f08ab0', '#f08ab0', '#6a4ab0'], pat: 'none', at: { sig: 'mole', arms: { s: 1.3 } }, shape: { n: [[-10, 3, 5], [-6, .4, 7.4], [0, -1.4, 8.4], [8, -5, 5.4], [13, -8, 5.8]], leg: 5.4 } },
  { name: 'Flittern', diet: 'carn', unlock: 16, line: 'A small night flier, mostly ears and nerve', parts: { body: 'strut', mouth: 'fang', eyes: 'wide', ears: 'tall', legs: 'paw', arms: 'wing', skin: 'fur', tail: 'stub' }, hue: 6, at: { sig: 'bat', ears: { s: 1.4 }, arms: { s: 1.1 } }, shape: { n: [[-7, 2.4, 4], [-2, 2, 6.6], [2, -2.6, 5.8], [4, -8, 3.4], [7, -11.4, 4.7]], leg: 8 } },
  { name: 'Wicklet', diet: 'carn', unlock: 19, line: 'Long, wet, and brings its own light', parts: { body: 'slink', mouth: 'fang', eyes: 'bead', ears: 'lure', legs: 'paw', arms: 'fore', skin: 'hide', tail: 'paddle' }, hue: 18, at: { sig: 'lamp', tail: { s: 1.3 }, ears: { s: 1.4, x: 1, y: -1 }, mouth: { s: .8 } }, shape: { n: [[-18, 1, 3.8], [-7, .6, 5.2], [5, 0, 5.5], [12, -1.2, 4.7], [18, -3, 5]], leg: 2.2 } },
];
/* What each lineage level brings, from level 2 on: early ones two parts, later ones a single thing with a name. +coat and =look are not parts */
const GIFTS = `ears.tall tail.brush|arms.claw eyes.wide|legs.hoof tail.whip|mouth.beak arms.spade|body.hunch skin.feather|eyes.hunter mouth.tongue|=picnic|body.ape|ears.fan|legs.spring|+Marmalade|tail.paddle|mouth.tusk|ears.gill|legs.web|skin.quill|+Storm cloud|body.strut|tail.club|mouth.star|arms.wing|ears.antler|+Raspberry|skin.plate|eyes.comp|mouth.saber|=plan|legs.stilt|+Mint tin|ears.feeler|ears.lure|skin.slick|+Ink stain|mouth.sieve|arms.scythe|+Custard|eyes.third|tail.fan|+Pistachio|body.titan|+Old copper|+Heather|+Tar and feathers|+Beetroot|+Toast|+River stone|+Sour cherry|+Moonmilk|+Sunday best||+Night train||+Zebra crossing||+Ladybird||+False wasp||+Good china||+Best burglar||+Watermelon||+Gingerbread||+Polar light||+Grand ancestor`.split('|').map(s => !s ? [] : s[0] === '+' ? [s] : s.split(' ')), GIFT_COATS = {
  Marmalade: ['#f08a2c', '#ffe0a0', '#8a2c34'], 'Storm cloud': ['#5c6a86', '#d8e4ec', '#f4d04c'], Raspberry: ['#c42c5c', '#ffd0d8', '#3c6a40'], 'Mint tin': ['#7cd8b8', '#f4fff4', '#b83a3a'], 'Ink stain': ['#2a2c5c', '#e8e0c8', '#5a8ad8'],
  Custard: ['#f4d870', '#fffbe0', '#b0603c'], Pistachio: ['#a4c878', '#fbf0d8', '#8c4a6c'], 'Old copper': ['#b4643c', '#8cd0b8', '#4a2830'], Heather: ['#a888c0', '#f0e8d0', '#4c6a54'], 'Tar and feathers': ['#28242c', '#f8f4ec', '#c8503c'],
  Beetroot: ['#7a2048', '#f0b8c0', '#5a8a3c'], Toast: ['#c8843c', '#ffecc0', '#5a3020'], 'River stone': ['#7c8c8c', '#e8f0e0', '#3c6a9a'], 'Sour cherry': ['#a01830', '#f8f0c8', '#2c4a30'], Moonmilk: ['#dcdcf4', '#ffffff', '#8a78c0'], 'Sunday best': ['#24304c', '#fff8f0', '#e85878'],
   'Night train': ['#24304c', '#f4d04c', '#c42c5c'], 'Zebra crossing': ['#f4fff4', '#ffffff', '#28242c'], Ladybird: ['#e0483c', '#ffd45c', '#28242c'], 'False wasp': ['#f4d04c', '#fffbe0', '#4a2830'], 'Good china': ['#ffffff', '#dfe6ee', '#3a5f9e'], 'Best burglar': ['#7c8c8c', '#f8f4ec', '#28242c'], Watermelon: ['#5a8a3c', '#f0b8c0', '#3c6a40'], Gingerbread: ['#96543a', '#ffecc0', '#ffffff'], 'Polar light': ['#2a2c5c', '#a8d8e8', '#7cd8b8'], 'Grand ancestor': ['#dcdcf4', '#fff3c0', '#a3432a'],
}, WAS = {};
/* the coats of the levels past fifty, one every second level: the marking they are best worn with, and a line */
const GIFT_MORE = {
  'Night train': { pat: 'belt', line: 'The last one of the evening, and it was on time.' },
  'Zebra crossing': { pat: 'stripe', line: 'Cars stop for it. Hunters do not.' },
  Ladybird: { pat: 'spot', line: 'A few spots. One of them is jam.' },
  'False wasp': { pat: 'belt', line: 'All warning and no sting. Do not tell.' },
  'Good china': { pat: 'patch', line: 'Only for visitors. Chipped once, in 1836.' },
  'Best burglar': { pat: 'bandit', line: 'Was nowhere near the pantry.' },
  Watermelon: { pat: 'stripe', line: 'Knock on it. It should sound hollow.' },
  Gingerbread: { pat: 'socks', line: 'Runs as fast as it can.' },
  'Polar light': { pat: 'back', line: 'Seen twice from the ship, and once from the bath.' },
  'Grand ancestor': { pat: 'mask', line: 'Seventy levels on, and still the same nose.' },
};
/* old saves keep every part: WAS holds the level each came at before */
GIFTS.forEach((l, i) => l.forEach(k => { const [s, id] = k.split('.'); if (id) { WAS[k] = PARTS[s][id].lv; PARTS[s][id].lv = i + 2; } }));
/* base, belly, accent */
const COATS = [
  { name: 'Apricot', lv: 1, c: ['#d4622e', '#fff0c8', '#5a2434'] },
  { name: 'Verdigris', lv: 1, c: ['#3f9c8c', '#d3e6a8', '#1d4a63'] },
  { name: 'Plum', lv: 1, c: ['#8b5aa8', '#f0c4c8', '#3d2560'] },
  { name: 'Frost', lv: 4, c: ['#b9cfe6', '#ffffff', '#5a7fb8'] },
  { name: 'Coral', lv: 8, c: ['#e8606a', '#ffd9b8', '#8a1f4d'] },
  { name: 'Moss', lv: 12, c: ['#7fa03c', '#eee8a0', '#3e5520'] },
  { name: 'Midnight', lv: 16, c: ['#46508f', '#a8d8e8', '#f0b04a'] },
  { name: 'Gilded', lv: 25, c: ['#e2b23c', '#fff3c0', '#a3432a'] },
  { name: 'Lagoon', lv: 1, c: ['#38b4b8', '#f4f0c0', '#f07850'] },
  { name: 'Bubblegum', lv: 1, c: ['#f08ab0', '#fff0e4', '#6a4ab0'] },
  { name: 'Slate', lv: 1, c: ['#6a7690', '#e4e0d0', '#2c3050'] },
  { name: 'Parrot', lv: 1, c: ['#e0483c', '#ffd45c', '#2c5ac0'] },
  { name: 'Chestnut', lv: 1, c: ['#96543a', '#f2d8a8', '#40222c'] },
  { name: 'Ember', lv: 1, c: ['#4a3048', '#ffb45c', '#e85038'] },
  { name: 'Oat', lv: 1, c: ['#e8cf9c', '#fffaea', '#8c5a48'] },
  { name: 'Lichen', lv: 1, c: ['#b4cc5c', '#fff4c8', '#2c7a70'] },
  { name: 'Biscuit', lv: 11, c: ['#c08a58', '#ffe6bc', '#6a3f34'] },
  { name: 'Dinner jacket', lv: 12, c: ['#2f3c66', '#fff8ea', '#ffa638'] },
  { name: 'Deep water', lv: 19, c: ['#3a5f9e', '#dfe6ee', '#23306a'] },
];
/* looks to be won: worn for show, no trait changes. of: the founder whose challenge suits it. Drawn by DRESS in body.js; a genome wears one as G.wear, a design as D.wear, and M.wears[id] opens it in the creator */
const WEARS = {
  party:  { name: 'Party hat', of: 'Tufflet', line: 'In a family this size it is always somebody\'s birthday.' },
  cone:   { name: 'Traffic cone', of: 'Skerrit', line: 'Nobody overtakes.' },
  crown:  { name: 'Paper crown', of: 'Vesk', line: 'Self-appointed. No objections survived.' },
  jersey: { name: 'Striped jersey', of: 'Pockets', line: 'Caught once. Kept the jersey.' },
  nest:   { name: 'Bird\'s nest', of: 'Bibbet', line: 'Holding it for a friend.' },
  toque:  { name: 'Chef\'s hat', of: 'Grumbo', line: 'Lunch is served, and then argued with.' },
  pot:    { name: 'Flowerpot', of: 'Nettock', line: 'Brought some of the hedge along.' },
  topper: { name: 'Top hat', of: 'Waddock', line: 'Dressed for the wedding. Still not invited.' },
  fossil: { name: 'Fossil', of: 'Dolmer', line: 'Buried itself and forgot where.' },
  night:  { name: 'Night sky', of: 'Flittern', line: 'Wears the part of the day it likes.' },
  shade:  { name: 'Lampshade', of: 'Wicklet', line: 'Switches itself off at ten.' },
  glass:  { name: 'Stained glass', of: 'daily', line: 'One pane a day. Do not lean on it.' },
  gold:   { name: 'Solid gold', of: 'deep', line: 'Too heavy to stop now.' },
  plan:   { name: 'Blueprint', of: '', line: 'Still at the planning stage.' },
  picnic: { name: 'Picnic cloth', of: '', line: 'Ants included.' },
};
const DIETS = {
  herb: { name: 'Herbivore', line: 'Eats plants. Steady food, and herds are safer.' },
  omni: { name: 'Omnivore', line: 'Eats nearly anything. One extra reroll each level.' },
  carn: { name: 'Carnivore', line: 'Eats animals. Every kill teaches: more evolution points.' },
};

/* ---- Ecology perks. x = effect per stack at common rarity. use: traits without which it would do nothing, so it is not offered ---- */
const K = (name, text, o = {}) => ({ name, text, max: 3, ...o });
const PERKS = {
  chew:    K('Second stomach', v => `+${v(16)}% food from plants`, { diet: 'herb omni' }),
  litters: K('Bigger litters', v => `+${v(10)}% births`),
  thrift:  K('Slow burn', v => `−${v(9)}% food needed`, { cap: 5.5 }),
  store:   K('Buried larders', v => `You bury spare food. Hide lives on it, and needs only half. Hold ${v(60)}% more, too`),
  herd:    K('Herd sense', v => `Hunters catch ${v(16)}% fewer of you while you number 15 or more`, { diet: 'herb omni', cap: 3.75 }),
  pack:    K('Pack tactics', v => `+${v(22)}% food from prey while you number 10 or more`, { diet: 'carn omni' }),
  scav:    K('Carrion call', v => `Eat ${v(20)}% of what other hunters kill`, { diet: 'carn omni' }),
  seeds:   K('Seed carrier', v => `Plants grow ${v(25)}% faster and hide you: hunters catch ${v(10)}% fewer`, { diet: 'herb omni', cap: 6 }),
  burrow:  K('Warrens', v => `−${Math.min(80, v(45))}% losses to heat and cold`, { max: 2 }),
  night:   K('Night shift', v => `+${v(30)}% food at dusk and night`),
  groom:   K('Mutual grooming', v => `Breed shakes off parasites as well as Roam. −${v(22)}% losses to them, ${v(6)}% more young`, { cap: 3.8 }),
  alarm:   K('Alarm calls', v => `The turn before a pack strikes, no hunter catches you. Otherwise ${v(12)}% fewer`, { cap: 5 }),
  warn:    K('Warning colours', v => `Toxin works ${v(40)}% better on hunters`, { use: { toxin: 2 } }),
  wander:  K('Wanderlust', v => `Roam earns ${v(35)}% more evolution`, { act: 'roam' }),
  nursery: K('Nursery', v => `Breed costs ${v(30)}% less food and brings ${v(14)}% more young`, { act: 'breed', cap: 2.7 }),
  ambush:  K('Sit and wait', v => `Hide never wears out, and finds ${v(30)}% more food`, { act: 'hide' }),
  gorge:   K('Gorge', v => `Feed gathers ${v(22)}% more`, { act: 'feed' }),
  kin:     K('Quick learners', v => `+${v(16)}% evolution points`),
  web:     K('Keystone', v => `+${v(1.5, 1)}% food for every other species still alive`, { min: 1, max: 2 }),
  queen:   K('Red Queen', v => `Whenever something evolves against you, gain ${v(2)} evolution points`, { min: 1, max: 2 }),
  decoy:   K('Unremarkable', v => `The biome pays ${v(16)}% less attention to you`, { min: 1, max: 2 }),
  bloodt:  K('Trophic cascade', v => `Hunters you out-size are ${v(25)}% less likely to try`, { min: 1, max: 2, use: { size: 4 } }),
};
const RARITY = [
  { name: 'Common', m: 1 }, { name: 'Rare', m: 1.6 }, { name: 'Epic', m: 2.5 },
];

const ACTIONS = {
  feed:  { name: 'Feed',  line: 'Eat well, in the open',   t: { stealth: -1 } },
  breed: { name: 'Breed', line: 'Turn food into young',    t: { speed: -2 } },
  hide:  { name: 'Hide',  line: 'Lie low, eat little',     t: { stealth: 3 } },
  roam:  { name: 'Roam',  line: 'Explore and shake parasites', t: { speed: 1, stealth: -1 } },
};

/* ---- Biomes ---- */
const g = (body, mouth, eyes, ears, legs, arms, skin, tail, c, pat, at, x) => ({ body, mouth, eyes, ears, legs, arms, skin, tail, c, pat, at, ...x });
const S = (name, kind, pop, t, look, x) => ({ name, kind, pop, t, look, ...x });
/* Chimeras: two branches of the tree of life that should never have met. Outlive one, or outcompete it, and claim a part. */
const M = {
  toadstool: S('Toadstool', 'herb', 13, { size: 3, speed: 3, toxin: 5, detox: 3, immune: 3, fert: 2, gut: 1, bite: 1 }, g('puff', 'mixed', 'wide', 'cap', 'spring', 'fore', 'hide', 'none', ['#7a9a58', '#e8dcb0', '#d8405a'], 0, { ears: { u: 3.6, s: 1.4 } }), { mix: 'Fungus × toad' }),
  crabapple: S('Crabapple', 'omni', 6, { size: 6, speed: 2, sense: 4, bite: 4, armor: 5, detox: 2, gut: 2 }, g('apple', 'none', 'human', 'stem', 'crab', 'pincer', 'apple', 'none', ['#d8303c', '#f4b048', '#7a1430'], undefined, { ears: { s: 1.7 }, arms: { s: 1.25 } }), { mix: 'Apple × crab' }),
  lunawolf: S('Lunawolf', 'carn', 5, { size: 5, speed: 6, sense: 5, bite: 4, stealth: 3, cold: 3 }, g('hunch', 'fang', 'hunter', 'tall', 'paw', 'moth', 'fur', 'brush', ['#c4cbee', '#ffffff', '#6a6fb0'], 0, { arms: { s: 1.55 } }), { mix: 'Wolf × luna moth' }),
  pavobear: S('Pavobear', 'carn', 3, { size: 8, speed: 3, sense: 5, bite: 7, armor: 4, fert: 2 }, g('titan', 'fang', 'hunter', 'crest', 'paw', 'claw', 'fur', 'train', ['#7a5038', '#d8a870', '#1f6ad0'], 'mask'), { mix: 'Bear × peacock', apex: 1 }),
  cactupine: S('Cactupine', 'herb', 12, { size: 4, speed: 1, armor: 7, gut: 2, heat: 4, bite: 3 }, g('puff', 'molar', 'bead', 'none', 'paw', 'fore', 'hide', 'none', ['#3f8a5c', '#c8e8a0', '#ff6a90'], 0, 0, { feat: 'saguaro' }), { mix: 'Cactus × porcupine' }),
  sunflowl: S('Sunflowl', 'carn', 5, { size: 4, speed: 5, sense: 7, bite: 4, heat: 4, stealth: 2 }, g('strut', 'beak', 'wide', 'petal', 'paw', 'wing', 'feather', 'stub', ['#7a3f34', '#f8e0a0', '#5a2c34'], 0, { eyes: { s: 1.5 }, mouth: { s: .8 } }, { feat: 'bloom', n: [[-7, 1, 5], [-2, 0, 7], [2, -2.5, 6.6], [4.5, -8, 5], [7, -12, 5.6]], leg: 5 }), { mix: 'Sunflower × owl' }),
  scorvulture: S('Scorvulture', 'carn', 3, { size: 8, speed: 5, sense: 5, bite: 6, toxin: 4, heat: 5, armor: 3 }, g('strut', 'beak', 'hunter', 'none', 'crab', 'pincer', 'plate', 'sting', ['#4c3a68', '#8a78b0', '#e8483c'], 0, { arms: { s: 1.2 } }, { feat: 'vulture' }), { mix: 'Scorpion × vulture', apex: 1 }),
  jellyhart: S('Jellyhart', 'herb', 13, { size: 4, speed: 3, toxin: 5, stealth: 4, sense: 2, gut: 2, bite: 1 }, g('lope', 'molar', 'wide', 'antler', 'tent', 'fore', 'jelly', 'none', ['#8ab0f0', '#f0c8ff', '#e070d8'], 0, 0, { feat: 'bell' }), { mix: 'Jellyfish × stag' }),
  lobstrich: S('Lobstrich', 'omni', 7, { size: 5, speed: 6, sense: 4, bite: 4, armor: 4 }, g('strut', 'beak', 'bead', 'none', 'stilt', 'none', 'hide', 'fan', ['#a83440', '#ffc8a0', '#7a2038'], 0, { tail: { s: .8 } }, { feat: 'claws' }), { mix: 'Lobster × ostrich' }),
  kraquila: S('Kraquila', 'carn', 3, { size: 8, speed: 5, sense: 6, bite: 7, stealth: 4, detox: 3, armor: 2 }, g('octo', 'beak', 'hunter', 'crest', 'tent', 'wing', 'feather', 'none', ['#7a4030', '#fff4e0', '#e89030'], 'mask', { arms: { u: 1.6, v: -.2, s: 1.25 } }), { mix: 'Eagle × octopus', apex: 1 }),
  ramshell: S('Ramshell', 'herb', 11, { size: 5, speed: 1, armor: 7, cold: 5, gut: 2, bite: 3 }, g('slink', 'molar', 'bead', 'ram', 'hoof', 'fore', 'fur', 'shell', ['#e4dcd8', '#ffffff', '#b04a3c'], 0, { ears: { s: 1.1 } }), { mix: 'Snail × ram' }),
  pinegolin: S('Pinegolin', 'omni', 7, { size: 4, speed: 2, sense: 4, bite: 3, armor: 7, cold: 5 }, g('hunch', 'mixed', 'bead', 'nub', 'paw', 'claw', 'hide', 'whip', ['#5e9a6a', '#f4dcae', '#2e5444'], 0, 0, { feat: 'bigcone' }), { mix: 'Pine cone × pangolin' }),
  mantoth: S('Mantoth', 'carn', 3, { size: 9, speed: 3, sense: 5, bite: 8, armor: 4, cold: 6 }, g('titan', 'tusk', 'hunter', 'none', 'paw', 'scythe', 'fur', 'none', ['#a4623e', '#6e3a30', '#6cd048'], 0, { arms: { s: 1.15, v: -.1, u: 2.2 }, mouth: { s: 1.1 } }, { trunk: 1, feat: 'pray', leg: 7, n: [[-9, 1, 7.5], [-3, -2, 10], [4, -5, 11], [9, -8, 7.4], [14, -9, 7]] }), { mix: 'Mantis × mammoth', apex: 1 }),
  watermelephant: S('Watermelephant', 'herb', 9, { size: 6, speed: 2, sense: 3, bite: 4, armor: 5, gut: 4, heat: 4 }, g('titan', 'tusk', 'bead', 'none', 'paw', 'none', 'hide', 'none', ['#86c85a', '#c4e88a', '#24603c'], 0, { mouth: { s: 1.15 } }, { trunk: 1, feat: 'melon', leg: 6, n: [[-10, 0, 9], [-6, -2, 12], [0, -3, 12], [9, -5, 7], [15, -7, 6]] }), { mix: 'Watermelon × elephant' }),
  dandelion: S('Dandelion', 'carn', 5, { size: 5, speed: 5, sense: 4, bite: 5, fert: 3, cold: 2 }, g('lope', 'fang', 'hunter', 'fluff', 'paw', 'claw', 'hide', 'whip', ['#f0b428', '#fff0b8', '#5a9a3c'], 0, { ears: { s: 1.12 } }, { feat: 'pom' }), { mix: 'Dandelion × lion' }),
  corncobra: S('Corncobra', 'carn', 5, { size: 5, speed: 5, sense: 4, bite: 5, toxin: 3, heat: 4, stealth: 2 }, g('cobra', 'fang', 'hunter', 'hood', 'none', 'none', 'cob', 'whip', ['#ffd83c', '#fff4b0', '#c06a1c'], 0, { ears: { s: 1.15 } }), { mix: 'Corn × cobra' }),
  coralligator: S('Coralligator', 'carn', 3, { size: 9, speed: 3, sense: 4, bite: 8, armor: 6, heat: 3 }, g('croc', 'jaws', 'hunter', 'none', 'paw', 'none', 'coral', 'whip', ['#2c9a92', '#d8f0b8', '#1c5a6a'], 0, { tail: { s: .8 }, eyes: { v: -.6, s: 1.5 } }, { feat: 'reef', big: 1.36, leg: 4, n: [[-10, 0, 6], [-4, -1, 8], [3, -1, 7.6], [8, -2, 5], [11, -5, 4.4]] }), { mix: 'Coral × alligator', apex: 1 }),
  strawbeary: S('Strawbeary', 'omni', 7, { size: 5, speed: 4, sense: 5, bite: 5, armor: 2, stealth: 1, cold: 4 }, g('hunch', 'mixed', 'bead', 'nub', 'paw', 'claw', 'hide', 'stub', ['#b8744a', '#ffe0bc', '#6a3a28'], 0, 0, { feat: 'strawb' }), { mix: 'Strawberry × bear' }),
  hydrangutan: S('Hydrangutan', 'herb', 12, { size: 3, speed: 3, armor: 6, sense: 2, gut: 2, bite: 2, fert: 2 }, g('ape', 'none', 'bead', 'none', 'paw', 'none', 'hide', 'none', ['#ee8238', '#ffe2b0', '#7a3018'], 0, { eyes: { x: 2.2 } }, { feat: 'hydrant' }), { mix: 'Hydrant × orangutan' }),
  pineapigeon: S('Pineapigeon', 'herb', 12, { size: 3, speed: 3, armor: 6, sense: 2, gut: 2, bite: 2, fert: 2 }, g('dove', 'beak', 'bead', 'none', 'web', 'wing', 'scale', 'fan', ['#f2c23c', '#fff0a0', '#b0702a'], 0, { tail: { s: .8 }, arms: { s: .95, v: 0 }, mouth: { s: .8 } }, { feat: 'pine' }), { mix: 'Pineapple × pigeon' }),
  coconoon: S('Coconoon', 'omni', 7, { size: 4, speed: 3, sense: 4, bite: 3, armor: 6, detox: 2 }, g('puff', 'mixed', 'bead', 'nub', 'paw', 'fore', 'hide', 'brush', ['#c8a27a', '#fff6e6', '#38221e'], 'bandit', { tail: { s: .7 }, ears: { s: .9 } }, { feat: 'shell' }), { mix: 'Coconut × raccoon', raid: 1 }),
  bananape: S('Bananape', 'omni', 6, { size: 6, speed: 4, sense: 4, bite: 5, gut: 3, armor: 2 }, g('ape', 'none', 'bead', 'none', 'paw', 'none', 'hide', 'none', ['#7a4c30', '#f0c898', '#3c2420'], 0, { eyes: { x: 2.2 } }, { feat: 'peel' }), { mix: 'Banana × ape' }),
  taxigator: S('Taxigator', 'carn', 3, { size: 9, speed: 5, sense: 4, bite: 8, armor: 6 }, g('croc', 'jaws', 'hunter', 'none', 'paw', 'none', 'hide', 'stub', ['#f6bc28', '#fff2cc', '#2a2438'], 0, { eyes: { v: -.6, s: 1.5 } }, { feat: 'cab', big: 1.36, leg: 4, n: [[-10, 0, 6.5], [-4, -1, 7.5], [3, -1, 7], [8, -3, 4.6], [10, -6, 4]] }), { mix: 'Taxi × alligator', apex: 1 }),
};
/* Uninvited. Invasives have no natural enemies here. Aliens study you and copy what works. */
const EVENTS = {
  rabbage: { warn: 'Something is eating the far slopes bare', text: 'It breeds faster than anything here, and nothing native knows how to hunt it.', sp: S('Rabbage', 'herb', 9, { size: 2, speed: 4, fert: 8, gut: 3, bite: 3, sense: 2 }, g('puff', 'molar', 'comp', 'tall', 'spring', 'fore', 'hide', 'none', ['#9a34c8', '#ecd4ff', '#ff3c8a'], 0, { ears: { s: 1.5 } }, { feat: 'leaves' }), { mix: 'Rabbit × cabbage', invasive: 1 }) },
  monstera: { in: 'city', warn: 'A flowerpot by the kerb was not there yesterday', text: 'Nobody watered it, so it left. It breeds fast, and nothing here knows how to hunt a houseplant.', sp: S('Monstera', 'herb', 9, { size: 3, speed: 2, armor: 4, fert: 7, gut: 4, bite: 2, sense: 1 }, g('apple', 'none', 'wide', 'none', 'paw', 'none', 'hide', 'none', ['#cc6c48', '#f0a878', '#8a3a30'], 0, 0, { feat: 'pot' }), { mix: 'Houseplant × walkies', invasive: 1 }) },
  bindweasel: { warn: 'Vines have started to move against the wind', text: 'A strangling hunter with no natural enemies here.', sp: S('Bindweasel', 'carn', 4, { size: 4, speed: 5, stealth: 5, bite: 4, sense: 4, fert: 4 }, g('slink', 'trumpet', 'none', 'none', 'paw', 'claw', 'hide', 'whip', ['#c4f02c', '#f0ffc0', '#3a1460'], 'stripe', { mouth: { s: 1.1 } }), { mix: 'Bindweed × weasel', invasive: 1, when: 'day' }) },
  visitor: { warn: 'A light in the sky is getting larger', text: 'It hunts by night. Every few turns it studies you and copies your best trait.', sp: S('The Visitor', 'carn', 2, { size: 7, speed: 5, sense: 7, bite: 5, armor: 4, fert: 2 }, g('disc', 'none', 'third', 'none', 'tent', 'none', 'star', 'none', ['#2a1060', '#ff50e0', '#3cffd0'], 0, 0, { feat: 'planet', ink: '#3cffd0' }), { mix: 'Not from here', alien: 1, when: 'night' }) },
  glimmer: { warn: 'The stars are fewer than last night', text: 'They graze on everything and taste of static. They copy whatever makes you strong.', sp: S('Glimmerling', 'herb', 10, { size: 2, speed: 5, toxin: 6, fert: 5, gut: 4, bite: 4, stealth: 2 }, g('apple', 'none', 'third', 'none', 'none', 'none', 'glass', 'none', ['#fff4ff', '#a08cff', '#ff4ad0'], 0, 0, { feat: 'gem', ink: '#ff4ad0' }), { mix: 'Not from here', alien: 1 }) },
};
/* Deep time sends these too, one after another */
for (const k of ['pavobear', 'scorvulture', 'kraquila', 'mantoth', 'coralligator', 'taxigator']) Object.defineProperty(EVENTS, k, { value: { deep: 1, warn: 'Something very large has changed direction', text: 'It has come a long way, and it did not stop to eat.', sp: M[k] } }); // not listed with the usual events
const BIOMES = {
  forest: {
    name: 'Forest', line: 'Tall trees shelter climbers', trees: .67,
    temp: [-1, 1, 0, -2], wet: 1,
    weather: ['rain', 'frost', 'bloom', 'fire'],
    start: [
      S('Mossbell', 'plant', 95, { armor: 1, toxin: 1, fert: 3 }, { plant: 'bell', c: ['#4f9a4a', '#9fd06a', '#c9e88a'] }, { mix: 'Moss × bellflower' }),
      S('Snapdragon', 'plant', 80, { armor: 2, size: 2, fert: 2 }, { plant: 'snap', c: ['#3f9a58', '#9fe070', '#f0487a'] }, { mix: 'Flower × dragon' }),
      S('Elderwick', 'plant', 55, { toxin: 4, fert: 1 }, { plant: 'shroom', c: ['#b7566f', '#f0d8c4', '#8ff0d8'] }),
      S('Gilt moth', 'bug', 50, { speed: 2, fert: 3, stealth: 1 }, { bug: 'moth', kin: 'moth', c: ['#f0c860', '#fff0b8', '#a0603a'] }, { helps: 1 }),
      S('Rotweevil', 'bug', 40, { armor: 3, fert: 2 }, { bug: 'beetle', kin: 'acorn', c: ['#cc8a44', '#f4cc84', '#6a3e30'] }, { mix: 'Acorn × weevil' }),
      S('Thistlehare', 'herb', 22, { size: 2, speed: 4, sense: 2, fert: 3, stealth: 1, gut: 1, bite: 1 }, g('puff', 'molar', 'wide', 'tall', 'spring', 'fore', 'fur', 'stub', ['#b8a48c', '#fff4e0', '#6c5444'], 0, { ears: { s: 1.3 } }, { feat: 'thistle' }), { mix: 'Thistle × hare' }),
      M.toadstool,
      S('Bramblebuck', 'herb', 12, { size: 5, speed: 3, sense: 3, armor: 2, gut: 2, bite: 2 }, g('lope', 'molar', 'bead', 'antler', 'hoof', 'fore', 'fur', 'stub', ['#a8623a', '#efd2a4', '#5a3a24'], 'spot', { ears: { s: 1.15 } }, { feat: 'bramble' })),
      S('Duskfang', 'carn', 10, { size: 4, speed: 3, sense: 3, bite: 3, stealth: 2 }, g('slink', 'fang', 'hunter', 'tall', 'paw', 'fore', 'fur', 'none', ['#5a4478', '#f0dcd0', '#2e2248'], 0, 0, { feat: 'dusk', leg: 6 }), { mix: 'Maple leaf × fox' }),
      S('Needlegnat', 'para', 21, { bite: 2, speed: 2, fert: 3 }, { bug: 'gnat', kin: 'gnat', c: ['#6a4a8a', '#e87a7a', '#3a1c40'] }, { mix: 'Needle × gnat' }),
    ],
    alt: [
      { for: 'Toadstool', ...S('Conkerhog', 'herb', 14, { size: 3, speed: 2, armor: 6, gut: 3, fert: 3, sense: 1, bite: 1 }, g('puff', 'molar', 'bead', 'nub', 'paw', 'fore', 'hide', 'none', ['#8a4426', '#f0cf9c', '#5a2818'], 0, 0, { feat: 'conker' }), { mix: 'Horse chestnut × hedgehog', when: 'night' }) },
      { for: 'Duskfang', ...S('Knitviper', 'carn', 10, { size: 4, speed: 3, sense: 2, bite: 3, stealth: 2, cold: 3 }, g('cobra', 'fang', 'bead', 'none', 'none', 'none', 'hide', 'none', ['#d8404c', '#ffe8d0', '#fff2e0'], 'stripe', 0, { feat: 'knit' }), { mix: 'Scarf × snake', when: 'day' }) },
      { for: 'Gloamwing', ...S('Moonhoot', 'carn', 6, { size: 4, speed: 5, sense: 7, bite: 3, stealth: 2 }, g('dove', 'beak', 'wide', 'none', 'paw', 'wing', 'hide', 'fan', ['#46508c', '#aab4e4', '#2a2f60'], 0, { arms: { s: .9 }, tail: { s: .7 }, mouth: { s: .8 } }, { feat: 'moon' }), { mix: 'Moon × owl', when: 'night' }) },
      { for: 'Mossbell', ...S('Lanternfruit', 'plant', 95, { armor: 1, toxin: 1, fert: 3 }, { plant: 'bush', c: ['#2f7a4c', '#5fb068', '#ff8f4a'] }) },
    ],
    arrive: [
      [0.22, S('Snufflemaw', 'omni', 7, { size: 5, sense: 3, bite: 3, armor: 2, gut: 1, speed: 1 }, g('hunch', 'tusk', 'bead', 'nub', 'paw', 'claw', 'hide', 'none', ['#e49a8e', '#ffd2c2', '#8c4650'], 0, 0, { feat: 'snoot' }), { mix: 'Log × boar' }), M.crabapple],
      [0.42, S('Gloamwing', 'carn', 6, { size: 4, speed: 5, sense: 5, bite: 3, stealth: 3 }, g('strut', 'fang', 'wide', 'tall', 'paw', 'none', 'fur', 'none', ['#9a72ac', '#ecd4bc', '#5a3a78'], 0, { ears: { s: .75 } }, { feat: 'cape', leg: 5 })), M.lunawolf, M.dandelion],
      [0.6, S('Briar King', 'carn', 3, { size: 8, speed: 3, sense: 4, bite: 7, armor: 4 }, g('titan', 'saber', 'hunter', 'none', 'paw', 'claw', 'fur', 'brush', ['#5c3a52', '#e0b8a0', '#2c1a34'], 0, 0, { feat: 'briar' }), { mix: 'Bear × bramble', apex: 1 }), M.pavobear],
    ],
  },
  city: {
    name: 'City', line: 'Bins fill at dawn, lamps burn all night', bright: 1, trees: .8, after: 'forest',
    temp: [0, 2, 2, 0], wet: .9,
    weather: ['rain', 'smog', 'fair', 'blackout'],
    start: [
      S('Pitcher plant', 'plant', 85, { armor: 2, toxin: 1, fert: 4 }, { plant: 'jug', c: ['#4a8a4a', '#a8d860', '#ff6aa0'] }, { mix: 'Lemonade × houseplant' }),
      S('Brimming bin', 'plant', 80, { armor: 3, size: 2, fert: 2 }, { plant: 'bin', c: ['#3a7a80', '#7ac0b4', '#ffb84a'] }, { refill: 1 }),
      S('Lampcap', 'plant', 60, { toxin: 3, fert: 2 }, { plant: 'lampcap', c: ['#e87838', '#ffd090', '#ffe880'] }),
      S('Lamp moth', 'bug', 50, { speed: 3, fert: 3 }, { bug: 'moth', kin: 'lamp', c: ['#b89ae0', '#fff0ff', '#6a4a8a'] }, { helps: 1 }),
      S('Drain roach', 'bug', 45, { armor: 4, speed: 1, fert: 3 }, { bug: 'beetle', kin: 'roach', c: ['#a0522c', '#d89058', '#3a1a18'] }, { mix: 'Rat × cockroach' }),
      S('Statuedove', 'herb', 20, { size: 2, speed: 5, sense: 3, fert: 3, gut: 2, bite: 1 }, g('dove', 'beak', 'bead', 'none', 'web', 'wing', 'hide', 'fan', ['#5cb098', '#a8e0c8', '#2f7468'], 0, { tail: { s: .72 }, arms: { s: .78 }, mouth: { s: .72 } }, { feat: 'statue', leg: 11 })),
      M.hydrangutan,
      S('Signal fox', 'carn', 8, { size: 3, speed: 4, sense: 4, bite: 3, stealth: 3 }, g('slink', 'fang', 'hunter', 'tall', 'paw', 'fore', 'fur', 'signal', ['#e07a3c', '#fff2e2', '#3a2438'], 'socks', { tail: { s: 1.15 }, ears: { s: 1.15 } }, { leg: 6 }), { mix: 'Traffic light × fox' }),
      S('Mattress bug', 'para', 21, { bite: 3, stealth: 2, fert: 3 }, { bug: 'gnat', kin: 'mattress', c: ['#c86a5a', '#fff0e8', '#4a1a28'] }),
    ],
    alt: [
      { for: 'Statuedove', ...S('Crumbdove', 'herb', 22, { size: 2, speed: 5, sense: 2, fert: 4, gut: 3, bite: 1 }, g('dove', 'beak', 'bead', 'none', 'web', 'wing', 'hide', 'fan', ['#9a8a9c', '#e4d8e0', '#5c4e66'], 0, { tail: { s: .72 }, arms: { s: .78 }, mouth: { s: .72 } }, { feat: 'toast' }), { mix: 'Toast × pigeon', when: 'day' }) },
      { for: 'Hydrangutan', ...M.pineapigeon },
      { for: 'Signal fox', ...S('Brollybat', 'carn', 8, { size: 3, speed: 5, sense: 5, bite: 3, stealth: 2 }, g('puff', 'fang', 'wide', 'tall', 'paw', 'none', 'fur', 'none', ['#5a4a78', '#d8c8e4', '#34284c'], 0, 0, { feat: 'brolly' }), { mix: 'Umbrella × bat', when: 'night' }) },
      { for: 'The Commuter', ...S('Potholer', 'omni', 7, { size: 4, speed: 2, sense: 1, bite: 5, armor: 4, stealth: 3, gut: 2 }, g('puff', 'none', 'bead', 'none', 'paw', 'spade', 'fur', 'none', ['#5a5470', '#e8b8a8', '#ff8a2a'], 'belt', 0, { feat: 'drill' }), { mix: 'Drill × mole', when: 'day' }) },
      { for: 'Lampcap', ...S('Kerbthistle', 'plant', 60, { armor: 1, toxin: 2, fert: 2 }, { plant: 'kerb', c: ['#5a8a4a', '#a8c860', '#f070b8'] }) },
    ],
    arrive: [
      [0.2, S('Bin bandit', 'omni', 8, { size: 3, speed: 3, sense: 4, bite: 3, detox: 4, stealth: 3, gut: 1 }, g('puff', 'mixed', 'bead', 'nub', 'paw', 'fore', 'fur', 'brush', ['#8c8ca4', '#f0f0f4', '#2a2638'], 'bandit', { tail: { s: 1.3 }, ears: { s: 1.2 } }, { feat: 'bin' }), { raid: 1 }), M.coconoon],
      [0.4, S('The Commuter', 'omni', 6, { size: 5, speed: 4, sense: 6, bite: 4, stealth: 4, detox: 2 }, g('stack', 'mixed', 'bead', 'none', 'paw', 'none', 'hide', 'none', ['#8c8ca4', '#f0f0f4', '#2a2638'], 'bandit', 0, { feat: 'coat' }), { raid: 1 }), M.bananape],
      [0.58, S('Underpass king', 'carn', 3, { size: 9, speed: 3, sense: 5, bite: 7, armor: 4 }, g('ape', 'none', 'hunter', 'none', 'paw', 'none', 'hide', 'none', ['#46426c', '#a8a6cc', '#262040'], 0, { eyes: { x: 2.2 } }, { feat: 'crown' }), { apex: 1 }), M.taxigator],
    ],
  },
  desert: { trees: 1.5,
    name: 'Desert', after: 'forest', line: 'Burning noons, freezing nights',
    temp: [1, 5, 3, -3], wet: .8,
    weather: ['heat', 'sand', 'bloom', 'drought'],
    start: [
      S('Prickly hare', 'plant', 85, { armor: 4, size: 3, fert: 1 }, { plant: 'hare', c: ['#3f8a68', '#8ac890', '#ff6a9a'] }, { mix: 'Cactus × hare' }),
      S('Ghost agave', 'plant', 80, { armor: 3, toxin: 1, fert: 2 }, { plant: 'agave', c: ['#6aa8a0', '#c8e8d0', '#e8b050'] }),
      S('Rustbrush', 'plant', 80, { toxin: 3, fert: 3 }, { plant: 'shrub', c: ['#c04c30', '#f49a4c', '#ffe48c'] }),
      S('Ember locust', 'bug', 50, { speed: 4, fert: 3 }, { bug: 'moth', kin: 'locust', c: ['#e8743a', '#ffd080', '#8a2a1a'] }),
      S('Glass scarab', 'bug', 40, { armor: 5, fert: 2 }, { bug: 'beetle', kin: 'scarab', c: ['#3aa8a0', '#c0fff0', '#1a4a58'] }, { helps: 1 }),
      S('Dune jerrit', 'herb', 20, { size: 1, speed: 5, sense: 3, fert: 3, stealth: 2, heat: 3, gut: 1, bite: 2 }, g('puff', 'molar', 'wide', 'tall', 'spring', 'fore', 'fur', 'whip', ['#d8743e', '#ffc48c', '#8c4650'], 0, { ears: { s: 1.7 } }, { feat: 'egg', leg: 8 }), { mix: 'Ostrich egg × jerboa' }),
      M.cactupine,
      S('Sandwhip', 'carn', 7, { size: 3, speed: 4, sense: 3, bite: 3, stealth: 4, heat: 3 }, g('slink', 'fang', 'hunter', 'none', 'paw', 'none', 'hide', 'none', ['#5f86a8', '#ffffff', '#34506e'], 0, 0, { feat: 'fin' }), { mix: 'Shark × lizard' }),
      S('Dust tick', 'para', 18, { bite: 3, stealth: 2, fert: 2 }, { bug: 'gnat', kin: 'tick', c: ['#a8483a', '#f0a070', '#4a1a18'] }),
    ],
    alt: [
      { for: 'Cactupine', ...S('Pyramidillo', 'herb', 12, { size: 4, speed: 1, armor: 7, gut: 3, heat: 5, bite: 2 }, g('puff', 'molar', 'bead', 'tall', 'paw', 'fore', 'hide', 'whip', ['#a8705c', '#ffe0b8', '#6a3e3c'], 0, { ears: { s: .8 } }, { feat: 'pyramid' }), { mix: 'Pyramid × armadillo', when: 'day' }) },
      { for: 'Sandwhip', ...S('Jackal lantern', 'carn', 7, { size: 4, speed: 5, sense: 4, bite: 3, heat: 3, stealth: 2 }, g('lope', 'none', 'hunter', 'tall', 'paw', 'fore', 'hide', 'brush', ['#4a3a5c', '#c8a8c0', '#2a2038'], 0, 0, { feat: 'lantern' }), { mix: 'Pumpkin × jackal', when: 'night' }) },
      { for: 'Mirage wyrm', ...S('Pharaonyx', 'carn', 3, { size: 8, speed: 5, sense: 5, bite: 7, armor: 3, heat: 5 }, g('hunch', 'fang', 'hunter', 'none', 'paw', 'claw', 'hide', 'none', ['#e0a860', '#ffe8c0', '#8a5430'], 0, 0, { feat: 'nemes', big: 1.24, leg: 6, n: [[-9, 3, 6.4], [-5, 0, 6.8], [0, -5, 7], [4, -11, 5.4], [7, -16, 6]] }), { mix: 'Pharaoh × lynx', apex: 1, when: 'day' }) },
      { for: 'Ghost agave', ...S('Candlespine', 'plant', 80, { armor: 3, toxin: 1, fert: 2 }, { plant: 'candle', c: ['#3f8a68', '#8ac890', '#ff6a8a'] }, { mix: 'Cactus × candlestick' }) },
    ],
    arrive: [
      [0.2, S('Kettle skink', 'omni', 7, { size: 4, sense: 3, bite: 3, armor: 3, detox: 2, heat: 4, speed: 2 }, g('slink', 'mixed', 'bead', 'none', 'paw', 'fore', 'hide', 'none', ['#4f9a88', '#d8f0b0', '#285a5c'], 0, 0, { feat: 'kettle' }), { mix: 'Kettle × skink' }), M.watermelephant],
      [0.4, S('Sunstalker', 'carn', 5, { size: 5, speed: 6, sense: 4, bite: 4, heat: 4 }, g('strut', 'beak', 'hunter', 'none', 'stilt', 'none', 'hide', 'none', ['#8a3046', '#ffe0a8', '#5a2038'], 0, { mouth: { s: 1.35, w: .15 }, eyes: { s: 1.45, v: -.55 } }, { feat: 'sun', n: [[-8, 0, 3.6], [-3.5, 0, 6], [1, -2, 5.6], [4, -9, 3], [6.5, -15, 5]] })), M.sunflowl, M.corncobra],
      [0.58, S('Mirage wyrm', 'carn', 3, { size: 8, speed: 4, sense: 5, bite: 7, stealth: 3, heat: 5 }, g('slink', 'fang', 'hunter', 'none', 'paw', 'none', 'hide', 'none', ['#a864cc', '#ffd8b0', '#6a3a90'], 0, 0, { feat: 'oasis', big: 1.3, leg: 5, n: [[-10, 1, 5], [-4, 0, 6.6], [3, -1, 6.6], [8, -4, 5], [12, -7, 5.4]] }), { apex: 1 }), M.scorvulture],
    ],
  },
  beach: {
    name: 'Beach', after: 'desert', line: 'Plenty, until the tide turns',
    temp: [0, 3, 1, -1], wet: 1.1,
    weather: ['tide', 'redtide', 'heat', 'gale'],
    start: [
      S('Bird of paradise', 'plant', 80, { armor: 1, size: 1, fert: 3 }, { plant: 'para', c: ['#3f8a58', '#a0d870', '#ff9a2c'] }, { mix: 'Lily × crane' }),
      S('Tasselpalm', 'plant', 80, { armor: 3, size: 4, fert: 1 }, { plant: 'palmlet', c: ['#5aa850', '#b8e070', '#e8a850'] }),
      S('Tidekelp', 'plant', 75, { toxin: 2, fert: 4 }, { plant: 'kelp', c: ['#1f7f78', '#7ce0a4', '#ffd45c'] }),
      S('Foamfly', 'bug', 50, { speed: 4, fert: 3 }, { bug: 'moth', kin: 'midge', c: ['#a0d8e8', '#ffffff', '#4a88b0'] }, { helps: 1 }),
      S('Sandhopper', 'bug', 45, { armor: 2, speed: 2, fert: 3 }, { bug: 'beetle', kin: 'bucket', c: ['#f0b088', '#ffe0d0', '#a04a5a'] }, { mix: 'Toy bucket × sandhopper' }),
      S('Pebbleback', 'herb', 14, { size: 4, armor: 6, gut: 2, bite: 2, heat: 1, detox: 1 }, g('puff', 'beak', 'bead', 'none', 'web', 'fore', 'hide', 'stub', ['#4aa6a2', '#f0e8c0', '#2a5a70'], 0, 0, { feat: 'cairn' })),
      M.jellyhart,
      S('Reef stoat', 'carn', 9, { size: 3, speed: 4, sense: 4, bite: 3, stealth: 3, detox: 1 }, g('slink', 'fang', 'bead', 'nub', 'paw', 'fore', 'fur', 'brush', ['#8a5444', '#ffe8c8', '#3a2030'], 0, 0, { feat: 'starfish', leg: 5 }), { mix: 'Starfish × stoat' }),
      S('Kelp louse', 'para', 23, { bite: 3, armor: 1, fert: 3 }, { bug: 'gnat', kin: 'louse', c: ['#e8b048', '#4aa860', '#4a3010'] }, { mix: 'Kelp × louse' }),
    ],
    alt: [
      { for: 'Pebbleback', ...S('Cloudcalf', 'herb', 13, { size: 5, speed: 2, armor: 4, gut: 3, fert: 2, cold: 2, bite: 1 }, g('puff', 'molar', 'bead', 'none', 'paw', 'none', 'hide', 'none', ['#4a86c8', '#e4f2ff', '#2c5488'], 0, 0, { feat: 'cloud', leg: 2.4 }), { mix: 'Cloud × whale', when: 'day' }) },
      { for: 'Jellyhart', ...S('Coralk', 'herb', 12, { size: 5, speed: 3, armor: 4, sense: 3, gut: 2, bite: 2, heat: 2 }, g('lope', 'molar', 'bead', 'nub', 'hoof', 'fore', 'hide', 'stub', ['#3a8c8c', '#d8f4d8', '#205a64'], 0, 0, { feat: 'coral' }), { mix: 'Coral × elk', when: 'day' }) },
      { for: 'Drowned queen', ...S('Beacon walrus', 'carn', 3, { size: 9, speed: 2, sense: 7, bite: 6, armor: 5, cold: 3 }, g('titan', 'tusk', 'hunter', 'none', 'web', 'none', 'hide', 'none', ['#5a4a74', '#c8a0b0', '#3a2c50'], 0, { mouth: { s: .7 } }, { feat: 'beacon', leg: 4 }), { mix: 'Lighthouse × walrus', apex: 1, when: 'night' }) },
      { for: 'Tidekelp', ...S('Seagrape', 'plant', 75, { toxin: 2, fert: 4 }, { plant: 'grape', c: ['#4a9a68', '#a0d880', '#a05ac8'] }, { mix: 'Grape × octopus' }) },
    ],
    arrive: [
      [0.2, S('Gull warden', 'omni', 7, { size: 4, speed: 5, sense: 5, bite: 3, detox: 2 }, g('dove', 'beak', 'hunter', 'none', 'web', 'wing', 'hide', 'none', ['#eef2f8', '#ffffff', '#8a98b4'], 0, { arms: { s: .85 } }, { feat: 'warden' })), M.lobstrich],
      [0.4, S('Brinejaw', 'carn', 6, { size: 6, speed: 2, sense: 3, bite: 6, armor: 5, stealth: 3 }, g('slink', 'none', 'wide', 'none', 'web', 'none', 'hide', 'club', ['#5a7a8c', '#ffd8a8', '#8a6ab0'], 0, { eyes: { y: -7, x: -1 } }, { feat: 'clam' }), { mix: 'Giant clam × crocodile' }), M.crabapple],
      [0.58, S('Drowned queen', 'carn', 3, { size: 9, speed: 3, sense: 5, bite: 6, armor: 4, toxin: 2 }, g('titan', 'none', 'wide', 'none', 'web', 'none', 'hide', 'fan', ['#2a5a90', '#4a9ab8', '#ff7aa8'], 0, 0, { feat: 'queen', leg: 5 }), { mix: 'Anglerfish × queen', apex: 1 }), M.kraquila, M.coralligator],
    ],
  },
  mountain: {
    name: 'Mountain', after: 'beach', line: 'Thin air, little food, long nights',
    temp: [-3, -1, -2, -5], wet: .82,
    weather: ['blizzard', 'frost', 'bloom', 'gale'],
    start: [
      S('Snowcress', 'plant', 85, { fert: 3, armor: 1 }, { plant: 'flower', c: ['#5a9a80', '#b0e0c0', '#b8a0f8'] }),
      S('Ironlichen', 'plant', 75, { armor: 4, toxin: 2, fert: 1 }, { plant: 'lichen', c: ['#7a8090', '#b0b8c8', '#f0a840'] }),
      S('Tiger lily', 'plant', 75, { armor: 3, size: 3, fert: 1 }, { plant: 'tiger', c: ['#3a7a5a', '#90c888', '#ff8a2c'] }, { mix: 'Lily × tiger' }),
      S('Frostmidge', 'bug', 45, { speed: 3, fert: 4, cold: 5 }, { bug: 'moth', kin: 'flake', c: ['#7c94e8', '#a8c4ff', '#4a5ab0'] }, { helps: 1, mix: 'Snowflake × midge' }),
      S('Stone beetle', 'bug', 40, { armor: 5, fert: 2, cold: 4 }, { bug: 'beetle', kin: 'boulder', c: ['#6a6a7a', '#b8b8c8', '#2a2a3a'] }, { mix: 'Rhinoceros × beetle' }),
      S('Pikling', 'herb', 20, { size: 1, speed: 3, sense: 4, fert: 3, stealth: 2, cold: 4, gut: 2, bite: 2 }, g('puff', 'molar', 'bead', 'nub', 'paw', 'fore', 'fur', 'stub', ['#a08e96', '#fff8f0', '#6a5a68'], 0, 0, { feat: 'hay' }), { mix: 'Haystack × pika' }),
      M.ramshell,
      S('Whitefoot', 'carn', 7, { size: 4, speed: 4, sense: 4, bite: 4, stealth: 4, cold: 5 }, g('lope', 'fang', 'hunter', 'tall', 'paw', 'claw', 'fur', 'brush', ['#e4ecfa', '#ffffff', '#7c8cc0'], 0, 0, { feat: 'boots', leg: 10 }), { mix: 'Snow boots × arctic fox' }),
      S('Chill mite', 'para', 17, { bite: 3, stealth: 1, fert: 2, cold: 4 }, { bug: 'gnat', kin: 'mite', c: ['#74c4f4', '#b8ecff', '#2a5088'] }, { mix: 'Ice cube × mite' }),
    ],
    alt: [
      { for: 'Pikling', ...S('Marmitten', 'herb', 18, { size: 3, speed: 2, sense: 4, fert: 3, armor: 1, cold: 6, gut: 2, bite: 1 }, g('puff', 'molar', 'bead', 'nub', 'paw', 'none', 'hide', 'stub', ['#b07c4c', '#ffe6c0', '#6a4428'], 0, 0, { feat: 'mitten' }), { mix: 'Mitten × marmot', when: 'day' }) },
      { for: 'Whitefoot', ...S('Lynxicle', 'carn', 7, { size: 4, speed: 4, sense: 4, bite: 4, stealth: 3, cold: 6 }, g('lope', 'fang', 'hunter', 'tall', 'paw', 'claw', 'fur', 'stub', ['#7a7aa8', '#eef0ff', '#44406c'], 0, { ears: { s: .8 }, tail: { s: 1.2 } }, { feat: 'icicle', leg: 6, n: [[-10, 0, 5.4], [-4, -.6, 5.8], [3, -2, 6.6], [8, -5, 5], [12, -6.4, 6]] }), { mix: 'Icicle × lynx', when: 'night' }) },
      { for: 'Avalanche', ...S('Volcanyak', 'omni', 3, { size: 9, speed: 2, sense: 3, bite: 7, armor: 6, cold: 6, heat: 3 }, g('titan', 'molar', 'hunter', 'none', 'hoof', 'none', 'fur', 'none', ['#6a4a58', '#d8b0a0', '#3e2838'], 0, 0, { feat: 'volcano' }), { mix: 'Volcano × yak', apex: 1, when: 'day' }) },
      { for: 'Ironlichen', ...S('Dwarf pine', 'plant', 75, { armor: 4, toxin: 2, fert: 1 }, { plant: 'pinelet', c: ['#2a6a60', '#68a890', '#c88858'] }) },
    ],
    arrive: [
      [0.2, S('Raven duke', 'omni', 7, { size: 3, speed: 5, sense: 6, bite: 3, detox: 3, cold: 5 }, g('dove', 'beak', 'hunter', 'none', 'paw', 'wing', 'hide', 'fan', ['#3a4060', '#6a78a0', '#262a44'], 0, { tail: { s: .7 }, arms: { s: .8 } }, { feat: 'duke' })), M.pinegolin],
      [0.4, S('Talus wolf', 'carn', 6, { size: 5, speed: 5, sense: 5, bite: 5, cold: 5 }, g('hunch', 'fang', 'hunter', 'tall', 'paw', 'fore', 'fur', 'brush', ['#4c4a64', '#e8dcd0', '#2c2a40'], 0, { ears: { s: .72 }, mouth: { s: 1.3 } }, { feat: 'crag', leg: 9, n: [[-9, 1.5, 4.8], [-4, 0, 5.8], [2, -2, 7.4], [7, -3.5, 5.6], [12, -4, 5.4]] }), { mix: 'Geode × wolf' }), M.strawbeary],
      [0.56, S('Avalanche', 'carn', 3, { size: 9, speed: 3, sense: 4, bite: 7, armor: 6, cold: 6 }, g('titan', 'saber', 'hunter', 'none', 'paw', 'none', 'hide', 'none', ['#3e5488', '#9cc4e8', '#58e0ff'], 0, 0, { feat: 'drift' }), { mix: 'Bear × snowslide', apex: 1 }), M.mantoth],
    ],
  },
};
/* One great animal to a land, met at most once a run. great.js draws them and brings them on stage */
const STARS = { forest: ['Oakenhart', 'Oak × hart'], city: ['Tramapede', 'Tram × centipede'], desert: ['Dromedune', 'Dune × dromedary'], beach: ['Old Galleon', 'Shipwreck × hermit crab'], mountain: ['Auroray', 'Aurora × manta ray'] };
const ORDER = ['forest', 'city', 'desert', 'beach', 'mountain'];

const WEATHER = {
  rain:    { name: 'Long rain',   line: 'Plants surge, and so do parasites', temp: -1, grow: 1.6, para: 1.7 },
  frost:   { name: 'Hard frost',  line: 'Bitter cold, slow growth',          temp: -4, grow: .5 },
  bloom:   { name: 'Great bloom', line: 'Food everywhere',                   grow: 2.4 },
  fire:    { name: 'Wildfire',    line: 'Plants burn, everyone runs',        temp: 4, grow: .2, burn: .16 },
  heat:    { name: 'Heat dome',   line: 'Dangerous heat',                    temp: 4, grow: .6 },
  sand:    { name: 'Sandstorm',   line: 'Nobody can see',                    grow: .8, sense: -3, hurt: .02 },
  drought: { name: 'Drought',     line: 'Nothing grows',                     temp: 2, grow: .15 },
  tide:    { name: 'King tide',   line: 'The sea stays in, day and night',   temp: -1, grow: .5, hurt: .02 },
  redtide: { name: 'Red tide',    line: 'Plants turn poisonous',             grow: .8, toxin: 4 },
  gale:    { name: 'Gale',        line: 'Wind chill, and scent is useless',  temp: -3, sense: -2, grow: .8 },
  smog:    { name: 'Smog',        line: 'Everything edible turns bitter',    grow: .7, toxin: 3, sense: -2 },
  fair:    { name: 'Street fair', line: 'Dropped food on every corner',      grow: 2.4 },
  blackout:{ name: 'Blackout',    line: 'The lights go out. Nobody can see', temp: -2, sense: -3, grow: .8 },
  blizzard:{ name: 'Blizzard',    line: 'Killing cold, no visibility',       temp: -4, sense: -3, grow: .3 },
};
const PHASES = ['Dawn', 'Day', 'Dusk', 'Night'];
const TIERS = [
  { name: 'I',   turns: 32, evo: 1,    boost: 0, harsh: 0, press: .6, start: 14 },
  { name: 'II',  turns: 40, evo: 1.3,  boost: 1, harsh: 1, press: 1, start: 14 },
  { name: 'III', turns: 48, evo: 1.6,  boost: 2, harsh: 2, press: 1.45, start: 14 },
];
const WHEN = {'Lamp moth': 'night', 'Drain roach': 'night', 'Statuedove': 'day', 'Pineapigeon': 'day', 'Hydrangutan': 'day', 'Signal fox': 'night', 'Bin bandit': 'night', 'Coconoon': 'night', 'The Commuter': 'day', 'Bananape': 'day', 'Taxigator': 'night', 'Gilt moth': 'night', 'Rotweevil': 'day', 'Bramblebuck': 'day', 'Duskfang': 'night', 'Snufflemaw': 'day', 'Gloamwing': 'night', 'Briar King': 'day', 'Ember locust': 'day', 'Glass scarab': 'night', 'Dune jerrit': 'night', 'Sandwhip': 'night', 'Kettle skink': 'day', 'Sunstalker': 'day', 'Mirage wyrm': 'day', 'Foamfly': 'day', 'Sandhopper': 'night', 'Pebbleback': 'day', 'Reef stoat': 'night', 'Gull warden': 'day', 'Brinejaw': 'night', 'Drowned queen': 'night', 'Frostmidge': 'day', 'Pikling': 'day', 'Whitefoot': 'night', 'Raven duke': 'day', 'Talus wolf': 'night', 'Avalanche': 'day', 'Toadstool': 'night', 'Crabapple': 'day', 'Lunawolf': 'night', 'Pavobear': 'day', 'Sunflowl': 'day', 'Scorvulture': 'day', 'Jellyhart': 'night', 'Lobstrich': 'day', 'Kraquila': 'day', 'Ramshell': 'day', 'Pinegolin': 'night', 'Mantoth': 'day'};
for (const b of ORDER) BIOMES[b].alt = (BIOMES[b].alt || []).map(a => a.sp ? { ...a.sp, for: a.for } : a); // stand-ins read like any other native, plus who they stand in for
for (const d of [...Object.values(M), ...ORDER.flatMap(b => [...BIOMES[b].start, ...(BIOMES[b].alt || []), ...BIOMES[b].arrive.flatMap(a => a.slice(1))])]) if (WHEN[d.name]) d.when = WHEN[d.name];
globalThis.DATA = { GIFT_MORE, GIFTS, GIFT_COATS, WAS, clash, budget, spent, TRAITS, PARTS, SLOTS, FOUNDERS, COATS, WEARS, DIETS, PERKS, RARITY, ACTIONS, BIOMES, ORDER, STARS, WEATHER, PHASES, TIERS, CHIMERAS: M, EVENTS };
})();
