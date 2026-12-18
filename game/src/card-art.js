// The illustration on a card's art panel: one small scene per card, drawn in its aspect's three
// tones so that a card is recognisable at thumbnail size. Every scene is plain SVG markup in a
// 104 by 62 box; the panel behind it supplies the aspect's colour.
import { ASPECTS } from './aspects.js';

const SCENES = {
  // Ember: fire, iron and the things that strike first.
  'cinder-imp': ({ deep, pale, color }) => `
    <path d="M26 62c3-15 13-23 26-23s23 8 26 23Z" fill="${deep}"/>
    <circle cx="52" cy="30" r="14" fill="${pale}"/>
    <path d="M40 21 43 6l9 11ZM64 21 61 6l-9 11Z" fill="${pale}"/>
    <circle cx="46" cy="29" r="2.8" fill="${deep}"/><circle cx="58" cy="29" r="2.8" fill="${deep}"/>
    <path d="M46 37c4 3 8 3 12 0" fill="none" stroke="${deep}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M68 46c11-4 17-13 16-26 5 15-1 30-19 34Z" fill="${color}"/>`,
  'ash-lancer': ({ deep, pale, color }) => `
    <path d="M12 54 76 14" stroke="${deep}" stroke-width="7" stroke-linecap="round"/>
    <path d="M12 54 76 14" stroke="${pale}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M74 8 98 4 88 28Z" fill="${pale}"/>
    <path d="M66 18 80 32" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="24" cy="26" r="3" fill="${color}"/><circle cx="36" cy="16" r="2.2" fill="${color}"/>
    <circle cx="88" cy="44" r="2.6" fill="${color}"/>`,
  'pyre-brute': ({ deep, pale, color }) => `
    <path d="M14 62c2-20 16-30 38-30s36 10 38 30Z" fill="${deep}"/>
    <path d="M30 34c-8-6-10-16-6-26 6 8 10 16 12 24ZM74 34c8-6 10-16 6-26-6 8-10 16-12 24Z" fill="${color}"/>
    <circle cx="52" cy="24" r="11" fill="${pale}"/>
    <path d="M42 40h20l-4 10H46Z" fill="${pale}"/>
    <circle cx="47" cy="23" r="2.4" fill="${deep}"/><circle cx="57" cy="23" r="2.4" fill="${deep}"/>`,
  'ember-drake': ({ deep, pale, color }) => `
    <path d="M10 44c10-16 24-22 40-20 8 1 15 5 20 11-10 2-18 8-22 18H22Z" fill="${deep}"/>
    <path d="M52 24c10-10 24-12 36-6-8 4-12 10-14 18-6-6-13-9-22-12Z" fill="${pale}"/>
    <path d="M22 46c8-2 14-8 18-16 2 10-2 18-12 22Z" fill="${color}"/>
    <circle cx="64" cy="30" r="2.6" fill="${deep}"/>
    <path d="M70 36 90 34" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`,
  scorch: ({ deep, pale, color }) => `
    <path d="M52 6c12 12 20 22 20 34 0 11-9 18-20 18s-20-7-20-18c0-12 8-22 20-34Z" fill="${color}"/>
    <path d="M52 22c7 7 11 13 11 20 0 6-5 10-11 10s-11-4-11-10c0-7 4-13 11-20Z" fill="${pale}"/>
    <path d="M22 58c4-8 10-12 16-12-2 6-2 10 0 14ZM82 58c-4-8-10-12-16-12 2 6 2 10 0 14Z" fill="${deep}"/>`,
  wildfire: ({ deep, pale, color }) => `
    <path d="M4 62c0-14 6-22 12-26 2 8 6 12 10 14 0-12 4-22 12-30 2 12 8 18 12 22 2-10 8-18 16-22-2 12 2 20 8 26 4-6 8-10 10-16 4 10 6 20 6 32Z" fill="${color}"/>
    <path d="M22 62c0-8 4-14 8-16 2 6 6 8 8 12 0-8 4-14 10-18 0 10 4 14 8 18 2-6 6-10 10-12-2 8 0 12 4 16Z" fill="${pale}"/>
    <path d="M0 58h104v4H0Z" fill="${deep}"/>`,

  // Tide: water that heals, drowns and remembers.
  'tide-caller': ({ deep, pale, color }) => `
    <path d="M52 6c11 13 17 22 17 31a17 17 0 0 1-34 0c0-9 6-18 17-31Z" fill="${pale}"/>
    <path d="M40 36c4 4 8 4 12 0s8-4 12 0" fill="none" stroke="${deep}" stroke-width="3" stroke-linecap="round"/>
    <path d="M0 52c8-6 16-6 24 0s16 6 24 0 16-6 24 0 16 6 32 0v10H0Z" fill="${color}"/>
    <path d="M0 58c8-5 16-5 24 0s16 5 24 0 16-5 24 0 16 5 32 0v4H0Z" fill="${deep}"/>`,
  'brine-warden': ({ deep, pale, color }) => `
    <path d="M52 4 84 12v20c0 14-13 22-32 28-19-6-32-14-32-28V12Z" fill="${deep}"/>
    <path d="M52 11 77 17v15c0 11-10 17-25 22-15-5-25-11-25-22V17Z" fill="${pale}"/>
    <path d="M36 30c5-5 10-5 16 0s11 5 16 0" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 41c4-4 8-4 12 0s8 4 12 0" fill="none" stroke="${deep}" stroke-width="3" stroke-linecap="round"/>`,
  'undertow-adept': ({ deep, pale, color }) => `
    <path d="M52 31a6 6 0 1 1 6 6 12 12 0 1 1-12-12 20 20 0 1 1 20 20 28 28 0 0 1-28-28" fill="none" stroke="${pale}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="52" cy="31" r="4" fill="${color}"/>
    <path d="M0 56c10-6 20-6 30 0s20 6 30 0 20-6 44 0v6H0Z" fill="${deep}"/>`,
  leviathan: ({ deep, pale, color }) => `
    <path d="M0 46c10-8 20-8 30 0s20 8 30 0 20-8 44 0v16H0Z" fill="${deep}"/>
    <path d="M12 44c4-20 18-30 34-28 12 2 20 10 22 20-8-4-14-4-20 0-8 6-18 8-36 8Z" fill="${pale}"/>
    <path d="M40 26c6-6 14-8 22-6" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="60" cy="27" r="3" fill="${deep}"/>
    <path d="M74 14c6-4 12-4 18 0-6 2-10 6-12 12Z" fill="${color}"/>`,
  mend: ({ deep, pale, color }) => `
    <path d="M52 8c12 14 19 24 19 32a19 19 0 0 1-38 0c0-8 7-18 19-32Z" fill="${pale}"/>
    <path d="M52 28c-6-8-16-4-16 4 0 6 8 10 16 16 8-6 16-10 16-16 0-8-10-12-16-4Z" fill="${color}"/>
    <path d="M0 54c10-6 20-6 30 0s20 6 30 0 20-6 44 0v8H0Z" fill="${deep}"/>`,
  riptide: ({ deep, pale, color }) => `
    <path d="M6 46c14-18 30-18 44 0s30 18 48 0" fill="none" stroke="${pale}" stroke-width="8" stroke-linecap="round"/>
    <path d="M6 24c14 18 30 18 44 0s30-18 48 0" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/>
    <path d="M0 56c10-5 20-5 30 0s20 5 30 0 20-5 44 0v6H0Z" fill="${deep}"/>`,

  // Root: bark, thorn and the patience that outlasts.
  'thorn-sentry': ({ deep, pale, color }) => `
    <path d="M46 62 48 12h8l2 50Z" fill="${deep}"/>
    <path d="M48 20 30 10l18 16ZM56 26 76 14 58 34ZM48 40 26 34l22 12ZM56 46 80 38 58 54Z" fill="${pale}"/>
    <circle cx="52" cy="8" r="5" fill="${color}"/>`,
  'moss-warden': ({ deep, pale, color }) => `
    <path d="M16 62c0-20 14-34 36-34s36 14 36 34Z" fill="${deep}"/>
    <path d="M22 36c8-10 20-14 30-14s22 4 30 14c-10 4-20 6-30 6s-20-2-30-6Z" fill="${color}"/>
    <circle cx="42" cy="44" r="4" fill="${pale}"/><circle cx="62" cy="44" r="4" fill="${pale}"/>
    <path d="M44 54h16" stroke="${pale}" stroke-width="3" stroke-linecap="round"/>`,
  'root-warden': ({ deep, pale, color }) => `
    <path d="M40 62c2-14 4-26 4-40h16c0 14 2 26 4 40Z" fill="${deep}"/>
    <path d="M30 62c-6-10-14-14-24-14 8-6 20-4 30 4ZM74 62c6-10 14-14 24-14-8-6-20-4-30 4Z" fill="${deep}"/>
    <path d="M52 4 76 14v14c0 10-9 16-24 20-15-4-24-10-24-20V14Z" fill="${pale}"/>
    <path d="M52 12 68 19v9c0 6-6 10-16 13-10-3-16-7-16-13v-9Z" fill="${color}"/>`,
  'elder-oak': ({ deep, pale, color }) => `
    <path d="M44 62c2-12 3-20 3-28h10c0 8 1 16 3 28Z" fill="${deep}"/>
    <circle cx="34" cy="24" r="16" fill="${color}"/><circle cx="70" cy="24" r="16" fill="${color}"/>
    <circle cx="52" cy="16" r="18" fill="${pale}"/>
    <circle cx="44" cy="18" r="6" fill="${color}"/><circle cx="60" cy="14" r="5" fill="${color}"/>`,
  overgrow: ({ deep, pale, color }) => `
    <path d="M20 60c0-22 8-34 22-38 12-3 20 3 20 12 0 8-6 12-12 12-6 0-10-4-10-9" fill="none" stroke="${deep}" stroke-width="6" stroke-linecap="round"/>
    <path d="M24 30c-8-4-12-10-12-18 8 2 14 8 16 16ZM62 14c6-8 14-10 22-8-4 8-10 12-20 12ZM46 48c8 0 14 4 16 12-8 0-14-4-16-12Z" fill="${pale}"/>
    <circle cx="72" cy="38" r="6" fill="${color}"/>`,
  thornwall: ({ deep, pale, color }) => `
    <path d="M0 62V34l13-18 13 18 13-18 13 18 13-18 13 18 13-18 13 18v28Z" fill="${deep}"/>
    <path d="M6 62V40l7-10 7 10v22ZM32 62V40l7-10 7 10v22ZM58 62V40l7-10 7 10v22ZM84 62V40l7-10 7 10v22Z" fill="${pale}"/>
    <path d="M0 50h104v12H0Z" fill="${color}" opacity="0.55"/>`,

  // Gale: wind, wings and the speed that arrives first.
  'gale-scout': ({ deep, pale, color }) => `
    <path d="M52 26c10-12 24-16 38-12-8 6-12 14-12 24-8-6-16-9-26-12Z" fill="${pale}"/>
    <path d="M52 26C42 14 28 10 14 14c8 6 12 14 12 24 8-6 16-9 26-12Z" fill="${pale}"/>
    <path d="M52 22 60 40 52 56 44 40Z" fill="${deep}"/>
    <circle cx="52" cy="16" r="6" fill="${color}"/>`,
  'zephyr-blade': ({ deep, pale, color }) => `
    <path d="M18 52C34 22 58 8 90 8c-18 10-32 26-40 46Z" fill="${pale}"/>
    <path d="M18 52 8 58l6-12Z" fill="${deep}"/>
    <path d="M40 56c10-4 20-4 30 0M56 48c8-3 16-3 24 0" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 34c8-10 18-18 30-22" fill="none" stroke="${deep}" stroke-width="3" stroke-linecap="round"/>`,
  'storm-herald': ({ deep, pale, color }) => `
    <path d="M14 40c14-4 26-14 34-30l12 8c-6 18-20 30-40 34Z" fill="${pale}"/>
    <path d="M60 18 84 8 76 34Z" fill="${pale}"/>
    <path d="M84 8c6 4 10 10 12 18-8-2-14-6-20-12Z" fill="${color}"/>
    <path d="M10 50c8-4 16-4 24 0s16 4 24 0 16-4 24 0" fill="none" stroke="${deep}" stroke-width="4" stroke-linecap="round"/>`,
  tempest: ({ deep, pale, color }) => `
    <path d="M22 34a14 14 0 0 1 26-8 16 16 0 0 1 28 8 10 10 0 0 1-2 20H28a10 10 0 0 1-6-20Z" fill="${pale}"/>
    <path d="M50 36 38 52h12l-6 10 20-20H52l8-6Z" fill="${color}"/>
    <path d="M6 58c8-6 16-6 24 0s16 6 24 0 16-6 24 0 16 6 26 0" fill="none" stroke="${deep}" stroke-width="4" stroke-linecap="round"/>`,
  tailwind: ({ deep, pale, color }) => `
    <path d="M8 22c18-8 34-8 50 0M8 36c22-8 40-8 58 0M8 50c16-6 30-6 44 0" fill="none" stroke="${pale}" stroke-width="6" stroke-linecap="round"/>
    <path d="M62 16c12-6 24-6 34 0-8 4-12 10-14 18-6-8-12-14-20-18Z" fill="${color}"/>
    <circle cx="84" cy="46" r="5" fill="${deep}"/>`,
  'forked-lightning': ({ deep, pale, color }) => `
    <path d="M40 2 26 30h14l-8 30 30-38H46l12-20Z" fill="${pale}"/>
    <path d="M62 34 78 44 66 46l8 14-22-14 10-2Z" fill="${color}"/>
    <path d="M12 14c8 2 14 6 18 12M92 12c-6 4-10 10-12 18" fill="none" stroke="${deep}" stroke-width="4" stroke-linecap="round"/>`,
};

/** The art panel's markup for a card: its own scene over a sky in its aspect's colours. */
export function cardArt(definition) {
  const aspect = ASPECTS[definition.aspect];
  const scene = SCENES[definition.id];
  const gradient = `<defs><linearGradient id="sky-${definition.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${aspect.color}"/><stop offset="1" stop-color="${aspect.deep}"/>
    </linearGradient></defs>
    <rect width="104" height="62" fill="url(#sky-${definition.id})"/>`;
  const body = scene
    ? scene(aspect)
    : `<circle cx="52" cy="31" r="18" fill="${aspect.pale}"/>`;
  return `<svg viewBox="0 0 104 62" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${gradient}${body}</svg>`;
}
