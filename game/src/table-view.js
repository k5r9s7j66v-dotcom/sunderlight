// The table: the two plates with their heart and ember, the three lanes, the hands, the side
// boxes and the buttons. It never decides anything; it draws whatever match it is given and
// reports what was clicked.
import { ENEMY, LANE_COUNT, LANE_NAMES, PLAYER } from './config.js';
import { ASPECTS, aspectGlyph } from './aspects.js';
import { cardOf } from './cards.js';
import { attackOf } from './rules.js';
import { createCardElement, describeCard, iconEmber, iconHeart, iconSword, updateUnitFace } from './card-view.js';

const LANE_LEFT = [376, 560, 744];
const LANE_WIDTH = 160;
const LANE_TOP = 112;
const SLOT_TOP = { [ENEMY]: 16, [PLAYER]: 212 };
const INTENT_Y = { play: LANE_TOP + SLOT_TOP[ENEMY] - 4, strike: LANE_TOP + SLOT_TOP[PLAYER] + 2 };
const CARD_W = 120;
const CARD_H = 160;
const HAND_Y = { [ENEMY]: 62, [PLAYER]: 652 };
const DECK_POINT = { [ENEMY]: { x: 246, y: 196 }, [PLAYER]: { x: 246, y: 386 } };
export const HEART_POINT = { [ENEMY]: { x: 104, y: 204 }, [PLAYER]: { x: 104, y: 394 } };

const NAMES = { [PLAYER]: 'You', [ENEMY]: 'The Ebb' };

function template() {
  const lanes = LANE_NAMES.map((name, index) => `
    <div class="lane" data-lane="${index}" style="left:${LANE_LEFT[index]}px">
      <div class="slot slot-enemy" data-side="${ENEMY}" data-lane="${index}"></div>
      <div class="lane-name">${name}</div>
      <div class="slot slot-player" data-side="${PLAYER}" data-lane="${index}"></div>
    </div>`).join('');

  const plate = (side, role) => `
    <div class="plate plate-${side}" data-side="${side}">
      <div class="plate-name">${NAMES[side]}</div>
      <div class="plate-role">${role}</div>
      <div class="plate-row">
        <div class="heart-total" data-role="heart">${iconHeart()}<span data-role="heart-value">20</span></div>
        <div class="ember-count">${iconEmber()}<span data-role="ember-value">0</span></div>
      </div>
      <div class="ember-pips" data-role="pips"></div>
      <div class="plate-counts">Hand <b data-role="hand-count">0</b> · Deck <b data-role="deck-count">0</b> · Spent <b data-role="discard-count">0</b></div>
    </div>`;

  return `
    <div class="plate-wrap">${plate(ENEMY, 'the enemy duelist')}${plate(PLAYER, 'the lantern-bearer')}</div>
    ${lanes}
    <div class="side-box turn-box">
      <div class="turn-round" data-role="round">Round 1</div>
      <div class="turn-who" data-role="who">Your move</div>
      <div class="turn-hint" data-role="hint"></div>
    </div>
    <div class="log-box">
      <div class="log-title">The table speaks</div>
      <div data-role="log"></div>
    </div>
    <button class="end-turn" data-role="end-turn" type="button">End turn<small>ENTER or SPACE</small></button>
    <div class="keys-box">
      <div class="keys-title">Keys</div>
      <div class="keys-line"><kbd>1</kbd>-<kbd>7</kbd> pick a card from your hand</div>
      <div class="keys-line"><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> play it in West, Centre or East</div>
      <div class="keys-line"><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> strike with your unit in that lane</div>
      <div class="keys-line"><kbd>Enter</kbd> end turn · <kbd>Esc</kbd> put the card back</div>
      <div class="keys-line"><kbd>H</kbd> how to play · <kbd>M</kbd> sound</div>
    </div>
    <div class="info-panel" data-role="info"></div>
    <div class="cards-layer" data-role="cards"></div>
    <div class="intent-layer" data-role="intents"></div>
    <div class="float-layer" data-role="floats"></div>`;
}

/** Build the table inside `root`; `handlers` receives clicks on cards, lanes and the button. */
export function createTableView(root, handlers) {
  root.innerHTML = template();
  const query = (role, side) => (side ? root.querySelector(`.plate-${side} [data-role="${role}"]`) : root.querySelector(`[data-role="${role}"]`));
  const lanes = [...root.querySelectorAll('.lane')];
  const cardsLayer = query('cards');
  const intentsLayer = query('intents');
  const floats = query('floats');
  const cards = new Map();
  const held = new Set();
  let banner = null;

  root.querySelector('[data-role="end-turn"]').addEventListener('click', () => handlers.onEndTurn());
  lanes.forEach((lane) => {
    lane.addEventListener('click', () => handlers.onLaneClick(Number(lane.dataset.lane)));
  });

  function cardElement(uid) {
    return cards.get(uid) ?? null;
  }

  function ensureCard(uid, cardId, side) {
    let element = cards.get(uid);
    if (element) return element;
    element = createCardElement(cardId, uid);
    element.classList.add('no-motion', 'face-down');
    cardsLayer.appendChild(element);
    const from = DECK_POINT[side];
    place(element, from.x, from.y, { scale: 0.3, rotate: 0, z: 1 });
    void element.offsetWidth;
    element.classList.remove('no-motion');
    element.addEventListener('click', (event) => {
      event.stopPropagation();
      handlers.onCardClick(uid);
    });
    element.addEventListener('mouseenter', () => handlers.onHover(uid));
    element.addEventListener('mouseleave', () => handlers.onHover(null));
    cards.set(uid, element);
    return element;
  }

  function place(element, x, y, { rotate = 0, scale = 1, z = 1 } = {}) {
    element.style.transform = `translate(${Math.round(x - CARD_W / 2)}px, ${Math.round(y - CARD_H / 2)}px) rotate(${rotate.toFixed(1)}deg) scale(${scale})`;
    element.style.zIndex = String(z);
  }

  function handSpot(side, index, count, lifted, playable) {
    const mid = (count - 1) / 2;
    if (side === ENEMY) {
      const spacing = 76;
      return { x: 640 + (index - mid) * spacing, y: HAND_Y[ENEMY], rotate: (index - mid) * 2.4, scale: 0.6, z: 10 + index };
    }
    const spacing = count > 1 ? Math.min(128, 470 / (count - 1)) : 0;
    const spread = index - mid;
    return {
      x: 640 + spread * spacing,
      y: HAND_Y[PLAYER] + spread * spread * 2.4 - (lifted ? 30 : 0) - (playable && !lifted ? 10 : 0),
      rotate: lifted ? 0 : spread * 3.2,
      scale: lifted ? 1.1 : 1,
      z: lifted ? 80 : 20 + index,
    };
  }

  function slotCentre(side, lane) {
    return { x: LANE_LEFT[lane] + LANE_WIDTH / 2, y: LANE_TOP + SLOT_TOP[side] + CARD_H / 2 };
  }

  function cardCentre(uid) {
    const element = cards.get(uid);
    if (!element) return { x: 640, y: 400 };
    const box = element.getBoundingClientRect();
    const stage = root.getBoundingClientRect();
    const scale = stage.width / 1280;
    return { x: (box.left - stage.left + box.width / 2) / scale, y: (box.top - stage.top + box.height / 2) / scale };
  }

  function sync(match, ui) {
    const seen = new Set();

    for (const side of [PLAYER, ENEMY]) {
      const state = match.sides[side];
      state.hand.forEach((card, index) => {
        const element = ensureCard(card.uid, card.cardId, side);
        seen.add(card.uid);
        const lifted = side === PLAYER && ui.selected === card.uid;
        const spot = handSpot(side, index, state.hand.length, lifted, side === PLAYER && ui.playable.includes(card.uid));
        place(element, spot.x, spot.y, spot);
        element.classList.toggle('face-down', side === ENEMY);
        const playable = side === PLAYER && ui.playable.includes(card.uid);
        element.classList.toggle('playable', playable);
        element.classList.toggle('selected', lifted);
        element.classList.remove('asleep', 'spent', 'boosted', 'warded', 'can-strike');
        element.dataset.zone = 'hand';
        element.dataset.side = side;
      });

      state.lanes.forEach((unit, lane) => {
        if (!unit) return;
        const element = ensureCard(unit.uid, unit.cardId, side);
        seen.add(unit.uid);
        const centre = slotCentre(side, lane);
        place(element, centre.x, centre.y, { z: 30 + lane });
        element.classList.remove('face-down');
        element.classList.remove('playable', 'selected');
        element.classList.toggle('can-strike', side === PLAYER && ui.strikable.includes(lane));
        element.dataset.zone = 'lane';
        element.dataset.side = side;
        element.dataset.lane = String(lane);
        updateUnitFace(element, unit);
      });

      const heart = query('heart-value', side);
      heart.textContent = String(state.heart);
      query('ember-value', side).textContent = String(state.ember);
      query('hand-count', side).textContent = String(state.hand.length);
      query('deck-count', side).textContent = String(state.deck.length);
      query('discard-count', side).textContent = String(state.discard.length);
      const pips = query('pips', side);
      const wanted = `${state.ember}/${state.emberMax}`;
      if (pips.dataset.state !== wanted) {
        pips.dataset.state = wanted;
        pips.innerHTML = Array.from({ length: state.emberMax }, (_, index) => `<span class="ember-pip${index < state.ember ? ' full' : ''}"></span>`).join('');
      }
    }

    for (const [uid, element] of cards) {
      if (seen.has(uid) || held.has(uid)) continue;
      cards.delete(uid);
      element.classList.add('dying');
      setTimeout(() => element.remove(), 320);
    }

    lanes.forEach((laneElement, lane) => {
      laneElement.classList.toggle('targetable', ui.targetLanes.includes(lane));
    });
    paintIntents(match, ui);

    const round = Math.max(1, Math.ceil(match.turn / 2));
    query('round').textContent = `Round ${round}`;
    const who = query('who');
    who.textContent = match.winner ? (match.winner === PLAYER ? 'The duel is yours' : 'The duel is lost') : (match.active === PLAYER ? 'Your move' : 'The Ebb moves');
    who.className = `turn-who ${match.active}`;
    query('hint').textContent = ui.hint;
    query('end-turn').disabled = !ui.canEndTurn;
    query('info').innerHTML = ui.inspect ? describeCard(ui.inspect) : '<div class="info-empty">Point at a card to read it whole: its cost, its aspect, what its keywords do.</div>';
  }

  /** The enemy's declared next turn, as badges on the lanes it will land on and strike at. */
  function paintIntents(match, ui) {
    const plan = ui.showIntents ? match.plan : null;
    const badges = [];
    if (plan) {
      for (let lane = 0; lane < LANE_COUNT; lane += 1) {
        const centreX = LANE_LEFT[lane] + LANE_WIDTH / 2;
        const declared = plan.plays.find((entry) => entry.lane === lane && !entry.done);
        if (declared) {
          const definition = cardOf(declared.cardId);
          badges.push(`<div class="intent intent-play" style="left:${centreX}px;top:${INTENT_Y.play}px">${aspectGlyph(ASPECTS[definition.aspect], 14)}<span>${definition.name}</span></div>`);
        }
        const unit = match.sides[ENEMY].lanes[lane];
        if (unit) {
          const where = match.sides[PLAYER].lanes[lane] ? 'your unit' : 'your heart';
          badges.push(`<div class="intent intent-strike" style="left:${centreX}px;top:${INTENT_Y.strike}px">${iconSword()}<span>${attackOf(unit)} to ${where}</span></div>`);
        }
      }
    }
    const markup = badges.join('');
    if (intentsLayer.dataset.markup !== markup) {
      intentsLayer.dataset.markup = markup;
      intentsLayer.innerHTML = markup;
    }
  }

  /** Take a card off the table with its death throes rather than a plain vanish. */
  function fallCard(uid) {
    const element = cards.get(uid);
    if (!element) return;
    held.add(uid);
    element.classList.add('dying');
    setTimeout(() => {
      held.delete(uid);
      cards.delete(uid);
      element.remove();
    }, 420);
  }

  function floatText(x, y, text, kind) {
    const node = document.createElement('div');
    node.className = `float ${kind}`;
    node.textContent = text;
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    floats.appendChild(node);
    setTimeout(() => node.remove(), 980);
  }

  function showBanner(text, kind = '') {
    if (banner) banner.remove();
    banner = document.createElement('div');
    banner.className = `banner ${kind}`;
    banner.textContent = text;
    root.appendChild(banner);
    setTimeout(() => banner?.remove(), 900);
  }

  function log(text, kind = '') {
    const box = query('log');
    const line = document.createElement('div');
    line.className = `log-line ${kind}`;
    line.textContent = text;
    box.appendChild(line);
    while (box.children.length > 7) box.firstChild.remove();
  }

  function clearLog() {
    query('log').innerHTML = '';
  }

  return {
    sync, cardElement, cardCentre, slotCentre, fallCard, floatText, showBanner, log, clearLog,
    heartPoint: (side) => HEART_POINT[side],
    deckPoint: (side) => DECK_POINT[side],
    /** Show one card's details in the panel, without redrawing the whole table. */
    setInfo(cardId) {
      query('info').innerHTML = describeCard(cardId);
    },
    /** Stop every card where it is, with no sliding or flipping left to do. */
    still() {
      for (const element of cards.values()) element.classList.add('no-motion');
    },
  };
}
