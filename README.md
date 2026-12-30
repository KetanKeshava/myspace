# myspace

My portfolio: https://ketankeshav.in/

Scarlet, gold and candlelight, with large type and real evidence. Dark mode is a castle at night and light mode is parchment. Every project keeps its own color wherever it appears, in both themes. "How long do you have?" folds the home page to fit the answer, and `?time=1` or `?time=5` links straight to a shorter version.

Built with Astro and TypeScript. The drawings are SVG, generated at build time.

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
- `src/components/Art.astro` draws every figure, including the scannable ticket.
- `src/components/Career.astro`, `Seal.astro`, `Hourglass.astro`, `Emblem.astro`, `Letters.astro`, `Squares.astro` and `Small.astro` draw the job panels, wax seals, project losses and smaller project tiles.
- `src/components/Candles.astro` hangs the candles in the opening.
- `src/components/Map.astro` is the map of the site. Open it from the header, or type "I solemnly swear" on any page.
- `src/pages/match.astro` is The Seeker's Match, a game drawn on a canvas. `src/scripts/match.ts` holds the rules, `match-art.ts` the drawings, `match-sound.ts` the sounds and `match-owl.ts` the scorecard and message. The facts on the banners are in `src/data/match.ts`.
- A golden snitch lives on every page (`src/scripts/flutter.ts`), next to the owl. Anything marked `data-clear` makes both step aside (`src/scripts/clear.ts`). What it says when caught is in `src/data/secrets.ts`.
- The owl on every page answers questions about me. What it knows and how it decides is in `src/owl/brain.ts`, and `src/scripts/owl.ts` runs the window. `owl-worker/` is its optional helper for unusual questions and for emailing my resume.
- The music is played live by the browser (`src/scripts/match-music.ts`): an original waltz, and Grieg's "In the Hall of the Mountain King" for the chase.
- `src/pages/open-source.astro` tells the stories behind the merged pull requests, with two small demos (`TwoDoors.astro` and `Toppings.astro`).
- `src/pages/book.astro` asks for a call. The hours I'm free are in `src/data/meet.ts`. Put a booking link there and the button goes to it instead.
- The AnimaGo page has a demo that names the animal in a photo and cuts it out (`src/components/CatchDemo.astro`). How it was made and tested is in `animago/`.
- The four short films in `film/` are paper puppets drawn with code, twelve pictures a second, with the music and noises made in `film/music.py`. `node film/render.mjs drone` (or `ticketdude`, `animago`, `advising-bot`) makes the video again. It needs ffmpeg and Python with NumPy.
- `src/pages/sleep-game.astro` is Beat my sleep model. The model behind it is in `sleep/`.
- `src/scripts/main.ts` runs the theme switch, the reading-time picker and the live pull request status.
- `src/styles/site.css` has both color themes and the project colors at the top.

## Deploying

Every push to `main` deploys to GitHub Pages, and a daily run picks up new posts. In the repository settings, Pages must use **GitHub Actions** as its source.

For a custom domain, set `SITE_URL` and `BASE_PATH=/` for the build step in `.github/workflows/deploy.yml`.

## Project pages

Each lives in `src/pages/` and is built from `CaseHero`, `Chapter`, `Panel` and `Next`:

- `fine-tuning.astro`, a live comparison of a small language model before and after training
- `ticketdude.astro`
- `sleep-staging.astro`, with an interactive sensor-dropout demo in `DropoutDemo.astro`
- `advising-bot.astro`, with a short film
- `animago.astro`, with a short film and a demo that catches animals in photos
- `warehouse-drones.astro`, with a short film and our 2019 contest video

To add a figure, draw it in `src/components/Art.astro` and place it with `<Panel kind="…" tone="…" />`. Project colors are the `data-tone` rules in `src/styles/site.css`.

## The fine-tuning demo

SmolLM2-135M-Instruct (Apache 2.0) and a LoRA adapter, both running in the visitor's browser.

| File | What it does |
| --- | --- |
| `lab/data.py` | Generates the synthetic training messages |
| `lab/model.py` | The model, with adapter strength as an input |
| `lab/train.py` | Trains the adapter |
| `lab/export.py` | Writes `public/model/` |
| `lab/evaluate.mjs` | Scores it with the browser's own engine on `lab/handwritten.json` |
| `lab/record.mjs` | Scores the test set and writes `src/data/lab.json`, which the page reads |
| `src/lib/engine.ts` | Runs the model, in the browser and in Node |

To repeat it, install `torch`, `tokenizers`, `safetensors` and `onnx`, put `model.safetensors` and `tokenizer.json` from [the base model](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct) in a folder called `base`, then:

```bash
python lab/train.py base adapter.safetensors 900
python lab/export.py base adapter.safetensors public/model
node lab/evaluate.mjs dev
```
