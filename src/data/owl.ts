/**
 * Where the owl's helper lives (see owl-worker/README.md). While `api` is empty the owl answers from its own notes
 * and hands over the résumé as a download. With it set, the owl can take unusual questions and send email.
 */
export const owl = { api: import.meta.env.PUBLIC_OWL_API || '', turnstile: import.meta.env.PUBLIC_OWL_TURNSTILE || '' };
