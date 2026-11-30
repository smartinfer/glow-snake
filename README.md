# Glow Snake Arcade

A colourful single-player snake game for the browser. You steer a glowing snake with the mouse or keyboard, eat food to grow, and outlast three computer snakes in a science-fiction arena. It has music in three styles, sound effects, and a best score saved on your device.

![Glow Snake Arcade start screen](docs/screenshot.png)

## Play it locally

Requires Node.js 22 (22.23.2 or a later 22.x release, as pinned in `package.json`).

```sh
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```sh
npm test           # run the test suite (193 tests)
npm run typecheck  # TypeScript check
npm run build      # production build in dist/
npm run preview    # serve the production build
```

**Controls.** Move the mouse to steer, or use the arrow keys or WASD. Eat glowing food for +10 points; every 30 points earns an extra life. Hitting another snake or the arena wall costs a life. After respawning you are protected for two seconds.

Everything runs in the browser: no account, server or network connection. The music is composed in code and synthesised in the browser with Web Audio; credits and licence notices are in the game's **Credits & licences** dialog.

## How it was built

This game was built by **Monel** from a short written request (about 200 words). The owner answered 8 scoping questions, approved the [product requirements](docs/PRD.md) and approved a build plan of four parts. Monel then built it in Fast mode: it wrote a specification for each part, had it independently audited, wrote held-out acceptance tests, wrote the code, checked it and repaired a faulty test on its own. It accepted each part only when every check passed.

| | |
|---|---|
| Approved requirements to running game | 9 h 18 min, of which Monel worked 3 h 23 min |
| Code | 4,640 lines: 1,529 lines of game code and 3,111 lines of tests |
| Parts | 4, each accepted on its first build |
| Tests | 193 in this repository, plus 170 held-out acceptance tests run by Monel |
| Tokens | 50.4 million across 51 model sessions |
| Estimated cost at API list prices | about $66 (coding agents ran on subscription plans) |
| Owner interventions after plan approval | 3 |

Full details, including which model did what, token counts, the cost estimate, a timeline and the interventions, are in [METRICS.md](METRICS.md). Each part's build report is in [docs/ccfd/](docs/ccfd/).

## Project layout

```
src/game/     rules: steering, collisions, spawning, computer snakes (no UI)
src/loop/     fixed-step game loop
src/input/    mouse and keyboard input
src/render/   canvas renderer, particles, viewport scaling
src/audio/    audio interface the game talks to
src/sound/    music tracks and sequencer, sound effects, Web Audio adapter
src/storage/  best score and preferences in localStorage, with fallback
src/app/      game session tying the parts together
src/ui/       React screens: start, HUD, game over, credits, notices
```

## Authors

- **Anjan Goswami**: product owner. Wrote the request, made the product decisions and approved the requirements and plan.
- **Monel**: designed, specified, built and verified the software.

## License

[MIT](LICENSE)
