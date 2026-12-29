/** Someone wants fifteen minutes. Ketan gets the times they picked, each one a link that fills in the calendar invite. */
import { meet, open } from '../../src/data/meet';
import { links } from '../../src/data/site';
import { addressed, allowance, greeting, html, human, mail, sheet, type PostEnv, type Send } from './post';

const line = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, n);
const zoned = (tz: string) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return meet.zone; } };
const when = (at: number, zone: string) => new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(at);
const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, '');

export async function book(body: Record<string, unknown>, ip: string, env: PostEnv, reply: Send, now = Date.now()) {
  if (!env.RESEND_API_KEY || !env.TURNSTILE_SECRET) return reply({ error: `Email isn’t switched on yet. Please write to ${links.email} instead.` }, 503);
  if (body.website) return reply({ ok: true }); // a hidden field only robots fill in
  const name = line(body.name, 61), email = String(body.email ?? '').trim().toLowerCase(), about = String(body.about ?? '').trim().slice(0, 800), tz = zoned(line(body.tz, 40));
  if (!name || name.length > 60) return reply({ error: 'Please enter your name.' }, 400);
  if (!addressed(email)) return reply({ error: 'That email address doesn’t look right.' }, 400);
  const picked = [...new Set((Array.isArray(body.times) ? body.times : []).map(Number))].slice(0, meet.most).sort((a, b) => a - b);
  // A little less notice than the page asks for, in case it was left open for a while.
  if (!picked.length || !picked.every((t) => open(t, now, meet.notice - 2))) return reply({ error: 'One of those times has gone. Please pick again.' }, 400);
  const doubt = await human(env, body.token, ip, `Please write to ${links.email} instead.`);
  if (doubt) return reply({ error: doubt[0] }, doubt[1]);
  const left = await allowance(env, 'meet-', email, ip, 3);
  if (left.had) return reply({ error: 'You’ve already asked for a call today, and Ketan has it. He’ll reply by email.' }, 429);
  if (left.spent) return reply({ error: `That’s all the requests for today. Please write to ${links.email} instead.` }, 429);

  const invite = (at: number) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `${name} and Ketan Keshava`, dates: `${stamp(at)}/${stamp(at + meet.minutes * 60e3)}`, details: about || 'A quick call.', add: email })}`;
  await mail(env, left.key, {
    to: [links.email], reply_to: email, subject: `${name} would like ${meet.minutes} minutes`,
    text: [`${name} (${email}) asked for a ${meet.minutes} minute call.`, about || 'They didn’t say what it’s about.', ...picked.map((t) => `${when(t, meet.zone)}\n${tz === meet.zone ? '' : `For them: ${when(t, tz)}\n`}Send the invite: ${invite(t)}`), 'If none of these work, reply to this email. It goes straight to them.'].join('\n\n'),
    html: sheet(`<h1 style="font:400 26px/1.2 Georgia,serif">${html(name)} would like ${meet.minutes} minutes</h1><p>${about ? html(about).replace(/\n/g, '<br>') : 'They didn’t say what it’s about.'}</p><p>Pick one. It opens your calendar with everything filled in, and saving it sends them the invite.</p>${picked.map((t) => `<p style="border-top:1px solid #e3d3b4;padding-top:14px"><a href="${html(invite(t))}" style="color:#8a1119;font-weight:bold">${html(when(t, meet.zone))}</a>${tz === meet.zone ? '' : `<br>For them: ${html(when(t, tz))}`}</p>`).join('')}<p style="border-top:1px solid #e3d3b4;padding-top:14px">If none of these work, reply to this email. It goes straight to ${html(email)}.</p>`),
  });
  await left.use(2);
  // Their copy has only our own words in it, so it can't be used to send somebody a message.
  const first = greeting(name), hi = first ? `Hi ${first},` : 'Hi,', list = picked.map((t) => when(t, tz)), after = 'Once I’ve picked one, a calendar invite will follow. If something changes, reply to this email and it comes straight to me.', small = 'You’re getting this because someone entered this address at ketankeshav.in. If that wasn’t you, you can ignore it.';
  try {
    await mail(env, `${left.key}-copy`, {
      to: [email], reply_to: links.email, subject: 'Your call with Ketan Keshava',
      text: [hi, `Thanks for asking for a call. These are the times you picked:`, list.join('\n'), after, 'Ketan Keshava', small].join('\n\n'),
      html: sheet(`<p>${html(hi)}</p><p>Thanks for asking for a call. These are the times you picked:</p><p>${list.map(html).join('<br>')}</p><p>${after}</p><p>Ketan Keshava<br><a href="${env.SITE}" style="color:#8a1119">ketankeshav.in</a></p><p style="margin-top:2em;font-size:13px;color:#6d5a50">${small}</p>`),
    });
  } catch (e) { console.warn('copy', e instanceof Error ? e.message : e); }
  return reply({ ok: true });
}
