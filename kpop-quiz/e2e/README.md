# End-to-end tests (Playwright)

These tests drive the real production build (`npm run build` + `vite preview` on port 4173) in a
browser at iPad size. Playwright starts the server for you.

## Run locally

```bash
cd kpop-quiz
npx playwright install webkit chromium   # once (skip in sandboxes that already ship browsers)
npm run test:e2e                          # all projects
npm run test:e2e:chromium                 # iPad + desktop Chromium only
npx playwright test e2e/quizParty.spec.ts --project=ipad-chromium   # one file
npx playwright show-report                # open the last HTML report
```

## Projects

| Project | Browser | Device |
|---|---|---|
| `ipad-webkit` | WebKit (Safari's engine) | iPad Pro 11, touch |
| `ipad-chromium` | Chromium | iPad Pro 11, touch |
| `desktop-chromium` | Chromium | Desktop Chrome |

**WebKit runs in CI.** Some dev sandboxes can't download WebKit, so `.github/workflows/e2e.yml`
runs every project (including `ipad-webkit`) on each pull request and push to `main`, and uploads
the HTML report when something fails.

## The specs

- `smoke.spec.ts` — opens every tile on the grid (teacher tiles too), checks for errors and
  sideways overflow, and that Back returns to the grid.
- `progress.spec.ts` — save migration from version 1, and the one-time import of old localStorage keys.
- `paperClash.spec.ts` — uses the `?debug&seed=42` hook (`window.__game`) to play a loop and a crash.
- `looks.spec.ts` — the same checks on the classic pages and on every look (`?look=…`): all games reachable,
  sizes, secrets, nothing loaded from another site. A look's own details go in `look-<id>.spec.ts`.
- `look-islands-arena.spec.ts` — Friends Arena in the look of the two worlds: heroes, codes, clubs, locks, sizes.
- `wordGuess.spec.ts` — a daily guess is restored after a reload.
- `quizParty.spec.ts` — Friends Arena with `?localroom` (BroadcastChannel between pages of one
  browser context): a host and two players play Classic and Gold Rush.
- `brainBlitz.spec.ts` — two players through five mixed Brain Blitz rounds (`window.__blitz` on the host gives the answers).
- `rushRunner.spec.ts` — the 3D city through its `?debug` hook (`window.__rush`); skipped in browsers without WebGL 2, which get the classic runner.
- `ninjaSlice.spec.ts` — the teaching round with real swipes, a bomb, the end of a round, turning the iPad (`window.__ninja`).
- `gemMatch.spec.ts` — Gem Match levels (swipe, tap, win, next level opens) and the 60-second game (`window.__gems`).
- `rebuiltGames.spec.ts` — Snake Arena, Quiz Tower Defense and Cube Crunch (`window.__game`).
- `newGames.spec.ts` — Pocket Golf, Cloud Café, Word Garden and Tiny Town with real drags and taps (`__golf`, `__cafe`, `__garden`, `__town`).
- `ludo.spec.ts` — Ludo: choosing who plays, throwing, picking a piece, a wish, keeping a game (all with `?flat`, the drawn board), one turn on the 3D table (skipped without WebGL 2) and an online game with two devices (`__ludo`).
- `myProjects.spec.ts` — My Future Projects: plan, draw, tick, launch, reload, delete.
- `firstSwipe.spec.ts` — the first swipe after Start reaches a swipe game, and a double tap on Start is not a move in a tap game.

The preview server sends the live site's security headers (from `netlify.toml`), so a blocked file shows up here first.

Each test starts with empty localStorage (`openApp` in `helpers.ts`). Prefer waiting on
locators/`expect.poll` over fixed sleeps.
