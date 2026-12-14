import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, matchAnswer, editDistance, typoAllowance } from '../../src/engine/index.js';

test('normalize: case, punctuation, whitespace, articles, accents', () => {
  assert.equal(normalize('  The  Langson Library!  '), 'langson library');
  assert.equal(normalize('Lothlórien'), 'lothlorien');
  assert.equal(normalize('Sue & Bill Gross'), 'sue and bill gross');
  assert.equal(normalize("Shaw's Cove"), 'shaws cove');
  assert.equal(normalize('Shaw’s Cove'), 'shaws cove');
  assert.equal(normalize('I-405'), 'i 405');
  assert.equal(normalize('an apple'), 'apple');
  assert.equal(normalize('Theater'), 'theater');
  assert.equal(normalize('A'), 'a');
  assert.equal(normalize('   '), '');
  assert.equal(normalize(null), '');
  assert.equal(normalize(42), '');
});

test('editDistance basics and early exit', () => {
  assert.equal(editDistance('kitten', 'sitting'), 3);
  assert.equal(editDistance('abc', 'abc'), 0);
  assert.equal(editDistance('', 'abc'), 3);
  assert.equal(editDistance('kitten', 'sitting', 1), 2);
  assert.equal(editDistance('a', 'abcdef', 2), 3);
});

test('typoAllowance scales with length', () => {
  assert.equal(typoAllowance(3), 0);
  assert.equal(typoAllowance(4), 0);
  assert.equal(typoAllowance(5), 1);
  assert.equal(typoAllowance(8), 1);
  assert.equal(typoAllowance(9), 2);
});

const prompt = {
  id: 'test',
  text: 'Name a thing',
  category: 'Test',
  answers: [
    { text: 'Langson Library', aliases: ['Langson'], rarity: 'common' },
    { text: 'UCI', rarity: 'common' },
    { text: 'UCB', rarity: 'rare' },
    { text: 'Laguna Hills', rarity: 'rare' },
    { text: 'Laguna Mills', rarity: 'rare' },
  ],
};

test('matchAnswer: exact text and alias', () => {
  const r = matchAnswer('langson library', prompt);
  assert.equal(r.matched, true);
  assert.equal(r.answerIndex, 0);
  assert.equal(r.exact, true);
  assert.equal(matchAnswer('LANGSON', prompt).answerIndex, 0);
});

test('matchAnswer: typo tolerance', () => {
  const r = matchAnswer('Langsen Libary', prompt);
  assert.equal(r.matched, true);
  assert.equal(r.answerIndex, 0);
  assert.equal(r.exact, false);
});

test('matchAnswer: short answers must be exact', () => {
  assert.equal(matchAnswer('UCX', prompt).matched, false);
  assert.equal(matchAnswer('ucb', prompt).answerIndex, 2);
});

test('matchAnswer: ambiguous typo is rejected', () => {
  const r = matchAnswer('Laguna Kills', prompt);
  assert.deepEqual(r, { matched: false, reason: 'ambiguous' });
});

test('matchAnswer: exact beats fuzzy even when another answer is close', () => {
  assert.equal(matchAnswer('Laguna Mills', prompt).answerIndex, 4);
});

test('matchAnswer: empty and no match', () => {
  assert.deepEqual(matchAnswer('   ', prompt), { matched: false, reason: 'empty' });
  assert.deepEqual(matchAnswer('Disneyland', prompt), { matched: false, reason: 'no-match' });
});
