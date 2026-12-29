/** When people can ask for a call. The page offers these times and the helper checks them again. */
export const meet = {
  /** A Calendly or Google booking page. If this is filled in, the button goes there and the form is switched off. */
  link: '',
  minutes: 15,
  zone: 'America/Chicago', city: 'Dallas',
  /** Monday to Friday, from 3 in the afternoon until 8 in the evening, in the zone above. */
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], from: 15, to: 20,
  /** Hours of notice needed, and how many days ahead the page looks. */
  notice: 4, ahead: 14, most: 3,
};
const HALF = 30 * 60e3, HOUR = 3600e3;
const clock = new Intl.DateTimeFormat('en-US', { timeZone: meet.zone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
/** Is this moment, in milliseconds, one of the times on offer? */
export function open(at: number, now: number, notice = meet.notice): boolean {
  if (!Number.isFinite(at) || at % HALF || at < now + notice * HOUR || at > now + meet.ahead * 24 * HOUR) return false;
  const part = Object.fromEntries(clock.formatToParts(at).map((p) => [p.type, p.value]));
  return meet.days.includes(part.weekday) && Number(part.hour) >= meet.from && Number(part.hour) < meet.to;
}
export function times(now: number): number[] {
  const out: number[] = [];
  for (let at = Math.ceil(now / HALF) * HALF; at <= now + meet.ahead * 24 * HOUR; at += HALF) if (open(at, now)) out.push(at);
  return out;
}
