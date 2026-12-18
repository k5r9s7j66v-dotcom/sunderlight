// How a duelist judges a move. The enemy and the autopilot both think with these numbers, so the
// enemy plays the game the player is playing, only from the other side of the table.
import { LANE_COUNT, SCORE, START_HEART, otherSide } from './config.js';
import { cardOf } from './cards.js';
import { attackOf, playOptions } from './rules.js';

/** What playing `option` (a card into a lane) is worth to `sideId`. */
export function scorePlay(match, sideId, option) {
  const side = match.sides[sideId];
  const foe = match.sides[otherSide(sideId)];
  const definition = cardOf(option.cardId);
  const lane = option.lane;
  let score = 0;

  if (definition.kind === 'unit') {
    score += definition.attack * SCORE.unitBody + definition.health * SCORE.unitBody * 0.8;
    score += definition.keywords.length * SCORE.keyword;
    const threat = foe.lanes[lane];
    if (threat) score += Math.min(attackOf(threat), definition.health) * SCORE.blockThreat * 0.5;
    else score += definition.health * 0.12;
  } else {
    score += scoreSpell(match, sideId, definition, lane);
  }

  // Cards of one aspect make the units of that aspect strike harder this turn.
  let resonant = 0;
  for (const unit of side.lanes) if (unit && unit.aspect === definition.aspect) resonant += 1;
  score += resonant * SCORE.resonance;

  // A cheaper card leaves ember for another play.
  score -= definition.cost * 0.05;
  return score;
}

function scoreSpell(match, sideId, definition, lane) {
  const side = match.sides[sideId];
  const foe = match.sides[otherSide(sideId)];
  const effect = definition.effect;

  if (effect.type === 'strike' || effect.type === 'drain') {
    const target = foe.lanes[lane];
    let score = 0;
    if (target) score += hurtWorth(effect.amount, target);
    else if (effect.heartIfEmpty) score += effect.amount * SCORE.heartDamage;
    if (effect.heal) score += Math.min(effect.heal, START_HEART - side.heart) * SCORE.heal;
    if (effect.draw) score += effect.draw * SCORE.cardDrawn;
    return score;
  }
  if (effect.type === 'sweep') {
    let score = 0;
    for (const unit of foe.lanes) if (unit) score += hurtWorth(effect.amount, unit);
    return score;
  }
  if (effect.type === 'heal') return Math.min(effect.amount, START_HEART - side.heart) * SCORE.heal;
  if (effect.type === 'draw') return effect.count * SCORE.cardDrawn;

  const unit = side.lanes[lane];
  if (!unit) return 0;
  const ready = unit.asleep ? 0.5 : 1;
  return (effect.attack * 0.9 + (effect.health ?? 0) * 0.45) * ready + (effect.type === 'fortify' ? SCORE.keyword : 0);
}

function hurtWorth(amount, target) {
  const dealt = Math.min(amount, target.health);
  let score = dealt * SCORE.unitDamage;
  if (amount >= target.health) score += SCORE.unitKill;
  if (target.keywords.includes('guard')) score += 0.8;
  return score;
}

/** What striking `lane` is worth to `sideId`: a kill, a wound, or the enemy heart. */
export function scoreAttack(match, sideId, lane) {
  const side = match.sides[sideId];
  const foe = match.sides[otherSide(sideId)];
  const unit = side.lanes[lane];
  if (!unit) return 0;
  const amount = attackOf(unit);
  const target = foe.lanes[lane];
  let score = 0;
  if (target) score += hurtWorth(amount, target);
  else {
    score += amount * SCORE.heartDamage;
    if (amount >= foe.heart) score += 100;
  }
  if (unit.keywords.includes('leech')) score += Math.min(amount, START_HEART - side.heart) * SCORE.heal * 0.6;
  return score;
}

/** The best legal play for `sideId`, or null when nothing is worth playing. */
export function chooseBestPlay(match, sideId) {
  let best = null;
  let bestScore = 0.4;
  for (const option of playOptions(match, sideId)) {
    const score = scorePlay(match, sideId, option);
    if (score > bestScore) {
      best = option;
      bestScore = score;
    }
  }
  return best;
}

/** The lanes `sideId` should strike, best first. */
export function attackOrder(match, sideId, lanes) {
  return lanes.slice().sort((left, right) => scoreAttack(match, sideId, right) - scoreAttack(match, sideId, left));
}

/** The lane a duelist with no plan should put a unit in: the middle first, then outward. */
export function freeLaneOrder(side) {
  const order = [];
  for (const lane of [1, 0, 2]) if (!side.lanes[lane]) order.push(lane);
  for (let lane = 0; lane < LANE_COUNT; lane += 1) if (!side.lanes[lane] && !order.includes(lane)) order.push(lane);
  return order;
}

/** A hurried duelist's play: the cheapest card that fits, dropped in the first lane that will take it. */
export function chooseNaivePlay(match, sideId) {
  const side = match.sides[sideId];
  const options = playOptions(match, sideId);
  if (options.length === 0) return null;
  options.sort((left, right) => cardOf(left.cardId).cost - cardOf(right.cardId).cost);
  return options[0];
}
