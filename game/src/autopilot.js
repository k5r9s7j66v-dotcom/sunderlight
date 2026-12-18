// A duelist that plays the player's side without a screen, used to stage the screenshot scenes
// and to run the table's own watch mode: it makes the same moves a person would, through the
// same rules, so every frame it produces is a frame of a real duel.
import { PLAYER } from './config.js';
import { attackOptions, endTurn, playCard, strikeLane } from './rules.js';
import { attackOrder, chooseBestPlay, chooseNaivePlay } from './strategy.js';

/** Play the player's whole turn at once, appending everything that happened to `events`. */
export function autopilotTurn(match, events, skill = 'adept') {
  for (let guard = 0; guard < 8; guard += 1) {
    const option = skill === 'novice' ? chooseNaivePlay(match, PLAYER) : chooseBestPlay(match, PLAYER);
    if (!option) break;
    events.push(...playCard(match, PLAYER, option.handIndex, option.lane));
  }
  for (let guard = 0; guard < 6; guard += 1) {
    const lanes = attackOptions(match, PLAYER);
    if (lanes.length === 0) break;
    const lane = skill === 'novice' ? lanes[0] : attackOrder(match, PLAYER, lanes)[0];
    events.push(...strikeLane(match, PLAYER, lane));
    if (match.winner) return events;
  }
  events.push(...endTurn(match, PLAYER));
  return events;
}
