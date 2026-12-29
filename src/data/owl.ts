/**
 * The owl's helper (see owl-worker/README.md). `api` lets the owl take unusual questions. Once `turnstile` has a site
 * key too, it can email the résumé; until then it hands it over as a download. Both values are public.
 */
export const owl = { api: import.meta.env.PUBLIC_OWL_API || 'https://ask-the-owl.ketan-keshav7.workers.dev', turnstile: import.meta.env.PUBLIC_OWL_TURNSTILE || '0x4AAAAAAHGtCby4FjTWNngZ' };
