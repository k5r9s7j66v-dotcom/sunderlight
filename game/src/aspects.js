// The four aspects a card can belong to. Each is told apart by colour and by shape, never by
// colour alone: Ember is a red diamond, Tide a blue circle, Root a green triangle, Gale a gold star.
export const ASPECTS = {
  ember: { id: 'ember', name: 'Ember', shape: 'diamond', color: '#ff6a3d', deep: '#6d1c0c', pale: '#ffc0a3', gift: 'strikes first and burns wide' },
  tide: { id: 'tide', name: 'Tide', shape: 'circle', color: '#46a6ff', deep: '#0d3563', pale: '#b4dcff', gift: 'heals and draws' },
  root: { id: 'root', name: 'Root', shape: 'triangle', color: '#5ed68c', deep: '#124a29', pale: '#bdf3d0', gift: 'guards and shields' },
  gale: { id: 'gale', name: 'Gale', shape: 'star', color: '#ffd24a', deep: '#61470a', pale: '#fff0b8', gift: 'arrives ready and rallies' },
};

export const ASPECT_IDS = Object.keys(ASPECTS);

export const aspectOf = (cardId) => ASPECTS[cardId] ?? ASPECTS.ember;

/** The aspect's mark as inline SVG markup, drawn in the aspect's colour with a pale inner cut. */
export function aspectGlyph(aspect, size = 24) {
  const { color, pale, shape } = aspect;
  let body = '';
  if (shape === 'diamond') {
    body = `<path d="M12 1.5 22.5 12 12 22.5 1.5 12Z" fill="${color}"/><path d="M12 7 17 12 12 17 7 12Z" fill="${pale}"/>`;
  } else if (shape === 'circle') {
    body = `<circle cx="12" cy="12" r="10" fill="${color}"/><path d="M5 13c2.2-2.4 4.4-2.4 6.6 0s4.4 2.4 6.6 0" fill="none" stroke="${pale}" stroke-width="2.4" stroke-linecap="round"/>`;
  } else if (shape === 'triangle') {
    body = `<path d="M12 2 22.5 21H1.5Z" fill="${color}"/><path d="M12 9v9M8.5 16h7" stroke="${pale}" stroke-width="2.2" stroke-linecap="round"/>`;
  } else {
    body = `<path d="M12 1 14.9 9.1 23 12 14.9 14.9 12 23 9.1 14.9 1 12 9.1 9.1Z" fill="${color}"/><circle cx="12" cy="12" r="2.6" fill="${pale}"/>`;
  }
  return `<svg class="glyph glyph-${shape}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
}
