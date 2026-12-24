# workout

[![GitHub Pages](https://img.shields.io/badge/GitHub-Pages-blue?logo=github)](https://moltaire.github.io/workout/)

Adaptive home workouts in the browser, for my personal use. No account, no subscription, no build step; data stays on the device.

Each session trains push, pull, legs and core in 15 to 40 minutes, using whatever equipment is around. Targets go up as you get stronger, and exercises can be swapped, skipped or vetoed. A short breathing exercise is there for after a workout or a rest day.

## Use

Open the [app](https://moltaire.github.io/workout/) on a phone and add it to the home screen: that enables offline use and makes the browser less likely to clear the data. Export a backup from Settings now and then.

To look around first, open the [demo](https://moltaire.github.io/workout/?demo). It comes with a few weeks of example workouts and saves nothing. [Breathe](https://moltaire.github.io/workout/?breathe) is the breathing exercise as a page of its own.

## Files

| File | Purpose |
|---|---|
| `index.html` | Screens |
| `engine.js` | Planning, progression, running a workout |
| `catalog.js` | Exercises, ladders, cues, sources |
| `themes.js` | Colour schemes |
| `pictos.js` | Pictograms for movements and equipment |
| `store.js` | Saving, backup and import |
| `demo.js` | Example data for `?demo` |
| `sw.js` | Offline support |

Why it works this way: [ADR 0001](docs/adr/0001-home-workout-app.md). All exercises: [catalogue](docs/catalogue.md). Ideas for later: [backlog](docs/backlog.md).

## Develop

```bash
python3 -m http.server 8123
```

```bash
node tests.js
```

After editing `catalog.js`, this checks it and rebuilds the catalogue page:

```bash
node tools/build-catalogue-doc.js
```

Before publishing a change, raise `V` in `sw.js` and every `?v=` in `index.html` together. That keeps phones from mixing old and new files; the tests check that they match. Settings shows this number as the version. Tag the published commit with the same number, for example `v24`. Work happens on `main`; anything that takes several days gets its own branch.

Not medical advice.
