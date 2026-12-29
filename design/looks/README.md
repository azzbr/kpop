# Three looks for Fun Quest Arcade

The family asked for all three designs to be built, so they can be tried on the real iPad and one chosen.

| Look | id | Folder | Design (open in a browser) | Branch |
|---|---|---|---|---|
| A · Paper Town | `paper` | `kpop-quiz/src/looks/paper/` | `A-paper-town.html` | `claude/look-paper-town` |
| B · Night Market | `market` | `kpop-quiz/src/looks/market/` | `B-night-market.html` | `claude/look-night-market` |
| C · Big Shapes | `shapes` | `kpop-quiz/src/looks/shapes/` | `C-big-shapes.html` | `claude/look-big-shapes` |

The designs show one iPad page (834 × 1194) and set the direction: the idea, the colours, the letters, the drawing style. They are not the whole job: the real page also has to work with real progress, on every screen size, and look finished all the way down.

`?look=paper`, `?look=market` or `?look=shapes` switches a look on for this device; `?look=classic` goes back. Nobody sees a look by accident.

## What one look is

Everything lives in the look's own folder, plus one browser test file of its own (`e2e/look-<id>.spec.ts`). The three looks are built side by side, so **don't change files outside your folder**. If something shared is really in the way (a missing value in `useHome`, a frame class), keep that change tiny, and name it in your report.

- `look.ts`: name, colours, and `ready`. Set `ready: true` as the last step, when it is finished: then the Grown-ups corner offers it.
- `Welcome.tsx`: the first screen. Its behaviour comes from `useWelcome()` (`src/components/home/useWelcome.ts`).
- `Home.tsx`: the home page. Everything it shows and does comes from `useHome()` (`src/components/home/useHome.ts`). Don't copy rules out of it.
- `skin.css`: fonts (bundled already) and the frame round the games: `.fq-screen`, `.fq-game`, `.fq-bar`, `.fq-back`, `.fq-round`, `.fq-title`, `.fq-card`, `.fq-play`, `.fq-quiet`, `.fq-score`, `.fq-room`. Every selector starts with `[data-look="<id>"]`; keyframes are called `<id>-…`. Text inside these frames is white and pale violet, so their surfaces stay dark enough for it (4.5 : 1).
- `art/`: the drawings, as SVG components.

## What goes on the home page

1. Her name and title, coins, stars (`4 / 78`), the day streak.
2. The featured game (`home.featured`, a different one each day), large, with its own drawing and a Play button.
3. Carry on (`home.recent`) and My favourites. Both can be empty: a new player has neither.
4. Today's challenge (open and done), the game of the week, Surprise me.
5. Every section and every game in `home.sections`: on the page, or as a room behind a button (`home.openRoom(id)`, `home.room`, `home.closeRoom`). A game shows its name, picture, stars and best score, and says when it is new, the game of the week, or mastered (3 stars).
6. Her pet with its line, or a way to get one.
7. `<EventBanner />` while a season is on. It is winter until 6 January, so a touch of snow in the look's own style is welcome; try `/?look=<id>` as it is today, and with the clock on a day in February.
8. At the end: back to Welcome, 👪 Grown-ups, Get the app, 🍎 Teacher, "New things have arrived" and `<TeacherGate home={home} />`. The live count (`components/ui/OnlineCount`, loaded lazily) goes near the top.

Marks the shared tests look for (`e2e/looks.spec.ts`; the pages standing in today pass them):
`data-testid="home"` on the page, `data-game="<id>"` on each play button, `data-room="<category>"` on a button that opens a room and `data-back` on the room's Back button, `data-testid` `home-daily`, `weekly-card`, `home-surprise`; labels "Add … to favourites" / "Remove … from favourites"; "Grown-ups". On Welcome: `#player-name` in a form with a submit button, buttons labelled `F`, `Q`, `A`, `Joystick`, and Secret HQ. DJ mode says so in words.

## How good it has to be

It should feel like a children's app somebody loves, not like a web page with a theme.

- **Drawn, not emoji.** Every game gets its own picture in the look's style, and it shows the real game (gems for Gem Match, a robot for Robo Quest). 36 tiles plus the five games inside menus. Draw them by hand as SVG from a small set of shapes and colours. No generated images, no icon packs, no paid tools.
- **Two characters of our own**: Bop, the little joystick friend with the red ball, and the cloud cat. Give them something to do: they blink, look at the finger, react to a tap. If she has a pet, it is her pet that is on the page (`home.pet`), so draw all six kinds in the look's style.
- **Nothing borrowed**: no characters, logos or art from other games or films.
- **Alive but calm**: a few well-made movements (the page arriving, a press, a star filling). `transform` and `opacity` only, 60 fps on an iPad, nothing that never stops moving near text. With "reduce motion" on, everything stands still and still looks good.
- **Easy to read for a 10-year-old**: body text 16 px or more, contrast 4.5 : 1, one clear thing to press first. Buttons 48 px or more. Plain, friendly words; no text inside pictures.
- **Every shape of screen**: iPad upright and sideways, iPad Pro, phone from 360 px. Sideways is its own layout, not a stretched column. Respect the safe areas.
- **Works for everyone**: real buttons and headings, names on pictures that say something, `aria-hidden` on decoration, a visible focus ring.
- **Light**: the look's own files (without fonts) under 150 kB gzipped. No new packages. Nothing from another site: the security rules block it.
- **Long names, big numbers**: try "Maximiliana-Alexandra", 128,450 coins, 78 / 78 stars, everything new, everything mastered, 20 favourites.

## Checks before it is finished

`npx tsc -b`, `npm run lint`, `npm test`, `npm run build`, the shared and own browser tests, then a push: GitHub Actions runs everything in Safari's and Chrome's engines (about 40 minutes). Look at your own screenshots at every size, next to the design, and fix what looks weak. Then `ready: true`.

`main` is the live site. **Nothing goes there, and no pull request is opened, without the family's yes.**
