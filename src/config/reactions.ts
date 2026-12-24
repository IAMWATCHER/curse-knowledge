/**
 * Reaction kinds.
 *
 * Single source of truth, imported by BOTH the Astro components that render
 * the buttons and the Worker that validates incoming writes. Keeping one list
 * means the API can never accept a kind the UI cannot show, and vice versa.
 *
 * Adding a kind needs no migration: rows are keyed by (slug, kind), so a new
 * id simply starts at zero. REMOVING one orphans its rows — they stop being
 * read but still occupy storage, so delete them explicitly if you ever do.
 *
 * The three below are chosen to give usable signal on a site about contested
 * facts: agreement, unease, and dissent. The third matters most — a factual
 * blog with no way to register disagreement only ever hears from people who
 * already agree.
 */
export const REACTIONS = [
  {
    id: 'corroborated',
    label: 'CORROBORATED',
    glyph: '▲',
    hint: 'Matches what I know from elsewhere',
  },
  {
    id: 'unsettling',
    label: 'UNSETTLING',
    glyph: '◆',
    hint: 'True, and I wish it were not',
  },
  {
    id: 'disputed',
    label: 'DISPUTED',
    glyph: '▼',
    hint: 'I think something here is wrong',
  },
] as const;

export type ReactionId = (typeof REACTIONS)[number]['id'];

/** Validation allowlist for the Worker. */
export const REACTION_IDS: readonly string[] = REACTIONS.map((r) => r.id);

/** Zeroed totals, used as the render default before the fetch lands. */
export function emptyCounts(): Record<string, number> {
  return Object.fromEntries(REACTIONS.map((r) => [r.id, 0]));
}
