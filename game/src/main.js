// Sunderlight's conductor: it holds the match, turns clicks and keys into moves, plays the
// enemy's turn back step by step, and tells the table, the sparks and the sound what happened.
import { ENEMY, LANE_NAMES, PACE, PLAYER } from './config.js';
import { ASPECTS } from './aspects.js';
import { cardOf } from './cards.js';
import { createSound } from './audio.js';
import { createSparks } from './effects.js';
import { bindKeys, fitStage } from './input.js';
import { clearOverlays, showEnd, showHowTo, showTitle } from './screens.js';
import { stageScene } from './shots.js';
import { createTableView } from './table-view.js';
import {
  attackOptions, beginTurn, canAttack, canPlay, createMatch, dealOpeningHands, endTurn, playCard, playOptions, strikeLane,
} from './rules.js';
import { declareEnemyPlan, nextEnemyPlay, nextEnemyStrike } from './enemy-ai.js';

const stage = document.getElementById('stage');
const overlays = document.getElementById('overlays');
const statusLine = document.getElementById('status');
const sound = createSound();
const sparks = createSparks(document.getElementById('sparks'));
const view = createTableView(document.getElementById('table'), {
  onCardClick, onLaneClick, onEndTurn, onHover,
});

const NAMES = { [PLAYER]: 'You', [ENEMY]: 'The Ebb' };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let match = null;
let difficulty = 'adept';
let selected = null;
let inspect = null;
let busy = true;
let howToOpen = false;
let finishing = false;
let seedCount = 0;
let overlayKind = null;
let lastEnd = null;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

fitStage(stage);
window.addEventListener('resize', () => fitStage(stage));
bindKeys({
  onLaneKey: (lane) => onLaneClick(lane),
  onStrikeKey: (lane) => tryStrike(lane),
  onHandKey: (index) => pickFromHand(index),
  onConfirm: () => (selected !== null ? tryPlay(-1) : onEndTurn()),
  onCancel: () => { if (howToOpen) closeHowTo(); else { selected = null; sync(); } },
  onHowTo: () => (howToOpen ? closeHowTo() : openHowTo()),
  onMute: () => sound.toggleMute(),
});

// ---- what the table shows ----

function buildUi() {
  const hand = match.sides[PLAYER].hand;
  const mine = !busy && match.active === PLAYER && !match.winner;
  const options = mine ? playOptions(match, PLAYER) : [];
  const playable = [...new Set(options.map((option) => hand[option.handIndex].uid))];
  const strikable = mine ? attackOptions(match, PLAYER) : [];
  let targetLanes = [];
  if (selected !== null) {
    const index = hand.findIndex((card) => card.uid === selected);
    if (index >= 0) {
      const definition = cardOf(hand[index].cardId);
      targetLanes = definition.kind === 'spell' && definition.target === 'none'
        ? [0, 1, 2]
        : options.filter((option) => option.handIndex === index).map((option) => option.lane);
    }
  }
  let hint = 'End the turn when you are done.';
  if (match.winner) hint = '';
  else if (busy) hint = 'The Ebb is making its move.';
  else if (selected !== null) hint = 'Choose a lane: click it, or press Q, W or E.';
  else if (playable.length > 0) hint = 'Pick a card, then a lane.';
  else if (strikable.length > 0) hint = 'A glowing unit can strike: click it.';
  return {
    selected,
    playable,
    strikable,
    targetLanes,
    hint,
    canEndTurn: mine,
    inspect,
    showIntents: match.active === PLAYER && !match.winner,
  };
}

function sync() {
  if (match) view.sync(match, buildUi());
}

// ---- what happened, drawn and heard ----

function present(events) {
  for (const event of events) handleEvent(event);
  sync();
  if (match.winner && !finishing) finish();
}

function handleEvent(event) {
  const definition = event.cardId ? cardOf(event.cardId) : null;
  switch (event.type) {
    case 'draw':
      sound.play('draw');
      break;
    case 'burn':
      view.log(`${NAMES[event.side]}'s hand is full: ${definition.name} is spent.`);
      break;
    case 'reshuffle':
      view.log('The spent cards are shuffled back in.');
      break;
    case 'turn': {
      sound.play('turn');
      const round = Math.max(1, Math.ceil(event.turn / 2));
      view.showBanner(event.side === PLAYER ? 'Your turn' : 'The Ebb moves', event.side === ENEMY ? 'enemy' : '');
      view.log(event.side === PLAYER ? `Round ${round}: you draw, with ${event.emberMax} ember.` : `The Ebb draws, with ${event.emberMax} ember.`);
      statusLine.textContent = event.side === PLAYER ? 'Your turn.' : 'The enemy moves.';
      break;
    }
    case 'play': {
      sound.play('play');
      const where = event.lane >= 0 ? ` into ${LANE_NAMES[event.lane]}` : '';
      view.log(`${NAMES[event.side]} plays ${definition.name}${where}.`);
      break;
    }
    case 'arrive': {
      const centre = view.slotCentre(event.side, event.lane);
      sparks.burst(centre.x, centre.y, ASPECTS[definition.aspect].color, 14);
      break;
    }
    case 'buff': {
      const element = view.cardElement(event.uid);
      const centre = view.cardCentre(event.uid);
      if (element) {
        element.classList.add('pulse');
        setTimeout(() => element.classList.remove('pulse'), 520);
      }
      const label = event.why === 'resonance' ? 'resonance +1' : `+${event.attack}`;
      view.floatText(centre.x, centre.y - 34, label, 'buff');
      sound.play('buff');
      break;
    }
    case 'strike': {
      const element = view.cardElement(event.uid);
      if (element) {
        element.style.translate = event.side === PLAYER ? '0 -54px' : '0 54px';
        setTimeout(() => { element.style.translate = ''; }, 200);
      }
      sound.play('strike');
      break;
    }
    case 'damage': {
      if (event.target === 'unit') {
        const element = view.cardElement(event.uid);
        const centre = view.cardCentre(event.uid);
        if (element) {
          element.classList.remove('struck');
          void element.offsetWidth;
          element.classList.add('struck');
        }
        view.floatText(centre.x, centre.y, `-${event.amount}`, 'damage');
        sparks.burst(centre.x, centre.y, '#ff6a4a', 12, 2.6);
        sound.play('hurt');
      } else {
        const point = view.heartPoint(event.side);
        const heart = document.querySelector(`.plate-${event.side} .heart-total`);
        if (heart) {
          heart.classList.remove('hurt');
          void heart.offsetWidth;
          heart.classList.add('hurt');
        }
        view.floatText(point.x, point.y - 26, `-${event.amount}`, 'damage');
        sparks.burst(point.x, point.y, '#ff6a4a', 18, 3.4);
        sound.play('heart');
        view.log(`${NAMES[event.side]} takes ${event.amount} to the heart.`);
      }
      break;
    }
    case 'heal': {
      const point = view.heartPoint(event.side);
      view.floatText(point.x, point.y - 26, `+${event.amount}`, 'heal');
      sparks.burst(point.x, point.y, '#6fe39a', 14, 2.4);
      sound.play('heal');
      break;
    }
    case 'wardBreak': {
      const centre = view.cardCentre(event.uid);
      view.floatText(centre.x, centre.y - 20, 'ward holds', 'buff');
      sound.play('ward');
      break;
    }
    case 'death':
      view.fallCard(event.uid);
      sound.play('fall');
      view.log(`${definition.name} falls.`);
      break;
    case 'refused':
      sound.play('refuse');
      view.log(event.reason);
      break;
    default:
      break;
  }
}

// ---- the player's moves ----

function pickFromHand(index) {
  if (!match || busy || match.active !== PLAYER || match.winner) return;
  const card = match.sides[PLAYER].hand[index];
  if (!card) return;
  const playable = playOptions(match, PLAYER).some((option) => option.handIndex === index);
  inspect = card.cardId;
  if (!playable) {
    sound.play('refuse');
    view.log(`${cardOf(card.cardId).name} cannot be played yet.`);
    sync();
    return;
  }
  selected = selected === card.uid ? null : card.uid;
  sound.play('pick');
  sync();
}

function onCardClick(uid) {
  if (!match || howToOpen) return;
  const hand = match.sides[PLAYER].hand;
  const index = hand.findIndex((card) => card.uid === uid);
  if (index >= 0) {
    pickFromHand(index);
    return;
  }
  const lane = match.sides[PLAYER].lanes.findIndex((unit) => unit && unit.uid === uid);
  if (lane >= 0) {
    tryStrike(lane);
    return;
  }
  const foeLane = match.sides[ENEMY].lanes.findIndex((unit) => unit && unit.uid === uid);
  if (foeLane >= 0) {
    inspect = match.sides[ENEMY].lanes[foeLane].cardId;
    view.setInfo(inspect);
  }
}

function onLaneClick(lane) {
  if (!match || howToOpen) return;
  if (selected !== null) tryPlay(lane);
  else tryStrike(lane);
}

function onHover(uid) {
  if (!match || uid === null) return;
  const card = [...match.sides[PLAYER].hand, ...match.sides[PLAYER].lanes, ...match.sides[ENEMY].lanes]
    .filter(Boolean)
    .find((entry) => entry.uid === uid);
  if (card) view.setInfo(card.cardId);
}

function tryPlay(lane) {
  if (busy || !match || match.winner) return;
  const hand = match.sides[PLAYER].hand;
  const index = hand.findIndex((card) => card.uid === selected);
  if (index < 0) {
    selected = null;
    sync();
    return;
  }
  const definition = cardOf(hand[index].cardId);
  const target = definition.kind === 'spell' && definition.target === 'none' ? -1 : lane;
  const check = canPlay(match, PLAYER, index, target);
  if (!check.ok) {
    sound.play('refuse');
    view.log(check.reason);
    return;
  }
  selected = null;
  present(playCard(match, PLAYER, index, target));
}

function tryStrike(lane) {
  if (busy || !match || match.winner) return;
  const check = canAttack(match, PLAYER, lane);
  if (!check.ok) {
    if (match.sides[PLAYER].lanes[lane]) {
      sound.play('refuse');
      view.log(check.reason);
    }
    return;
  }
  present(strikeLane(match, PLAYER, lane));
}

function onEndTurn() {
  if (!match || busy || match.winner || match.active !== PLAYER || howToOpen) return;
  selected = null;
  busy = true;
  present(endTurn(match, PLAYER));
  runEnemyTurn();
}

// ---- the enemy's turn, one visible step at a time ----

async function runEnemyTurn() {
  await wait(PACE.turnBanner);
  present(beginTurn(match, ENEMY));
  await wait(PACE.enemyThink);
  for (let guard = 0; guard < 8 && !match.winner; guard += 1) {
    const play = nextEnemyPlay(match, match.plan);
    if (!play) break;
    present(playCard(match, ENEMY, play.handIndex, play.lane));
    await wait(PACE.enemyPlay);
  }
  for (let guard = 0; guard < 6 && !match.winner; guard += 1) {
    const lane = nextEnemyStrike(match, match.plan);
    if (lane === null) break;
    present(strikeLane(match, ENEMY, lane));
    await wait(PACE.enemyAttack);
  }
  if (match.winner) return;
  present(endTurn(match, ENEMY));
  beginPlayerTurn();
}

function announcePlan() {
  const plan = match.plan;
  const plays = plan.plays.map((entry) => `${cardOf(entry.cardId).name} to ${LANE_NAMES[entry.lane]}`);
  const strikes = plan.strikes.map((lane) => LANE_NAMES[lane]);
  const cards = plays.length > 0 ? plays.join(', ') : 'no cards';
  const blows = strikes.length > 0 ? `, and strikes ${strikes.join(' and ')}` : '';
  view.log(`The Ebb shows its hand: ${cards}${blows}.`, 'declare');
}

function beginPlayerTurn() {
  match.plan = declareEnemyPlan(match);
  present(beginTurn(match, PLAYER));
  announcePlan();
  busy = false;
  sync();
}

// ---- the duel from start to end ----

function startDuel(seed) {
  clearOverlays(overlays);
  overlayKind = null;
  match = createMatch({ seed, difficulty });
  selected = null;
  inspect = null;
  busy = true;
  finishing = false;
  view.clearLog();
  view.log('The Ebb deals the opening hands.');
  present(dealOpeningHands(match));
  beginPlayerTurn();
}

function finish() {
  finishing = true;
  busy = true;
  const won = match.winner === PLAYER;
  sound.play(won ? 'victory' : 'defeat');
  const stats = {
    turns: match.stats.turns,
    damage: match.stats.damage[PLAYER],
    cards: match.stats.cardsPlayed[PLAYER],
    lost: match.stats.unitsLost[PLAYER],
  };
  statusLine.textContent = won ? 'You won the duel.' : 'You lost the duel.';
  setTimeout(() => {
    if (won) sparks.shower(['#ffd24a', '#ff6a3d', '#46a6ff', '#5ed68c']);
    overlayKind = 'end';
    lastEnd = { won, stats };
    showEnd(overlays, { won, stats, onAgain: () => startDuel(nextSeed()), onTitle: () => showTitleScreen() });
  }, 650);
}

function nextSeed() {
  seedCount += 1;
  const typed = Number(params.get('seed'));
  if (Number.isInteger(typed) && typed > 0) return typed + seedCount;
  return (Date.now() % 90000) + seedCount;
}

function openHowTo() {
  if (!match) return;
  howToOpen = true;
  showHowTo(overlays, { onClose: closeHowTo });
}

function closeHowTo() {
  howToOpen = false;
  if (overlayKind === 'title') showTitleScreen(match);
  else if (overlayKind === 'end' && lastEnd) showEnd(overlays, { ...lastEnd, onAgain: () => startDuel(nextSeed()), onTitle: () => showTitleScreen() });
  else clearOverlays(overlays);
}

function showTitleScreen(staged) {
  howToOpen = false;
  overlayKind = 'title';
  match = staged ?? createMatch({ seed: 11, difficulty });
  busy = true;
  selected = null;
  view.clearLog();
  view.sync(match, buildUi());
  showTitle(overlays, {
    difficulty,
    onStart: () => startDuel(nextSeed()),
    onHowTo: openHowTo,
    onDifficulty: () => {
      difficulty = difficulty === 'adept' ? 'novice' : 'adept';
      showTitleScreen();
    },
  });
}

// ---- a staged scene for a screenshot, played by the rules and drawn still ----

if (shot) {
  const scene = stageScene(shot);
  match = scene.match;
  busy = false;
  if (scene.screen === 'table') {
    const opening = playOptions(match, PLAYER)[0];
    if (opening) inspect = match.sides[PLAYER].hand[opening.handIndex].cardId;
  }
  sync();
  view.still();
  if (scene.screen === 'table') {
    const round = Math.max(1, Math.ceil(match.turn / 2));
    view.log(`Round ${round}: you draw, with ${match.sides[PLAYER].ember} ember.`);
    announcePlan();
  }
  if (scene.screen === 'title') {
    showTitleScreen(scene.match);
    view.still();
  }
  if (scene.screen === 'end') {
    const won = scene.won;
    if (won) sparks.shower(['#ffd24a', '#ff6a3d', '#46a6ff', '#5ed68c']);
    overlayKind = 'end';
    lastEnd = {
      won,
      stats: {
        turns: match.stats.turns,
        damage: match.stats.damage[PLAYER],
        cards: match.stats.cardsPlayed[PLAYER],
        lost: match.stats.unitsLost[PLAYER],
      },
    };
    showEnd(overlays, { ...lastEnd, onAgain: () => startDuel(nextSeed()), onTitle: () => showTitleScreen() });
  }
} else {
  showTitleScreen();
}
