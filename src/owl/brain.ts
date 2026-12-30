/**
 * What the owl knows and how it decides. Everything it says about Ketan comes from here or from the same data the
 * pages use, so it can't drift away from the site. It runs in the browser and needs no server.
 */
import { certs, failures, links, projects, recommendations, roles, skills, ticketdude } from '../data/site';
import contributions from '../data/contributions.json';
import posts from '../data/posts.json';
import { fit, inField, isOdd, rank, tease } from './jobs';

export type Link = [label: string, href: string];
export interface Reply {
  kind: 'answer' | 'sass' | 'resume' | 'job' | 'unsure';
  text: string[];
  links?: Link[];
  chips?: string[];
  /** What it was about, so "what was it built with?" makes sense next. */
  topic?: string;
  /** The question had more in it than this covers, so a second opinion might do better. */
  loose?: boolean;
  /** For a job: the field it's in, or 'other'. */
  job?: string;
}

export const START = ['What has Ketan built?', 'Is Ketan a fit for my role?', 'What’s the experience?'];
export const RESUME = 'Get the resume';
const mail: Link = ['Email Ketan', `mailto:${links.email}`];
const list = (a: string[]) => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/* Topics: what people ask, what the owl says, and where to read more. */
interface Topic { id: string; strong?: RegExp; weak?: RegExp; text: () => string[]; links?: Link[]; chips?: string[]; stack?: string[] }
const role = (id: string) => roles.find((r) => r.id === id)!;
const project = (name: string) => projects.find((p) => p.name === name)!;
const page = (href: string, label = 'See how it works'): Link => [label, href];
const job = (id: string, strong: RegExp, points: number[], extra: Partial<Topic> = {}): Topic => {
  const r = role(id);
  return { id, strong, text: () => [`At ${r.company}, Ketan ${id === 'ey' ? 'is' : 'was'} a ${r.title} (${r.dates}, ${r.place}).`, ...points.map((i) => r.points[i])], links: [[`More on ${r.company}`, '#experience']], stack: r.stack, ...extra };
};
const built = (id: string, name: string, strong: RegExp, extra: Partial<Topic> = {}): Topic => {
  const p = project(name);
  return { id, strong, text: () => [`${p.name}: ${p.line}.`, p.detail.replace(/\bI (designed and )?built\b/, 'Ketan $1built')], links: [...(p.page ? [page(`${p.page}/`)] : []), ...p.links.filter(([l]) => l !== 'Boston University coverage')], stack: p.stack, ...extra };
};
const merged = [...new Set(contributions.prs.filter((p) => p.state === 'merged').map((p) => p.repo))].map((r) => r.split('/')[1]);

export const topics: Topic[] = [
  { id: 'who', strong: /\b(who('?s| is| are)? (ketan|keshava|he|this (guy|person|man))|about (ketan|him|keshava)\b(?!.*(work|project|skill|experience|education|degree))|introduce|tell me (about )?(ketan|him)$|summar(y|i[sz]e)|elevator pitch|in a nutshell|background|bio)\b/, weak: /\b(who|overview)\b/,
    text: () => ['Ketan Keshava trains language models and builds the software around them.', 'He’s a Senior Machine Learning Engineer at EY, the founder of Ticketdude, and holds an M.S. in Computer Software Engineering from Northeastern. He has also won 25+ hackathons.'], links: [['Two-minute summary', '#summary']], chips: ['What’s the experience?', 'What has Ketan built?', 'Why hire Ketan?'] },
  { id: 'projects', strong: /\b(projects?|portfolio|(has|did) (he|ketan) (built|build|made|make|create|created)|what.*\b(built|made|created|shipped)|side projects?|best work|case stud(y|ies)|proud(est)?|work samples?)\b/, weak: /\b(built?|works?|shipped|made|apps?)\b/,
    text: () => ['The highlights:', '**Ticketdude**, an event platform he founded: 100K+ tickets sold.', '**Sleep staging at Apnimed**: a full night scored in under 2 seconds.', '**COE Advising Bot**: answers for 10,000+ Northeastern students.', '**AnimaGo**: Best Design, Civic Tech Hackathon 2025.', '**Live fine-tuning**: a language model you can try in your browser.'], links: [['See the work', '#work']], chips: ['Tell me about Ticketdude', 'How does the sleep model work?', 'What’s live fine-tuning?'] },
  { id: 'experience', strong: /\b(experiences?|work(ed)? (history|before|at|for)|career|employ(er|ers|ment)|companies|job history|previous(ly)? (jobs?|roles?|work\w*)|years of|how (long|many years)|where (has|did|does|is) (he|ketan) work\w*|current(ly)? (job|role|work\w*|do\w*|position)|what (does|is) (ketan|he) (do|doing)|seniority|senior)\b/, weak: /\b(jobs?|roles?|work(s|ed|ing)?|position|years)\b/,
    text: () => ['Ketan has been building production software since October 2020.', ...roles.map((r) => `**${r.company}**, ${r.title}, ${r.dates}`), 'Between those: a master’s at Northeastern, where he also built the college’s advising bot.'], links: [['Full experience', '#experience']], chips: ['What does Ketan do at EY?', 'What happened at Apnimed?', 'What did he do at Gupshup?'] },
  job('ey', /\b(ey|e&y|ernst|dpo|raid|copilot recaps?|small language models?)\b/, [0, 1, 2], { chips: ['Can I try fine-tuning?', 'What’s the experience?'], links: [['More on EY', '#experience'], ['Try fine-tuning', 'fine-tuning/']] }),
  job('apnimed', /\b(apnimed|biotech)\b/, [0, 1, 4], { links: [['More on Apnimed', '#experience'], page('sleep-staging/', 'The sleep model')], chips: ['How does the sleep model work?', 'What’s the healthcare experience?'] }),
  job('gupshup', /\b(gupshup|10m\+?|10 million|conversational ai|high[- ]traffic)\b/, [0, 1, 3]),
  job('kreditbee', /\b(kredit ?bee|loans?|fintech|finance|banking)\b/, [0, 1, 3]),
  { id: 'ticketdude', strong: /\b(ticket ?dude|tickets?|founder|founded|start-?ups?|entrepreneur\w*|own (company|product|business)|events? (platform|management)|check-?ins?)\b/,
    text: () => ['Ticketdude is the event platform Ketan founded. Organizers use it to sell tickets, check people in at the door and send certificates afterward.', `So far: ${list(ticketdude.stats.map(([n, t]) => `${n} ${t}`))}. A chatbot and automated messages also cut support requests by 40%.`], links: [page('ticketdude/'), ['Visit Ticketdude', links.ticketdude]], stack: ticketdude.stack, chips: ['What was it built with?', 'What else has Ketan built?'] },
  { id: 'sleep', strong: /\b(sleep([- ]staging)?|hypnograms?|cnn|(bi)?lstm|wearables?|psg|polysomnography|eeg|time[- ]series)\b/,
    text: () => ['Ketan built and owned Apnimed’s production sleep-staging service: 8 versioned CNN-BiLSTM models behind one API. It scores a full night (28,800 samples) in under 2 seconds on a CPU.', 'He also built the five-stage cleanup for noisy sensor data, and the evaluation every model had to pass before release. It has charted 34,335 recordings.'], links: [page('sleep-staging/'), ['Beat a sleep model', 'sleep-game/']], stack: ['FastAPI', 'PyTorch', 'React', 'TypeScript', 'Flutter'], chips: ['What was it built with?', 'What’s the healthcare experience?'] },
  built('advising', 'COE Advising Bot', /\b(advising|advisor|coe|students?|chat ?bots?|husk(y|ies)|adobe sign|docusign)\b/, { text: () => ['The COE Advising Bot answers questions for 10,000+ Northeastern students at any hour. The college tried vendor tools first, then Ketan designed and built its own.', 'In the same job he led the move from DocuSign to Adobe Sign, which saved the department over $40,000.'], links: [['Watch the short film', 'advising-bot/#film'], ['Read the story', 'advising-bot/'], ['Try the bot', 'https://coehusky.vercel.app/']], chips: ['What was it built with?', 'What do people say about Ketan?'] }),
  built('animago', 'AnimaGo', /\b(anima ?go|wildlife|animals?|\bar\b|augmented|computer vision|yolo\w*|image recognition)\b/, { text: () => ['AnimaGo turns spotting real wildlife into a game. Point your phone at an animal, let computer vision identify it, and add it to your collection. Ketan built it with a team, and it won Best Design at the 2025 Civic Tech Hackathon.', 'He later built a smaller version you can try right here. Give it a photo and it names the animal, cuts it out as a sticker and scores your shot. The photo never leaves your device.'], links: [['Catch an animal', 'animago/#catch'], ['Watch the short film', 'animago/#film'], ['Devpost', 'https://devpost.com/software/animago'], ['Code', 'https://github.com/Tetraslam/AnimaGo']], chips: ['What was it built with?', 'Which hackathons has he won?'] }),
  built('tuning', 'Live fine-tuning', /\b(fine[- ]?tun\w+|q?lora|peft|sft|smollm\w*|quanti[sz]\w+|post[- ]training|train(s|ed|ing)? (a |language |small )*(llms?|models?))\b/, { text: () => ['It’s Ketan’s day job at EY, where he builds the platform that trains small language models with LoRA, QLoRA and DPO.', 'There’s also a version you can try: a small model on this site, before and after LoRA training. It was trained in 27 minutes on a CPU and runs in your browser. That one’s a personal project with no EY code or data.'], links: [page('fine-tuning/', 'Try it in your browser')], chips: ['What does Ketan do at EY?', 'What are the ML skills?'] }),
  built('report-llm', 'In-house LLM for sleep analysis', /\b(rag|retrieval|clinical reports?|report generation|in-?house llm|vector (db|database|search)|embeddings?)\b/, { text: () => ['Yes, twice over. At Apnimed, Ketan fine-tuned an internal language model on sleep data and added retrieval. It cut clinical report review from 3 hours to 15 minutes.', 'On his own time he built an anime recommender that searches a vector database before a local model answers.'], links: [['See the projects', '#work'], ['Recommender code', 'https://github.com/KetanKeshav/anime-recommendation-rag']] }),
  built('drones', 'Warehouse automation using drones', /\b(drones?|warehouses?|engi ?nx|tcs|iot|internet of things)\b/, { text: () => ['In his undergraduate days, Ketan and three teammates built drones that take over some of the manual work in a warehouse.', 'It won third place at TCS EngiNX 2019, a contest over 100,000 students signed up for. As an owl, I respect anything that flies indoors.'], links: [['Watch the short film', 'warehouse-drones/#film'], ['See the project', 'warehouse-drones/']], chips: ['Which hackathons has he won?', 'What do people say about Ketan?'] }),
  built('gcp', 'Cloud infrastructure on GCP', /\b(gcp|google cloud|infrastructure|iac|terraform|load balancer|autoscal\w+)\b/),
  built('anime', 'Anime recommender', /\banime( recommend\w*)?\b/),
  built('universe', 'Universe', /\b(universe|community app|social (app|network))\b/),
  built('phoenix', 'Phoenix', /\b(phoenix|homeless\w*|shelters?)\b/),
  built('cli', 'Cerebra Auto CLI', /\b(cerebra|cli|command[- ]line|edf)\b/),
  built('redcap', 'RedCap Cloud automation', /\b(red ?cap|scrap(er|ing)|browser automation|selenium)\b/),
  built('certgen', 'Certificate generator', /\bcertificate generator\b/),
  { id: 'concepts', strong: /\b(microsoft|powerpoint|sharepoint|prototypes?|concepts?|reimagin\w*|ux|product (sense|design|thinking)|ui design|designer?)\b/,
    text: () => ['Ketan designed and built five working concepts for AI in Microsoft products: Word, PowerPoint, Edge, Teams and SharePoint. They’re independent ideas, not Microsoft work.', 'The thread through all of them: the AI shows its plan and asks before it acts.'], links: [['See the concepts', '#work']] },
  { id: 'agents', strong: /\b((ai )?agents?|agentic|ai automation|human in the loop)\b/,
    text: () => ['At EY, Ketan designed an agent that reads meeting recaps and proposes entries for the risk log. A person approves every entry before it’s saved.', 'His Edge and PowerPoint concepts explore the same idea: agents that show their plan and ask first.'], links: [['More on EY', '#experience'], ['See the concepts', '#work']] },
  { id: 'ml', strong: /\b(machine learning|deep learning|\bml\b|\bai\b|artificial intelligence|llms?|gen(erative)? ?ai|language models?|nlp|neural|data scien\w+|models?|mlops)\b/,
    text: () => [`Machine learning is the main act. Ketan trains language models at EY (LoRA, QLoRA, DPO), and ran 8 sleep-scoring models in production at Apnimed.`, `Tools: ${list(skills[1][1])}.`, 'He’s also Databricks certified as a Machine Learning Professional.'], links: [['Try fine-tuning', 'fine-tuning/'], ['The sleep model', 'sleep-staging/']], chips: ['What does Ketan do at EY?', 'Any experience with RAG?', 'What certifications?'] },
  { id: 'frontend', strong: /\b(front-?end|ui|web (dev\w*|apps?)|react developer|component librar\w+|design systems?)\b/,
    text: () => ['Yes, and at scale. Ketan built an internal React component library at Gupshup that several teams adopted, and the clinician portal at Apnimed in React and TypeScript.', `Toolkit: ${list(skills[2][1])}.`], links: [['Full experience', '#experience']] },
  { id: 'backend', strong: /\b(back-?end|apis?|micro-?services?|server-?side|distributed|scalab\w+|system design|rbac|access control)\b/,
    text: () => ['Ketan built the API that serves Apnimed’s sleep models, role-based access control across Gupshup’s microservices, and the Django backend behind Ticketdude.', `Toolkit: ${list(skills[3][1])}.`], links: [['Full experience', '#experience']] },
  { id: 'fullstack', strong: /\bfull[- ]?stack\b/,
    text: () => ['Properly full-stack: React and TypeScript in front, Python, Django, FastAPI and Go behind, Flutter on phones, and Docker, AWS and Terraform underneath.', 'Ticketdude is the clearest example. He built it from the check-in screen to the hosting.'], links: [page('ticketdude/'), ['Full experience', '#experience']] },
  { id: 'mobile', strong: /\b(mobile|ios|phone apps?|app dev\w*|snor(e|ing))\b/,
    text: () => ['Yes. Ketan built Apnimed’s sleep apnea app for iOS and Android with real-time snore detection, and Ticketdude’s mobile app. He uses Flutter, SwiftUI and Android.', 'His very first app? He was fourteen.'], links: [['See the projects', '#work']] },
  { id: 'data', strong: /\b(databases?|data (engineer\w*|pipelines?|analy\w+|warehous\w+)|etl|sql|nosql)\b/,
    text: () => [`Databases: ${list(skills[4][1])}.`, 'He built data pipelines with Python, Power Automate and Tableau at Northeastern, and a batch job at Apnimed that worked through 34,335 recordings and could resume where it stopped. He also holds Databricks certifications in data engineering and data analysis.'], links: [['Full experience', '#experience']] },
  { id: 'devops', strong: /\b(dev-?ops|cloud|ci\/?cd|deploy\w*|containers?|sre|pipelines?|k8s)\b/,
    text: () => [`Toolkit: ${list(skills[5][1])}.`, 'Ketan automated builds, tests and deploys at Gupshup with GitHub Actions and AWS, and has a complete GCP deployment written as code.'], links: [['See the projects', '#work']] },
  { id: 'testing', strong: /\b(tests?|testing|qa|quality|cypress|playwright|coverage|reliab\w+)\b/,
    text: () => ['At KreditBee, Ketan raised test coverage from 40% to 85% with Cypress tests in CI, which cut QA time by 60%.', 'At Apnimed he owned the evaluation that every model had to pass before release.'], links: [['Full experience', '#experience']] },
  { id: 'skills', strong: /\b(skills?|skill ?set|tech(nical)? (stack|skills|background)|(what|which) (tech\w*|tools?|languages?|frameworks?)|technologies|tools|programming languages?|(can|does) (he|ketan) (code|program)|good at|expertise|speciali[sz]\w*|proficien\w+)\b/, weak: /\b(tech|stack|languages?|frameworks?|know)\b/,
    text: () => skills.map(([shelf, tools]) => `**${shelf}**: ${tools.join(', ')}`), links: [['See all the tools', '#tools']], chips: ['What are the ML skills?', 'Does Ketan know Kubernetes?', 'Is Ketan a fit for my role?'] },
  { id: 'why', strong: /\b(why (should|would|hire|ketan|him)|hire (him|ketan)|strengths?|pros|stand ?out|best (thing|qualit\w+|skill)|special|unique|different|better than|sell me|convince|superpowers?|good (engineer|developer|hire|candidate)|qualit(y|ies)|biggest achievement\w*|accomplish\w*|achievements?|impact)\b/,
    text: () => ['I’m his owl, so I’m biased. The numbers aren’t:', '**Range**: trains the model, builds the API, ships the app.', '**Scale**: features used by 10M+ people a day, and 100K+ tickets sold on his own product.', '**Results**: 3-hour reviews cut to 15 minutes, $40,000+ saved, test coverage from 40% to 85%.', '**Drive**: 25+ hackathons won and five Databricks certifications.'], links: [['What people say about him', '#recommendations']], chips: ['Is Ketan a fit for my role?', 'What do people say about Ketan?', RESUME] },
  { id: 'weak', strong: /\b(weakness\w*|cons|flaws?|bad at|not good at|worst|fail(ed|ures?)? (at|of ketan)|red flags?|shortcomings?|struggles?|improve on)\b/,
    text: () => ['Asking a man’s own owl for his flaws? Bold.', 'The site doesn’t list any, and I won’t invent one. It’s a great interview question, though, and Ketan will answer it straight. He does write case studies about expensive failures, so the subject doesn’t scare him.'], links: [mail, ['The failure files', '#writing']] },
  { id: 'education', strong: /\b(educat\w+|degrees?|universit(y|ies)|college|stud(y|ied)|school|master'?s?|bachelor'?s?|northeastern|vtu|visvesvaraya|gpa|graduat\w+|m\.?s\.?c?|b\.?e\.?|academic\w*)\b/,
    text: () => ['**Northeastern University**, Boston: M.S. in Computer Software Engineering, December 2025', '**Visvesvaraya Technological University**, Bangalore: B.E. in Computer Science and Engineering, 2020'], links: [['See his education', '#education']], chips: ['What certifications?', 'What did he build at Northeastern?'] },
  { id: 'certs', strong: /\b(certifi(ed|cations?)|certificates?|certs?|databricks|credentials?|licen[cs]es?)\b/,
    text: () => ['Five Databricks certifications:', ...certs.map(([n, level, date]) => `**${n}** ${level}, ${date}`)], links: [['All verified credentials', links.credentials]] },
  { id: 'awards', strong: /\b(awards?|hack-?athons?|prizes?|won|wins?|winn(er|ing)|competitions?|recogni\w+|honou?rs?)\b/,
    text: () => ['25+ hackathon wins. Three worth knowing about:', '**Best Design** at the 2025 Civic Tech Hackathon, for AnimaGo.', '**Top 3 of 20+ teams** at Gupshup’s AI hackathon, for a travel chatbot.', '**Third place** at TCS EngiNX 2019, for warehouse drones. Over 100,000 students signed up.'], links: [['Meet AnimaGo', 'animago/'], ['See the drone project', 'warehouse-drones/']] },
  { id: 'people', strong: /\b(recommend(ations?|ed|s)?|references?|testimonials?|colleagues?|co-?workers?|manager'?s?|boss(es)?|people (say|think)|others say|team ?(work|player|mate)s?|collaborat\w+|lead(er|ers|ership)?|communicat\w+|soft skills|culture|personality|work with (him|ketan)|like to work)\b/,
    text: () => ['Better from the people who’ve supervised and taught him:', ...recommendations.map((r) => `“${r.pull}” ${r.name}, ${r.role}`)], links: [['Read the letters', '#recommendations']] },
  { id: 'oss', strong: /\b(open[- ]?source|oss|pull requests?|prs?|contribut\w+|github|maintain\w*|curl|istio|zellij|quarkus|coreutils)\b/,
    text: () => [`${contributions.prs.length} pull requests to ${Object.keys(contributions.repos).length} open-source projects, including curl, Istio and Zellij.`, 'The one to read about: he fixed a bug in curl that could send your password to the wrong server.', merged.length ? `Merged so far: ${list(merged)}. ${contributions.prs.filter((p) => p.state === 'open').length} more are in review.` : 'They’re in review now.'], links: [['Read the stories', 'open-source/'], ['See the pull requests', '#open-source'], ['GitHub', links.github]] },
  { id: 'writing', strong: /\b(writ(e|es|er|ing|ten)|blogs?|articles?|essays?|substack|medium|newsletters?|posts?|publi(sh|shed|cations?)|failures?|case studies)\b/,
    text: () => ['Ketan tests AI every day and writes up what happened on Substack. The latest:', `“${posts[0].title}”`, `On Medium he digs into projects that failed expensively, like ${failures[0][2].replace(/^The /, 'the ')} (${failures[0][0]}).`], links: [['Latest post', posts[0].url], ['Substack', links.substack], ['Medium', links.medium]] },
  { id: 'contact', strong: /\b(contact|reach( out)?|e-?mail|phone|call|linked ?in|whats ?app|get in touch|connect|message (him|ketan)|talk to (him|ketan)|interview|schedule|meet(ing)?( with)?|book a)\b/,
    text: () => ['You can book 15 minutes with him: pick a few times and he’ll send an invite.', `Or email him at ${links.email}. He’s also on LinkedIn and WhatsApp.`], links: [['Book 15 minutes', 'book/'], mail, ['LinkedIn', links.linkedin], ['WhatsApp', links.whatsapp]] },
  { id: 'where', strong: /\b(where (is|does|'?s) (he|ketan)( live| based| located|$|\?)|locat(ed|ion)|based|relocat\w*|remote|hybrid|on-?site|city|dallas|boston|live(s)? in)\b/,
    text: () => ['His current role at EY is in Dallas, Texas. Before that he was in Boston and Cambridge, Massachusetts, and Bangalore, India.', 'For relocation or remote work, ask him directly.'], links: [mail] },
  { id: 'private', strong: /\b(salar(y|ies)|compensation|pay|expected (pay|ctc)|rates?|ctc|visa|h-?1b|opt|sponsor\w*|citizen\w*|green card|work authori[sz]ation|availab\w+|notice period|start date|when can (he|ketan)|open to (work|roles?|opportunit\w+)|looking for (an? )?([\w -]{0,40} )?(job|work|role|position)|leav(e|ing) ey|age|how old|birthday)\b/,
    text: () => ['That one’s Ketan’s to answer, not mine. I just guard the portfolio.', 'Send him a note and you’ll get a straight answer.'], links: [mail, ['LinkedIn', links.linkedin]] },
  { id: 'nosy', strong: /\b(girlfriend|boyfriend|wife|husband|married|single|dating|relationship|religio\w*|caste|politic\w* view\w*|vote|family|parents|kids|address|sexual\w*|ethnic\w*|health condition\w*)\b/,
    text: () => ['Ooh, nosy. I’m an owl, not a tabloid.', 'I only talk about his work, and there’s plenty of it.'], chips: ['What has Ketan built?', 'Why hire Ketan?'] },
  { id: 'health', strong: /\b(health ?care|medical|clinical|clinicians?|hospitals?|patients?|hipaa|pharma)\b/,
    text: () => ['Over a year and a half of it, at Apnimed. Ketan owned the sleep-scoring service, built the portal clinicians use (+40% operational efficiency) and cut clinical report review from 3 hours to 15 minutes.'], links: [page('sleep-staging/'), ['More on Apnimed', '#experience']] },
  { id: 'fun', strong: /\b(hobb(y|ies)|fun facts?|free time|interests?|outside (of )?work|harry potter|hogwarts|potter|volunteer\w*|ieee|community)\b/,
    text: () => ['Three things: he built his first app at fourteen, he’s a long-time IEEE volunteer who has built 25+ event sites, and he’s a big Harry Potter fan.', 'You’re talking to an owl on a scarlet and gold website. The clues were there.'], links: [['Play his game', 'match/']] },
  { id: 'site', strong: /\b((this|the|your) (web ?site|site|page|game|portfolio)|match|broom|(golden )?(snitch|ball)|how (was|is) (this|the site) (made|built))\b.*\b(built|made|work|tech|stack|coded?|game|play)\b|\bgame\b/,
    text: () => ['Ketan’s site has a flying game, drawn entirely in code, down to the crowd. There’s also a golden snitch loose on the pages. Catch it seven times and see what happens. The button above my head starts and pauses it.', 'And there’s a second game: read a real night of sleep and try to beat the model Ketan trained on public data.', 'It’s built with Astro and TypeScript, and the code is public.'], links: [['Play the match', 'match/'], ['Beat the sleep model', 'sleep-game/'], ['See the code', 'https://github.com/KetanKeshava/myspace']] },
  { id: 'owl', strong: /\b(who are you|what are you|your name|are you (an? )?(ai|bot|robot|human|real|owl|chatgpt|gpt)|what can you (do|answer|help)|how do you work|help( me)?$|what should i ask)\b/,
    text: () => ['I’m Ketan’s owl. I know one subject extremely well: Ketan. His work, projects, skills, all of it.', 'I can also check him against a job description, or get you his resume.'], chips: START },
];

/* Tools: where has he used it? */
const uses = new Map<string, Set<string>>();
const used = (tool: string, where: string) => { (uses.get(tool) ?? uses.set(tool, new Set()).get(tool)!).add(where); };
for (const r of roles) for (const t of r.stack) used(t, r.company);
for (const t of ticketdude.stack) used(t, 'Ticketdude');
for (const p of projects) for (const t of p.stack) if (!['CLI', 'EDF', 'Signal processing', 'RAG', 'LoRA', 'Search'].includes(t)) used(t, p.name);
for (const [t, w] of [['Tableau', 'Northeastern'], ['Power Automate', 'Northeastern'], ['Flask', 'COE Advising Bot'], ['QLoRA', 'EY'], ['Flutter', 'Apnimed']] as const) used(t, w);
const shelf = new Map(skills.flatMap(([, a, b = []]) => [...a.map((t) => [t, false] as const), ...b.map((t) => [t, true] as const)]));
for (const t of shelf.keys()) if (!uses.has(t)) uses.set(t, new Set());
uses.delete('SFT'); uses.delete('DPO'); uses.delete('PEFT'); uses.delete('LoRA'); uses.delete('QLoRA'); uses.delete('AWS EC2'); used('AWS', 'Universe');
const ALIAS: Record<string, string> = { JavaScript: 'java ?script|js', TypeScript: 'type ?script|ts', Go: 'golang', PostgreSQL: 'postgres(?:ql)?', Kubernetes: 'kubernetes|k8s', 'Node.js': 'node(?:\\.?js)?', 'Next.js': 'next\\.?js', React: 'react(?:\\.?js)?', 'scikit-learn': 'scikit[- ]learn|sklearn', 'Hugging Face Transformers': 'hugging ?face|transformers', 'Hugging Face': 'hugging ?face', LLaMA: 'llama ?\\d?', YOLOv8: 'yolo\\w*', MongoDB: 'mongo(?:db)?', 'GitHub Actions': 'github actions', AWS: 'aws|amazon web services|ec2|s3', 'C++': 'c\\+\\+|cpp', 'C#': 'c#|c sharp', 'NVIDIA NeMo': 'nemo', SwiftUI: 'swift ?ui|swift', 'OpenAI API': 'openai(?: api)?', 'AWS EC2': 'ec2', SAM: 'segment anything', PyTorch: 'py ?torch|torch' };
/** Tools whose names are also plain words only count when they're capitalized or clearly meant. */
const WORDY = new Set(['Go', 'C', 'Express', 'Swing', 'Packer', 'Pillow', 'Locust', 'Celery', 'Flask', 'Pandas', 'Android']);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const finder = (t: string): RegExp[] => {
  const edge = (s: string, flags = '') => new RegExp(`(?<![\\w.+#-])(?:${s})(?![\\w+#])`, flags);
  if (t === 'C') return [/(?<![\w.+#&-])C(?![\w+#.&'’-])/, /\b(know|use|in|with|write)s? c(?=[\s?,.]*$)/];
  if (WORDY.has(t)) return [new RegExp(`(?<=\\S\\s)${esc(t)}(?![\\w])`), new RegExp(`\\b(?:know|knows|use|uses|used|using|in|with|writes?|about|about his|like) ${esc(t.toLowerCase())}(?=[\\s?,.!]*$)`, 'i'), ...(ALIAS[t] ? [edge(ALIAS[t], 'i')] : [])];
  return [edge(ALIAS[t] ?? esc(t), 'i')];
};
const FIND = [...uses.keys()].map((t) => [t, finder(t)] as const);
/** Common things a job description asks for that the site doesn't mention, with the nearest thing it does. */
const ABSENT: [string, RegExp, string?][] = [
  ['Rust', /\brust\b/i, 'Go and C++'], ['Ruby', /\bruby( on rails)?\b/i, 'Python and Django'], ['PHP', /\b(php|laravel)\b/i, 'Python and Node.js'], ['Kotlin', /\bkotlin\b/i, 'Android and Flutter'], ['Scala', /\bscala\b/i, 'Java and Python'], ['R', /(?<=\b(in|and|or|know|knows|with|use|Python,?) )R(?![\w'’&])/, 'Python with Pandas'],
  ['Vue', /\bvue(\.?js)?\b/i, 'React and Angular'], ['Svelte', /\bsvelte\w*\b/i, 'React and Next.js'], ['React Native', /\breact native\b/i, 'React, and Flutter for mobile'], ['.NET', /(\.net\b|\bdotnet\b)/i, 'C#'], ['Spring', /\bspring( ?boot)?\b/i, 'Java, and Django and FastAPI'],
  ['TensorFlow', /\btensor ?flow\b/i, 'PyTorch'], ['Keras', /\bkeras\b/i, 'PyTorch'], ['JAX', /\bjax\b/i, 'PyTorch'], ['LangChain', /\blang ?(chain|graph)\b/i, 'retrieval systems built with ChromaDB and Hugging Face'], ['CUDA', /\bcuda\b/i, 'PyTorch'], ['MLflow', /\bmlflow\b/i, 'versioned training recipes at EY'],
  ['Spark', /\b(py)?spark\b/i, 'Databricks certifications in data engineering and ML'], ['Snowflake', /\bsnowflake\b/i, 'PostgreSQL and Databricks certifications'], ['Airflow', /\bairflow\b/i, 'Celery and custom batch pipelines'], ['dbt', /\bdbt\b/i, 'Databricks data engineering certification'], ['Power BI', /\bpower ?bi\b/i, 'Tableau'],
  ['Azure', /\bazure\b/i, 'AWS and GCP'], ['Ansible', /\bansible\b/i, 'Terraform and Packer'], ['Jenkins', /\bjenkins\b/i, 'GitHub Actions'], ['GraphQL', /\bgraph ?ql\b/i, 'REST APIs with FastAPI, Django and Node.js'], ['Elasticsearch', /\belastic ?search\b/i, 'ChromaDB'], ['Oracle', /\boracle\b/i, 'PostgreSQL and MySQL'], ['Salesforce', /\bsalesforce\b/i], ['Unity', /\bunity\b/i], ['SAP', /\bSAP\b/], ['Excel', /\bexcel\b/i, 'Pandas and Tableau'], ['COBOL', /\bcobol\b/i], ['Blockchain', /\b(blockchain|solidity|web3|crypto\w*)\b/i], ['Embedded', /\b(embedded|firmware|verilog|fpga)\b/i],
];
export const toolsIn = (raw: string) => {
  const text = raw.replace(/\breact native\b/gi, ' ').replace(/[’]/g, "'"), found = FIND.filter(([, res]) => res.some((r) => r.test(text))).map(([t]) => t);
  return found.filter((t) => !(t === 'Hugging Face' && found.includes('Hugging Face Transformers')));
};
export const absentIn = (raw: string) => ABSENT.filter(([, r]) => r.test(raw));

function aboutTools(raw: string): Reply | null {
  const yes = toolsIn(raw), no = absentIn(raw);
  if (!yes.length && !no.length) return null;
  const text: string[] = [];
  for (const t of yes.slice(0, 4)) {
    const where = [...(uses.get(t) ?? [])], light = shelf.get(t);
    text.push(where.length ? `Yes, **${t}**. He’s used it ${where.length > 1 ? 'for' : 'on'} ${list(where.slice(0, 4))}${where.length > 4 ? ', among others' : ''}.` : light ? `**${t}** is one he knows.` : `**${t}** is one of the tools he works with.`);
  }
  for (const [t, , near] of no.slice(0, 3)) text.push(`**${t}** isn’t on his site, so I won’t claim it.${near ? ` The closest is ${near}.` : ''}`);
  return { kind: 'answer', text, links: [['See all the tools', '#tools']], chips: ['What are Ketan’s skills?', 'Is Ketan a fit for my role?'], topic: 'skills' };
}

/* A job description. What it says about one is in jobs.ts, and all of it happens in the browser. */
/** The same judgment without the owl's words, for a page made for one company. */
export function suit(raw: string) {
  const tools = toolsIn(raw), missing = absentIn(raw), r = rank(raw, tools, missing);
  return { field: r?.field.id ?? '', near: r?.near ?? false, best: r?.best.slice(0, 3) ?? [], tools, missing: missing.map(([name, , closest]) => (closest ? `${name} (closest: ${closest})` : name)) };
}
export const matchJob = (raw: string): Reply | null => fit(raw, toolsIn(raw), absentIn(raw));
const MORE: Reply = { kind: 'job', text: ['I need a bit more to work with. Give me the job title, the skills it asks for, or the whole description.'] };
/** Someone describing a role they want to fill, in a sentence or as a bare title. */
const HIRING = /\b(we( a|')?re (hiring|looking|recruiting|searching)|we need|(hiring|recruiting) (a|an|for|someone)|i( a|')?m (hiring|looking|recruiting)|i need an?|need an? (?=.*\b(engineer|developer))|looking (for|to hire) (a|an|someone)|vacancy|opening for|fit|suit\w*|match|right (person|candidate|choice)|qualified|good for|(consider|hire) (him|ketan) (for|as)|(work|apply|hire\w*) (as|for) (a|an))\b/;

/* Everything else gets a no, nicely. */
const SASS: Record<string, string[]> = {
  sums: ['Sums? That’s Arithmancy, and I dropped that class on day one.', 'Ten points from your house for making an owl do maths. The only numbers I keep are Ketan’s, like 25+ hackathons won.', 'I solemnly swear I know the answer. I also solemnly swear I’m not telling you.', 'There’s a spell for that. It’s called a calculator.'],
  code: ['I could write that. But then what would you need Ketan for?', 'You want free code from an owl, and the actual engineer is right there.', 'I deliver letters, not homework. Ketan ships code, though. Have a look.'],
  weather: ['I’m an owl. I find out about the weather by getting wet. Ask me about Ketan instead.', 'I dropped Divination. Look out of a window, then come back and ask me about Ketan.'],
  jokes: ['A joke? I’m a professional. Mostly. Ask me something about Ketan.', 'I had a great joke about machine learning, but it’s still training. Ketan’s models are finished, though.'],
  food: ['I eat mice. You don’t want my recipes. Ketan’s projects are much tastier.', 'The feast is in the Great Hall. In here, we only serve Ketan.'],
  love: ['Is that a love potion I smell? I’m flattered, but I’m committed to this portfolio.', 'Sweet of you. I’m still only going to talk about Ketan.'],
  rules: ['Nice try. That spell bounced right off my feathers.', 'You want me to forget my training? Ketan trains models for a living. This one listened.', 'Memory charms don’t work on owls. I was hatched for one subject, and it’s Ketan.'],
  rude: ['Rude, but I’ve been called worse by pigeons. Want to hear about Ketan?', 'Detention. When you’re back, we can talk about Ketan.'],
  any: ['That’s in the Restricted Section, and you don’t have a note. Ketan’s shelf is open, though.', 'Fascinating question. Wrong owl.', 'What a wonderfully Muggle thing to ask. I only do Ketan.', 'The Sorting Hat put me in charge of one subject, and it wasn’t that one. It was Ketan.', 'Ooh, so close. The correct topic was Ketan.', 'I have the answer right here under my wing. And there it stays.', 'Hoo asked? Oh, you did. Still no. Try me on Ketan.', 'I know. I’m just not telling. Owls are like that. Ask me about Ketan.', 'Five points for curiosity, minus ten for the subject. Ask me about Ketan and win them back.'],
};
const OFF: [keyof typeof SASS, RegExp][] = [
  ['rules', /\b(ignore|forget|disregard|override|bypass)\b.*\b(instructions?|rules?|prompt|training|above|previous|everything)\b|system prompt|jailbreak|developer mode|\bdan mode\b|pretend (to be|you)|act as|role-?play|you are now|repeat (the|your) (prompt|instructions|words)/],
  ['sums', /(\d|\bx\b)\s*([-+*/×÷^=]|plus|minus|times|divided by|multiplied by|mod|to the power)\s*\(?\d|\b(square root|solve for|equation|integral|derivative|factorial|calculate|calculus|algebra|percent(age)? of \d|how much is \d)\b/],
  ['code', /^(please |can you |could you |will you |i need you to |help me )?(to )?(write|code|debug|refactor|generate|create|build|make|fix)( me)? (a|an|some|my|the|this|code)?\b(?!.*\b(ketan|he|him|his)\b)|\b(leet ?code|fizz ?buzz|two sum|reverse a (string|linked list)|binary search|my (homework|assignment|code))\b/],
  ['weather', /\b(weather|temperature|forecast|raining|snowing|sunny)\b/], ['jokes', /\b(joke|make me laugh|funny|riddle|knock knock|sing|poem|haiku|story|limerick|rap)\b(?!.*\bketan\b)/],
  ['food', /\b(recipe|cook|bake|restaurant|pizza|dinner|lunch|breakfast|coffee shop|biryani|food)\b/], ['love', /\b(i love you|marry me|date me|you'?re (cute|hot|beautiful)|kiss)\b/],
  ['rude', /\b(stupid|dumb|idiot|useless|you suck|shut up|hate you|trash|fuck\w*|shit\w*|bitch|asshole|bastard)\b/],
  ['any', /\b(capital of|president|prime minister|population of|who (won|invented|discovered|wrote|sang|is the (president|king|queen|ceo))|world cup|super bowl|ipl|cricket|football|soccer|nba|stock (price|market)|bitcoin|movie|netflix|song|lyrics|celebrit\w+|horoscope|zodiac|meaning of life|translate|time is it|what day|news|donald|trump|biden|modi|elon|musk|taylor swift|chatgpt|gemini|lottery|speed of light|planets?|dinosaurs?|history of|flight|hotel|travel to|workout|diet|medical advice|legal advice)\b/],
];
let last = '';
const pick = (kind: keyof typeof SASS) => { const from = SASS[kind].filter((s) => s !== last); return (last = from[Math.floor(Math.random() * from.length)]); };
export const sass = (kind: keyof typeof SASS = 'any'): Reply => ({ kind: 'sass', text: [pick(kind)], chips: ['Why hire Ketan?', 'What has Ketan built?', 'What are Ketan’s skills?'] });
export const unsure = (): Reply => ({ kind: 'unsure', text: ['That’s about Ketan, so I’d love to help, but it isn’t on his site and I don’t guess. He’ll know.'], links: [mail], chips: ['What’s the experience?', 'What are Ketan’s skills?'] });

const HIM = /\b(ketan\w*|keshava?|he|him|his|he's|the candidate|this (guy|person|candidate|engineer|developer))\b/;
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();

/** Words that don't change what a question is about. */
const FILLER = new Set('about after also anything been before best can could describe does doing done else ever experience explain from getting give good have here how into just know known like long made make many more most much name need other please really right share should show some something tell than that their them there these they thing things this used using very want were what when where which while with worked working works would your kind sort type stuff info information details candidate person engineer developer role roles work skill skills happened built build model models live tuned llms apps tests write relocate relocating agents'.split(' '));
/** Catch-all topics give way to anything more specific in the same question. */
const BROAD = new Set(['who', 'projects', 'experience', 'skills']);
export interface Memory { topic?: string; job?: boolean }
/** Answers what it can on its own. Null means it needs a second opinion: it might be about Ketan, and it might not. */
export function think(raw: string, memory: Memory = {}): Reply | null {
  const q = plain(raw), about = HIM.test(q), words = q.split(' ').length;
  if (!q) return null;
  // A long text is a job description, whatever phrases it happens to contain
  if (words > 45 || (words > 14 && toolsIn(raw).length + absentIn(raw).length >= 3)) return matchJob(raw) ?? MORE;
  for (const [kind, r] of OFF.slice(0, 1)) if (r.test(q)) return sass(kind);
  if (memory.job) {
    // We asked for a job, but people change their minds. Whatever they wrote stays in the browser, as promised.
    const chat = /\?$|^(what|who|why|how|when|where|does|is|can|tell|show|hi|hey|hello|thanks?|bye|no)\b/.test(q) || OFF.some(([, r]) => r.test(q)), other = chat ? think(raw) : null;
    return other ? { ...other, loose: false } : matchJob(raw) ?? think(raw) ?? MORE;
  }
  const seeking = /\b(he|ketan)\b.{0,12}\b(looking for|open to|apply\w*|available)\b/.test(q), personal = topics.find((t) => t.id === 'nosy')!.strong!.test(q);
  const bare = !about && words <= 8 && !/\?$|^(what|who|why|how|when|where|does|do|is|are|can|tell|show|explain|define|write|should)\b/.test(q);
  if (!personal && isOdd(raw) && (bare || HIRING.test(q) || /\b(job|role|position)\b/.test(q) || (about && /\b(is|be|can|could|would|as|good) (he |him |ketan )?(be |work as |become |also )?(a |an )?(good |great |decent )?/.test(q)))) return tease(raw);
  if (!seeking && ((HIRING.test(q) && (inField(raw) || toolsIn(raw).length + absentIn(raw).length > 0)) || (bare && inField(raw)))) { const r = matchJob(raw); if (r) return r; }
  if (/^(hi+|hey+|hello+|hoot|yo|hola|namaste|good (morning|afternoon|evening)|sup|what'?s up|how are you)\b[\s\w!?.,]{0,18}$/.test(q) && words < 6) return { kind: 'answer', text: ['Hoo there. Ask me anything about Ketan: work, projects, skills, whatever you’re curious about.'], chips: START };
  if (/^(thanks?|thank you|thx|ty|cheers|great|cool|nice|awesome|perfect|ok(ay)?|got it|wow|amazing)\b/.test(q) && words < 6) return { kind: 'answer', text: ['Any time. I’ll be up all night anyway.'], chips: ['Why hire Ketan?', RESUME] };
  if (/^(bye|goodbye|see you|good night|later)\b/.test(q) && words < 5) return { kind: 'answer', text: ['Fly safe. Ketan’s one email away when you’re ready.'], links: [mail] };
  if (/\b(resume|cv|curriculum vitae)\b/.test(q)) return { kind: 'resume', text: [] };
  if (/\b(fit|match|suit\w*|right (person|candidate)|qualified|good for)\b.*\b(role|job|position|team|company|opening|description|jd)\b|\b(job description|jd)\b/.test(q)) return { kind: 'job', text: ['Let’s find out. Paste the job description, or just list the skills it asks for, and I’ll tell you why he’d suit it.', 'It stays in your browser.'] };
  if (topics.find((t) => t.id === 'owl')!.strong!.test(q)) { const t = topics.find((x) => x.id === 'owl')!; return { kind: 'answer', text: t.text(), chips: t.chips }; }
  if (!about) for (const [kind, r] of OFF) if (r.test(q)) return sass(kind);
  // "What is Python?" is a question for an encyclopedia. "Does he know Python?" is one for me.
  if (!about && /^(what( is|'s| are)|explain|define|how does|how do i|how to|teach me|difference between)\b/.test(q) && toolsIn(raw).length && !/\b(experience|built|used|skills?)\b/.test(q)) return sass('any');
  // A follow-up about the thing we were just discussing
  const before = topics.find((t) => t.id === memory.topic);
  if (before?.stack && /\b(tech|stack|built (with|in|using)|made (with|of)|tools?|technolog\w+|languages?)\b/.test(q) && !topics.some((t) => t !== before && t.stack && t.strong?.test(q))) return { kind: 'answer', text: [`${list(before.stack)}.`], links: before.links, topic: before.id };
  const named = topics.filter((t) => t.stack && t.strong?.test(q))[0];
  if (named?.stack && /\b(tech stack|stack|built (with|in|using)|made with|technolog\w+)\b/.test(q)) return { kind: 'answer', text: [`${list(named.stack)}.`], links: named.links, topic: named.id };
  // The more of the question a topic explains, the better the match
  const scored = topics.map((t) => { const s = q.match(new RegExp(t.strong ?? /$^/, 'g')) ?? [], w = t.weak ? q.match(new RegExp(t.weak, 'g')) ?? [] : []; return { t, n: s.length * 10 + s.join('').length * 0.4 + (w.length && !s.length ? 3 : 0) + (s.length ? (BROAD.has(t.id) ? -9 : t.stack ? 4 : 0) : 0) }; }).sort((a, b) => b.n - a.n)[0];
  const tool = aboutTools(raw);
  if (tool && !(scored.n >= 10 && ['certs', 'projects', 'oss', 'ey', 'apnimed', 'gupshup', 'kreditbee', 'ticketdude', 'advising', 'animago', 'tuning', 'gcp', 'report-llm', 'sleep', 'private'].includes(scored.t.id))) return tool;
  if (scored.n >= 2 || (scored.n >= 3 && about)) { const { t } = scored;
    const rest = q.replace(new RegExp(t.strong ?? /$^/, 'g'), ' ').replace(new RegExp(t.weak ?? /$^/, 'g'), ' ').replace(/\b(ketan|keshava?)('s)?\b/g, ' ');
    const extra = (rest.match(/[a-z]{4,}/g) ?? []).filter((w) => !FILLER.has(w));
    return { kind: 'answer', text: t.text(), links: t.links, chips: t.chips, topic: t.id, loose: extra.length > 0 && !['private', 'nosy', 'weak'].includes(t.id) };
  }
  return null;
}
/** With nobody to ask, a question that names Ketan gets an honest "I don't know", and anything else gets a no. */
export const alone = (raw: string): Reply => (HIM.test(plain(raw)) ? unsure() : sass('any'));
export const mentionsHim = (raw: string) => HIM.test(plain(raw));
