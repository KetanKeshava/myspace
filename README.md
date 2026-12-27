# myspace

My portfolio: https://ketankeshava.github.io/myspace/

One set of 2,600 3D blocks rearranges itself as you scroll. Each arrangement explains a piece of work: LoRA adapters beside frozen weights, a night of sleep stages, test coverage as 100 columns, a Ticketdude ticket, and a skyline of the open source projects I've contributed to. At the end, the blocks spell whatever you type.

Built with Astro, TypeScript and Three.js.

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site into `dist/` |
| `npm run check` | Type-checks everything |
| `npm run refresh` | Updates the Substack posts and pull request data |

## Where things are

- `src/data/site.ts` holds all the writing: roles, projects, certifications, links.
- `src/scripts/shapes.ts` defines each block arrangement.
- `src/scripts/stage.ts` renders and animates them.
- `src/styles/site.css` has both color themes at the top.

## Deploying

Every push to `main` deploys to GitHub Pages, and a daily run picks up new posts. In the repository settings, Pages must use **GitHub Actions** as its source.

For a custom domain, set `SITE_URL` and `BASE_PATH=/` for the build step in `.github/workflows/deploy.yml`.

## Project pages

Each lives in `src/pages/` and is built from `CaseHero`, `Scene` and `Next`:

- `ticketdude.astro`
- `sleep-staging.astro`, with an interactive sensor-dropout demo in `DropoutDemo.astro`
- `advising-bot.astro`
- `animago.astro`

To add a figure, write it in `src/scripts/shapes.ts`, then register it in `src/scripts/stage.ts` (both palettes and `build`) and give it a ground color in `src/styles/site.css`.
