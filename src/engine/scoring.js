// Part 1 · Game engine — scoring and depth.

/** Points for each rarity tier. */
export const RARITY_POINTS = Object.freeze({
  common: 100,
  uncommon: 250,
  rare: 500,
  legendary: 1000,
});

/** Rarity tiers from most to least common. */
export const RARITIES = Object.freeze(Object.keys(RARITY_POINTS));

/** Points needed to dig one metre. */
export const POINTS_PER_METRE = 10;

/**
 * The layers an anteater digs through under Aldrich Park.
 * Sorted by minDepth, ascending. The first layer must start at 0.
 */
export const LAYERS = Object.freeze([
  { name: 'Aldrich Park lawn', minDepth: 0 },
  { name: 'Topsoil', minDepth: 25 },
  { name: 'Eucalyptus roots', minDepth: 75 },
  { name: 'Clay bed', minDepth: 150 },
  { name: 'Ancient seabed', minDepth: 250 },
  { name: 'Fossil layer', minDepth: 400 },
  { name: 'Bedrock', minDepth: 550 },
  { name: 'The Zot Core', minDepth: 700 },
]);

/**
 * Base points for an answer of the given rarity.
 * @param {import('./types.js').Rarity} rarity
 * @returns {number}
 */
export function basePoints(rarity) {
  const points = RARITY_POINTS[rarity];
  if (points === undefined) throw new Error(`Unknown rarity: ${rarity}`);
  return points;
}

/**
 * Speed bonus: up to `maxFraction` of the base points, scaled linearly by
 * how much time was left. Always a whole number, never negative.
 *
 * @param {number} base         base points for the answer
 * @param {number} remainingMs  time left when the answer was accepted
 * @param {number} limitMs      total time for the question
 * @param {number} maxFraction  e.g. 0.2 for at most +20%
 * @returns {number}
 */
export function speedBonus(base, remainingMs, limitMs, maxFraction) {
  if (!(limitMs > 0) || !(maxFraction > 0)) return 0;
  const fraction = Math.min(Math.max(remainingMs / limitMs, 0), 1);
  return Math.floor(base * maxFraction * fraction);
}

/**
 * Metres dug for a score.
 * @param {number} score
 * @returns {number}
 */
export function depthForScore(score) {
  return Math.floor(Math.max(score, 0) / POINTS_PER_METRE);
}

/**
 * The deepest layer reached at a depth.
 * @param {number} depth metres
 * @returns {{ name: string, minDepth: number }}
 */
export function layerForDepth(depth) {
  let layer = LAYERS[0];
  for (const candidate of LAYERS) {
    if (depth >= candidate.minDepth) layer = candidate;
  }
  return layer;
}
