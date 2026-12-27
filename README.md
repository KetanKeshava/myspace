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

- `fine-tuning.astro`, a live comparison of a small language model before and after training
- `ticketdude.astro`
- `sleep-staging.astro`, with an interactive sensor-dropout demo in `DropoutDemo.astro`
- `advising-bot.astro`
- `animago.astro`

To add a figure, write it in `src/scripts/shapes.ts`, then register it in `src/scripts/stage.ts` (both palettes and `build`) and give it a ground color in `src/styles/site.css`.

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
