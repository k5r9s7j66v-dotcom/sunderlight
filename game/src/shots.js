// The scenes behind ?shot=title|table|win|loss. Each one plays the real rules forward with the
// autopilot taking the player's side, so every frame is a frame of a duel that was actually
// played; the same scene always comes out the same.
import { ENEMY, PLAYER } from './config.js';
import { autopilotTurn } from './autopilot.js';
import { declareEnemyPlan, nextEnemyPlay, nextEnemyStrike } from './enemy-ai.js';
import { beginTurn, createMatch, dealOpeningHands, endTurn, playCard, playOptions, attackOptions, strikeLane } from './rules.js';

function playEnemyTurn(match, events) {
  events.push(...beginTurn(match, ENEMY));
  for (let guard = 0; guard < 8; guard += 1) {
    const play = nextEnemyPlay(match, match.plan);
    if (!play) break;
    events.push(...playCard(match, ENEMY, play.handIndex, play.lane));
    if (match.winner) return;
  }
  for (let guard = 0; guard < 6; guard += 1) {
    const lane = nextEnemyStrike(match, match.plan);
    if (lane === null) break;
    events.push(...strikeLane(match, ENEMY, lane));
    if (match.winner) return;
  }
  events.push(...endTurn(match, ENEMY));
}

/**
 * Play one duel with `seed`. `rounds` of it are played out, or all of it when `rounds` is 0;
 * a table scene stops at the start of the player's turn, with the enemy's plan on the table.
 */
function playDuel(seed, { skill, rounds, stopAtPlayerTurn }) {
  const match = createMatch({ seed, difficulty: 'adept' });
  const events = dealOpeningHands(match);
  const limit = rounds > 0 ? rounds : 40;
  for (let round = 1; round <= limit && !match.winner; round += 1) {
    match.plan = declareEnemyPlan(match);
    events.push(...beginTurn(match, PLAYER));
    if (stopAtPlayerTurn && round === limit) break;
    autopilotTurn(match, events, skill);
    if (match.winner) break;
    playEnemyTurn(match, events);
  }
  return { match, events };
}

/** How well a stopped duel shows the game: both rows standing, cards in hand, a plan to read. */
function tableScore(match) {
  if (match.winner) return -1;
  const mine = match.sides[PLAYER];
  const theirs = match.sides[ENEMY];
  const myUnits = mine.lanes.filter(Boolean).length;
  const theirUnits = theirs.lanes.filter(Boolean).length;
  let score = myUnits * 2 + theirUnits * 2;
  if (myUnits >= 2 && theirUnits >= 2) score += 4;
  if (mine.hand.length >= 4) score += 2;
  if (mine.ember >= 2) score += 1;
  if (theirs.heart < 20) score += 1;
  if (mine.heart < 20) score += 1;
  if (playOptions(match, PLAYER).length > 0) score += 2;
  if (attackOptions(match, PLAYER).length > 0) score += 2;
  if (match.plan && match.plan.plays.length > 0) score += 2;
  if (match.plan && match.plan.strikes.length > 0) score += 2;
  return score;
}

/** Stage the named scene and return what the table should show. */
export function stageScene(name) {
  if (name === 'title') {
    const { match } = playDuel(11, { skill: 'adept', rounds: 4, stopAtPlayerTurn: true });
    return { screen: 'title', match, won: false };
  }
  if (name === 'table') {
    let best = null;
    let bestScore = -1;
    for (let seed = 1; seed <= 40; seed += 1) {
      for (let rounds = 4; rounds <= 8; rounds += 1) {
        const { match } = playDuel(seed, { skill: 'adept', rounds, stopAtPlayerTurn: true });
        const score = tableScore(match);
        if (score > bestScore) {
          best = match;
          bestScore = score;
        }
      }
    }
    return { screen: 'table', match: best, won: false };
  }
  const wantPlayer = name === 'win';
  for (let seed = 1; seed <= 60; seed += 1) {
    const { match } = playDuel(seed, { skill: wantPlayer ? 'adept' : 'novice', rounds: 0, stopAtPlayerTurn: false });
    if (match.winner && (match.winner === PLAYER) === wantPlayer) {
      return { screen: 'end', match, won: wantPlayer, seed };
    }
  }
  const { match } = playDuel(1, { skill: 'adept', rounds: 0, stopAtPlayerTurn: false });
  return { screen: 'end', match, won: match.winner === PLAYER, seed: 1 };
}
