// Part 2 · Content — public API.
//
// The UI (Part 3) asks this module for the prompts to play; the engine
// (Part 1) plays them. Part 2 owns everything in src/content/.
//
// The function signatures below are the contract. The bodies are simple
// starting versions that Part 2 is expected to replace (see TODOs).

import { STARTER_PROMPTS } from './prompts/starter.js';

/** Prompts in one round. */
export const ROUND_LENGTH = 7;

/** Every prompt the game knows about. */
export function getAllPrompts() {
  return STARTER_PROMPTS;
}

/**
 * The prompts for a given day's Daily Dig. Every player gets the same
 * prompts on the same calendar day (Pacific time).
 *
 * TODO(Part 2): replace with a seeded rotation so days differ and a prompt
 * does not repeat until the pool is used up.
 *
 * @param {Date} [date]
 * @returns {import('../engine/types.js').Prompt[]}
 */
export function getDailyPrompts(date = new Date()) {
  void date;
  return STARTER_PROMPTS.slice(0, ROUND_LENGTH);
}

/**
 * Prompts for a practice round (not the daily one).
 *
 * TODO(Part 2): pick a random set, optionally filtered by category.
 *
 * @param {{ count?: number, category?: string }} [options]
 * @returns {import('../engine/types.js').Prompt[]}
 */
export function getPracticePrompts({ count = ROUND_LENGTH, category } = {}) {
  const pool = category ? STARTER_PROMPTS.filter((p) => p.category === category) : STARTER_PROMPTS;
  return pool.slice(0, count);
}
