/**
 * The intro animations, three per category.
 *
 * Single source of truth. The content schema validates against these ids, the
 * admin panel builds its buttons from this list, the preview page renders one
 * section per entry, and the post page dispatches on the id. Adding an
 * animation means adding an entry here and a component in
 * src/components/animations/ — nothing else needs touching.
 *
 * `id` values are written into post frontmatter, so renaming one orphans every
 * post that chose it. Change `name` freely; change `id` never.
 *
 * A post with no `animation` field gets no animation. There is deliberately no
 * per-category default: an intro that appears because nobody opted out is an
 * intro nobody chose.
 */
export interface AnimationDef {
  id: string;
  category: string;
  name: string;
  /** One line, shown in the admin panel and on the preview page. */
  blurb: string;
}

export const ANIMATIONS: readonly AnimationDef[] = [
  // ---- Tech & AI ----
  {
    id: 'ai-neural',
    category: 'tech-ai',
    name: 'Neural network',
    blurb: 'A signal propagating left to right through five fully connected layers.',
  },
  {
    id: 'ai-packets',
    category: 'tech-ai',
    name: 'Packet routing',
    blurb: 'Packets hopping across a mesh, converging on one destination.',
  },
  {
    id: 'ai-die',
    category: 'tech-ai',
    name: 'Chip die',
    blurb: 'A silicon floorplan powering up block by block.',
  },

  // ---- History & Geopolitics ----
  {
    id: 'hist-borders',
    category: 'history-geopolitics',
    name: 'Borders redrawing',
    blurb: 'Territorial outlines dissolving and resettling into new shapes.',
  },
  {
    id: 'hist-routes',
    category: 'history-geopolitics',
    name: 'Trade routes',
    blurb: 'Arcs igniting one by one across a schematic globe grid.',
  },
  {
    id: 'hist-timeline',
    category: 'history-geopolitics',
    name: 'Timeline spine',
    blurb: 'Events branching off an axis, some running on, some dead-ending.',
  },

  // ---- Universe & Earth ----
  {
    id: 'univ-orbits',
    category: 'universe-earth',
    name: 'Orbital mechanics',
    blurb: 'Ellipses at different inclinations, with one body transiting the centre.',
  },
  {
    id: 'univ-wavefront',
    category: 'universe-earth',
    name: 'Expanding wavefront',
    blurb: 'Rings propagating outward from a single point and thinning as they go.',
  },
  {
    id: 'univ-tectonics',
    category: 'universe-earth',
    name: 'Tectonics',
    blurb: 'A surface fracturing into plates that drift apart along their boundaries.',
  },

  // ---- Programming ----
  {
    id: 'prog-glyphs',
    category: 'programming',
    name: 'Glyph cascade',
    blurb: 'Characters resolving out of noise into aligned, ordered columns.',
  },
  {
    id: 'prog-stack',
    category: 'programming',
    name: 'Call stack',
    blurb: 'Frames pushing down depth-first, then unwinding back up.',
  },
  {
    id: 'prog-commits',
    category: 'programming',
    name: 'Commit graph',
    blurb: 'Branches diverging, running parallel and merging along a timeline.',
  },

  // ---- Myths, Theories & Facts ----
  {
    id: 'myth-venn',
    category: 'myths-theories-facts',
    name: 'Converging sets',
    blurb: 'Circles drifting together; only the shared region stays lit.',
  },
  {
    id: 'myth-constellation',
    category: 'myths-theories-facts',
    name: 'Constellation',
    blurb: 'Stars joined into a figure, then the lines fade and only stars remain.',
  },
  {
    id: 'myth-signal',
    category: 'myths-theories-facts',
    name: 'Signal from noise',
    blurb: 'A scatter of points resolving into one clean trend line.',
  },

  // ---- Stories & People ----
  {
    id: 'story-ripples',
    category: 'stories-people',
    name: 'Interference',
    blurb: 'Ripples from scattered sources, brightest where they overlap.',
  },
  {
    id: 'story-transmission',
    category: 'stories-people',
    name: 'Transmission',
    blurb: 'One mark lights, and the light spreads outward neighbour to neighbour.',
  },
  {
    id: 'story-threads',
    category: 'stories-people',
    name: 'Threads',
    blurb: 'Parallel lines crossing, braiding together, then separating again.',
  },
];

/** Validation allowlist for the content schema. */
export const ANIMATION_IDS = ANIMATIONS.map((a) => a.id) as [string, ...string[]];

export function animationsFor(category: string): readonly AnimationDef[] {
  return ANIMATIONS.filter((a) => a.category === category);
}

export function animationById(id: string | undefined): AnimationDef | undefined {
  return id ? ANIMATIONS.find((a) => a.id === id) : undefined;
}
