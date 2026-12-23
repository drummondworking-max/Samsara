/* Darwin's Room: forms (recipes), wagers and gifts. The parts of a run that change the rules. */
(() => {
/* A form needs a trait at a threshold plus one habit. Both halves are shown to the player from turn one. */
const FORMS = {
  jugger: { name: 'Juggernaut', need: { armor: 10 }, perk: 'alarm', text: 'Hunters that bite you break their teeth: each one loses up to 25% of its numbers every turn it tries.' },
  swarm:  { name: 'Living Tide', need: { fert: 9 }, perk: 'litters', text: 'Young cost no food at all.' },
  ghost:  { name: 'Unseen', need: { stealth: 10 }, perk: 'ambush', text: 'Hide feeds you better than Roam does, no pack hunt finds you there, and the turn after hiding hunters catch 85% fewer of you.' },
  venom:  { name: 'Death Blossom', need: { toxin: 8 }, perk: 'warn', text: 'Whatever eats one of you dies of it.' },
  apex:   { name: 'Apex', need: { bite: 11 }, perk: 'pack', text: 'You can hunt prey of any size, and kills count double as food. No hunter dares gather a pack against you.' },
  garden: { name: 'Gardener', need: { gut: 9 }, perk: 'seeds', text: 'Plants can never be grazed below 40%, and feed you 60% better.' },
  court:  { name: 'Night Court', need: { sense: 10 }, perk: 'night', text: 'Nothing can hunt you at night.' },
  weather:{ name: 'Stormborn', need: { heat: 5, cold: 5 }, perk: 'burrow', text: 'Heat and cold cannot kill you. In dangerous weather, twice as many are born.' },
  wind:   { name: 'Windrunner', need: { speed: 11 }, perk: 'wander', text: 'Roam feeds you as well as Feed does, and halves hunting losses.' },
  canopy: { name: 'Treetop Kin', need: { speed: 7, sense: 4 }, can: 'climb', perk: 'alarm', text: 'For climbers. While you are Size 4 or less, hunters that cannot fly catch far fewer of you, and treetops feed you half as well again.' },
  symb:   { name: 'Symbiont', need: { immune: 7 }, perk: 'groom', text: 'Parasites leave you alone and drain your hunters instead.' },
};
/* Opt-in risk. good/bad are the whole truth: no hidden outcomes. */
const WAGERS = [
  { id: 'carcass', name: 'Carcass in the open', text: 'A huge meal, in plain sight.', good: '+2 food for each of you', bad: 'The strongest hunter gains +2 Senses' },
  { id: 'contest', name: 'Contested ground', text: 'Hold the best land in the biome.', good: 'An Epic upgrade after 3 turns, if at least 10 of you hold it', bad: 'Hunters come for you 60% harder until then', min: 10 },
  { id: 'fever', name: 'Fever grove', text: 'The sick who recover never sicken again.', good: '+3 Immunity, +1 Detox', bad: 'Lose a fifth of your population now' },
  { id: 'warren', name: 'Abandoned warren', text: 'Ready-made burrows, previously occupied.', good: '+4 population now', bad: 'Parasites double' },
  { id: 'fallow', name: 'Lean seasons', text: 'Hardship makes a species inventive.', good: 'A Rare upgrade now', bad: 'Plants grow at half speed for 4 turns' },
  { id: 'shed', name: 'Shed the weight', text: 'Trade safety for pace.', good: '+3 Speed, +1 Fertility', bad: '−2 Armour', need: { armor: 3 } },
  { id: 'wake', name: 'Something asleep', text: 'You could step around it.', good: 'An Epic upgrade now', bad: 'The apex hunter arrives 5 turns early', apex: 1 },
  { id: 'exiles', name: 'Pushed into the thorns', text: 'Half-starved exiles want in.', good: '+2 population and +2 Armour', bad: 'Lose all your stored food' },
  { id: 'teach', name: 'A lesson in teeth', text: 'Let the hunters come close enough to study.', good: 'A Rare upgrade now', bad: 'Every hunter gains +1 Speed' },
];
/* Every rule that is not written on a card, for the help screen. */
const GUIDE = [
  ['Pack hunts', 'One hunter gathers, then strikes the turn after next. Each action answers with another trait. Hide: your Stealth against their Senses, and diggers hide best. Roam: Speed against Speed, and flyers and climbers get away from hunters that cannot follow. Feed: you stand your ground, with the best of Armour, Toxin and Bite against their Bite. Breed: only numbers and Fertility help.'],
  ['Beating a pack', 'If a strike takes 13% of you or less, you beat it. Hidden or outrun, you gain 5 evolution. Stood against, a third of the pack dies. Small packs do less to a big herd, and each point of Senses saves 4%.'],
  ['Cracking is loud', 'If you can crack shells and shelled prey is about, hunters come twice as hard whenever you Feed.'],
  ['One good defence', 'Speed, Stealth, Armour and Toxin each keep hunters off. The best of them counts in full, the rest for far less, and none is ever perfect. Hunters answer by growing the trait that beats your best one.'],
  ['Hunters follow the herd', 'Above 14 alive, every one of you feeds more hunters. Below 14, fewer of them bother to look. They also press harder as the run goes on, and most of all by the end.'],
  ['Full larders', 'Young need food, and well-fed parents have more of them, up to 3 turns of food each. Each evolution adds 3% more young.'],
  ['Shelled', 'From Armour 5, hunters with less Bite than your Armour catch 30% fewer of you, and their size stops helping them.'],
  ['Unseen', 'From Stealth 7, Hide raises young like a den, and the biome pays 45% less attention to you. The turn after hiding, hunters catch 70% fewer of you whatever you do.'],
  ['Flying', 'You get away from pack hunts on the ground, and those hunters catch 10% fewer of you, but you need 16% more food and raise 8% fewer young.'],
  ['Hard-won', 'Every evolution makes you harder to catch: hunters and parasites take about 5% less for each one. On stages II and III they start out taking half again as many as on stage I.'],
  ['Down to a handful', 'The first time 6 or fewer are left, the survivors change: an Epic upgrade, once a run. Below 5, too few find a mate and young come at 40% the rate.'],
  ['Eaten thin', 'When fewer than half the plants are left, food runs short. Roam then finds fresh ground: as much food as Feed, and the plants at home recover. An empty larder halves your young but never stops them.'],
  ['Forms', 'Once your traits are high enough for your first Form, the ability it still needs is always among your next choices. The first card is the one that leads towards your nearest Form.'],
];
globalThis.RULES = { FORMS, WAGERS, GUIDE };
})();
