# The owl's helper

A small Cloudflare Worker that runs on free plans. The owl on the home page works without it; with it, the owl can also answer unusual questions and email the resume.

- `POST /ask` gives a language model the question and the matching facts from the site. It must answer from those facts, say it doesn't know, or call the question off-topic. Answers with numbers that aren't in the facts are thrown away.
- `POST /resume` checks for a human, then sends a fixed email with the PDF from the live site attached. One a day per address, three a day per visitor, 45 a day in total. Addresses are remembered for a day, as hashes.

## Setting it up

1. **Resend**: add the domain `ketankeshav.in`, copy its DNS records to the domain's DNS, and create an API key that can only send.
2. **Cloudflare**: create a Worker from this GitHub repository with the name `ask-the-owl` and the root directory `owl-worker`. The deploy command stays `npx wrangler deploy`.
3. **Turnstile** (in Cloudflare): add a widget for `ketankeshav.in`.
4. In the Worker's settings, add two secrets: `RESEND_API_KEY` and `TURNSTILE_SECRET`.
5. Put the Worker's address and the Turnstile site key in `src/data/owl.ts`. Both are public. Never commit the secrets.

`npm test` checks everything with stand-ins, so nothing is sent. `MODELS` in `wrangler.jsonc` lists the models in the order they're tried.
