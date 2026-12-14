# Contracts between the parts

Each part may import only from another part's `index.js`. If you need something that isn't exported, ask its owner to add it rather than reaching into their files. Changing anything on this page needs a pull request approved by the owner of every part it affects.

## Prompt (Part 2 produces, Part 1 consumes)

```js
{
  id: 'uci-libraries',              // unique, kebab-case, never reused
  text: 'Name a UCI library.',      // shown to the player
  category: 'Campus',               // free text, used for grouping and filters
  answers: [
    { text: 'Langson Library', aliases: ['Langson'], rarity: 'common' },
    { text: 'Grunigen Medical Library', rarity: 'legendary' },
  ],
}
```

- `rarity` is one of `common`, `uncommon`, `rare`, `legendary`.
- Matching ignores case, punctuation, accents, `&` vs `and`, and a leading "the", "a" or "an". You don't need aliases for those.
- Matching forgives one typo for words of 5 to 8 characters and two typos for 9 or more. Shorter answers (like `UCI`) must be exact.
- No two answers in a prompt may share a text or alias after normalization.
- `validatePrompt(prompt)` from `src/engine/index.js` returns a list of problems. It must return `[]` for every prompt. `tests/content/prompts.test.js` checks this.

## Content API (Part 2 exports from `src/content/index.js`)

| Export | Returns |
| --- | --- |
| `ROUND_LENGTH` | Number of prompts per round (7). |
| `getAllPrompts()` | Every prompt. |
| `getDailyPrompts(date?)` | The `ROUND_LENGTH` prompts for that day's round. Same for every player on the same day (Pacific time). |
| `getPracticePrompts({ count?, category? })` | Prompts for a practice round. |

## Engine API (Part 1 exports from `src/engine/index.js`)

### `new GameSession({ prompts, config?, now? })`

- `prompts`: array of Prompt, played in order. Invalid prompts or duplicate ids throw.
- `config.timeLimitMs`: time per prompt. Default `25000`.
- `config.speedBonusMax`: maximum speed bonus as a fraction of base points. Default `0.2`. Use `0` to turn it off.
- `now`: clock function, for tests. Default `Date.now`.

### Methods

| Method | Phase | Effect |
| --- | --- | --- |
| `start()` | `ready` | Opens the first prompt. |
| `submit(text)` | `question` | Returns `{ status }`, where status is `correct`, `incorrect`, `ambiguous`, `repeat`, `empty` or `timeout`. On `correct` it also returns `result`. |
| `tick()` | any | Call about every 100 ms. Emits `tick` and ends the prompt when time runs out. |
| `next()` | `answered` | Opens the next prompt, or finishes the round. |
| `summary()` | any | `{ score, depth, layer, correctCount, totalQuestions, rarityCounts, results }` |
| `timeRemaining()` | any | Milliseconds left on the current prompt. |
| `on(event, handler)` | any | Subscribes and returns an unsubscribe function. |

Calling a method in the wrong phase throws.

Read-only properties: `phase` (`ready`, `question`, `answered`, `finished`), `questionIndex`, `currentPrompt`, `score`, `depth`, `results`, `totalQuestions`.

### Events

| Event | Payload |
| --- | --- |
| `start` | `{ totalQuestions, config }` |
| `question` | `{ index, totalQuestions, prompt: { id, text, category }, limitMs }` (answers are not included) |
| `tick` | `{ remainingMs, limitMs }` |
| `guess` | `{ guess, status, exact? }` |
| `answered` | `{ index, result, score, depth, layer, isLast, otherAnswers }`. `otherAnswers` is sorted rarest first. |
| `finish` | same shape as `summary()` |

### Scoring

| Rarity | Points |
| --- | --- |
| common | 100 |
| uncommon | 250 |
| rare | 500 |
| legendary | 1000 |

Speed bonus = `floor(base × speedBonusMax × timeLeft / timeLimit)`. A timeout scores 0. Depth in metres = `floor(score / 10)`. `LAYERS` lists the named layers and the depth each starts at. `layerForDepth(depth)` returns the deepest one reached.

Helpers also exported: `normalize`, `matchAnswer`, `editDistance`, `typoAllowance`, `RARITY_POINTS`, `RARITIES`, `POINTS_PER_METRE`, `LAYERS`, `basePoints`, `speedBonus`, `depthForScore`, `layerForDepth`, `validatePrompt`, `DEFAULT_CONFIG`.

Type definitions (JSDoc) are in [`src/engine/types.js`](../src/engine/types.js).
