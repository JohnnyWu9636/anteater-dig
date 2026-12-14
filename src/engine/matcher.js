// Part 1 · Game engine — answer matching.
//
// Decides which accepted answer (if any) a player's guess refers to.
// Exact matches on the answer text or any alias always win. If there is
// no exact match, a small typo allowance is applied, scaled by length,
// and the guess is rejected if two different answers are equally close.

import { normalize } from './normalize.js';

/**
 * Levenshtein edit distance with an early exit once `max` is exceeded.
 * Returns `max + 1` when the distance is greater than `max`.
 *
 * @param {string} a
 * @param {string} b
 * @param {number} max
 * @returns {number}
 */
export function editDistance(a, b, max = Infinity) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > max) return max + 1;
    prev = curr;
  }
  return prev[b.length];
}

/**
 * How many typos to forgive for a target of the given (normalized) length.
 * Short words must be exact, otherwise "UCB" would match "UCI".
 *
 * @param {number} length
 * @returns {number}
 */
export function typoAllowance(length) {
  if (length < 5) return 0;
  if (length < 9) return 1;
  return 2;
}

/**
 * Pre-compute normalized keys for every answer of a prompt.
 *
 * @param {import('./types.js').Prompt} prompt
 * @returns {{ answerIndex: number, key: string }[]}
 */
export function buildIndex(prompt) {
  const index = [];
  prompt.answers.forEach((answer, answerIndex) => {
    const keys = new Set([answer.text, ...(answer.aliases ?? [])].map(normalize));
    for (const key of keys) {
      if (key) index.push({ answerIndex, key });
    }
  });
  return index;
}

/**
 * Match a guess against a prompt's answers.
 *
 * @param {string} guess raw player input
 * @param {import('./types.js').Prompt} prompt
 * @param {{ answerIndex: number, key: string }[]} [index] from buildIndex (optional cache)
 * @returns {import('./types.js').MatchResult}
 */
export function matchAnswer(guess, prompt, index = buildIndex(prompt)) {
  const key = normalize(guess);
  if (!key) return { matched: false, reason: 'empty' };

  const exact = index.find((entry) => entry.key === key);
  if (exact) {
    return { matched: true, answerIndex: exact.answerIndex, answer: prompt.answers[exact.answerIndex], exact: true };
  }

  let bestDistance = Infinity;
  let bestAnswers = new Set();
  for (const entry of index) {
    const allowed = typoAllowance(entry.key.length);
    if (allowed === 0) continue;
    const d = editDistance(key, entry.key, allowed);
    if (d > allowed) continue;
    if (d < bestDistance) {
      bestDistance = d;
      bestAnswers = new Set([entry.answerIndex]);
    } else if (d === bestDistance) {
      bestAnswers.add(entry.answerIndex);
    }
  }

  if (bestAnswers.size === 1) {
    const [answerIndex] = bestAnswers;
    return { matched: true, answerIndex, answer: prompt.answers[answerIndex], exact: false };
  }
  if (bestAnswers.size > 1) return { matched: false, reason: 'ambiguous' };
  return { matched: false, reason: 'no-match' };
}
