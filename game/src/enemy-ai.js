// The enemy duelist. It declares its next turn before the player moves, so its choices can be
// read on the table and answered: the plan says which cards it will put down and where, and
// which of its units will strike. The turn itself then carries the plan out.
import { EMBER_CAP, ENEMY, LANE_COUNT } from './config.js';
import { attackOptions, canPlay, cloneMatch, playCard, playOptions } from './rules.js';
import { attackOrder, chooseBestPlay, chooseNaivePlay, scorePlay } from './strategy.js';

/** Work out the enemy's next turn from the hand it holds now, without touching the real duel. */
export function declareEnemyPlan(match) {
  const skill = match.difficulty === 'novice' ? 'novice' : 'adept';
  const sim = cloneMatch(match);
  sim.active = ENEMY;
  const enemy = sim.sides[ENEMY];
  enemy.emberMax = Math.min(EMBER_CAP, enemy.emberMax + 1);
  enemy.ember = enemy.emberMax;

  const plays = [];
  for (let guard = 0; guard < 6; guard += 1) {
    const option = skill === 'novice' ? chooseNaivePlay(sim, ENEMY) : chooseBestPlay(sim, ENEMY);
    if (!option) break;
    playCard(sim, ENEMY, option.handIndex, option.lane);
    plays.push({ cardId: option.cardId, lane: option.lane, done: false });
  }

  const strikes = [];
  for (let lane = 0; lane < LANE_COUNT; lane += 1) if (enemy.lanes[lane]) strikes.push(lane);

  return {
    skill,
    plays,
    strikes,
    knownUids: match.sides[ENEMY].hand.map((card) => card.uid),
  };
}

/**
 * The next card the enemy plays this turn, as { handIndex, lane }, or null when it is done
 * playing. The declared plays come first; a card it drew this turn, which nobody could have
 * seen coming, is played only if the declared plays left ember for it.
 */
export function nextEnemyPlay(match, plan) {
  const enemy = match.sides[ENEMY];
  for (const declared of plan.plays) {
    if (declared.done) continue;
    declared.done = true;
    const handIndex = enemy.hand.findIndex((card) => card.cardId === declared.cardId);
    if (handIndex === -1) continue;
    if (canPlay(match, ENEMY, handIndex, declared.lane).ok) return { handIndex, lane: declared.lane };
    const elsewhere = playOptions(match, ENEMY).find((option) => option.handIndex === handIndex);
    if (elsewhere) return { handIndex, lane: elsewhere.lane };
  }
  if (plan.skill === 'novice') return null;

  let best = null;
  let bestScore = 0.4;
  for (const option of playOptions(match, ENEMY)) {
    const card = enemy.hand[option.handIndex];
    if (plan.knownUids.includes(card.uid)) continue;
    const score = scorePlay(match, ENEMY, option);
    if (score > bestScore) {
      best = option;
      bestScore = score;
    }
  }
  return best ? { handIndex: best.handIndex, lane: best.lane } : null;
}

/** The next lane the enemy strikes, or null when nothing of its is left to strike with. */
export function nextEnemyStrike(match, plan) {
  const lanes = attackOptions(match, ENEMY);
  if (lanes.length === 0) return null;
  if (plan.skill === 'novice') return lanes[0];
  return attackOrder(match, ENEMY, lanes)[0];
}
