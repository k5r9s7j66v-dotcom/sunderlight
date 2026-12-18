// The three screens that sit over the table: the title, the how-to-play page, and the end of
// the duel, which shows a win and a loss in their own words.
import { ASPECTS, ASPECT_IDS, aspectGlyph } from './aspects.js';
import { KEYWORDS } from './cards.js';
import { createCardElement } from './card-view.js';

/** The cards the title screen fans out, one of each aspect twice over. */
const SHOWCASE = ['ember-drake', 'leviathan', 'elder-oak', 'tempest', 'scorch', 'thornwall'];

function aspectCards() {
  return ASPECT_IDS.map((id) => {
    const aspect = ASPECTS[id];
    return `
      <div class="title-aspect">
        ${aspectGlyph(aspect, 46)}
        <div class="title-aspect-name">${aspect.name}</div>
        <div class="title-aspect-gift">${aspect.gift}</div>
      </div>`;
  }).join('');
}

/** Lay the showcase cards out in a shallow arc, so the title shows real cards at their best. */
function fillFan(fan) {
  const middle = (SHOWCASE.length - 1) / 2;
  SHOWCASE.forEach((cardId, index) => {
    const element = createCardElement(cardId, `title-${index}`);
    const offset = index - middle;
    element.classList.add('no-motion');
    element.style.transform = `translateY(${(Math.abs(offset) * 7).toFixed(1)}px) rotate(${(offset * 3.5).toFixed(1)}deg)`;
    fan.append(element);
  });
}

export function showTitle(overlays, { difficulty, onStart, onHowTo, onDifficulty }) {
  overlays.innerHTML = `
    <div class="overlay title">
      <div class="title-card">
        <div class="title-name">SUNDERLIGHT</div>
        <div class="title-tag">a duel of four aspects</div>
        <div class="title-fan" data-role="fan"></div>
        <div class="title-aspects">${aspectCards()}</div>
        <div class="title-actions">
          <button class="button" data-role="start" type="button">Begin the duel</button>
          <button class="button quiet" data-role="how" type="button">How to play</button>
          <button class="button quiet" data-role="difficulty" type="button">Opponent: ${difficulty === 'novice' ? 'Novice' : 'Adept'}</button>
        </div>
        <div class="title-foot">Twenty heart each · three lanes · every card you play wakes the units of its aspect · the enemy shows its next turn before you move</div>
      </div>
    </div>`;
  fillFan(overlays.querySelector('[data-role="fan"]'));
  overlays.querySelector('[data-role="start"]').addEventListener('click', onStart);
  overlays.querySelector('[data-role="how"]').addEventListener('click', onHowTo);
  overlays.querySelector('[data-role="difficulty"]').addEventListener('click', onDifficulty);
}

export function showHowTo(overlays, { onClose }) {
  const keywords = Object.values(KEYWORDS).map((keyword) => `<span class="howto-key">${keyword.name}</span> ${keyword.text}`).join(' · ');
  overlays.innerHTML = `
    <div class="overlay clear howto">
      <div class="howto-card">
        <div class="howto-title">How a duel is played</div>
        <div class="howto-grid">
          <div class="howto-item"><b>Three lanes</b>Each duelist stands units in three lanes. A unit strikes whatever stands in the lane opposite it; if that lane is empty, the strike lands on the enemy heart.</div>
          <div class="howto-item"><b>Ember</b>Ember pays for cards. You gain one more ember each turn, up to eight, and it refills every turn. Cards cost from one to five.</div>
          <div class="howto-item"><b>Aspects and resonance</b>Every card has an aspect: Ember, Tide, Root or Gale. Playing a card gives each of your units of that aspect already on the table one more attack this turn.</div>
          <div class="howto-item"><b>Read the enemy</b>The Ebb declares its next turn before you move: a badge over each lane names the card it will put there, and a badge on your side shows where its units will strike. Put a unit in the way.</div>
          <div class="howto-item"><b>Keywords</b>${keywords}</div>
          <div class="howto-item"><b>Winning</b>Take the enemy heart from twenty to zero. A unit that arrives cannot strike that turn unless it is Swift, and each unit strikes once a turn.</div>
        </div>
        <div class="title-actions" style="margin-top:22px">
          <button class="button" data-role="close" type="button">Back to the table</button>
        </div>
      </div>
    </div>`;
  overlays.querySelector('[data-role="close"]').addEventListener('click', onClose);
}

export function showEnd(overlays, { won, stats, onAgain, onTitle }) {
  const word = won ? 'VICTORY' : 'DEFEAT';
  const line = won ? 'The lantern holds, and the Ebb goes out.' : 'The tide takes your lantern, and the table goes dark.';
  overlays.innerHTML = `
    <div class="overlay clear end">
      <div class="end-card">
        <div class="end-word ${won ? 'victory' : 'defeat'}">${word}</div>
        <div class="end-line">${line}</div>
        <div class="end-stats">
          <div class="end-stat"><b>${stats.turns}</b><span>rounds</span></div>
          <div class="end-stat"><b>${stats.damage}</b><span>damage dealt</span></div>
          <div class="end-stat"><b>${stats.cards}</b><span>cards played</span></div>
          <div class="end-stat"><b>${stats.lost}</b><span>units lost</span></div>
        </div>
        <div class="end-actions">
          <button class="button" data-role="again" type="button">Duel again</button>
          <button class="button quiet" data-role="title" type="button">Back to the title</button>
        </div>
      </div>
    </div>`;
  overlays.querySelector('[data-role="again"]').addEventListener('click', onAgain);
  overlays.querySelector('[data-role="title"]').addEventListener('click', onTitle);
}

export function clearOverlays(overlays) {
  overlays.innerHTML = '';
}
