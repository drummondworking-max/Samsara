/* Darwin's Room: forms (recipes), wagers and gifts. The parts of a run that change the rules. */
(() => {
/* ---- For the artists: what a run can do to a body. S.mut is a list of these ids (absent in old saves); swaps also change S.parts, so they already draw themselves.
   Mutations  twohead: a second, smaller head beside the first. giant: thicker everywhere, heavy brow, tiny eyes. dwarf: big head on a small body.
              sixlegs: a third pair of legs. longneck: a neck half as long again.
              nocturnal: darker coat, pale belly, large shining eyes. shed: patchy bare skin where the armour was (skin is now 'hide'). pouch: a belly pouch with a small face in it.
              glow: soft spots of light along the flank. stubbed: nothing left but a scarred tail stump.
              wings, spades, hooks, springs, sting, grinders: plain part swaps, freshly grown, so slightly pink or small at the joint.
   Fusions    vampire: long fangs, red eyes, a cape-like ruff. hedgehog: spikes standing up out of the armour. granary: bulging cheeks and a hump of stored food.
              owl: huge round eyes that turn to face you. siren: the tail shimmers and its feathers have eyes. stampede: dust at the feet, a heavy mane.
   ---- */
/* Mutations remake the body and the way you live: something gained, something given up. At most 3 a run.
   swap changes a part, t adds traits, eat young feed dusk day multiply food needed, births, Feed, food by dusk and night, food by day. if says when it can be offered. */
const MUTS = {
  wings:   { name: 'Arms into wings', text: 'You fly. A fifth of your food is lost on the way up.', swap: ['arms', 'wing'], lose: 1 / 5, if: (t, a) => !a.wings && !a.climb && t.size <= 6 && t.armor <= 6 },
  hooks:   { name: 'Arms into hooks', text: 'You climb into the treetops while Size is 4 or less.', swap: ['arms', 'claw'], t: { gut: -2 }, if: (t, a) => !a.climb && !a.fly && t.size <= 4 },
  spades:  { name: 'Arms into spades', text: 'You bury spare food and dig out sleepers. Slower on your feet.', swap: ['arms', 'spade'], t: { speed: -1, gut: 3 }, if: (t, a) => !a.dig && !a.climb && !a.fly && t.speed >= 3 },
  springs: { name: 'Legs into springs', text: 'You leap high enough to catch flying prey. Easier to notice.', swap: ['legs', 'spring'], if: (t, a, d) => !a.leap && !a.fly && d !== 'herb' },
  sting:   { name: 'A sting in the tail', text: 'A poisoned tail. You lose whatever the old one was good for.', swap: ['tail', 'sting'], t: { toxin: 4 }, if: (t, a, d, p) => p.tail !== 'sting' && p.tail !== 'brush' && t.toxin < 6 },
  grinders:{ name: 'A taste for anything', text: 'You eat plants and meat now, but plants feed you a little less.', swap: ['mouth', 'mixed'], if: (t, a, d) => d !== 'omni' },
  shed:    { name: 'Shed the armour', text: 'Bare, quick and fertile. Your plates are gone for good.', swap: ['skin', 'hide'], t: { armor: -2, speed: 4, fert: 3 }, if: (t, a, d, p) => t.armor >= 5 && ['plate', 'scale', 'cone', 'coral', 'cactus', 'quill'].includes(p.skin) },
  twohead: { name: 'Second head', text: 'Two mouths: Feed gathers 60% more. You need 10% more food.', t: { sense: 2 }, feed: 1.6, eat: 1.1 },
  giant:   { name: 'Gigantism', text: 'Too big for most hunters. One young in five is never born.', t: { size: 4, bite: 3, armor: 1 }, young: .8, if: (t, a) => !a.fly && !a.climb && t.size <= 7 },
  dwarf:   { name: 'Island dwarf', text: 'You need 25% less food and raise 10% more young. Weaker jaws.', t: { size: -2, bite: -2 }, eat: .75, young: 1.1, if: t => t.size >= 3 && t.bite >= 2 },
  nocturnal:{ name: 'Gone nocturnal', text: 'Find 60% more food at dusk and night, 15% less by dawn and day.', t: { sense: 2 }, dusk: 1.6, day: .85 },
  sixlegs: { name: 'Six legs', text: 'You run like nothing else here. Six legs need 4% more food.', t: { speed: 5 }, eat: 1.04, if: (t, a, d, p) => p.legs !== 'tent' && p.legs !== 'crab' },
  longneck:{ name: 'Long neck', text: 'You reach every treetop and see far. So does everyone looking at you.', t: { sense: 3, stealth: -1, gut: 2 }, reach: 2, if: (t, a, d) => d !== 'carn' && !a.climb && !a.fly && t.size < 7 },
  pouch:   { name: 'Pouch', text: 'Hide raises as many young as Breed does. A full pouch is slow.', t: { speed: -1, fert: 3 }, if: t => t.speed >= 2 },
  glow:    { name: 'Glowing skin', text: 'Irresistible: 35% more young. Everything can see you.', t: { stealth: -3 }, young: 1.35, if: t => t.stealth >= 2 },
  /* wild cards: they join the deck of a player who has won 3, 6 and 9 challenges. Other ways to live, not better ones */
  lantern: { name: 'A light of your own', wild: 3, text: 'Curious prey swims up to be eaten. Hunters are curious too.', swap: ['ears', 'lure'], t: { stealth: -1 }, if: (t, a, d) => d !== 'herb' && t.stealth >= 2 },
  finery:  { name: 'Overdressed', wild: 6, text: 'A train of feathers. Many young, and no hope of running.', swap: ['tail', 'train'], t: { speed: -2 }, if: t => t.speed >= 3 && t.fert < 7 },
  crust:   { name: 'Grown over', wild: 9, text: 'Coral covers you. Hard to bite, and too stiff to court.', swap: ['skin', 'coral'], t: { fert: -3 }, if: t => t.armor < 4 && t.fert >= 3 },
  stubbed: { name: 'Tail to spare', text: 'The next pack strike takes only your tail. You run 1 slower.', t: { speed: -1 }, if: (t, a, d, p) => p.tail !== 'stub' },
};
/* Chances: something nearby that suits one action, for this turn or the next. One at a time, S.chance = { id, left }, and ids match props.js.
   act: the actions it answers to. Taking it: food per head, join new members (share of the herd), young hunt ticks multiply births and losses, xp evolution points, lose share of the herd, plants multiply plants.
   other: what every action that does not take it gets. won and gone: what the text box says. rival: who profits when it is left alone. then / after: what follows a chance taken / left. in biomes, if: when it can turn up. */
const CHANCES = {
  carcass: { name: 'A fresh carcass', act: ['feed'], text: '<b>Feed:</b> +1.8 food each, but hunters come 60% harder.', food: 1.8, hunt: 1.6, diet: 'carn omni', left: 2, won: 'You had the carcass to yourselves, mostly.', gone: 'finished the carcass you left', rival: 'carn', after: 'sated' },
  sated:   { name: 'Hunters sleeping it off', act: ['roam'], text: '<b>Roam:</b> hunters catch 70% fewer, +6 evolution.', hunt: .3, xp: 6, chain: 1, left: 1, won: 'You walked right past them.' },
  windfall:{ name: 'Ripe fruit is falling', act: ['feed'], text: '<b>Feed:</b> +1.5 food each. Left alone, a rival fattens on it.', food: 1.5, diet: 'herb omni', left: 2, won: 'You were first under the tree.', gone: 'ate the fruit you left', rival: 'herb', after: 'nest' },
  courtship:{ name: 'Mating season', act: ['breed'], text: '<b>Breed:</b> 70% more young.', young: 1.7, left: 2, won: 'A season to remember.', if: S => S.sp[0].pop < 30 },
  nest:    { name: 'An unguarded nest', act: ['roam'], text: '<b>Roam:</b> +1.3 food each, +6 evolution. Someone will be angry.', food: 1.3, xp: 6, left: 1, won: 'You emptied the nest.', then: 'angry' },
  angry:   { name: 'Robbed parents, searching', act: ['hide'], text: '<b>Hide</b> and they find nobody. Otherwise hunters come 60% harder.', hunt: .3, other: { hunt: 1.6 }, chain: 1, left: 1, won: 'They searched until dark and gave up.' },
  herd:    { name: 'Strays of your kind', act: ['roam'], text: '<b>Roam</b> with them: your herd grows by 25%.', join: .25, left: 2, won: 'The strays stayed.', if: S => S.sp[0].pop < 26 },
  scent:   { name: 'A strange scent', act: ['roam'], text: '<b>Roam</b> after it: +9 evolution.', xp: 9, left: 1, won: 'It led somewhere new.' },
  prowl:   { name: 'Something large, close by', act: ['hide'], text: '<b>Hide</b> and it passes. Otherwise hunters come 80% harder.', hunt: .4, other: { hunt: 1.8 }, left: 1, won: 'It passed.' },
  den:     { name: 'A dry old den', act: ['hide'], text: '<b>Hide:</b> twice the young and half the parasites.', young: 2, ticks: .5, left: 2, won: 'You slept well. Mostly slept.', gone: 'moved into the den you left', rival: 'omni' },
  flood:   { name: 'The dens are flooded', act: ['hide'], text: '<b>Hide</b> costs you 15% now. Anything else: half the ticks.', lose: .15, other: { ticks: .5 }, left: 2, bad: 1, won: 'It was as wet as it looked.' },
  mast:    { name: 'Acorns everywhere', act: ['feed', 'roam'], text: '<b>Feed or Roam:</b> +1.2 food each.', food: 1.2, in: 'forest', diet: 'herb omni', left: 1, won: 'Cheeks full.' },
  fog:     { name: 'Fog between the trees', act: ['roam', 'breed'], text: '<b>Roam or Breed:</b> hunters catch half as many.', hunt: .5, in: 'forest', left: 1, if: S => S.weather?.id !== 'fire' && S.next?.id !== 'fire', won: 'Nobody saw a thing.' },
  crate:   { name: 'The market is closing', act: ['roam'], text: '<b>Roam:</b> +2 food each, if you hurry.', food: 2, in: 'city', left: 1, won: 'You cleared the stalls.', gone: 'cleared the stalls', rival: 'omni', phase: 2 },
  bins:    { name: 'Bins put out early', act: ['feed'], text: '<b>Feed:</b> +1.8 food each, under a street lamp: hunters 50% harder.', food: 1.8, hunt: 1.5, in: 'city', left: 1, won: 'Three courses and a pizza box.' },
  oasis:   { name: 'Rain in the distance', act: ['roam'], text: '<b>Roam</b> to it: +1.5 food each, and your plants grow by a fifth.', food: 1.5, plants: 1.2, in: 'desert', left: 2, won: 'You drank until you sloshed.' },
  shade:   { name: 'One good patch of shade', act: ['hide', 'breed'], text: '<b>Hide or Breed:</b> 60% more young.', young: 1.6, in: 'desert', left: 1, won: 'Worth lying down for.', gone: 'took the shade', rival: 'herb' },
  tidepool:{ name: 'Low tide', act: ['roam'], text: '<b>Roam:</b> +1.5 food each, +4 evolution, before it turns.', food: 1.5, xp: 4, in: 'beach', if: S => S.turn % 4 < 2 && S.weather?.id !== 'tide', left: 1, won: 'You cleaned out the rock pools.', after: 'wrack' },
  wrack:   { name: 'Seaweed on the tide line', act: ['breed', 'hide'], text: '<b>Breed or Hide</b> in it: 60% more young.', young: 1.6, in: 'beach', left: 1, won: 'Damp, salty, warm.' },
  meltpool:{ name: 'A sudden thaw', act: ['breed'], text: '<b>Breed:</b> 60% more young. The melt also feeds you: +1 food each.', young: 1.6, food: 1, in: 'mountain', left: 1, won: 'Born into sunshine.', after: 'slush' },
  slush:   { name: 'Bare ground under the snow', act: ['feed', 'roam'], text: '<b>Feed or Roam:</b> +1.3 food each.', food: 1.3, in: 'mountain', left: 1, won: 'Last year\'s grass, this year\'s dinner.' },
};
/* Fusions: a part developed twice and one habit become something new. Shown on the way, offered as soon as both halves are there. */
const FUSE = {
  vampire:  { name: 'Vampire', part: ['mouth', ['fang', 'saber', 'mixed', 'beak', 'tongue']], perk: 'night', text: 'At dusk and night, each kill raises two young, at most 15% of you.' },
  hedgehog: { name: 'Hedgehog', part: ['skin', ['plate', 'scale', 'cone', 'coral', 'cactus', 'quill']], perk: 'warn', alt: 'alarm', text: 'Any pack that strikes you loses half its number.' },
  granary:  { name: 'Living granary', part: ['arms', ['spade', 'fore']], perk: 'store', text: 'Bury twice as much. Buried food sprouts: 8% more every turn.' },
  owl:      { name: 'Night watch', part: ['eyes', ['wide', 'hunter', 'comp', 'human', 'bead', 'third']], perk: 'alarm', text: 'No pack can gather against you by dusk or night.' },
  siren:    { name: 'Siren', part: ['tail', ['fan', 'train', 'brush', 'stub', 'paddle']], perk: 'litters', text: 'Breed raises 20% more young, and never tires when repeated.' },
  stampede: { name: 'Stampede', part: ['legs', ['hoof', 'spring', 'paw', 'crab']], perk: 'herd', text: 'With 15 or more alive, Roam tramples: hunters catch half as many.' },
  /* these ask for another way to play: each has its price in the same breath */
  kraken:   { name: 'Kraken', part: ['legs', ['paw', 'web', 'tent', 'stilt', 'crab']], perk: 'gorge', diet: 'carn omni', text: 'Nothing you hunt outruns you, not even birds.', cost: 'You cannot run either: your Speed counts as 1.' },
  phoenix:  { name: 'Phoenix', part: ['skin', ['feather', 'fur', 'star', 'berry']], perk: 'nursery', text: 'Die out once, and eight rise from the ashes.', cost: 'Until it burns, 40% fewer young unless you just fed.' },
  snail:    { name: 'House snail', part: ['tail', ['stub', 'whip', 'club', 'shell', 'paddle']], perk: 'burrow', text: 'Hide shuts the door: nobody is lost.', cost: 'No young. Never twice running. No Roam.' },
  medusa:   { name: 'Medusa', part: ['eyes', ['bead', 'wide', 'hunter', 'comp', 'human', 'third']], perk: 'ambush', text: 'Whoever catches most of you is stone next turn.', cost: 'Hide lures hunters in.' },
  treant:   { name: 'Walking tree', part: ['skin', ['hide', 'cactus', 'cone', 'quill', 'plate', 'coral', 'scale']], perk: 'seeds', alt: 'chew', text: 'By dawn and day you need no food.', cost: 'After dark, only Hide or Breed.' },
  pharaoh:  { name: 'Pharaoh', part: ['ears', ['nub', 'tall', 'fan', 'ram', 'hood', 'antler']], perk: 'thrift', text: 'Everyone you lose leaves 4 food behind.', cost: 'Breed costs five times the food.' },
  dragon:   { name: 'Dragon', part: ['mouth', ['fang', 'mixed', 'tusk', 'saber', 'beak']], perk: 'pack', alt: 'bloodt', diet: 'carn omni', text: 'No shell or burrow protects your prey.', cost: 'After a Feed, hunters catch twice as many.' },
  unicorn:  { name: 'Unicorn', part: ['body', ['puff', 'lope', 'slink', 'hunch', 'strut', 'titan', 'ape']], perk: 'groom', text: 'With 12 or fewer alive, no pack hunts you.', cost: 'Above 12, hunters catch twice as many.' },
};
/* Every fusion once: how many different ones a lineage has been, and the coats that come of it */
const ALBUM = [
  { at: 4, name: 'Patchwork', c: ['#c86a4a', '#f0d890', '#4a8a9a'] },
  { at: 9, name: 'Test tube', c: ['#3ac8a0', '#e0fff0', '#d048a0'] },
  { at: 14, name: 'All of the above', c: ['#f4c840', '#fff4d8', '#7a3ad0'] },
];
/* The island: what the first win on each stage brings. opens: lands, founder: a name, coat: { name, c } */
const PRIZES = {
  forest0: { opens: ['city', 'desert'] }, city0: { founder: 'Pockets' }, desert0: { founder: 'Dolmer', opens: ['beach'] }, beach0: { founder: 'Wicklet', opens: ['mountain'] }, mountain0: { founder: 'Waddock' },
  forest1: { founder: 'Bibbet' }, city1: { founder: 'Grumbo' }, desert1: { founder: 'Nettock' }, mountain1: { founder: 'Flittern' }, beach1: { coat: { name: 'Low tide', c: ['#4a9ab0', '#f8e8c0', '#e86a50'] } },
  forest2: { coat: { name: 'Old oak', c: ['#6a4c34', '#d8c878', '#4c8a3c'] } }, city2: { coat: { name: 'Neon sign', c: ['#302050', '#58f0d0', '#ff4c98'] } }, desert2: { coat: { name: 'Heat haze', c: ['#f0a060', '#ffe8c8', '#7a5ac0'] } },
  beach2: { coat: { name: 'Drowned gold', c: ['#1c6a78', '#ffd860', '#f8f0d8'] } }, mountain2: { coat: { name: 'First light', c: ['#f0b8c8', '#fffaf0', '#5a7ac8'] } },
};
/* Deeds: counted over every run, won or lost. Each number reached is a step, and the steps bring by turns a part of an animal you have met (kept for the next run that has none to offer) and a coat.
   per: about how much one run adds, to say which is nearest. M.deeds = { packs, born, deal, up, forms: { id: 1 }, got: steps so far, owed: parts still to be handed over } */
/* what Darwin asks for once `COMMISSION.from` stages are won, one after another. Judged at the end of any run of `turns` or more, won or lost: the animal as it is then, and how it lived. Pays experience, his remark and a jar for the Room. Rules only: earn() does not book them before there is a page that says so. Judged by SIM.asked and SIM.isIt */
const COMMISSION = { from: 10, turns: 16, xp: 100, list: [
  { id: 'dove',   ask: 'Something that flies, eats plants and has never hidden.', is: 'hide', can: 'fly', diet: 'herb', v: S => !S.did.hide, say: 'It let me draw it for an hour. I have never known a bird so vain.' },
  { id: 'badger', ask: 'A hunter that digs, and was never more than 20.', is: 'peak', can: 'dig', diet: 'carn', v: S => S.peakPop < 20.5, say: 'One hole, one family, no visitors. I understand it perfectly.' },
  { id: 'knight', ask: 'A climber with Armour 8 or more.', can: 'climb', v: (S, t) => t.armor >= 8, say: 'It fell on my hat. The hat is lost, the animal is not.' },
  { id: 'miser',  ask: 'A hoarder that eats meat and plants, and never said yes to a wager.', can: 'hoard', diet: 'omni', v: S => !S.did.deal, say: 'It would not trade me one nut. Not for any price.' },
  { id: 'ox',     ask: 'An eater of plants with a Bite of 10.', diet: 'herb', v: (S, t) => t.bite >= 10, say: 'It has never bitten anything. Everything seems to know that it could.' },
  { id: 'wasp',   ask: 'A flyer with Toxin 8 or more.', can: 'fly', v: (S, t) => t.toxin >= 8, say: 'I held it for a moment. My left hand sends its regards.' },
  { id: 'owl',    ask: 'A hunter that has bred only at dusk and night.', diet: 'carn', v: S => S.did.breed > 0 && !S.did.early, say: 'I sat up nine nights to see it. It sat up to see me.' },
  { id: 'monk',   ask: 'A digger that has never used Roam.', can: 'dig', v: S => !S.did.roam, say: 'It has seen six yards of the world and thinks well of them.' },
  { id: 'hare',   ask: 'Something with Speed 16 that cannot fly.', cannot: 'fly', v: (S, t) => t.speed >= 16, say: 'My drawing shows a hill. It was in front of the hill when I began.' },
  { id: 'odd',    ask: 'Any Form, and not one mutation.', v: S => S.forms.length && !(S.mut || []).length, say: 'I shall have to write another book.' },
] };
const DEEDS = {
  packs: { unit: ['pack beaten', 'packs beaten'], at: [5, 20, 45, 80], per: 3 },
  born:  { unit: ['young born', 'young born'], at: [1000, 2500, 4500, 7000], per: 230 },
  deal:  { unit: ['wager taken', 'wagers taken'], at: [10, 25, 45, 70], per: 2.5 },
  up:    { unit: ['upgrade', 'upgrades'], at: [60, 140, 240, 360], per: 13 },
  forms: { unit: ['Form you never were', 'Forms you never were'], at: [4, 7, 9, 11], per: 1 },
};
const DEED_COATS = [
  { name: 'Hand-me-down', c: ['#8a6a8c', '#f0dcc0', '#d8a040'] }, { name: 'Marmoset', c: ['#c87838', '#f8ecd0', '#3a3040'] }, { name: 'Garden wall', c: ['#a85a48', '#e8d0b0', '#5a8a4c'] }, { name: 'Blue hour', c: ['#3a4a90', '#c8d8f8', '#f0a878'] }, { name: 'Lemon ice', c: ['#f0e060', '#ffffff', '#58b0c0'] },
  { name: 'Peat and heath', c: ['#54403a', '#c8a8b8', '#8c3c6c'] }, { name: 'Postage stamp', c: ['#c04048', '#fff4e0', '#3a5a90'] }, { name: 'Gooseberry', c: ['#90b050', '#f0f8d0', '#a03858'] }, { name: 'Fishmonger', c: ['#6090a0', '#f0f4f0', '#e87058'] }, { name: 'Long memory', c: ['#30283c', '#e0c890', '#60b0a0'] },
];
/* and what the last stage brings, once all fifteen are won */
const CROWN = { name: 'The whole island', c: ['#4aa06a', '#ffe9a8', '#3a70c0'] };
/* Bounties: three a day, each a stage with one condition; the harder ones also say what kind of animal. SIM.bounties(M, day) draws them, SIM.bounty(S) reads one.
   how: most/least as in TRIALS, end: only the last turn counts. who: test(S), and diet if the parts alone decide it. */
/* danger by choice, on stages already won: up to three before a run. A goal a dare gives away (`is` = the dare's `frees`) or makes impossible (`not`: these dares together) is not set for that run. Each win pays DAREXP more experience, and the first upgrades, one for each dare, are Rare or better; with three the first is Epic */
const DARES = {
  twin:  { name: 'Twin packs', text: 'Behind every pack comes a second.' },
  bare:  { name: 'Open ground', text: 'There is nowhere to hide.', no: 'Nowhere to hide', frees: 'hide' },
  turn:  { name: 'Restless', text: 'Never the same action twice running.', no: 'Not twice running' },
  small: { name: 'Small herd', text: 'Never more than 20. The others move on.', most: 20, frees: 'peak' },
  habit: { name: 'Set in your ways', text: 'Two habits, not four.' },
};
const BOUNTY = {
  how: {
    still: { text: 'Roam 4 times at most', most: 4, v: S => S.did.roam, unit: 'roamed' },
    lean:  { text: 'Feed 5 times at most', most: 5, v: S => S.did.feed, unit: 'fed' },
    few:   { text: 'Breed 8 times at most', most: 8, v: S => S.did.breed, unit: 'bred' },
    open:  { text: 'Hide 3 times at most', is: 'hide', most: 3, v: S => S.did.hide, unit: 'hidden' },
    small: { text: 'Never be more than 20', is: 'peak', most: 20, v: S => Math.round(S.peakPop), unit: 'at most' },
    crowd: { text: 'End with 20 or more', least: 20, end: 1, v: S => Math.round(S.sp[0].pop), unit: 'alive' },
    fuse:  { text: 'Become a fusion', least: 1, v: S => S.mut.filter(m => FUSE[m]).length, unit: 'fused' },
    deals: { text: 'Say yes to 5 wagers', least: 5, v: S => S.did.deal, unit: 'wagers' },
  },
  who: {
    herb:  { name: 'a herbivore', diet: 'herb', test: S => S.diet === 'herb' },
    carn:  { name: 'a carnivore', diet: 'carn', test: S => S.diet === 'carn' },
    fly:   { name: 'a flyer', test: (S, a) => a.fly },
    climb: { name: 'a climber', test: (S, a) => a.climb },
    dig:   { name: 'a digger', test: (S, a) => a.dig },
    hoard: { name: 'a hoarder', test: (S, a) => a.hoard },
  },
  /* the coats that come of it, by marks collected */
  coats: [
    { at: 5, name: 'Wanted poster', c: ['#e8d8b0', '#fff8e0', '#8a3a2a'] },
    { at: 15, name: 'Brass badge', c: ['#c89a3c', '#fff0b0', '#4a5a8a'] },
    { at: 35, name: 'Midnight mail', c: ['#28305a', '#a8c0f0', '#f07848'] },
    { at: 70, name: 'Old legend', c: ['#5a8a6a', '#f4f0d0', '#d8a020'] },
  ],
};
/* A form needs a trait at a threshold plus one habit. Both halves are shown to the player from turn one. */
const FORMS = {
  jugger: { name: 'Juggernaut', way: 'Slow, and hard to kill', need: { armor: 10 }, perk: 'alarm', text: 'Hunters that bite you break their teeth: each one loses up to 25% of its numbers every turn it tries.' },
  swarm:  { name: 'Living Tide', way: 'More young than anyone can eat', need: { fert: 9 }, perk: 'litters', text: 'Young cost no food at all.' },
  ghost:  { name: 'Unseen', way: 'Safest where nobody looks', need: { stealth: 10 }, perk: 'ambush', text: 'Hide feeds you better than Roam does, no pack hunt finds you there, and the turn after hiding hunters catch 75% fewer of you.' },
  venom:  { name: 'Death Blossom', way: 'Regretted by whoever bites', need: { toxin: 8 }, perk: 'warn', text: 'Whatever eats one of you dies of it.' },
  apex:   { name: 'Apex', way: 'Mighty at the end, in danger until then', need: { bite: 11 }, perk: 'pack', text: 'You can hunt prey of any size, and kills count double as food. No hunter dares gather a pack against you.' },
  garden: { name: 'Gardener', way: 'A full larder and a quiet life', need: { gut: 7 }, perk: 'seeds', text: 'Plants can never be grazed below 40% and feed you 60% better. Among them, hunters catch 30% fewer of you. Roam, and you leave all that behind for a turn.' },
  court:  { name: 'Night Court', way: 'Sees everything, sleeps well', need: { sense: 10 }, perk: 'night', text: 'Nothing can hunt you at night.' },
  weather:{ name: 'Stormborn', way: 'A long road, then storms are good news', need: { heat: 5, cold: 5 }, perk: 'burrow', text: 'Heat and cold cannot kill you. In dangerous weather, twice as many are born.' },
  wind:   { name: 'Windrunner', way: 'A short road, taken fast', need: { speed: 11 }, perk: 'wander', text: 'Roam feeds you as well as Feed does, and halves hunting losses.' },
  canopy: { name: 'Treetop Kin', way: 'Up, and out of reach', need: { speed: 7, sense: 4 }, can: 'climb', perk: 'alarm', text: 'For climbers. While you are Size 4 or less, hunters that cannot fly catch far fewer of you, and treetops feed you half as well again.' },
  symb:   { name: 'Symbiont', way: 'The end of ticks', need: { immune: 7 }, perk: 'groom', text: 'Parasites drain your hunters, not you. Clean and well, you raise 45% more young.' },
};
/* Duets: a Form and one habit that multiply. The habit is dealt more often and as an Epic once the Form is there.
   on: by action, all: always, dark / light: dusk and night / dawn and day. food: what is found, hunt: what hunters catch, brood: young as if by Breed, join: share of the herd that joins, fewer when it is crowded, eat: food needed, prey: young a kill; sign: as in cards.js */
const DUETS = [
  { form: 'canopy', perk: 'seeds', name: 'Orchard keepers', text: 'Roam finds twice as much, and raises as many young as Breed.', cost: 'Feed finds a third less.', sign: 'roam breed, roam feed ×2 | feed −33%', on: { roam: { brood: 1, food: 2 }, feed: { food: .67 } } },
  { form: 'symb', perk: 'gorge', name: 'Feast of ticks', text: 'You live on ticks: Feed raises as many young as Breed.', cost: 'Hide finds nothing.', sign: 'feed breed | hide feed 0', on: { feed: { brood: 1 }, hide: { food: 0 } } },
  { form: 'swarm', perk: 'herd', name: 'A river of feet', text: 'Roam finds twice as much, and hunters catch half as many.', cost: 'You need 15% more food.', sign: 'roam feed ×2 | bowl +15%', on: { roam: { food: 2, hunt: .5 } }, all: { eat: 1.15 } },
  { form: 'apex', perk: 'night', name: 'Night terror', text: 'At dusk and night, each kill raises three young.', cost: 'By dawn and day you find a third less.', sign: 'moon breed | sun feed −33%', dark: { prey: 3 }, light: { food: .67 } },
  { form: 'jugger', perk: 'burrow', name: 'Walking fortress', text: 'Strays shelter behind you: each turn one joins for every seven of you, fewer in a crowd.', cost: 'Roam evolves you no faster.', sign: 'breed +14% | roam grow no', on: { roam: { slow: 1 } }, all: { join: 1 / 7 } },
];
/* The hard time: once on II and twice on III. Told seven turns ahead, from about two thirds of the run on. Each land has its own face and its own trait; the larder helps everywhere.
   k, need: the trait that carries you through. each: food a head that does, for the first 'few' of you, and 'more' for everyone beyond; eat: how much a head is then eaten. S.hard = { at, n }, SIM.hard(S) reads it; R.hard = { won, by: 'trait' | 'larder' | '', lost, joined } on the turn it comes */
const HARD = {
  each: 5, few: 20, more: 3, eat: 2,
  forest: { name: 'The long frost', k: 'cold', need: 12, won: 'The frost passes.', lost: 'The frost took them in their sleep.' },
  city: { name: 'The great clearance', k: 'sense', need: 13, won: 'The machines leave.', lost: 'The machines were faster.' },
  desert: { name: 'The white sun', k: 'heat', need: 9, won: 'The white sun sets.', lost: 'The white sun left few.' },
  beach: { name: 'The spring flood', k: 'speed', need: 13, won: 'The flood runs off.', lost: 'The flood took the slow and the hungry.' },
  mountain: { name: 'The deep winter', k: 'cold', need: 13, won: 'The winter breaks.', lost: 'The winter was longer than the larder.' },
};
/* Opt-in risk. good/bad are the whole truth: no hidden outcomes. */
const WAGERS = [
  /* once a run, from turn 12 of II and III, for a herd that has been under 10 for five turns. band: who joins, how many it takes, in how many turns */
  { id: 'band', name: 'The lost ones', text: 'Ten of your kind, scattered long ago, stand at the edge.', good: '+10 population now. Be 12 or more in 3 turns, for an Epic upgrade', bad: 'They eat half the larder. Fewer than 12 then, and half of you leave', band: [10, 12, 3] },
  { id: 'carcass', name: 'Carcass in the open', text: 'A huge meal, in plain sight.', good: '+2 food for each of you. It keeps for 5 turns', bad: 'The strongest hunter gains +2 Senses' },
  { id: 'contest', name: 'Contested ground', text: 'Hold the best land in the biome.', good: 'An Epic upgrade after 3 turns, if at least 10 of you hold it', bad: 'Hunters come for you 60% harder until then', min: 10 },
  { id: 'fever', name: 'Fever grove', text: 'The sick who recover never sicken again.', good: '+3 Immunity, +1 Detox', bad: 'Lose a fifth of your population now' },
  { id: 'warren', name: 'Abandoned warren', text: 'Ready-made burrows, previously occupied.', good: '+4 population now', bad: 'Parasites double' },
  { id: 'fallow', name: 'Lean seasons', text: 'Hardship makes a species inventive.', good: 'A Rare upgrade now', bad: 'Plants grow at half speed for 4 turns' },
  { id: 'shed', name: 'Shed the weight', text: 'Trade safety for pace.', good: '+3 Speed, +1 Fertility', bad: '−2 Armour', need: { armor: 3 } },
  { id: 'wake', name: 'Something asleep', text: 'You could step around it.', good: 'An Epic upgrade now', bad: 'The apex hunter arrives 5 turns early', apex: 1 },
  { id: 'exiles', name: 'Pushed into the thorns', text: 'Half-starved exiles want in.', good: '+2 population and +2 Armour', bad: 'Lose all your stored food' },
  { id: 'teach', name: 'A lesson in teeth', text: 'Let the hunters come close enough to study.', good: 'A Rare upgrade now', bad: 'Every hunter gains +1 Speed' },
  /* choices about the world: the second half comes back later in the run */
  { id: 'spare', name: 'A family in the ditch', text: 'Strangers of your own kind, starving.', good: 'They come back in 7 turns: +7 population', bad: 'Feed them now: 1 food from each of you', min: 8 },
  { id: 'rob', name: 'An unguarded store', text: 'A rival has been collecting. You could chase it off.', good: '+3 food for each of you. It keeps for 5 turns', bad: 'It remembers: in 3 turns it leads a pack against you, with +2 Bite', rival: 1 },
  { id: 'move', name: 'Over the ridge', text: 'There is better ground a hard walk from here.', good: 'Fresh plants, and no pack can find you for 6 turns', bad: 'One in seven of you does not arrive, and the larder stays behind', min: 8 },
  { id: 'truce', name: 'An uneasy truce', text: 'The strongest hunter is full, for now.', good: 'It leaves you alone for 6 turns', bad: 'Then it comes back half again as many', hunter: 1 },
  { id: 'sow', name: 'Sow, do not eat', text: 'Bury the best seeds instead of eating them.', good: 'In 5 turns the plants double', bad: 'It costs 1 food from each of you now', herb: 1 },
  { id: 'orphans', name: 'Foundlings', text: 'Young of a hunter, left behind. They play with yours.', good: '+5 population now', bad: 'In 6 turns 3 of them leave, and their kind gains +2 Senses', hunter: 1 },
];
/* The last stand: offered once a run, the first time 4 or fewer are left. Either the run turns, or it ends well */
const STANDS = [
  { id: 'hold', name: 'No further', text: 'Backs to the wall, young in the middle.', good: 'Hold 3 turns: 5 join you, and the strongest hunter is halved', bad: 'Until then they press 50% harder' },
  { id: 'walk', name: 'The long walk', text: 'They say there is a valley over the hills.', good: '3 join you, and nothing hunts you for 3 turns', bad: 'One walk in two is the end of you' },
];
/* Challenges: one per founder, won by surviving a run your own way. of: the founder. tier: the least stage (0 is I). in: the only biome that counts.
   most: v(S) may never go above it. least: v(S) has to reach it. SIM.trial(S, id) reads them; c is the coat it brings. */
const TRIALS = {
  tufflet:  { of: 'Tufflet', name: 'Nothing to hide', text: 'Survive stage II and use Hide 3 times at most.', is: 'hide', tier: 1, most: 3, v: S => S.did.hide, unit: 'hidden', coat: { name: 'Brave face', c: ['#f4e6d0', '#ffffff', '#e0503c'] } },
  skerrit:  { of: 'Skerrit', name: 'Table manners', text: 'Survive stage II without ever using Feed.', tier: 1, most: 0, v: S => S.did.feed, unit: 'fed', coat: { name: 'Thin air', c: ['#c8e4e0', '#f4fff8', '#4a8a94'] } },
  vesk:     { of: 'Vesk', name: 'Lone hunter', text: 'Survive stage II and use Breed 6 times at most.', tier: 1, most: 6, v: S => S.did.breed, unit: 'bred', coat: { name: 'Lone hunter', c: ['#3a3448', '#c8b8a8', '#d8483c'] } },
  pockets:  { of: 'Pockets', name: 'Yes to everything', text: 'Survive stage II and say yes to 6 wagers.', tier: 1, least: 6, v: S => S.did.deal, unit: 'wagers', coat: { name: 'Card table', c: ['#2f6a4c', '#e8e0c0', '#8a2440'] } },
  bibbet:   { of: 'Bibbet', name: 'One good tree', text: 'Survive Desert III without ever using Roam.', tier: 2, in: 'desert', most: 0, v: S => S.did.roam, unit: 'roamed', coat: { name: 'Mirage', c: ['#e8b070', '#fff0d0', '#58a8c8'] } },
  grumbo:   { of: 'Grumbo', name: 'Not quite myself', text: 'Survive stage II with 3 mutations or fusions.', tier: 1, least: 3, v: S => (S.mut || []).length, unit: 'changes', coat: { name: 'Patchwork', c: ['#a06ac8', '#f0d060', '#3a7a5a'] } },
  nettock:  { of: 'Nettock', name: 'Stand still', text: 'Survive stage II. Meet every pack strike but one with Feed.', tier: 1, most: 1, v: S => S.did.ran || 0, unit: 'dodged', coat: { name: 'Rose hip', c: ['#a82c3c', '#f8c8b0', '#3a5a34'] } },
  waddock:  { of: 'Waddock', name: 'The long walk', text: 'Survive Mountain II and Roam on 16 turns.', tier: 1, in: 'mountain', least: 16, v: S => S.did.roam, unit: 'roamed', coat: { name: 'Snow blind', c: ['#e8f0ff', '#ffffff', '#f0a040'] } },
  dolmer:   { of: 'Dolmer', name: 'Quiet by day', text: 'Survive stage II and Breed only at dusk and night.', tier: 1, most: 0, v: S => S.did.early || 0, unit: 'bred by day', coat: { name: 'Truffle', c: ['#4a3830', '#c8a880', '#e8d8b8'] } },
  flittern: { of: 'Flittern', name: 'Night shift', text: 'Survive stage II. At dawn and by day, only Hide or Breed.', not: ['bare', 'turn'], tier: 1, most: 0, v: S => S.did.sun, unit: 'daylight trips', coat: { name: 'Blackout', c: ['#1c1838', '#6a5ab0', '#ffe070'] } },
  wicklet:  { of: 'Wicklet', name: 'A small flame', text: 'Survive stage II and never be more than 18.', tier: 1, most: 18, v: S => Math.round(S.peakPop), unit: 'at most', coat: { name: 'Candlelight', c: ['#5a2c50', '#ffd890', '#ff8a3c'] } },
};
/* Every rule that is not written on a card, for the help screen. */
const GUIDE = [
  ['Pack hunts', 'One hunter gathers, then strikes the turn after next. Hide sets your Stealth against its Senses, and diggers hide best. Roam sets Speed against Speed; flyers and climbers escape those that cannot follow.'],
  ['Standing up to a pack', 'Feed stands its ground: the best of your Armour, Toxin and Bite against their Bite. Breed relies on numbers and Fertility alone.'],
  ['Waves', 'On II and III hunters and ticks rest between strikes: grow then. From the second strike on, fear makes you eat half again as much that turn, whatever you do. So the right answer has to be paid for: keep food for it.'],
  ['The wrong answer', 'On II and III, from turn 7, any answer but the best costs about half of you or more, on III three fifths. The best costs half at most, on III three fifths, or seven tenths at 6 to 11, however bad the match.'],
  ['The hard time', 'Late on II, twice on III, told 7 turns ahead. Pass it with 5 food for each of the first 20 of you and 3 for each more (2 each are eaten), or with the trait it names. Pass: an Epic upgrade, a fifth more of you. Fail: lose seven in ten and 2.'],
  ['Before a hard time', 'Your larder holds twice as much, and one upgrade in three raises the trait you lack. No pack strikes that turn or the one before, and on the day nobody hunts you. The turn after, all hunt twice as hard.'],
  ['They remember', 'On II and III, meeting a pack with 30 or more brings 3 evolution, but packs remember your last two answers there. Repeat one: it costs 60% or more, 75% on III. Under 12 they forget.'],
  ['No rest', 'From the middle of II and III on strikes come faster, and on III hunters rest less and less between them. If no pack has struck for 8 turns, all hunters go out on their own again.'],
  ['Beating a pack', 'A pack is beaten if it gets only the slowest: 13% of you, on II later up to 18%, on III 17 to 25%. Hidden or outrun, you gain 5 evolution. Stood against, a third of the pack dies.'],
  ['Pack size', 'Small packs do less to a big herd, and each point of Senses saves 4%.'],
  ['Cracking is loud', 'If you can crack shells and shelled prey is about, hunters come half again as hard whenever you Feed. The reward: shelled prey feeds you 60% better than it feeds anyone else.'],
  ['One good defence', 'Speed, Stealth, Armour and Toxin each keep hunters off. The best of them counts in full, the rest for far less, and none is ever perfect. Hunters answer by growing the trait that beats your best one.'],
  ['Hunters follow the herd', 'Above 14 alive, every one of you feeds more hunters. Below 14, fewer of them bother to look. They also press harder as the run goes on, and most of all by the end.'],
  ['Full larders', 'Young need food, and well-fed parents have more of them, up to 3 turns of food each. If a turn ends with the larder bare, 6% of you leave to look for food. Each evolution adds 3% more young.'],
  ['Shelled', 'From Armour 5, hunters with less Bite than your Armour catch 30% fewer of you, and their size stops helping them.'],
  ['Unseen', 'From Stealth 7, Hide raises young like a den, and the biome pays 45% less attention to you. The turn after hiding, hunters catch 70% fewer of you whatever you do.'],
  ['Flying', 'You get away from pack hunts on the ground, and those hunters catch 10% fewer of you, but you need 30% more food and raise 8% fewer young.'],
  ['Mastery', 'On II and III each point past 12 in every trait your Form asks for takes 5% off what a pack takes when you give the right answer. It stops at 45%, and does not help with an answer they remember.'],
  ['Hard-won', 'Each evolution makes hunters and parasites take about 5% less of you. II and III start gently. On II it builds until turn 24, to twice as many as on I; on III until turn 12, to a third more.'],
  ['Learned the hard way', 'Each time you lose a stage, hunters and parasites take 12% less of the next ones to try it, up to five times. A win there starts the count again. Not in deep time or the daily run.'],
  ['First turns', 'The first pack of a run can be met: the best answer to it costs a tenth of you at most. In the first six turns hunters take at most a third of your herd in one turn, and at most a fifth if you hide.'],
  ['One leads to the next', 'On II and III each action prepares one other, and its button says <b>fresh</b>: Breed after Feed and Hide after Breed raise 80% more young, Feed after Roam gathers 60% more, Roam after Hide brings evolution ×3.'],
  ['Rested for a strike', 'On II and III the right answer to a pack costs a tenth less if you spent the turn before in Hide or on Roam.'],
  ['Too much to keep', 'On II and III food for more than five turns does not keep: half of what lies above that spoils each turn. The buttons count it in.'],
  ['Variety pays', 'An action works 15% less well the second turn in a row, 30% the third, 45% from the fourth. Hide then feeds less, Breed raises fewer, Feed gathers less, Roam teaches less.'],
  ['Worn out', 'An action that fills over two in five of your last ten turns or so wears further. This builds up over 12 turns, is milder on stage I, and waits until you know all four actions.'],
  ['The lost ones', 'From turn 12 of II and III, a herd under 10 for five turns may take in ten strangers, once a run. They eat half the larder. Be 12 or more in 3 turns for an Epic upgrade, or half of you leave.'],
  ['The last stand', 'The first time 4 or fewer are left, once a run, you may bet everything: hold out 3 turns against hunters that press 50% harder, or walk away, which one time in two nobody survives. Not in the last 4 turns. Once that is spent and 3 or fewer are left, you may let them go: it earns as much as playing on.'],
  ['Down to a handful', 'The first time 6 or fewer are left, the survivors change: an Epic upgrade, once a run. Below 5, too few find a mate and young come at 40% the rate.'],
  ['A question mark', 'With fewer than 12 left, or when all buttons would say steady, one may say "lose 1?" or "gain 1?". It is less than one of you on average: perhaps none, perhaps one.'],
  ['Chances', 'On one turn in three, and late in II and III on every second or more, something nearby suits one action. The buttons count it in. It favours what you did least lately, and may lead to another.'],
  ['Challenges', 'Each founder has one, shown from your first win on II. Win it with that founder’s starting parts; paint and shape are up to you. Each brings a coat and something to wear, and every third one a new mutation for the deck.'],
  ['A goal for the run', 'The stage page names one: the challenge of your founder where it can be won, else a medal you lack. The line with the cup follows it. A founder keeps its challenge however you change its parts.'],
  ['Things to wear', 'They change nothing but your looks. Two come with lineage levels 8 and 28, one for each challenge, one after 3 daily runs and one for reaching age 2 of deep time.'],
  ['Lineage levels', 'Every run of 16 turns or more brings one, won or lost, and each brings a part, a coat or something to wear; from 52 to 70, every second one a coat. Wins on II and III, medals and bounties bring more. So does a lost run, for each turn it gets further than ever.'],
  ['Deeds', 'Packs beaten, young born, wagers taken, upgrades and new Forms count over all runs, won or lost. Each step brings a part of an animal you have met or a coat, by turns. Tap what comes next to see them.'],
  ['Dares', 'On a stage you have won, take up to three before you start. A win pays 40 more experience for each. For each, one of your first upgrades is Rare or better; with three, the first is Epic. A challenge or bounty that a dare gives away does not count.'],
  ['It remembers you', 'On II and III, the hunter that took most of a lost run learns against its best defence: +2 the next time there, until you win. Come as something else, or beat its pack twice in one run: a Rare upgrade.'],
  ['The island', 'The first win on each of the fifteen stages brings something of its own: a new land, a new founder or a coat. The map says what. A little body room comes with every fourth lineage level.'],
  ['The island is full', 'Win all fifteen stages and one more opens in the Forest: 48 turns among the last winners of your stages. They keep their bodies and strong points, but are only as strong as the natives they replace.'],
  ['A plan', 'From the second change on you may pick a Form to grow towards. Cards on the way carry a flag, and at most one hand in a row comes without. If the Form gets out of reach you are told, and choose again. You can change the plan at any change.'],
  ['Bounties', 'Three a day, once you have won a stage II. Survive the stage and do what it asks; some ask for a kind of animal, which counts at the end. Try as often as you like until midnight.'],
  ['Marks', 'Bounties pay 1, 2 or 3 marks, and each mark brings 40 experience. New coats come at 5, 15, 35 and 70 marks.'],
  ['Daily run', 'One animal, one place and one string of luck a day, the same for everybody. Your best score of the day counts: 10 a turn, 2 for each of you alive, 1 for each percent of the land, and 100 for surviving.'],
  ['Deep time', 'Stage III without an end. From turn 48, every 8 turns are an age. In each, hunters and parasites take half as much again, all hunters gain 1 in a trait, and something new moves in.'],
  ['Every age is harder', 'With each age of deep time food is 15% scarcer, litters are 7% smaller, hunger bites harder and weather comes sooner.'],
  ['Late changes', 'From turn 25 of II and III every card is Rare or better, and mutations come more often. What lay there in the last two hands seldom comes again, at any time.'],
  ['Mutations', 'Some choices remake your body: at most 3 in a run, 4 on late II and III. They cost no part or habit slot, and there is no way back.'],
  ['Fusions', 'Take one part twice and learn the right habit, and the two fuse. The cards say when one is close. One fusion a run; if two are ready, you choose. Your 4th, 9th and 14th different one bring a coat.'],
  ['Kraken', 'It reaches flyers too and gets 80% more out of its prey. Kraken and House snail neither fly nor climb.'],
  ['Dragon', 'Its Feed burns a fifth of the plants, and for one turn the smoke brings hunters. Roasted prey feeds it twice as well, and it finds sleepers as easily as the wakeful.'],
  ['House snail', 'Behind the door you gather nothing and need a quarter less food. No hunter, parasite, weather or hunger takes anyone. The turn after, you have to come out.'],
  ['Medusa', 'The hunter that takes most of you, at least one, neither feeds nor strikes next turn. When a Medusa hides, hunters catch at least twice as many as of others in hiding, and packs find her.'],
  ['Walking tree', 'After dark it passes for a tree: hunters catch 15% fewer.'],
  ['Phoenix', 'Until it burns, it raises 40% fewer young on every turn that does not follow a Feed. It rises once a run, deep time and last turn included, and no pack gathers for 5 turns.'],
  ['Pharaoh', 'What the dead leave behind counts for every kind of death.'],
  ['Duets', 'A Form and one habit that multiply: Treetop Kin with Seed carrier, Symbiont with Gorge, Living Tide with Herd sense, Apex with Night shift, Juggernaut with Warrens. The card names gain and price.'],
  ['Great animals', 'From stage II, two runs in three meet the great animal of the land, once. You hear of it a turn ahead, and no pack strikes while it is there. Each brings something, and each has its price.'],
  ['The City', 'The bins are emptied after every sixth turn. How full they are sets what Feed brings: just emptied 60% less, full more than twice as much. A full feast keeps for 5 turns.'],
  ['Quiet streets', 'In the City, the turn after the bins were emptied, Breed brings 65% more young. On every other turn it brings 20% less.'],
  ['The Forest', 'From stage II, a nut ripens each turn, five at most. Breed uses them up: 24% more young for each. Feed eats them: 12% more food for each. With none, both bring 20% less. Five left lying are stolen.'],
  ['The longest night', 'The last stage only. From turn 32 on, every fourth turn, you may call one heir who hunts you: 1 food from each of you, and it never hunts you again. In the last 4 turns the rest press all at once, and few young are born.'],
  ['The Desert', 'You carry 4 swallows of water. A turn at dawn or by day drinks one, unless you Hide. Roam fills up; whoever cannot Roam drinks dew at dawn. With none, 12% of you die a turn.'],
  ['Water and young', 'With 3 or more swallows after a turn, 7% more young. With all 4 at its start, Breed brings 65% more and drinks one, even at night. Otherwise Breed brings 20% less in the Desert.'],
  ['The Mountain', 'Snow settles on the slope each turn. From the third layer Roam sets it off: one in five of the other animals is buried and no pack strikes. On the fifth it falls alone, and takes one in four of you too, unless you Hide or fly.'],
  ['After the slide', 'The turn after the slope came down, the Mountain is still: Breed brings 65% more young. Otherwise it brings 20% less there.'],
  ['The Beach', 'At dawn and by day the tide is out: Feed and Roam gather 25% more. At dusk and night it is in: they gather half and one in ten drowns. Swimmers mind neither; flyers do not drown.'],
  ['Who swims', 'Webbed feet, tentacles, a paddle tail or a Mantle body: with any of them you feed in the tide as ever, and never drown.'],
  ['Dusk on the Beach', 'When the tide comes in at dusk the beach is empty: Breed brings 65% more young, else 20% less. While it is in, hunters catch 10% fewer of you if you Hide or Breed.'],
  ['City nights', 'What you eat from the bins by day is only put back overnight. Street lamps make Hide 2 Stealth weaker all night, except in a blackout. Raccoons steal 15% of stored food each dusk and night, but never buried food.'],
  ['Sculpted bodies', 'Shape is not free. Extra bulk, oversized parts and speed from a slim body or long legs each add about 3% to the food you need, per point.'],
  ['Ticks need a crowd', 'Parasites take their full share from 14 of you or more, and down to half from smaller herds. They never take more than three in ten in a turn.'],
  ['Tall and low', 'Hunters catch climbers a third less often in the Forest and a fifth less in the City, but half again as often in the Desert, where nothing grows tall.'],
  ['Eaten thin', 'When fewer than half the plants are left, food runs short. Roam then finds fresh ground: as much food as Feed, and the plants at home recover. An empty larder halves your young but never stops them.'],
  ['Forms', 'Once your traits are high enough for your first Form, the ability it still needs is always among your next choices. The first card is the one that leads towards your nearest Form. On II and III the best rarity goes to a card for your aim or your Form.'],
];
/* The great animals, one to a land: on II and III, at most once a run, in two runs of three, announced a turn ahead. Each gives and each has its price.
   on: what holds for one action, all: for every action, after: for the turn that follows. food a head, nut: food a head for each ripe nut, hunt/young: times, keep: share of the larder kept, crush: share of you lost, prize: rarity of an upgrade */
const GREATS = {
  forest: { name: 'Oakenhart', sign: 'comes by next turn. Nuts you have left will count.', text: '<b>Roam</b> after Oakenhart for food, more for each ripe nut. Hunters follow.', act: ['roam'], on: { roam: { food: .6, nut: .3, hunt: 1.5 } } },
  city: { name: 'Tramapede', sign: 'stops here next turn. It carries you, but not your larder.', text: '<b>Roam</b> boards Tramapede: no hunter reaches you, half your food stays.', act: ['roam'], on: { roam: { hunt: 0, keep: .5, xp: 3 } } },
  desert: { name: 'Dromedune', sign: 'brings water next turn. Everyone will be there.', text: 'Dromedune: water for all, and hunters 60% harder. <b>Hide</b> keeps away, dry.', act: ['breed', 'roam'], on: { hide: { dry: 1 } }, all: { hunt: 1.6, food: .3, wet: 1 } },
  beach: { name: 'Old Galleon', sign: 'lands next turn, and crushes whoever does not hide.', text: 'Old Galleon: <b>Hide,</b> or lose a third. <b>Feed</b> stands firm, for an Epic upgrade.', act: ['hide', 'feed'], on: { hide: {}, feed: { crush: .33, prize: 2 } }, all: { crush: .33 }, bad: 1 },
  mountain: { name: 'Auroray', sign: 'comes next turn: nothing hunts that night. Food for young, now.', text: 'Auroray: nothing hunts, <b>Breed</b> brings 40% more. Dawn: hunters +50%.', act: ['breed'], on: { breed: { hunt: 0, young: 1.4 } }, all: { hunt: 0 }, after: { hunt: 1.5 }, phase: 3 },
};
const DAREXP = 40;
globalThis.RULES = { COMMISSION, DARES, DAREXP, DEEDS, DEED_COATS, HARD, DUETS, GREATS, STANDS, CROWN, PRIZES, TRIALS, FORMS, WAGERS, GUIDE, MUTS, FUSE, ALBUM, BOUNTY, CHANCES };
})();
