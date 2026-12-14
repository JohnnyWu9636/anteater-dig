import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  basePoints,
  speedBonus,
  depthForScore,
  layerForDepth,
  LAYERS,
  validatePrompt,
} from '../../src/engine/index.js';

test('basePoints per tier, unknown tier throws', () => {
  assert.equal(basePoints('common'), 100);
  assert.equal(basePoints('uncommon'), 250);
  assert.equal(basePoints('rare'), 500);
  assert.equal(basePoints('legendary'), 1000);
  assert.throws(() => basePoints('mythic'), /Unknown rarity/);
});

test('speedBonus is linear, clamped and whole', () => {
  assert.equal(speedBonus(500, 25_000, 25_000, 0.2), 100);
  assert.equal(speedBonus(500, 12_500, 25_000, 0.2), 50);
  assert.equal(speedBonus(500, 0, 25_000, 0.2), 0);
  assert.equal(speedBonus(500, -10, 25_000, 0.2), 0);
  assert.equal(speedBonus(500, 99_999, 25_000, 0.2), 100);
  assert.equal(speedBonus(100, 1, 25_000, 0.2), 0);
  assert.equal(speedBonus(500, 10_000, 25_000, 0), 0);
});

test('depth and layers', () => {
  assert.equal(depthForScore(0), 0);
  assert.equal(depthForScore(1234), 123);
  assert.equal(depthForScore(-50), 0);
  assert.equal(layerForDepth(0).name, LAYERS[0].name);
  assert.equal(layerForDepth(24).name, 'Aldrich Park lawn');
  assert.equal(layerForDepth(25).name, 'Topsoil');
  assert.equal(layerForDepth(10_000).name, LAYERS.at(-1).name);
});

test('layers are sorted and start at 0', () => {
  assert.equal(LAYERS[0].minDepth, 0);
  for (let i = 1; i < LAYERS.length; i++) assert.ok(LAYERS[i].minDepth > LAYERS[i - 1].minDepth);
});

const good = {
  id: 'ok-prompt',
  text: 'Name something',
  category: 'Test',
  answers: [{ text: 'Thing', aliases: ['thingy'], rarity: 'common' }],
};

test('validatePrompt accepts a valid prompt', () => {
  assert.deepEqual(validatePrompt(good), []);
});

test('validatePrompt catches contract violations', () => {
  assert.deepEqual(validatePrompt(null), ['prompt must be an object']);
  assert.ok(validatePrompt({ ...good, id: 'Bad Id' }).some((e) => e.includes('kebab-case')));
  assert.ok(validatePrompt({ ...good, text: ' ' }).some((e) => e.includes('text')));
  assert.ok(validatePrompt({ ...good, category: '' }).some((e) => e.includes('category')));
  assert.ok(validatePrompt({ ...good, answers: [] }).some((e) => e.includes('answers')));
  assert.ok(validatePrompt({ ...good, answers: [{ text: 'X', rarity: 'mythic' }] }).some((e) => e.includes('rarity')));
  assert.ok(validatePrompt({ ...good, answers: [{ text: '!!', rarity: 'common' }] }).some((e) => e.includes('letters')));
  assert.ok(
    validatePrompt({ ...good, answers: [{ text: 'X', aliases: 'nope', rarity: 'common' }] }).some((e) =>
      e.includes('aliases'),
    ),
  );
});

test('validatePrompt rejects an alias shared by two answers', () => {
  const errors = validatePrompt({
    ...good,
    answers: [
      { text: 'Newport Beach', aliases: ['Newport'], rarity: 'common' },
      { text: 'Newport Coast', aliases: ['newport'], rarity: 'rare' },
    ],
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /used by both/);
});

test('validatePrompt allows an answer to repeat its own alias', () => {
  assert.deepEqual(
    validatePrompt({ ...good, answers: [{ text: 'The Wedge', aliases: ['Wedge'], rarity: 'rare' }] }),
    [],
  );
});
