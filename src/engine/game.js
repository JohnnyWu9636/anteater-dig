// Part 1 · Game engine — the round state machine.
//
// A GameSession runs one round: a fixed list of prompts, each with a time
// limit. The UI drives it by calling start(), submit(), tick() and next(),
// and listens for events. The session never touches the DOM or real timers,
// so it runs the same in the browser, in Node and in tests.
//
// Phases:
//   'ready'    -> start()          -> 'question'
//   'question' -> submit() correct -> 'answered'
//   'question' -> tick() timed out -> 'answered'
//   'answered' -> next()           -> 'question' | 'finished'

import { validatePrompt } from './validate.js';
import { buildIndex, matchAnswer } from './matcher.js';
import { normalize } from './normalize.js';
import { RARITIES, basePoints, speedBonus, depthForScore, layerForDepth } from './scoring.js';

export const DEFAULT_CONFIG = Object.freeze({
  /** Time per prompt, in milliseconds. */
  timeLimitMs: 25_000,
  /** Largest speed bonus, as a fraction of base points. 0 turns it off. */
  speedBonusMax: 0.2,
});

const EVENTS = ['start', 'tick', 'guess', 'answered', 'question', 'finish'];

export class GameSession {
  /**
   * @param {object} options
   * @param {import('./types.js').Prompt[]} options.prompts  Prompts for this round, in order.
   * @param {Partial<typeof DEFAULT_CONFIG>} [options.config]
   * @param {() => number} [options.now]  Clock in ms. Defaults to Date.now; tests inject a fake.
   */
  constructor({ prompts, config = {}, now = () => Date.now() } = {}) {
    if (!Array.isArray(prompts) || prompts.length === 0) {
      throw new Error('GameSession needs a non-empty array of prompts');
    }
    const seen = new Set();
    for (const prompt of prompts) {
      const errors = validatePrompt(prompt);
      if (errors.length) throw new Error(`Invalid prompt "${prompt?.id}": ${errors.join('; ')}`);
      if (seen.has(prompt.id)) throw new Error(`Duplicate prompt id in round: ${prompt.id}`);
      seen.add(prompt.id);
    }

    this.config = { ...DEFAULT_CONFIG, ...config };
    if (!(this.config.timeLimitMs > 0)) throw new Error('timeLimitMs must be > 0');
    if (!(this.config.speedBonusMax >= 0)) throw new Error('speedBonusMax must be >= 0');

    this._prompts = prompts.map((p) => structuredClone(p));
    this._indexes = this._prompts.map(buildIndex);
    this._now = now;
    this._listeners = new Map(EVENTS.map((e) => [e, new Set()]));

    this.phase = 'ready';
    this.questionIndex = -1;
    this.score = 0;
    /** @type {import('./types.js').QuestionResult[]} */
    this.results = [];
    this._questionStartedAt = 0;
    this._wrongGuesses = [];
    this._seenGuesses = new Set();
  }

  // ---------------------------------------------------------------- events

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   * Events: start, question, tick, guess, answered, finish.
   * @param {string} event
   * @param {(payload: any) => void} handler
   */
  on(event, handler) {
    const set = this._listeners.get(event);
    if (!set) throw new Error(`Unknown event: ${event}`);
    set.add(handler);
    return () => set.delete(handler);
  }

  _emit(event, payload) {
    for (const handler of this._listeners.get(event)) handler(payload);
  }

  // --------------------------------------------------------------- getters

  get totalQuestions() {
    return this._prompts.length;
  }

  /** The current prompt, or null outside a question. */
  get currentPrompt() {
    return this.phase === 'question' || this.phase === 'answered' ? this._prompts[this.questionIndex] : null;
  }

  get depth() {
    return depthForScore(this.score);
  }

  /** Milliseconds left on the current question (0 when not in a question). */
  timeRemaining() {
    if (this.phase !== 'question') return 0;
    const elapsed = this._now() - this._questionStartedAt;
    return Math.max(this.config.timeLimitMs - elapsed, 0);
  }

  // --------------------------------------------------------------- actions

  /** Begin the round and show the first prompt. */
  start() {
    this._assertPhase('ready', 'start');
    this._emit('start', { totalQuestions: this.totalQuestions, config: { ...this.config } });
    this._beginQuestion(0);
  }

  /**
   * Submit a guess for the current prompt.
   *
   * Result `status` is one of:
   *  - 'correct'   accepted; the question is now answered.
   *  - 'incorrect' not an accepted answer; keep guessing.
   *  - 'ambiguous' a typo that is close to two answers; be more specific.
   *  - 'repeat'    the same (normalized) wrong guess was already tried.
   *  - 'empty'     blank input; ignored.
   *  - 'timeout'   time had already run out; the question is now answered.
   *
   * @param {string} guess
   */
  submit(guess) {
    this._assertPhase('question', 'submit');
    if (this.timeRemaining() <= 0) {
      this._timeout();
      return { status: 'timeout' };
    }

    const prompt = this._prompts[this.questionIndex];
    const match = matchAnswer(guess, prompt, this._indexes[this.questionIndex]);

    if (match.matched) {
      const remaining = this.timeRemaining();
      const base = basePoints(match.answer.rarity);
      const bonus = speedBonus(base, remaining, this.config.timeLimitMs, this.config.speedBonusMax);
      const result = {
        promptId: prompt.id,
        outcome: 'correct',
        answer: match.answer,
        guess,
        basePoints: base,
        speedBonus: bonus,
        points: base + bonus,
        timeTakenMs: this.config.timeLimitMs - remaining,
        wrongGuesses: [...this._wrongGuesses],
      };
      this._emit('guess', { guess, status: 'correct', exact: match.exact });
      this._finishQuestion(result);
      return { status: 'correct', exact: match.exact, result };
    }

    if (match.reason === 'empty') return { status: 'empty' };

    const key = normalize(guess);
    if (this._seenGuesses.has(key)) {
      this._emit('guess', { guess, status: 'repeat' });
      return { status: 'repeat' };
    }
    this._seenGuesses.add(key);
    this._wrongGuesses.push(guess);
    const status = match.reason === 'ambiguous' ? 'ambiguous' : 'incorrect';
    this._emit('guess', { guess, status });
    return { status };
  }

  /**
   * Call regularly (e.g. every 100 ms or each animation frame) while a
   * question is open. Emits 'tick' and ends the question when time runs out.
   * Safe to call in any phase.
   * @returns {number} ms remaining
   */
  tick() {
    if (this.phase !== 'question') return 0;
    const remaining = this.timeRemaining();
    this._emit('tick', { remainingMs: remaining, limitMs: this.config.timeLimitMs });
    if (remaining <= 0) this._timeout();
    return remaining;
  }

  /** Move on from an answered question to the next one, or finish. */
  next() {
    this._assertPhase('answered', 'next');
    if (this.questionIndex + 1 < this.totalQuestions) {
      this._beginQuestion(this.questionIndex + 1);
    } else {
      this.phase = 'finished';
      this._emit('finish', this.summary());
    }
  }

  /** Final (or running) totals for the round. */
  summary() {
    const depth = this.depth;
    const rarityCounts = Object.fromEntries(RARITIES.map((r) => [r, 0]));
    for (const r of this.results) if (r.answer) rarityCounts[r.answer.rarity] += 1;
    return {
      score: this.score,
      depth,
      layer: layerForDepth(depth),
      correctCount: this.results.filter((r) => r.outcome === 'correct').length,
      totalQuestions: this.totalQuestions,
      rarityCounts,
      results: this.results.map((r) => ({ ...r, wrongGuesses: [...r.wrongGuesses] })),
    };
  }

  // -------------------------------------------------------------- internal

  _beginQuestion(index) {
    this.questionIndex = index;
    this.phase = 'question';
    this._questionStartedAt = this._now();
    this._wrongGuesses = [];
    this._seenGuesses = new Set();
    const prompt = this._prompts[index];
    this._emit('question', {
      index,
      totalQuestions: this.totalQuestions,
      prompt: { id: prompt.id, text: prompt.text, category: prompt.category },
      limitMs: this.config.timeLimitMs,
    });
  }

  _timeout() {
    const prompt = this._prompts[this.questionIndex];
    this._finishQuestion({
      promptId: prompt.id,
      outcome: 'timeout',
      answer: null,
      guess: null,
      basePoints: 0,
      speedBonus: 0,
      points: 0,
      timeTakenMs: this.config.timeLimitMs,
      wrongGuesses: [...this._wrongGuesses],
    });
  }

  _finishQuestion(result) {
    this.results.push(result);
    this.score += result.points;
    this.phase = 'answered';
    const prompt = this._prompts[this.questionIndex];
    this._emit('answered', {
      index: this.questionIndex,
      result,
      score: this.score,
      depth: this.depth,
      layer: layerForDepth(this.depth),
      isLast: this.questionIndex === this.totalQuestions - 1,
      // Show players what else would have counted, rarest first.
      otherAnswers: [...prompt.answers]
        .filter((a) => a !== result.answer && a.text !== result.answer?.text)
        .sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity)),
    });
  }

  _assertPhase(expected, action) {
    if (this.phase !== expected) {
      throw new Error(`Cannot ${action}() during phase "${this.phase}" (expected "${expected}")`);
    }
  }
}
