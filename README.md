# Anteater Dig

A daily trivia game for UC Irvine students. Each round gives you seven prompts about UCI, Irvine and Orange County, like *"Name a UCI library"*, with 25 seconds each. Any correct answer counts, but **rarer answers score more and dig your anteater deeper** under Aldrich Park. Say "Langson Library" and you scratch the surface. Say "Grunigen Medical Library" and you hit the fossil layer.

It runs entirely in the browser (plain HTML and JavaScript modules, no build step), so it can be hosted for free on GitHub Pages.

## Play it locally

```bash
git clone https://github.com/JohnnyWu9636/anteater-dig.git
cd anteater-dig
npm start          # serves the folder at http://localhost:3000
npm test           # runs every test (Node 20 or newer)
```

Opening `index.html` directly from disk will not work, because browsers block ES modules on `file://`. Use `npm start` or any static file server.

## The three parts

The game is split into three parts with clear boundaries. Each part lives in its own folder, has its own tests, and talks to the others only through the public API described in [docs/CONTRACTS.md](docs/CONTRACTS.md).

| Part | Folder | Owner | What it does |
| --- | --- | --- | --- |
| **1. Game engine** | [`src/engine/`](src/engine/) | [JohnnyWu9636](https://github.com/JohnnyWu9636) | Runs a round: timer, answer matching with typo tolerance, rarity scoring, speed bonus, depth and layers. Pure JavaScript with no DOM, fully unit-tested. |
| **2. Content and daily rotation** | [`src/content/`](src/content/) | *open* | The UCI and Irvine prompt bank, answer lists, aliases and rarity tiers, and which prompts appear on which day. |
| **3. Interface and features** | [`src/ui/`](src/ui/) | *open* | Every screen the player sees, sharing results, saved stats and streaks, a pass-the-phone party mode, and deploying to GitHub Pages. |

```
index.html             entry page, loads src/ui/app.js
src/
  engine/              Part 1: game rules (no DOM)
  content/             Part 2: prompts and daily selection
    prompts/           prompt packs
  ui/                  Part 3: screens, styles, sharing
tests/
  engine/  content/  ui/
docs/CONTRACTS.md      the interfaces between the parts
```

How the parts fit together:

```
content.getDailyPrompts()  ──►  ui creates new GameSession({ prompts })
                                 ui calls start / submit / tick / next
                                 engine emits question / tick / answered / finish
                                 ui renders those events
```

## Status

- **Part 1, game engine:** done and fully unit-tested.
- **Part 2, content:** a starter pack of 8 prompts and a placeholder daily picker, so the game is playable today.
- **Part 3, interface:** a bare placeholder UI so the game is playable today.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: work on a branch, stay inside your part's folder, keep `npm test` green, and open a pull request.

## Credits

Anteater Dig is an original game. Its "rarer answers score more" format is inspired by daily trivia games such as Krillion. It is a student project and is not affiliated with or endorsed by the University of California, Irvine.

## License

[MIT](LICENSE)
