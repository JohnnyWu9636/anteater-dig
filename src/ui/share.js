// Part 3 · Interface — shareable result text (no DOM, so it is unit-tested).
//
// TODO(Part 3): add the date / day number and a link to the game.

const TIER_EMOJI = { common: '\u{1F7EB}', uncommon: '\u{1F7E6}', rare: '\u{1F7EA}', legendary: '\u{1F7E8}' };
const MISS_EMOJI = '⬛';

/**
 * @param {import('../engine/types.js').RoundSummary} summary
 * @returns {string}
 */
export function shareText(summary) {
  const row = summary.results.map((r) => (r.answer ? TIER_EMOJI[r.answer.rarity] : MISS_EMOJI)).join('');
  return [
    `Anteater Dig: ${summary.depth} m deep (${summary.layer.name})`,
    row,
    `${summary.score} pts · ${summary.correctCount}/${summary.totalQuestions} answered`,
  ].join('\n');
}
