/* Darwin's Room: forms (recipes), wagers and gifts. The parts of a run that change the rules. */
(() => {
/* A form needs a trait at a threshold plus one habit. Both halves are shown to the player from turn one. */
const FORMS = {
  jugger: { name: 'Juggernaut', need: { armor: 10 }, perk: 'alarm', text: 'Hunters that bite you break their teeth: each one loses 12% of its numbers every turn it tries.' },
  swarm:  { name: 'Living Tide', need: { fert: 9 }, perk: 'litters', text: 'Young cost no food at all.' },
  ghost:  { name: 'Unseen', need: { stealth: 10 }, perk: 'ambush', text: 'Hide feeds you as well as Feed does.' },
  venom:  { name: 'Death Blossom', need: { toxin: 8 }, perk: 'warn', text: 'Whatever eats one of you dies of it.' },
  apex:   { name: 'Apex', need: { bite: 11 }, perk: 'pack', text: 'You can hunt prey of any size, and kills count double as food.' },
  garden: { name: 'Gardener', need: { gut: 9 }, perk: 'seeds', text: 'Plants can never be grazed below 40%, and feed you 30% better.' },
  court:  { name: 'Night Court', need: { sense: 10 }, perk: 'night', text: 'Nothing can hunt you at night.' },
  weather:{ name: 'Stormborn', need: { heat: 5, cold: 5 }, perk: 'burrow', text: 'Heat and cold cannot kill you. In dangerous weather, twice as many are born.' },
  wind:   { name: 'Windrunner', need: { speed: 11 }, perk: 'wander', text: 'Roam feeds you as well as Feed does, and halves hunting losses.' },
  symb:   { name: 'Symbiont', need: { immune: 7 }, perk: 'groom', text: 'Parasites leave you alone and drain your hunters instead.' },
};
/* Opt-in risk. good/bad are the whole truth: no hidden outcomes. */
const WAGERS = [
  { id: 'carcass', name: 'Carcass in the open', text: 'A huge meal, in plain sight.', good: '+2 food for each of you', bad: 'The strongest hunter gains +2 Senses' },
  { id: 'contest', name: 'Contested ground', text: 'Hold the best land in the biome.', good: 'An Epic upgrade after 3 turns, if at least 10 of you hold it', bad: 'Hunters come for you 60% harder until then', min: 10 },
  { id: 'fever', name: 'Fever grove', text: 'The sick who recover never sicken again.', good: '+3 Immunity, +1 Detox', bad: 'Lose a fifth of your population now' },
  { id: 'warren', name: 'Abandoned warren', text: 'Ready-made burrows, previously occupied.', good: '+6 population now', bad: 'Parasites increase by 60%' },
  { id: 'fallow', name: 'Lean seasons', text: 'Hardship makes a species inventive.', good: 'A Rare upgrade now', bad: 'Plants grow at half speed for 4 turns' },
  { id: 'shed', name: 'Shed the weight', text: 'Trade safety for pace.', good: '+3 Speed, +1 Fertility', bad: '−2 Armour', need: { armor: 3 } },
  { id: 'wake', name: 'Something asleep', text: 'You could step around it.', good: 'An Epic upgrade now', bad: 'The apex hunter arrives 5 turns early', apex: 1 },
  { id: 'exiles', name: 'Pushed into the thorns', text: 'Half-starved exiles want in.', good: '+4 population and +2 Armour', bad: 'Lose half your stored food' },
  { id: 'teach', name: 'A lesson in teeth', text: 'Let the hunters come close enough to study.', good: 'A Rare upgrade now', bad: 'Every hunter gains +1 Speed' },
];
globalThis.RULES = { FORMS, WAGERS };
})();
