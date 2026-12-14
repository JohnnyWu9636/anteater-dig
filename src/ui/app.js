// Part 3 · Interface — placeholder screens.
//
// This is a bare-bones UI so the game is playable while Part 3 is being
// built. Part 3 owns src/ui/ and is expected to replace this file with real
// screens (title, how-to-play, question, results, stats, party mode).
//
// It only uses the public APIs of the other parts:
//   engine:  GameSession (src/engine/index.js)
//   content: getDailyPrompts (src/content/index.js)

import { GameSession } from '../engine/index.js';
import { getDailyPrompts } from '../content/index.js';
import { shareText } from './share.js';

const app = document.getElementById('app');
const TICK_MS = 100;

/** Create an element: h('p', { class: 'x' }, 'text', child, ...) */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (const c of children) el.append(c);
  return el;
}

function show(...nodes) {
  app.replaceChildren(...nodes);
}

function titleScreen() {
  show(
    h('h1', {}, 'Anteater Dig'),
    h('p', {}, 'Seven UCI and Irvine prompts, 25 seconds each. Any right answer counts, but rarer answers dig deeper.'),
    h('button', { onclick: startRound, autofocus: '' }, 'Start digging'),
  );
}

function startRound() {
  const session = new GameSession({ prompts: getDailyPrompts() });
  const timer = setInterval(() => session.tick(), TICK_MS);

  const header = h('p', { class: 'meta' });
  const promptText = h('h2');
  const clock = h('p', { class: 'clock' });
  const feedback = h('p', { class: 'feedback' });
  const input = h('input', { type: 'text', autocomplete: 'off', 'aria-label': 'Your answer' });
  const form = h('form', {}, input, h('button', { type: 'submit' }, 'Dig'));
  const reveal = h('div', { class: 'reveal' });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (session.phase !== 'question') return;
    const { status } = session.submit(input.value);
    const messages = {
      incorrect: 'Not on the list. Try another.',
      ambiguous: 'Close to more than one answer. Be more specific.',
      repeat: 'You already tried that.',
    };
    if (messages[status]) feedback.textContent = messages[status];
    input.value = '';
  });

  session.on('question', ({ index, totalQuestions, prompt }) => {
    header.textContent = `Question ${index + 1} of ${totalQuestions} · ${prompt.category} · ${session.depth} m deep`;
    promptText.textContent = prompt.text;
    feedback.textContent = '';
    reveal.replaceChildren();
    form.hidden = false;
    show(header, promptText, clock, form, feedback, reveal);
    input.focus();
  });

  session.on('tick', ({ remainingMs }) => {
    clock.textContent = `${Math.ceil(remainingMs / 1000)}s`;
  });

  session.on('answered', ({ result, depth, otherAnswers, isLast }) => {
    form.hidden = true;
    clock.textContent = '';
    feedback.textContent =
      result.outcome === 'correct'
        ? `${result.answer.text}: ${result.answer.rarity}! +${result.points} pts (now ${depth} m deep)`
        : 'Time’s up!';
    const rarest = otherAnswers.slice(0, 5).map((a) => `${a.text} (${a.rarity})`).join(', ');
    const nextBtn = h('button', { onclick: () => session.next() }, isLast ? 'See results' : 'Next');
    reveal.replaceChildren(h('p', {}, `Other answers: ${rarest}`), nextBtn);
    nextBtn.focus();
  });

  session.on('finish', (summary) => {
    clearInterval(timer);
    const text = shareText(summary);
    show(
      h('h1', {}, `${summary.depth} m deep`),
      h('p', {}, `You reached the ${summary.layer.name} with ${summary.score} points.`),
      h('pre', {}, text),
      h('button', { onclick: () => navigator.clipboard?.writeText(text) }, 'Copy result'),
      h('button', { onclick: titleScreen }, 'Back to start'),
    );
  });

  session.start();
}

titleScreen();
