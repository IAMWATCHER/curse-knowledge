/**
 * The homepage intros. This list is the on/off switch: only what is listed here
 * plays on the homepage and shows on the preview page. Each id matches a file
 * in src/components/home-intro/, so 'rain' is 1-rain.js.
 */
export const HOME_INTROS = [
  { id: 'rain', name: 'Colour rain', blurb: 'Rainbow code falls and the site name splashes down.' },
  { id: 'galaxy', name: 'Galaxy', blurb: 'Coloured stars spiral in, turn, then burst open.' },
  { id: 'tree', name: 'Knowledge tree', blurb: 'Six coloured branches grow, leaf out and blow away.' },
  { id: 'portals', name: 'Six portals', blurb: 'Fly through one ring per category, into the page.' },
  { id: 'time', name: 'Time machine', blurb: 'From the pyramids to the microchip in three seconds.' },
  { id: 'glass', name: 'Shattered glass', blurb: 'A stained-glass wall is struck and falls away.' },
  { id: 'aurora', name: 'Aurora', blurb: 'Curtains of coloured light sway, then part in the middle.' },
] as const;
