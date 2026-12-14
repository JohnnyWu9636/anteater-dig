# Contributing

Anteater Dig is built by three people, each owning one part. See the table in the [README](README.md#the-three-parts).

## Getting set up

1. Ask the repo owner to add you as a collaborator, then accept the invite from your GitHub email.
2. Clone the repo and check that tests pass:

   ```bash
   git clone https://github.com/JohnnyWu9636/anteater-dig.git
   cd anteater-dig
   npm test
   npm start   # play at http://localhost:3000
   ```

   No `npm install` is needed. There are no dependencies.

## Workflow

1. Create a branch named after your part, like `content/daily-rotation` or `ui/results-screen`.
2. Work inside your part's folder (`src/<part>/` and `tests/<part>/`). Run just your tests with `npm run test:engine`, `npm run test:content` or `npm run test:ui`.
3. Run `npm test` before you push. CI runs it on every pull request.
4. Open a pull request into `main`, and describe what changed and how you tested it.
5. Merge once tests pass. If your change touches another part's folder or [docs/CONTRACTS.md](docs/CONTRACTS.md), wait for that part's owner to approve.

Small, frequent pull requests make your commit history easy to point to on a resume.

## Rules of the road

- Import other parts only through their `index.js`.
- Plain JavaScript ES modules, no build step and no runtime dependencies. If you want a library, raise it with the team first.
- Logic that doesn't need the DOM goes in a DOM-free module with tests (see `src/ui/share.js` for an example).
- Keep content accurate. If you're not sure a fact about UCI or Irvine is right, check it or leave it out.
