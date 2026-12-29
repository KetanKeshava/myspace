/**
 * What the owl says when someone describes a job. There are three kinds of answer: a role in his field gets the three
 * strongest reasons to hire him, a nearby one gets what carries over and how fast he learns, and a plumbing job gets teased.
 * Every reason below is something the site already says.
 */
import { links, recommendations } from '../data/site';
import contributions from '../data/contributions.json';
import type { Link, Reply } from './brain';

const list = (a: string[]) => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const mail: Link = ['Email Ketan', `mailto:${links.email}`];
const learner = recommendations.find((r) => /adapts to new technolog/i.test(r.pull))!;
const any = <T,>(from: T[]) => from[Math.floor(Math.random() * from.length)];

/* Reasons: a claim, the evidence, and the words in a job description that make it worth saying. */
export const REASONS: Record<string, [claim: string, proof: string, asked: RegExp]> = {
  llm: ['Training language models is his day job.', 'At EY he’s building the platform that fine-tunes them for an enterprise, with SFT, LoRA, QLoRA and DPO.', /fine[- ]?tun\w*|\bllms?\b|language models?|gen(erative )?ai|\bq?lora\b|\bdpo\b|\brlhf\b|\bnlp\b|transformers?/gi],
  production: ['His models leave the notebook.', 'At Apnimed he owned 8 of them behind one API in production, scoring a full night of sleep in under 2 seconds on a CPU.', /machine learning|deep learning|\bml\b|mlops|inference|pytorch|model (deploy|serv|monitor)\w*|in production/gi],
  rag: ['He turns AI into saved hours.', 'The in-house language model he tuned and paired with retrieval cut clinical report review from 3 hours to 15 minutes.', /\brag\b|retrieval|vector|embeddings?|automat\w+|chatbots?/gi],
  agents: ['He builds agents people can trust.', 'His one at EY reads meeting recaps and proposes entries for the risk log, and a person approves every entry before it’s saved.', /\bagents?\b|agentic|copilot|responsible ai|workflow/gi],
  scale: ['He’s worked at serious scale.', 'More than 10 million people a day used the conversational AI features he worked on at Gupshup, and engagement rose 22%.', /at scale|scalab\w+|high[- ]traffic|millions|consumer|engagement|distributed/gi],
  front: ['He makes interfaces people actually use.', 'His React component library was adopted by several teams at Gupshup, and his clinician portal at Apnimed lifted operational efficiency by 40%.', /front-?end|\breact\b|typescript|next\.?js|\bui\b|\bux\b|design systems?|accessib\w+|\bcss\b/gi],
  back: ['He’s solid behind the scenes.', 'He designed role-based access control across Gupshup’s microservices, built the API that serves Apnimed’s models, and wrote the Django backend behind Ticketdude.', /back-?end|\bapis?\b|micro-?services|django|fastapi|databases?|postgres\w*|\bsql\b|server/gi],
  owner: ['He builds whole products, not just tickets.', 'Well, also tickets: Ticketdude, the platform he founded and built end to end, has sold more than 100,000 of them for 40+ organizers.', /full[- ]?stack|end[- ]to[- ]end|ownership|start-?ups?|0 ?(to|-) ?1|zero to one|founder|founding|autonom\w+|product/gi],
  quality: ['His code gets tested.', 'He took a loan product at KreditBee from 40% test coverage to 85%, which cut QA time by 60%.', /\btest(s|ing|ed)?\b|\bqa\b|quality|cypress|playwright|reliab\w+|code reviews?/gi],
  cloud: ['He ships it himself.', 'He automated builds, tests and deploys at Gupshup with GitHub Actions and AWS, and has a complete GCP deployment written in Terraform.', /\bcloud\b|terraform|kubernetes|docker|ci\/?cd|devops|\baws\b|\bgcp\b|infrastructure/gi],
  data: ['He’s handled data that fights back.', 'He built the pipeline at Apnimed that worked through 34,335 noisy sleep recordings and could pick up wherever it stopped.', /data (pipelines?|engineer\w*|warehous\w*|quality|sets?)|\betl\b|spark|databricks|airflow|big data|analytics/gi],
  mobile: ['He’s already shipped mobile apps.', 'A Flutter app with real-time snore detection at Apnimed, and Ticketdude’s own mobile app. He’s used SwiftUI too.', /\bmobile\b|\bios\b|android|flutter|swift\w*|kotlin|react native/gi],
  vision: ['He’s taught computers to see.', 'AnimaGo recognizes real wildlife through a phone camera and won Best Design at a civic tech hackathon. At KreditBee, his image recognition work helped lower fraud by 15%.', /computer vision|image (recognition|processing|classification)|opencv|yolo\w*|object detection/gi],
  health: ['He knows healthcare.', 'He spent over a year and a half at Apnimed building the sleep-scoring service and the portal clinicians use.', /health ?care|health ?tech|medical|clinical|clinicians?|patients?|biotech|pharma\w*/gi],
  money: ['He knows lending.', 'At KreditBee he built a loan pre-approval dashboard, worked on an admin portal with 100K+ loan records, and helped lower fraud by 15%.', /fintech|financial|banking|lending|loans?|payments?|fraud|insurance/gi],
  certified: ['He has the paperwork too.', 'Five Databricks certifications, including Machine Learning Professional.', /certif\w+|databricks|spark|mlflow/gi],
  open: ['Other engineers use his fixes.', `He’s sent ${contributions.prs.length} pull requests to ${Object.keys(contributions.repos).length} open-source projects, and ${contributions.prs.filter((p) => p.state === 'merged').length} are merged so far.`, /open[- ]?source|\bgithub\b|\bcommunity\b/gi],
  drive: ['He finishes things fast.', 'He’s won more than 25 hackathons.', /fast[- ]paced|hackathons?|prototyp\w+|self[- ]starter|quick(ly)?|deadline/gi],
};
type Reason = keyof typeof REASONS;

/* Fields: the job titles that belong to each, the words that hint at it, and what to lead with. */
interface Field { id: string; title: RegExp; hints: RegExp; lead: Reason[]; open: string[]; near?: boolean }
const JOB = '(?:engineers?|developers?|devs?|scientists?|specialists?|architects?|leads?|roles?|jobs?|positions?|interns?|programmers?|consultants?)';
const title = (what: string) => new RegExp(`\\b(?:${what})[\\s,/&()-]+(?:\\w+[\\s,/&()-]+){0,2}?${JOB}\\b|\\b${JOB}[\\s,/&()-]+(?:in |for |on )?(?:${what})\\b`, 'i');
const FIELDS: Field[] = [
  // Nearby: some of it carries over
  { id: 'mobile', near: true, title: title('mobile|ios|android|flutter|swift|kotlin|react native'), hints: REASONS.mobile[2], lead: ['mobile', 'front', 'owner'], open: ['Mobile isn’t the headline on his resume, but he’s no stranger to it.', 'Mostly he does machine learning and full-stack work, but mobile has had its share of him.'] },
  { id: 'devops', near: true, title: title('dev ?ops|sre|site reliability|platform|cloud|infrastructure|systems?|network'), hints: REASONS.cloud[2], lead: ['cloud', 'quality', 'back'], open: ['Infrastructure isn’t his main job, but he’s never been one to throw code over the wall and leave.'] },
  { id: 'data', near: true, title: title('data(?! scien)|analytics|etl|bi|business intelligence|database') , hints: REASONS.data[2], lead: ['data', 'certified', 'production'], open: ['His titles say machine learning, but nobody trains good models without wrestling the data first.'] },
  { id: 'analyst', near: true, title: /\b(data|business|product|systems?) analysts?\b/i, hints: /tableau|dashboards?|reporting|excel/gi, lead: ['data', 'certified', 'rag'], open: ['He’s an engineer more than an analyst, but he’s very comfortable around data.'] },
  { id: 'qa', near: true, title: /\b(qa|quality assurance|sdet|(software |automation )?test(ing)?)( automation)? (engineers?|analysts?|leads?|roles?|testers?)\b|\bsdets?\b|\bsoftware testers?\b/i, hints: REASONS.quality[2], lead: ['quality', 'production', 'cloud'], open: ['He builds more than he tests, but he takes testing personally.'] },
  { id: 'security', near: true, title: title('cyber ?security|security|penetration|appsec|infosec'), hints: /vulnerab\w+|penetration|threat|\bsiem\b/gi, lead: ['back', 'quality', 'open'], open: ['Security isn’t his specialty, and I won’t pretend it is. The foundations are there, though.'] },
  { id: 'product', near: true, title: /\b(product|program|project|engineering|technical program|delivery) (managers?|owners?|leads?)\b|\bscrum masters?\b/i, hints: /roadmaps?|stakeholders?|backlog/gi, lead: ['owner', 'scale', 'rag'], open: ['He’s a builder by trade, but he’s run a product of his own, with real customers.'] },
  { id: 'design', near: true, title: /\b(ui\/?ux|ux|ui|product|web|interaction) (designers?|researchers?)\b/i, hints: /figma|wireframes?|prototyp\w+|user research/gi, lead: ['front', 'owner', 'vision'], open: ['He’s an engineer first, but one who minds how things look. You’re sitting in the evidence.'] },
  { id: 'research', near: true, title: /\bresearch (scientists?|engineers?|fellows?|assistants?|interns?)\b/i, hints: /publications?|\bph\.?d\b|peer[- ]review\w*/gi, lead: ['llm', 'production', 'data'], open: ['He’s more the ship-it kind than the publish-it kind, and research teams tend to need one of those.'] },
  { id: 'niche', near: true, title: title('embedded|firmware|hardware|robotics?|game|unity|unreal|blockchain|web3|solidity|salesforce|sap|solutions|sales|support|graphics|quant(?:itative)?|mainframe|cobol|ar/vr') , hints: /embedded|firmware|robot\w*|unity|unreal|solidity|blockchain/gi, lead: ['owner', 'back', 'scale'], open: ['That’s a little outside his usual airspace, but still in the sky.'] },
  // His own
  { id: 'ml', title: new RegExp(`${title('machine learning|ml|ai|a\\.i\\.|artificial intelligence|gen(?:erative )?ai|llms?|nlp|deep learning|mlops|ai/ml|ml/ai|computer vision|applied|language models?').source}|\\bdata scien(?:tists?|ce)\\b`, 'i'), hints: /machine learning|deep learning|\bml\b|\bllms?\b|pytorch|tensorflow|fine[- ]?tun\w*|gen(erative )?ai|\bnlp\b|language models?|\brag\b/gi, lead: ['llm', 'production', 'rag'], open: ['Oh, I like this one. It could have been written about him.', 'A machine learning role? You’ve come to the right owl.', 'Put the other resumes down for a minute. This is exactly what Ketan does.'] },
  { id: 'full', title: title('full[- ]?stack|web'), hints: /full[- ]?stack|web app\w*/gi, lead: ['owner', 'front', 'back'], open: ['Front, back and everything between? That’s Ketan’s natural habitat.', 'This one suits him down to the talons.'] },
  { id: 'front', title: title('front-?end|react|angular|javascript|typescript|next\\.?js|ui'), hints: REASONS.front[2], lead: ['front', 'scale', 'quality'], open: ['A front-end role? He’s been at home in React for years. Good choice.', 'Lovely. He’d fit right in, and he’d care about the details.'] },
  { id: 'back', title: title('back-?end|python|django|golang|go|java|node(?:\\.?js)?|api'), hints: REASONS.back[2], lead: ['back', 'production', 'scale'], open: ['A back-end role? He’s built the parts nobody sees and everybody depends on.', 'Yes. Very much yes. This is his kind of work.'] },
  { id: 'soft', title: /\b(software|application|product|founding|forward[- ]deployed) (development )?(engineers?|developers?|architects?|interns?)\b|\bsoftware engineering\b|\b(sde|swe)\b|\bprogrammers?\b|(?<!estate |property |business |land )\bdevelopers?\b/i, hints: /software|coding|\bcode\b|computer science/gi, lead: ['owner', 'scale', 'quality'], open: ['A software role? You’re warm. Very warm. Here’s why Ketan’s a strong fit.', 'Good news: this one is right up his tree.'] },
];

/* Jobs that have nothing to do with him */
const ODD: [RegExp, string[]][] = [
  [/\b(electricians?|electrical (engineers?|technicians?|work)|linem[ae]n)\b/i, ['An electrician? The only current Ketan handles is the current branch.', 'The only thing he’s wired is a microservice, and nobody needed rubber gloves.']],
  [/\b(plumb(ers?|ing)|pipe ?fitters?)\b/i, ['A plumber? He does build pipelines, but if water comes out of one, something has gone terribly wrong.', 'Ketan fixes leaks, darling. Memory leaks.']],
  [/\b(chefs?|cooks?|bakers?|baristas?|bartenders?|waiters?|waitress(es)?|kitchen \w+|dishwashers?|butchers?|caterers?)\b/i, ['He cooks up models, not meals. Potions are also off the menu.', 'The only thing he’s ever served hot is an API.']],
  [/\b(drivers?|chauffeurs?|couriers?)\b/i, ['The only thing Ketan has ever driven is engagement. Up 22%, though.', 'A driver? His best route is an API route.']],
  [/\b(pilots?|astronauts?|flight attendants?|sailors?|captains?)\b/i, ['The only thing Ketan flies is a broom, and it’s in a browser.', 'He does have a flying license of sorts. It’s for the broom in his game.']],
  [/\b(doctors?|physicians?|surgeons?|nurses?|dentists?|pharmacists?|veterinarians?|vets?|paramedics?|therapists?|midwi(fe|ves)|radiologists?|caregivers?)\b/i, ['He’s charted 34,335 sleep recordings, and I still wouldn’t hand him a scalpel.', 'His patients are all models, and he’s only ever operated on their weights.']],
  [/\b(teachers?|professors?|nann(y|ies)|babysitters?|tutors?|lecturers?|librarians?)\b/i, ['He does train for a living, but his students are language models. They don’t pass notes.', 'He teaches machines. They interrupt less.']],
  [/\b(lawyers?|attorneys?|paralegals?|accountants?|bookkeepers?|auditors?|judges?|tax \w+|bankers?|tellers?)\b/i, ['The only cases he argues are edge cases.', 'The only things he balances are datasets.']],
  [/\b(carpenters?|welders?|masons?|roofers?|painters?|mechanics?|construction workers?|builders?|handym[ae]n|janitors?|cleaners?|housekeepers?|gardeners?|landscapers?|locksmiths?|movers?|farmers?|miners?|tailors?|(civil|mechanical|chemical|structural|aerospace|petroleum|biomedical|industrial) engineers?|hvac \w+)\b/i, ['He builds things all day long, and not one of them has needed a hammer.', 'Most of his heavy lifting is done by a GPU.']],
  [/\b(singers?|actors?|actress(es)?|dancers?|musicians?|dj|models? for (a )?(fashion|photo)\w*|fashion \w+|photographers?|magicians?|wizards?|clowns?|comedians?|influencers?|hairdressers?|barbers?|makeup artists?|stylists?|poets?|novelists?|florists?)\b/i, ['He makes a fair bit of magic, but all of it compiles.', 'His stage presence is mostly in staging environments.']],
  [/\b(footballers?|cricketers?|(football|cricket|basketball|soccer|tennis|quidditch) players?|athletes?|coach(es)?|personal trainers?|yoga \w+|lifeguards?|referees?|boxers?|wrestlers?)\b/i, ['His only sporting record is catching a golden snitch on a broom. In fairness, he also wrote the snitch.', 'He’s won 25+ times, but they were hackathons. Nobody broke a sweat, only a build.']],
  [/\b(police( officers?)?|soldiers?|firefighters?|security guards?|detectives?|spy|spies|bodyguards?|bouncers?|zoo ?keepers?|dog walkers?|cashiers?|receptionists?|(real )?estate agents?|property developers?|estate developers?|realtors?|sales(m[ae]n|person|people)|sales associates?|warehouse \w+|store managers?|shop assistants?|postm[ae]n|mail carriers?|priests?|politicians?|presidents?|prime minister|undertakers?|hr managers?|recruiters?)\b/i, ['Bold. I’ve read every page of his portfolio, and that isn’t on any of them.', 'I checked under both wings. No sign of that anywhere in his portfolio.']],
];
const TITLES = FIELDS.map((f) => f.title);
export const inField = (raw: string) => TITLES.some((t) => t.test(raw));
/** A job title that has nothing to do with software, and nothing around it that does. */
export const isOdd = (raw: string, tools = 0) => tools < 2 && !inField(raw) && ODD.some(([r]) => r.test(raw));

let last = '';
const fresh = (from: string[]) => (last = any(from.length > 1 ? from.filter((s) => s !== last) : from));
export function tease(raw: string): Reply {
  const [r, lines] = ODD.find(([x]) => x.test(raw)) ?? [null, ['Fascinating. Not one word of that is in his portfolio, and I’ve read it more often than he has.', 'I think that letter was meant for another owl. It isn’t in his portfolio at all.']];
  return {
    kind: 'sass', job: 'other',
    text: [
      fresh(lines),
      any([
        `Could he learn it? Knowing him, yes, if ${r ? 'that’s' : 'this is'} really, truly what you’re looking for. But his gift is engineering and machine learning, and this isn’t a job he’d apply for.`,
        'He’s a quick learner, so I’d never say never. But he’s very good at engineering and machine learning, and it would be a crime to waste that. He wouldn’t apply for this one.',
      ]),
      any(['Now, if you have an engineering role tucked under your wing, show me that instead.', 'Got anything with a keyboard? I’ll be much nicer about it.']),
    ],
    chips: ['Why hire Ketan?', 'What has Ketan built?', 'Is Ketan a fit for my role?'],
  };
}

const count = (text: string, r: RegExp) => new Set((text.match(r) ?? []).map((s) => s.toLowerCase())).size;
/** The strongest reasons for a job, best first. Null when it isn't his kind of job or there's nothing to go on. */
export function rank(raw: string, tools: string[], missing: [string, RegExp, string?][]) {
  if (isOdd(raw, tools.length)) return null;
  const head = raw.slice(0, 160);
  const ranked = FIELDS.map((f) => ({ f, n: (f.title.test(head) ? (f.id === 'soft' ? 5 : 10) : f.title.test(raw) ? 3 : 0) + Math.min(count(raw, f.hints), 6) })).sort((a, b) => b.n - a.n);
  const asked = (Object.keys(REASONS) as Reason[]).map((id) => ({ id, n: Math.min(count(raw, REASONS[id][2]), 4) }));
  if (!ranked[0].n && !tools.length && !missing.length) return null;
  // One passing mention of the cloud doesn't make it a cloud job
  const vague = !ranked[0].n || (ranked[0].f.near && ranked[0].n < 2 && tools.length > 0);
  const field = vague ? FIELDS.find((f) => f.id === 'soft')! : ranked[0].f;
  const near = field.near || missing.length > tools.length + 1 || (!ranked[0].n && !tools.length);
  // Start from what suits the field, then let the job description's own words reorder it.
  const best = asked.map(({ id, n }) => { const i = field.lead.indexOf(id); return { id, n: n + (i < 0 ? 0 : 3.5 - i * 0.6) + (n && (id === 'health' || id === 'money') ? 3 : 0) }; }).sort((a, b) => b.n - a.n).map(({ id }) => id);
  return { field, near, best };
}
/** Null when there's nothing in the text to go on. */
export function fit(raw: string, tools: string[], missing: [string, RegExp, string?][]): Reply | null {
  if (isOdd(raw, tools.length)) return tease(raw);
  const long = raw.split(/\s+/).length > 45;
  const r = rank(raw, tools, missing);
  if (!r) return long && /\b(responsibilit\w+|requirements?|qualifications?|shifts?|hiring|candidates?|salary|duties|apply)\b/i.test(raw) ? tease(raw) : null;

  const { field, near } = r, best = r.best.slice(0, near ? 2 : 3).map((id) => REASONS[id]);

  const text = [near && !field.near ? any(['Not a perfect overlap, but don’t fly off just yet.', 'Some of this would be new to him, and that’s never stopped him before.']) : fresh(field.open)];
  text.push(...best.map(([claim, proof], i) => `**${near ? '' : `${i + 1}. `}${claim}** ${proof}`));
  if (tools.length) text.push(`From your list, he already works with ${list(tools.slice(0, 8))}.`);
  if (missing.length) text.push(`Not on his site: ${list(missing.slice(0, 4).map(([t, , c]) => (c ? `${t} (closest: ${c})` : t)))}.${near ? '' : ' New tools don’t slow him down for long.'}`);
  const years = Number(raw.match(/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)(?=[^.\n]{0,60}\bexp)/i)?.[1] ?? 0);
  if (years) text.push(years <= 4 ? `You’re asking for ${years}+ years. He has 4+.` : `You’re asking for ${years}+ years and he has 4+, so look at how much he’s done with them.`);
  if (near) text.push(`He’s also a quick learner, and you don’t have to take an owl’s word for it. ${learner.name}, who worked with him, says: “${learner.pull}”`, any(['He loves learning and trying new things, and he’ll put in the work to do it well. Give him a chance. I would, and I’m very picky.', 'Trust him to learn it quickly and pull his weight. He’s worth a conversation.']));
  else text.push(any(['I’d get him on a call before another owl does.', 'I’m his owl, so I’m biased. The numbers aren’t. Talk to him.', 'If I had hands, I’d be scheduling the interview already.']));
  if (/\b(visa|sponsor\w*|citizen\w*|clearance|relocat\w+|work authori[sz]ation)\b/i.test(raw)) text.push('For anything about visas, clearance or moving, ask him directly.');
  return { kind: 'answer', job: field.id, text, links: [mail, ['Full experience', '#experience'], near ? ['Read the letters', '#recommendations'] : ['See his projects', '#work']], chips: ['Get the resume', near ? 'What do people say about Ketan?' : 'Why hire Ketan?'], topic: near ? 'fit-near' : 'fit' };
}
