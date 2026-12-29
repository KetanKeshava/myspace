# The owl's helper

A small Cloudflare Worker that runs on free plans. The owl on the home page works without it; with it, the owl can also answer unusual questions and email the resume.

- `POST /ask` gives a language model the question and the matching facts from the site. It must answer from those facts, say it doesn't know, or call the question off-topic. Answers with numbers that aren't in the facts are thrown away.
- `POST /resume` checks for a human, then sends a fixed email with the PDF from the live site attached. One a day per address, three a day per visitor, 45 a day in total. Addresses are remembered for a day, as hashes.
- `POST /meet` takes the times someone picked on `/book/` and emails them to me with a calendar link for each. The visitor gets a copy with fixed wording. Once a day per address.
- `POST /round`, `POST /score` and `GET /board` run the game's leaderboard. A match gets a number when it starts, and a score needs that number and has to be possible. The game runs in the player's browser, so a determined cheat can still get in: remove them on `/stats`.
- `POST /slept` adds one result from the sleep game to a total, with nothing about the person.
- `POST /visit` keeps a note about a visit: pages, reading time, clicks, rough place, network name and device. No cookies, no addresses. They're kept for a year in a small database inside the Worker.
- `/stats` shows the visits to whoever has the password. A daily email lists the ones worth following up, if there were any.
- `GET /for` returns what's on a page made for one company, given the code in its link. The pages are made on `/stats` and kept in the same database, so no company name is ever in this repository.

What's recorded is described on the site's privacy page (`src/pages/privacy.astro`). Change that page whenever this changes.

## Setting it up

1. **Resend**: add the domain `ketankeshav.in`, copy its DNS records to the domain's DNS, and create an API key that can only send.
2. **Cloudflare**: create a Worker from this GitHub repository with the name `ask-the-owl` and the root directory `owl-worker`. The deploy command stays `npx wrangler deploy`.
3. **Turnstile** (in Cloudflare): add a widget for `ketankeshav.in`.
4. In the Worker's settings, add three secrets: `RESEND_API_KEY`, `TURNSTILE_SECRET` and `STATS_PASSWORD` (12 characters or more, for `/stats`).
5. Put the Worker's address and the Turnstile site key in `src/data/owl.ts`. Both are public. Never commit the secrets.

`npm test` checks everything with stand-ins, so nothing is sent. `MODELS` in `wrangler.jsonc` lists the models in the order they're tried.
