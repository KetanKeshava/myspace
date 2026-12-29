/** Lets any part of the site mention something worth counting. If visits aren't being counted, nobody is listening. */
export const note = (kind: string, label = '') => { dispatchEvent(new CustomEvent('site-note', { detail: [kind, label] })); };
