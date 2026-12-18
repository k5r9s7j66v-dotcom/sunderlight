// Every number that shapes a duel of Sunderlight, in one place.
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 800;

export const PLAYER = 'player';
export const ENEMY = 'enemy';
export const SIDES = [PLAYER, ENEMY];
export const otherSide = (side) => (side === PLAYER ? ENEMY : PLAYER);

/** The table has three lanes; a unit strikes whatever stands in the lane opposite it. */
export const LANE_COUNT = 3;
export const LANE_NAMES = ['West', 'Centre', 'East'];

/** Both duelists start on 20 heart and an empty table. */
export const START_HEART = 20;
export const START_HAND = 4;
export const HAND_LIMIT = 7;
export const DECK_SIZE = 24;

/** Ember is the turn's spending power: it grows by one each turn and refills. */
export const EMBER_START = 1;
export const EMBER_CAP = 8;

/** How much a play or an attack is worth to the strategy, for the enemy and the autopilot. */
export const SCORE = {
  heartDamage: 1.15,
  unitKill: 2.4,
  unitDamage: 0.55,
  unitBody: 0.75,
  keyword: 0.9,
  resonance: 0.5,
  blockThreat: 1.1,
  heal: 0.7,
  cardDrawn: 0.6,
};

/** How long the table lets a move be seen before the next one, in milliseconds. */
export const PACE = {
  enemyThink: 620,
  enemyPlay: 520,
  enemyAttack: 460,
  turnBanner: 900,
  death: 420,
};
