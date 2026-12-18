// Every card of Sunderlight. A card is either a unit, which stands in a lane and strikes the
// lane opposite it, or a spell, which resolves once and is spent. Its aspect decides its colour,
// its shape and which units it resonates with when it is played.

export const KEYWORDS = {
  swift: { name: 'Swift', text: 'Strikes on the turn it arrives.' },
  guard: { name: 'Guard', text: 'Enemies must strike it before any other unit.' },
  ward: { name: 'Ward', text: 'The first damage it takes is undone.' },
  leech: { name: 'Leech', text: 'The damage it deals heals its owner.' },
  splash: { name: 'Splash', text: 'Its strike also deals 1 damage to the units beside its target.' },
  echo: { name: 'Echo', text: 'Draw a card when it is played.' },
  rally: { name: 'Rally', text: 'Your other units gain 1 attack this turn.' },
};

const unit = (id, name, aspect, cost, attack, health, keywords = []) => ({
  id, name, aspect, cost, kind: 'unit', attack, health, keywords,
  text: keywords.map((key) => KEYWORDS[key].text).join(' '),
});

const spell = (id, name, aspect, cost, target, effect, text) => ({
  id, name, aspect, cost, kind: 'spell', target, effect, text,
  attack: 0, health: 0, keywords: [],
});

export const CARD_LIST = [
  // Ember: red diamonds, the aspect that hits first and hits wide.
  unit('cinder-imp', 'Cinder Imp', 'ember', 1, 2, 1, ['swift']),
  unit('ash-lancer', 'Ash Lancer', 'ember', 2, 3, 2),
  unit('pyre-brute', 'Pyre Brute', 'ember', 3, 4, 4),
  unit('ember-drake', 'Ember Drake', 'ember', 4, 4, 3, ['splash']),
  spell('scorch', 'Scorch', 'ember', 2, 'enemyLane', { type: 'strike', amount: 3, heartIfEmpty: true },
    'Deal 3 damage to an enemy unit, or to the enemy heart if that lane is empty.'),
  spell('wildfire', 'Wildfire', 'ember', 4, 'none', { type: 'sweep', amount: 2 },
    'Deal 2 damage to every enemy unit.'),

  // Tide: blue circles, the aspect that heals and draws.
  unit('tide-caller', 'Tide Caller', 'tide', 1, 1, 3, ['leech']),
  unit('brine-warden', 'Brine Warden', 'tide', 2, 2, 3),
  unit('undertow-adept', 'Undertow', 'tide', 3, 2, 4, ['echo']),
  unit('leviathan', 'Leviathan', 'tide', 5, 5, 6, ['leech']),
  spell('mend', 'Mend', 'tide', 2, 'none', { type: 'heal', amount: 5 }, 'Restore 5 heart.'),
  spell('riptide', 'Riptide', 'tide', 3, 'enemyLane', { type: 'drain', amount: 2, heal: 2 },
    'Deal 2 damage to an enemy unit and restore 2 heart.'),

  // Root: green triangles, the aspect that guards and shields.
  unit('thorn-sentry', 'Thorn Sentry', 'root', 1, 1, 3, ['guard']),
  unit('moss-warden', 'Moss Warden', 'root', 2, 2, 3, ['ward']),
  unit('root-warden', 'Root Warden', 'root', 3, 3, 5, ['guard']),
  unit('elder-oak', 'Elder Oak', 'root', 5, 4, 8, ['guard', 'ward']),
  spell('overgrow', 'Overgrow', 'root', 2, 'friendlyUnit', { type: 'grow', attack: 1, health: 3 },
    'Give a friendly unit 1 more attack and 3 more health.'),
  spell('thornwall', 'Thornwall', 'root', 3, 'friendlyUnit', { type: 'fortify', attack: 2 },
    'Give a friendly unit 2 more attack and a ward.'),

  // Gale: gold stars, the aspect that arrives ready and rallies the rest.
  unit('gale-scout', 'Gale Scout', 'gale', 1, 1, 2, ['swift', 'echo']),
  unit('zephyr-blade', 'Zephyr Blade', 'gale', 2, 3, 1, ['swift']),
  unit('storm-herald', 'Storm Herald', 'gale', 3, 2, 3, ['rally']),
  unit('tempest', 'Tempest', 'gale', 4, 4, 3, ['swift', 'splash']),
  spell('tailwind', 'Tailwind', 'gale', 1, 'none', { type: 'draw', count: 2 }, 'Draw 2 cards.'),
  spell('forked-lightning', 'Forked Bolt', 'gale', 3, 'enemyLane', { type: 'strike', amount: 3, heartIfEmpty: false, draw: 1 },
    'Deal 3 damage to an enemy unit, then draw a card.'),
];

export const CARDS = Object.fromEntries(CARD_LIST.map((card) => [card.id, card]));

export const cardOf = (cardId) => CARDS[cardId];

/** Both duelists draw from the same list: one of every card, in a seeded order. */
export function deckList() {
  return CARD_LIST.map((card) => card.id);
}
