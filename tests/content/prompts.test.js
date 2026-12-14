// Part 2 · Content — every prompt must satisfy the shared contract.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePrompt } from '../../src/engine/index.js';
import { getAllPrompts, getDailyPrompts, getPracticePrompts, ROUND_LENGTH } from '../../src/content/index.js';

test('every prompt passes validatePrompt', () => {
  for (const prompt of getAllPrompts()) {
    assert.deepEqual(validatePrompt(prompt), [], `prompt ${prompt.id}`);
  }
});

test('prompt ids are unique', () => {
  const ids = getAllPrompts().map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('there are enough prompts for a full round', () => {
  assert.ok(getAllPrompts().length >= ROUND_LENGTH);
});

test('getDailyPrompts returns a full round', () => {
  assert.equal(getDailyPrompts(new Date('2026-12-14T12:00:00Z')).length, ROUND_LENGTH);
});

test('getPracticePrompts respects count', () => {
  assert.equal(getPracticePrompts({ count: 3 }).length, 3);
});
