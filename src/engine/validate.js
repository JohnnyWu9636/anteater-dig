// Shared contract check for prompts. Part 2 (content) runs it in its tests;
// Part 1 (engine) runs it before every round. See docs/CONTRACTS.md.

import { normalize } from './normalize.js';
import { RARITIES } from './scoring.js';

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Check one prompt against the contract.
 * @param {unknown} prompt
 * @returns {string[]} problems found; empty when the prompt is valid.
 */
export function validatePrompt(prompt) {
  const errors = [];
  if (!prompt || typeof prompt !== 'object') return ['prompt must be an object'];

  if (typeof prompt.id !== 'string' || !ID_PATTERN.test(prompt.id)) {
    errors.push('id must be a kebab-case string like "uci-libraries"');
  }
  if (typeof prompt.text !== 'string' || !prompt.text.trim()) errors.push('text must be a non-empty string');
  if (typeof prompt.category !== 'string' || !prompt.category.trim()) {
    errors.push('category must be a non-empty string');
  }
  if (!Array.isArray(prompt.answers) || prompt.answers.length === 0) {
    errors.push('answers must be a non-empty array');
    return errors;
  }

  const owner = new Map(); // normalized key -> answer text
  prompt.answers.forEach((answer, i) => {
    const where = `answers[${i}]`;
    if (!answer || typeof answer !== 'object') {
      errors.push(`${where} must be an object`);
      return;
    }
    if (typeof answer.text !== 'string' || !normalize(answer.text)) {
      errors.push(`${where}.text must contain letters or digits`);
      return;
    }
    if (!RARITIES.includes(answer.rarity)) {
      errors.push(`${where}.rarity must be one of ${RARITIES.join(', ')}`);
    }
    if (answer.aliases !== undefined && !Array.isArray(answer.aliases)) {
      errors.push(`${where}.aliases must be an array of strings`);
      return;
    }
    for (const raw of [answer.text, ...(answer.aliases ?? [])]) {
      if (typeof raw !== 'string' || !normalize(raw)) {
        errors.push(`${where} has an empty or non-string alias`);
        continue;
      }
      const key = normalize(raw);
      const prev = owner.get(key);
      if (prev !== undefined && prev !== answer.text) {
        errors.push(`"${raw}" is used by both "${prev}" and "${answer.text}"`);
      }
      owner.set(key, answer.text);
    }
  });
  return errors;
}
