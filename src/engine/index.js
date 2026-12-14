// Part 1 · Game engine — public API.
// Other parts import from here only, never from the files inside engine/.

export { GameSession, DEFAULT_CONFIG } from './game.js';
export { normalize } from './normalize.js';
export { matchAnswer, editDistance, typoAllowance } from './matcher.js';
export {
  RARITY_POINTS,
  RARITIES,
  POINTS_PER_METRE,
  LAYERS,
  basePoints,
  speedBonus,
  depthForScore,
  layerForDepth,
} from './scoring.js';
export { validatePrompt } from './validate.js';
