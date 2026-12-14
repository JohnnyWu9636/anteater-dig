// Part 1 · Game engine — text normalization.
//
// Turns whatever a player typed into a canonical form so that
// "The  Langson Library!" and "langson library" compare equal.

const LEADING_ARTICLES = /^(the|a|an) /;

/**
 * Normalize a raw answer string for comparison.
 *
 * Steps, in order:
 *  1. Unicode NFKD + strip combining marks ("Lothlórien" -> "lothlorien").
 *  2. Lowercase.
 *  3. "&" -> " and ", apostrophes removed ("Shaw's" -> "shaws").
 *  4. Every other non-alphanumeric run becomes a single space.
 *  5. Trim, then drop one leading article ("the", "a", "an").
 *
 * @param {unknown} input
 * @returns {string} normalized text, or "" for non-strings / blank input.
 */
export function normalize(input) {
  if (typeof input !== 'string') return '';
  let s = input.normalize('NFKD').replace(/[̀-ͯ]/g, '');
  s = s.toLowerCase();
  s = s.replace(/&/g, ' and ');
  s = s.replace(/['‘’`]/g, '');
  s = s.replace(/[^a-z0-9]+/g, ' ');
  s = s.trim();
  s = s.replace(LEADING_ARTICLES, '');
  return s;
}
