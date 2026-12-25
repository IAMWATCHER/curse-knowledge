/**
 * The intro animations, three per category.
 *
 * Single source of truth. The content schema validates against these ids, the
 * admin panel builds its buttons from this list, the preview page renders one
 * section per entry, and the post page dispatches on the id. Adding one means
 * an entry here plus a component in src/components/animations/.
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
  { id: 'ai-neural', category: 'tech-ai', name: 'Neural network',
    blurb: 'A signal propagating through five labelled layers, input to output.' },
  { id: 'ai-rpi', category: 'tech-ai', name: 'Raspberry Pi',
    blurb: 'The board drawn out and labelled: SoC, RAM, GPIO header, ports.' },
  { id: 'ai-glyphs', category: 'tech-ai', name: 'Glyph cascade',
    blurb: 'Characters resolving out of noise into aligned, ordered columns.' },

  // ---- History & Geopolitics ----
  { id: 'hist-flags', category: 'history-geopolitics', name: 'Flags of the world',
    blurb: 'National flags in full colour, appearing one after another.' },
  { id: 'hist-routes', category: 'history-geopolitics', name: 'Trade routes',
    blurb: 'A world map with the ten largest economies named and linked.' },
  { id: 'hist-timeline', category: 'history-geopolitics', name: 'Timeline spine',
    blurb: 'Dated events branching off an axis, from 3000 BC to 2099.' },

  // ---- Universe & Earth ----
  { id: 'univ-orbits', category: 'universe-earth', name: 'Orbital mechanics',
    blurb: 'Ellipses at different inclinations, each carrying a body.' },
  { id: 'univ-bigbang', category: 'universe-earth', name: 'Big Bang diagram',
    blurb: 'The expansion cone with its epochs marked, singularity to today.' },
  { id: 'univ-supernova', category: 'universe-earth', name: 'Star exploding',
    blurb: 'A collapse and detonation, in real shock-front colours.' },

  // ---- Programming ----
  { id: 'prog-java', category: 'programming', name: 'Java palindrome',
    blurb: 'A palindrome checker typed in a line at a time.' },
  { id: 'prog-stack', category: 'programming', name: 'Call stack',
    blurb: 'Frames pushing down depth-first, then unwinding back up.' },
  { id: 'prog-commits', category: 'programming', name: 'Commit graph',
    blurb: 'Branches diverging, running parallel and merging along a timeline.' },

  // ---- Myths, Theories & Facts ----
  { id: 'myth-venn', category: 'myths-theories-facts', name: 'Converging sets',
    blurb: 'Myths, theory and facts drifting together; the overlaps brighten.' },
  { id: 'myth-constellation', category: 'myths-theories-facts', name: 'Pleiades (M45)',
    blurb: 'The Seven Sisters appearing brightest first, then joined up.' },
  { id: 'myth-signal', category: 'myths-theories-facts', name: 'Signal from noise',
    blurb: 'A scatter of points resolving into one clean trend line.' },

  // ---- Stories & People ----
  { id: 'story-ripples', category: 'stories-people', name: 'Interference',
    blurb: 'Ripples from scattered sources, brightest where they overlap.' },
  { id: 'story-transmission', category: 'stories-people', name: 'Butterfly effect',
    blurb: 'One mark lights, and the light spreads outward to every other.' },
  { id: 'story-threads', category: 'stories-people', name: 'Branching paths',
    blurb: 'One thread splitting downward into two, then seven outcomes.' },
];

/** Validation allowlist for the content schema. */
export const ANIMATION_IDS = ANIMATIONS.map((a) => a.id) as [string, ...string[]];

export function animationsFor(category: string): readonly AnimationDef[] {
  return ANIMATIONS.filter((a) => a.category === category);
}

export function animationById(id: string | undefined): AnimationDef | undefined {
  return id ? ANIMATIONS.find((a) => a.id === id) : undefined;
}
