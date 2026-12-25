/**
 * Reaction kinds.
 *
 * Single source of truth, imported by BOTH the Astro component that renders
 * the buttons and the Worker that validates incoming writes. One list means
 * the API can never accept a kind the UI cannot show, and vice versa.
 *
 * The `id` values are database keys. Renaming one orphans every count already
 * stored under the old name, so change `label` freely and `id` never. Adding a
 * kind needs no migration — rows are keyed by (slug, kind), so a new id simply
 * starts at zero.
 *
 * The three below cover agreement, unease and doubt. The third matters most:
 * a factual blog with no way to register disagreement only ever hears from
 * people who already agree.
 */
export const REACTIONS = [
  {
    id: 'corroborated',
    label: 'Agree',
    glyph: '▲',
    hint: 'This matches what I know',
  },
  {
    id: 'unsettling',
    label: 'Unsettling',
    glyph: '◆',
    hint: 'True, and I wish it were not',
  },
  {
    id: 'disputed',
    label: 'Doubtful',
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
