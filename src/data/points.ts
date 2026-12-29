/**
 * What a page made for a company can say, in Ketan's own voice. These are the same facts as the owl's reasons in
 * owl/jobs.ts, under the same names. `big` is the part that's set large; `page` is where to read more.
 */
import contributions from './contributions.json';

export interface Point { big: string; under: string; claim: string; proof: string; page?: [label: string, href: string] }
const merged = contributions.prs.filter((p) => p.state === 'merged').length;
export const points: Record<string, Point> = {
  llm: { big: 'SFT to DPO', under: 'and LoRA and QLoRA in between', claim: 'I fine-tune language models for a living.', proof: 'At EY I’m building the platform that fine-tunes them for an enterprise.', page: ['Run a model I tuned, in your browser', 'fine-tuning/'] },
  production: { big: '8 models', under: 'behind one API', claim: 'My models leave the notebook.', proof: 'At Apnimed I owned them in production, where they scored a full night of sleep in under 2 seconds on a CPU.', page: ['See how it works', 'sleep-staging/'] },
  rag: { big: '3 hours to 15 min', under: 'to review a clinical report', claim: 'I turn AI into saved time.', proof: 'I tuned an in-house language model at Apnimed and paired it with retrieval, and clinical report review got that much shorter.', page: ['See my work at Apnimed', '#experience'] },
  agents: { big: 'Every entry', under: 'is approved by a person first', claim: 'I build agents people can trust.', proof: 'The one I built at EY reads meeting recaps and proposes entries for the risk log. Nothing is saved until someone says yes.', page: ['See my work at EY', '#experience'] },
  scale: { big: '10 million+', under: 'people a day', claim: 'I’ve worked at serious scale.', proof: 'That’s how many used the conversational AI features I worked on at Gupshup. Engagement rose 22%.', page: ['See my work at Gupshup', '#experience'] },
  front: { big: '40%', under: 'higher operational efficiency', claim: 'I make interfaces people actually use.', proof: 'That came from the clinician portal I built at Apnimed. At Gupshup, several teams adopted my React component library.', page: ['See my experience', '#experience'] },
  back: { big: 'One API', under: 'for 8 models in production', claim: 'I’m at home in the back end.', proof: 'I built the API that serves Apnimed’s models, designed role-based access across Gupshup’s microservices, and wrote the Django backend behind Ticketdude.', page: ['See how Ticketdude was built', 'ticketdude/'] },
  owner: { big: '100,000+', under: 'tickets sold', claim: 'I build whole products.', proof: 'I founded Ticketdude and built it end to end. More than 40 organizers have sold their tickets on it.', page: ['Read the Ticketdude story', 'ticketdude/'] },
  quality: { big: '40% to 85%', under: 'test coverage', claim: 'My code gets tested.', proof: 'I took a loan product at KreditBee that far, and it cut QA time by 60%.', page: ['See my work at KreditBee', '#experience'] },
  cloud: { big: 'Push to live', under: 'with GitHub Actions and AWS', claim: 'I ship it myself.', proof: 'I automated builds, tests and deploys at Gupshup. I’ve also written a complete GCP deployment in Terraform.', page: ['See my skills and tools', '#tools'] },
  data: { big: '34,335', under: 'sleep recordings', claim: 'I’ve handled data that fights back.', proof: 'I built the pipeline at Apnimed that worked through all of them, noise included, and could pick up wherever it stopped.', page: ['See how it works', 'sleep-staging/'] },
  mobile: { big: '2 apps', under: 'shipped', claim: 'I’ve already shipped mobile apps.', proof: 'One at Apnimed that detects snoring in real time, and Ticketdude’s own. I’ve used SwiftUI too.', page: ['Read the Ticketdude story', 'ticketdude/'] },
  vision: { big: 'Best Design', under: 'at a civic tech hackathon', claim: 'I’ve taught computers to see.', proof: 'AnimaGo recognizes real wildlife through a phone camera, and I built it with a team. At KreditBee, my image recognition work helped lower fraud by 15%.', page: ['See AnimaGo', 'animago/'] },
  health: { big: '1.5+ years', under: 'in health tech', claim: 'I know healthcare.', proof: 'I spent them at Apnimed, building the sleep-scoring service and the portal clinicians use.', page: ['See how the scoring works', 'sleep-staging/'] },
  money: { big: '100,000+', under: 'loan records', claim: 'I know lending.', proof: 'I worked on the admin portal that held them at KreditBee, built a loan pre-approval dashboard, and helped lower fraud by 15%.', page: ['See my work at KreditBee', '#experience'] },
  certified: { big: '5 certifications', under: 'from Databricks', claim: 'I have the paperwork too.', proof: 'They cover machine learning, generative AI and data, and include Machine Learning Professional.', page: ['See the certificates', '#certifications'] },
  open: { big: `${merged} merged`, under: 'open source fixes', claim: 'Other engineers use my fixes.', proof: `I’ve sent ${contributions.prs.length} pull requests to ${Object.keys(contributions.repos).length} open-source projects, curl among them.`, page: ['See my contributions', '#open-source'] },
  drive: { big: '25+', under: 'hackathons won', claim: 'I finish things fast.', proof: 'One of them brought home Best Design, for an app that recognizes wildlife. Another was third place at TCS EngiNX 2019, which over 100,000 students signed up for.', page: ['See AnimaGo', 'animago/'] },
};
