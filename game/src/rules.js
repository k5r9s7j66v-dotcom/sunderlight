// The rules of a duel, as plain data and plain functions: no screen, no timing, no sound. Every
// move takes the match and returns the list of things that happened, and the table draws those.
import {
  EMBER_CAP, EMBER_START, ENEMY, HAND_LIMIT, LANE_COUNT, PLAYER, SIDES, START_HAND, START_HEART, otherSide,
} from './config.js';
import { cardOf, deckList } from './cards.js';
import { createRandom } from './random.js';

const NO_LANE = -1;

export function createMatch({ seed = 1, difficulty = 'adept' } = {}) {
  const random = createRandom(seed);
  const match = {
    seed,
    difficulty,
    random,
    turn: 0,
    active: PLAYER,
    winner: null,
    lastUid: 0,
    sides: {},
    plan: null,
    stats: {
      turns: 0,
      cardsPlayed: { [PLAYER]: 0, [ENEMY]: 0 },
      damage: { [PLAYER]: 0, [ENEMY]: 0 },
      unitsLost: { [PLAYER]: 0, [ENEMY]: 0 },
    },
  };
  for (const sideId of SIDES) match.sides[sideId] = createSide(match, sideId);
  return match;
}

function createSide(match, sideId) {
  const deck = match.random.shuffle(deckList().map((cardId) => makeCard(match, cardId)));
  return {
    id: sideId,
    heart: START_HEART,
    ember: 0,
    emberMax: EMBER_START - 1,
    deck,
    hand: [],
    discard: [],
    lanes: new Array(LANE_COUNT).fill(null),
  };
}

function makeCard(match, cardId) {
  match.lastUid += 1;
  return { uid: match.lastUid, cardId };
}

/** The opening hand of each duelist, as the events the table should draw first. */
export function dealOpeningHands(match) {
  const events = [];
  for (let count = 0; count < START_HAND; count += 1) {
    for (const sideId of SIDES) drawCard(match, sideId, events);
  }
  // The enemy moves second, so it opens with one card more.
  drawCard(match, ENEMY, events);
  return events;
}

/** A unit's attack as it stands right now, with this turn's resonance and rally on top. */
export function attackOf(unit) {
  return unit ? unit.attack + unit.tempAttack : 0;
}

export function beginTurn(match, sideId) {
  const events = [];
  if (match.winner) return events;
  const side = match.sides[sideId];
  match.active = sideId;
  match.turn += 1;
  side.emberMax = Math.min(EMBER_CAP, side.emberMax + 1);
  side.ember = side.emberMax;
  for (const unit of side.lanes) {
    if (!unit) continue;
    unit.asleep = false;
    unit.attacked = false;
    unit.tempAttack = 0;
  }
  events.push({ type: 'turn', side: sideId, turn: match.turn, emberMax: side.emberMax, ember: side.ember });
  drawCard(match, sideId, events);
  return events;
}

function drawCard(match, sideId, events) {
  const side = match.sides[sideId];
  if (side.deck.length === 0) {
    if (side.discard.length === 0) return;
    side.deck = match.random.shuffle(side.discard.splice(0));
    events.push({ type: 'reshuffle', side: sideId, count: side.deck.length });
  }
  const card = side.deck.pop();
  if (side.hand.length >= HAND_LIMIT) {
    side.discard.push(card);
    events.push({ type: 'burn', side: sideId, uid: card.uid, cardId: card.cardId });
    return;
  }
  side.hand.push(card);
  events.push({ type: 'draw', side: sideId, uid: card.uid, cardId: card.cardId });
}

/** Every legal (card, lane) pair a duelist could play right now. */
export function playOptions(match, sideId) {
  const options = [];
  if (match.winner || match.active !== sideId) return options;
  const side = match.sides[sideId];
  side.hand.forEach((card, handIndex) => {
    const definition = cardOf(card.cardId);
    if (definition.cost > side.ember) return;
    for (const lane of targetLanes(match, sideId, definition)) options.push({ handIndex, lane, cardId: card.cardId });
  });
  return options;
}

function targetLanes(match, sideId, definition) {
  const side = match.sides[sideId];
  const foe = match.sides[otherSide(sideId)];
  if (definition.kind === 'unit') {
    const lanes = [];
    for (let lane = 0; lane < LANE_COUNT; lane += 1) if (!side.lanes[lane]) lanes.push(lane);
    return lanes;
  }
  if (definition.target === 'none') return [NO_LANE];
  if (definition.target === 'friendlyUnit') {
    const lanes = [];
    for (let lane = 0; lane < LANE_COUNT; lane += 1) if (side.lanes[lane]) lanes.push(lane);
    return lanes;
  }
  const lanes = [];
  for (let lane = 0; lane < LANE_COUNT; lane += 1) {
    if (foe.lanes[lane] || definition.effect.heartIfEmpty) lanes.push(lane);
  }
  return lanes;
}

export function canPlay(match, sideId, handIndex, lane) {
  if (match.winner) return { ok: false, reason: 'The duel is over.' };
  if (match.active !== sideId) return { ok: false, reason: 'It is not this duelist\'s turn.' };
  const side = match.sides[sideId];
  const card = side.hand[handIndex];
  if (!card) return { ok: false, reason: 'No such card in hand.' };
  const definition = cardOf(card.cardId);
  if (definition.cost > side.ember) return { ok: false, reason: 'Not enough ember.' };
  if (!targetLanes(match, sideId, definition).includes(lane)) return { ok: false, reason: 'That lane cannot take this card.' };
  return { ok: true, reason: '' };
}

export function playCard(match, sideId, handIndex, lane) {
  const check = canPlay(match, sideId, handIndex, lane);
  if (!check.ok) return [{ type: 'refused', side: sideId, reason: check.reason }];
  const events = [];
  const side = match.sides[sideId];
  const foe = match.sides[otherSide(sideId)];
  const card = side.hand.splice(handIndex, 1)[0];
  const definition = cardOf(card.cardId);
  side.ember -= definition.cost;
  match.stats.cardsPlayed[sideId] += 1;
  events.push({ type: 'play', side: sideId, uid: card.uid, cardId: card.cardId, kind: definition.kind, lane, cost: definition.cost, ember: side.ember });

  if (definition.kind === 'unit') {
    const unit = {
      uid: card.uid,
      cardId: card.cardId,
      aspect: definition.aspect,
      attack: definition.attack,
      health: definition.health,
      maxHealth: definition.health,
      tempAttack: 0,
      ward: definition.keywords.includes('ward'),
      keywords: definition.keywords,
      asleep: !definition.keywords.includes('swift'),
      attacked: false,
    };
    side.lanes[lane] = unit;
    events.push({ type: 'arrive', side: sideId, lane, uid: unit.uid, cardId: unit.cardId });
    if (definition.keywords.includes('echo')) drawCard(match, sideId, events);
    if (definition.keywords.includes('rally')) {
      side.lanes.forEach((other, index) => {
        if (!other || index === lane) return;
        other.tempAttack += 1;
        events.push({ type: 'buff', side: sideId, lane: index, uid: other.uid, attack: 1, health: 0, why: 'rally' });
      });
    }
  } else {
    resolveSpell(match, sideId, side, foe, card, definition, lane, events);
    side.discard.push(card);
  }

  // Resonance: the units already standing that share the card's aspect strike harder this turn.
  side.lanes.forEach((unit, index) => {
    if (!unit || unit.aspect !== definition.aspect) return;
    if (definition.kind === 'unit' && unit.uid === card.uid) return;
    unit.tempAttack += 1;
    events.push({ type: 'buff', side: sideId, lane: index, uid: unit.uid, attack: 1, health: 0, why: 'resonance' });
  });

  settleDeaths(match, events);
  return events;
}

function resolveSpell(match, sideId, side, foe, card, definition, lane, events) {
  const effect = definition.effect;
  if (effect.type === 'strike') {
    const target = foe.lanes[lane];
    if (target) damageUnit(match, otherSide(sideId), lane, effect.amount, events);
    else if (effect.heartIfEmpty) damageHeart(match, otherSide(sideId), effect.amount, events);
    if (effect.draw) drawCard(match, sideId, events);
    return;
  }
  if (effect.type === 'drain') {
    damageUnit(match, otherSide(sideId), lane, effect.amount, events);
    healHeart(match, sideId, effect.heal, events);
    return;
  }
  if (effect.type === 'sweep') {
    for (let index = 0; index < LANE_COUNT; index += 1) damageUnit(match, otherSide(sideId), index, effect.amount, events);
    return;
  }
  if (effect.type === 'heal') {
    healHeart(match, sideId, effect.amount, events);
    return;
  }
  if (effect.type === 'draw') {
    for (let count = 0; count < effect.count; count += 1) drawCard(match, sideId, events);
    return;
  }
  const unit = side.lanes[lane];
  if (!unit) return;
  if (effect.type === 'grow') {
    unit.attack += effect.attack;
    unit.health += effect.health;
    unit.maxHealth += effect.health;
    events.push({ type: 'buff', side: sideId, lane, uid: unit.uid, attack: effect.attack, health: effect.health, why: definition.id });
  }
  if (effect.type === 'fortify') {
    unit.attack += effect.attack;
    unit.ward = true;
    events.push({ type: 'buff', side: sideId, lane, uid: unit.uid, attack: effect.attack, health: 0, why: definition.id, ward: true });
  }
}

/** The lanes a duelist's units may strike right now; a guard on the far side must be struck first. */
export function attackOptions(match, sideId) {
  const lanes = [];
  if (match.winner || match.active !== sideId) return lanes;
  const side = match.sides[sideId];
  const foe = match.sides[otherSide(sideId)];
  const guards = [];
  for (let lane = 0; lane < LANE_COUNT; lane += 1) {
    const unit = foe.lanes[lane];
    if (unit && unit.keywords.includes('guard')) guards.push(lane);
  }
  for (let lane = 0; lane < LANE_COUNT; lane += 1) {
    const unit = side.lanes[lane];
    if (!unit || unit.asleep || unit.attacked) continue;
    if (guards.length > 0 && !guards.includes(lane)) continue;
    lanes.push(lane);
  }
  return lanes;
}

export function canAttack(match, sideId, lane) {
  if (match.winner) return { ok: false, reason: 'The duel is over.' };
  if (match.active !== sideId) return { ok: false, reason: 'It is not this duelist\'s turn.' };
  const unit = match.sides[sideId].lanes[lane];
  if (!unit) return { ok: false, reason: 'No unit stands there.' };
  if (unit.asleep) return { ok: false, reason: 'It arrived this turn and is not ready.' };
  if (unit.attacked) return { ok: false, reason: 'It has already struck this turn.' };
  if (!attackOptions(match, sideId).includes(lane)) return { ok: false, reason: 'A guard must be struck first.' };
  return { ok: true, reason: '' };
}

export function strikeLane(match, sideId, lane) {
  const check = canAttack(match, sideId, lane);
  if (!check.ok) return [{ type: 'refused', side: sideId, reason: check.reason }];
  const events = [];
  const side = match.sides[sideId];
  const foeId = otherSide(sideId);
  const foe = match.sides[foeId];
  const unit = side.lanes[lane];
  const amount = attackOf(unit);
  unit.attacked = true;
  events.push({ type: 'strike', side: sideId, lane, uid: unit.uid, amount, splash: unit.keywords.includes('splash') });

  const target = foe.lanes[lane];
  let dealt = 0;
  if (target) {
    dealt += damageUnit(match, foeId, lane, amount, events);
    if (unit.keywords.includes('splash')) {
      for (const beside of [lane - 1, lane + 1]) {
        if (beside >= 0 && beside < LANE_COUNT && foe.lanes[beside]) damageUnit(match, foeId, beside, 1, events);
      }
    }
  } else {
    dealt += damageHeart(match, foeId, amount, events);
  }
  if (unit.keywords.includes('leech') && dealt > 0) healHeart(match, sideId, dealt, events);
  settleDeaths(match, events);
  return events;
}

function damageUnit(match, sideId, lane, amount, events) {
  const side = match.sides[sideId];
  const unit = side.lanes[lane];
  if (!unit || amount <= 0) return 0;
  if (unit.ward) {
    unit.ward = false;
    events.push({ type: 'wardBreak', side: sideId, lane, uid: unit.uid });
    return 0;
  }
  unit.health -= amount;
  match.stats.damage[otherSide(sideId)] += amount;
  events.push({ type: 'damage', target: 'unit', side: sideId, lane, uid: unit.uid, amount, health: unit.health });
  return amount;
}

function damageHeart(match, sideId, amount, events) {
  const side = match.sides[sideId];
  if (amount <= 0 || match.winner) return 0;
  side.heart = Math.max(0, side.heart - amount);
  match.stats.damage[otherSide(sideId)] += amount;
  events.push({ type: 'damage', target: 'heart', side: sideId, amount, heart: side.heart });
  if (side.heart === 0) {
    match.winner = otherSide(sideId);
    events.push({ type: 'win', side: match.winner });
  }
  return amount;
}

function healHeart(match, sideId, amount, events) {
  const side = match.sides[sideId];
  const healed = Math.min(amount, START_HEART - side.heart);
  if (healed <= 0) return;
  side.heart += healed;
  events.push({ type: 'heal', side: sideId, amount: healed, heart: side.heart });
}

function settleDeaths(match, events) {
  for (const sideId of SIDES) {
    const side = match.sides[sideId];
    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
      const unit = side.lanes[lane];
      if (!unit || unit.health > 0) continue;
      side.lanes[lane] = null;
      side.discard.push({ uid: unit.uid, cardId: unit.cardId });
      match.stats.unitsLost[sideId] += 1;
      events.push({ type: 'death', side: sideId, lane, uid: unit.uid, cardId: unit.cardId });
    }
  }
}

/** A duelist's turn ends: this turn's bonuses fall away and the table passes to the other side. */
export function endTurn(match, sideId) {
  const events = [];
  if (match.winner || match.active !== sideId) return events;
  const side = match.sides[sideId];
  for (const unit of side.lanes) if (unit) unit.tempAttack = 0;
  if (sideId === PLAYER) match.stats.turns += 1;
  events.push({ type: 'endTurn', side: sideId });
  return events;
}

export const NO_TARGET = NO_LANE;

/** A copy of the match to think in, so a plan never touches the duel it was made for. */
export function cloneMatch(match) {
  const copy = {
    ...match,
    random: createRandom((match.seed * 7919 + match.turn * 104729 + match.lastUid) >>> 0),
    sides: {},
    stats: {
      turns: match.stats.turns,
      cardsPlayed: { ...match.stats.cardsPlayed },
      damage: { ...match.stats.damage },
      unitsLost: { ...match.stats.unitsLost },
    },
  };
  for (const sideId of SIDES) {
    const side = match.sides[sideId];
    copy.sides[sideId] = {
      ...side,
      deck: side.deck.slice(),
      hand: side.hand.slice(),
      discard: side.discard.slice(),
      lanes: side.lanes.map((unit) => (unit ? { ...unit, keywords: unit.keywords.slice() } : null)),
    };
  }
  return copy;
}
