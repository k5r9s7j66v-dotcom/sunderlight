// What a card looks like: the parchment face with its cost gem, aspect mark, emblem, name and
// numbers, and the lantern back the enemy's hand is dealt face down.
import { ASPECTS, aspectGlyph } from './aspects.js';
import { KEYWORDS, cardOf } from './cards.js';
import { hashText } from './random.js';

export const iconSword = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2 9 13l-2-2-2 2 3 3-4 4 2 2 4-4 3 3 2-2-2-2 11-11Z" fill="currentColor"/></svg>`;
export const iconHeart = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15 2 11.5 2 7.6 2 4.9 4.1 3 6.6 3c1.8 0 3.6 1 5.4 3 1.8-2 3.6-3 5.4-3C19.9 3 22 4.9 22 7.6 22 11.5 19 15 12 21Z" fill="currentColor"/></svg>`;
export const iconEmber = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 21 12 12 23 3 12Z" fill="#ffd24a" stroke="#5a3f08" stroke-width="1.6"/><path d="M12 6 16 12 12 18 8 12Z" fill="#fff3b8"/></svg>`;
export const iconShield = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 5v7c0 5-4 8.4-9 10-5-1.6-9-5-9-10V5Z" fill="#5ac8ff" stroke="#0d3550" stroke-width="1.5"/></svg>`;
export const iconLantern = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v2h-6ZM7 7h10l2 3v7l-2 3H7l-2-3v-7Z" fill="none" stroke="#ffd24a" stroke-width="1.6"/><circle cx="12" cy="13.5" r="3.4" fill="#ffd24a"/><path d="M9 21h6" stroke="#ffd24a" stroke-width="1.6" stroke-linecap="round"/></svg>`;

/** The emblem a card wears on its art panel: its aspect's mark, ringed by marks of its own. */
export function cardArt(definition) {
  const aspect = ASPECTS[definition.aspect];
  const seed = hashText(definition.id);
  const marks = [];
  const count = 3 + (seed % 3);
  const turn = (seed % 360) * (Math.PI / 180);
  for (let index = 0; index < count; index += 1) {
    const angle = turn + (index / count) * Math.PI * 2;
    const x = 20 + Math.cos(angle) * 15;
    const y = 20 + Math.sin(angle) * 13;
    const size = 1.6 + ((seed >> (index * 2)) % 3) * 0.7;
    marks.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" fill="${aspect.pale}" opacity="0.85"/>`);
  }
  const glyph = aspectGlyph(aspect, 22).replace('<svg', '<svg x="9" y="9"');
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${marks}${glyph}</svg>`;
}

function faceMarkup(definition) {
  const aspect = ASPECTS[definition.aspect];
  const keys = definition.keywords.map((key) => KEYWORDS[key].name).join(' · ');
  const bottom = definition.kind === 'unit'
    ? `<div class="card-stat card-atk">${iconSword()}<span data-role="attack">${definition.attack}</span></div>
       <div class="card-stat card-hp">${iconHeart()}<span data-role="health">${definition.health}</span></div>`
    : `<div class="card-spell">SPELL</div>`;
  return `
    <div class="card-cost"><span data-role="cost">${definition.cost}</span></div>
    <div class="card-aspect">${aspectGlyph(aspect, 22)}</div>
    <div class="card-art">${cardArt(definition)}</div>
    <div class="card-name">${definition.name}</div>
    <div class="card-keys">${keys}</div>
    ${bottom}`;
}

/** A card on the table, face up or face down, ready to be placed by the table view. */
export function createCardElement(cardId, uid) {
  const definition = cardOf(cardId);
  const aspect = ASPECTS[definition.aspect];
  const element = document.createElement('div');
  element.className = 'card';
  element.dataset.uid = String(uid);
  element.dataset.cardId = cardId;
  element.style.setProperty('--aspect', aspect.color);
  element.style.setProperty('--aspect-deep', aspect.deep);
  element.innerHTML = `
    <div class="card-body">
      <div class="card-face">${faceMarkup(definition)}</div>
      <div class="card-back">${iconLantern()}</div>
    </div>`;
  return element;
}

/** Bring a standing unit's numbers and state marks up to date. */
export function updateUnitFace(element, unit) {
  const attack = element.querySelector('[data-role="attack"]');
  const health = element.querySelector('[data-role="health"]');
  if (attack) attack.textContent = String(unit.attack + unit.tempAttack);
  if (health) health.textContent = String(unit.health);
  element.classList.toggle('boosted', unit.tempAttack > 0);
  element.classList.toggle('warded', unit.ward);
  element.classList.toggle('asleep', unit.asleep);
  element.classList.toggle('spent', unit.attacked);
}

/** The panel text for a card: its name, what it is, and every keyword spelled out. */
export function describeCard(cardId) {
  const definition = cardOf(cardId);
  const aspect = ASPECTS[definition.aspect];
  const line = definition.kind === 'unit'
    ? `${aspect.name} unit · cost ${definition.cost} · ${definition.attack} attack · ${definition.health} health`
    : `${aspect.name} spell · cost ${definition.cost}`;
  const keys = definition.keywords
    .map((key) => `<div class="info-key"><b>${KEYWORDS[key].name}</b> — ${KEYWORDS[key].text}</div>`)
    .join('');
  const text = definition.kind === 'spell' ? `<div class="info-text">${definition.text}</div>` : '';
  return `<div class="info-name">${definition.name}</div><div class="info-line">${line}</div>${text}${keys}`;
}
