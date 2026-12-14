import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../../src/engine/index.js';

const P1 = {
  id: 'p1',
  text: 'Name a UC campus',
  category: 'UC',
  answers: [
    { text: 'UC Irvine', aliases: ['UCI'], rarity: 'common' },
    { text: 'UC Merced', aliases: ['Merced'], rarity: 'legendary' },
  ],
};
const P2 = {
  id: 'p2',
  text: 'Name a UCI library',
  category: 'Campus',
  answers: [
    { text: 'Langson Library', aliases: ['Langson'], rarity: 'common' },
    { text: 'Grunigen Medical Library', rarity: 'rare' },
  ],
};

function makeSession(config = {}) {
  let t = 1_000;
  const clock = { advance: (ms) => (t += ms) };
  const session = new GameSession({
    prompts: [P1, P2],
    config: { timeLimitMs: 10_000, speedBonusMax: 0.2, ...config },
    now: () => t,
  });
  return { session, clock };
}

test('constructor rejects bad input', () => {
  assert.throws(() => new GameSession({ prompts: [] }), /non-empty/);
  assert.throws(() => new GameSession(), /non-empty/);
  assert.throws(() => new GameSession({ prompts: [{ id: 'x' }] }), /Invalid prompt/);
  assert.throws(() => new GameSession({ prompts: [P1, P1] }), /Duplicate prompt id/);
  assert.throws(() => new GameSession({ prompts: [P1], config: { timeLimitMs: 0 } }), /timeLimitMs/);
  assert.throws(() => new GameSession({ prompts: [P1], config: { speedBonusMax: -1 } }), /speedBonusMax/);
});

test('session does not share state with the prompts passed in', () => {
  const prompt = structuredClone(P1);
  const { session } = { session: new GameSession({ prompts: [prompt] }) };
  prompt.answers[0].rarity = 'legendary';
  session.start();
  assert.equal(session.submit('UCI').result.basePoints, 100);
});

test('full round: correct answers, speed bonus, depth, summary', () => {
  const { session, clock } = makeSession();
  const events = [];
  for (const e of ['start', 'question', 'guess', 'answered', 'finish']) session.on(e, (p) => events.push([e, p]));

  assert.equal(session.phase, 'ready');
  assert.equal(session.currentPrompt, null);
  session.start();
  assert.equal(session.phase, 'question');
  assert.equal(session.currentPrompt.id, 'p1');

  clock.advance(5_000); // half the time left
  const r1 = session.submit('merced');
  assert.equal(r1.status, 'correct');
  assert.equal(r1.result.basePoints, 1000);
  assert.equal(r1.result.speedBonus, 100); // 1000 * 0.2 * 0.5
  assert.equal(r1.result.points, 1100);
  assert.equal(r1.result.timeTakenMs, 5_000);
  assert.equal(session.phase, 'answered');
  assert.equal(session.score, 1100);
  assert.equal(session.depth, 110);

  session.next();
  assert.equal(session.currentPrompt.id, 'p2');
  assert.equal(session.submit('Langsen').status, 'correct'); // typo, instant: full 20% bonus
  assert.equal(session.score, 1100 + 120);

  session.next();
  assert.equal(session.phase, 'finished');
  assert.equal(session.currentPrompt, null);

  const s = session.summary();
  assert.equal(s.score, 1220);
  assert.equal(s.depth, 122);
  assert.equal(s.layer.name, 'Eucalyptus roots');
  assert.equal(s.correctCount, 2);
  assert.equal(s.totalQuestions, 2);
  assert.deepEqual(s.rarityCounts, { common: 1, uncommon: 0, rare: 0, legendary: 1 });

  const names = events.map(([e]) => e);
  assert.deepEqual(names, ['start', 'question', 'guess', 'answered', 'question', 'guess', 'answered', 'finish']);
  const answered = events.find(([e]) => e === 'answered')[1];
  assert.deepEqual(
    answered.otherAnswers.map((a) => a.text),
    ['UC Irvine'],
  );
  assert.equal(events.at(-1)[1].score, 1220);
});

test('wrong, repeat, ambiguous-free and empty guesses keep the question open', () => {
  const { session } = makeSession();
  session.start();
  assert.equal(session.submit('').status, 'empty');
  assert.equal(session.submit('UCLA').status, 'incorrect');
  assert.equal(session.submit(' ucla ').status, 'repeat');
  assert.equal(session.phase, 'question');
  const r = session.submit('UCI');
  assert.deepEqual(r.result.wrongGuesses, ['UCLA']);
});

test('ambiguous guesses are reported', () => {
  const prompt = {
    id: 'amb',
    text: 'x',
    category: 'x',
    answers: [
      { text: 'Laguna Hills', rarity: 'rare' },
      { text: 'Laguna Mills', rarity: 'rare' },
    ],
  };
  const s = new GameSession({ prompts: [prompt] });
  s.start();
  assert.equal(s.submit('Laguna Kills').status, 'ambiguous');
});

test('tick times out the question and scores 0', () => {
  const { session, clock } = makeSession();
  const ticks = [];
  session.on('tick', (p) => ticks.push(p.remainingMs));
  session.start();
  clock.advance(4_000);
  assert.equal(session.tick(), 6_000);
  session.submit('UCLA');
  clock.advance(6_000);
  assert.equal(session.tick(), 0);
  assert.equal(session.phase, 'answered');
  assert.deepEqual(ticks, [6_000, 0]);
  const [res] = session.results;
  assert.equal(res.outcome, 'timeout');
  assert.equal(res.points, 0);
  assert.equal(res.answer, null);
  assert.deepEqual(res.wrongGuesses, ['UCLA']);
  assert.equal(session.tick(), 0); // safe outside a question
  assert.equal(session.results.length, 1);
});

test('submitting after the deadline counts as a timeout', () => {
  const { session, clock } = makeSession();
  session.start();
  clock.advance(10_001);
  assert.deepEqual(session.submit('UCI'), { status: 'timeout' });
  assert.equal(session.score, 0);
  assert.equal(session.phase, 'answered');
});

test('speed bonus can be turned off', () => {
  const { session } = makeSession({ speedBonusMax: 0 });
  session.start();
  assert.equal(session.submit('UCI').result.points, 100);
});

test('actions in the wrong phase throw', () => {
  const { session } = makeSession();
  assert.throws(() => session.submit('x'), /Cannot submit/);
  assert.throws(() => session.next(), /Cannot next/);
  session.start();
  assert.throws(() => session.start(), /Cannot start/);
  assert.throws(() => session.next(), /Cannot next/);
  session.submit('UCI');
  assert.throws(() => session.submit('UCI'), /Cannot submit/);
});

test('on() validates events and returns an unsubscribe function', () => {
  const { session } = makeSession();
  assert.throws(() => session.on('nope', () => {}), /Unknown event/);
  let calls = 0;
  const off = session.on('question', () => calls++);
  session.start();
  off();
  session.submit('UCI');
  session.next();
  assert.equal(calls, 1);
});

test('summary results are copies', () => {
  const { session } = makeSession();
  session.start();
  session.submit('nope');
  session.submit('UCI');
  const s = session.summary();
  s.results[0].wrongGuesses.push('hack');
  assert.deepEqual(session.results[0].wrongGuesses, ['nope']);
});
