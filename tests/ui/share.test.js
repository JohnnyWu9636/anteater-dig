import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareText } from '../../src/ui/share.js';

test('shareText summarises a round', () => {
  const text = shareText({
    score: 1220,
    depth: 122,
    layer: { name: 'Eucalyptus roots', minDepth: 75 },
    correctCount: 2,
    totalQuestions: 3,
    results: [
      { answer: { rarity: 'legendary' } },
      { answer: null },
      { answer: { rarity: 'common' } },
    ],
  });
  assert.equal(
    text,
    'Anteater Dig: 122 m deep (Eucalyptus roots)\n\u{1F7E8}⬛\u{1F7EB}\n1220 pts · 2/3 answered',
  );
});
