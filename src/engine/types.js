// Shared type definitions (JSDoc only, no runtime code).
// These are the contracts between the three parts. See docs/CONTRACTS.md.

/**
 * One rarity tier. Content (Part 2) tags every answer with one of these;
 * the engine (Part 1) turns it into points.
 * @typedef {'common' | 'uncommon' | 'rare' | 'legendary'} Rarity
 */

/**
 * @typedef {object} Answer
 * @property {string} text        Display text, e.g. "Langson Library".
 * @property {string[]} [aliases] Other accepted spellings, e.g. ["Langson"].
 * @property {Rarity} rarity      How unusual this answer is.
 */

/**
 * @typedef {object} Prompt
 * @property {string} id          Stable, unique, kebab-case id, e.g. "uci-libraries".
 * @property {string} text        The question shown to the player.
 * @property {string} category    e.g. "Campus", "Irvine", "Orange County".
 * @property {Answer[]} answers   Every answer the game accepts.
 */

/**
 * @typedef {object} MatchResult
 * @property {boolean} matched
 * @property {number} [answerIndex]
 * @property {Answer} [answer]
 * @property {boolean} [exact]     false when accepted through typo tolerance.
 * @property {'empty' | 'no-match' | 'ambiguous'} [reason]
 */

/**
 * Outcome of one prompt in a round.
 * @typedef {object} QuestionResult
 * @property {string} promptId
 * @property {'correct' | 'timeout'} outcome
 * @property {Answer | null} answer   The accepted answer, or null on timeout.
 * @property {string | null} guess    What the player typed for the accepted answer.
 * @property {number} basePoints
 * @property {number} speedBonus
 * @property {number} points          basePoints + speedBonus.
 * @property {number} timeTakenMs
 * @property {string[]} wrongGuesses  Guesses that were not accepted.
 */

/**
 * @typedef {object} RoundSummary
 * @property {number} score
 * @property {number} depth            Metres dug.
 * @property {{ name: string, minDepth: number }} layer  Deepest layer reached.
 * @property {number} correctCount
 * @property {number} totalQuestions
 * @property {Record<Rarity, number>} rarityCounts
 * @property {QuestionResult[]} results
 */

export {};
