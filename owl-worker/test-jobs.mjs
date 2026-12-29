// Shows the owl a range of jobs and checks which kind of answer each one gets. Run with: npm test
import { build } from 'esbuild';
const { outputFiles } = await build({ entryPoints: [new URL('../src/owl/brain.ts', import.meta.url).pathname], bundle: true, format: 'esm', write: false });
const { think } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
const JD = {
  ml: 'Senior Machine Learning Engineer. We are looking for an engineer to join our AI platform team. Responsibilities: fine-tune LLMs, build RAG pipelines and deploy models to production at scale. You will act as a bridge between research and product. Requirements: 5+ years of professional experience, Python, PyTorch, Docker, AWS and Kubernetes. TensorFlow is a plus. We cannot offer visa sponsorship at this time.',
  full: 'Full Stack Engineer at a fast growing health tech startup. You will own features end to end, from React and TypeScript on the front end to Python APIs and PostgreSQL on the back end. We care about testing, code reviews and CI/CD. 3+ years of experience required. Bonus points for healthcare experience, mobile apps and an eye for design. Our company has been around for 12 years.',
  mobile: 'Senior Software Engineer, Mobile. Join the team building our iOS and Android apps used by millions. You will work in Swift and Kotlin, collaborate with designers, own releases to the App Store and Google Play, and improve performance and reliability. We ask for 4+ years of experience building native mobile apps, and strong communication skills. React Native is a bonus.',
  nurse: 'Registered Nurse, night shift. We are hiring a compassionate nurse for our clinical team. Duties include patient care, administering medication, updating charts and working with doctors and families. Requirements: active license, two years of hospital experience and excellent communication skills. Benefits include health insurance, paid leave and a friendly team. Apply today with your references and certifications please.',
  odd: 'We are hiring for our busy riverside boathouse this summer. Duties include hauling ropes, greeting guests, rinsing the canoes and keeping the dock tidy. Shifts start at six in the morning, so candidates should enjoy early starts and cold water. Requirements: able to swim, able to lift heavy things, and a cheerful attitude in the rain. Lunch is included every day. Apply in person at the hut.',
};
const T = [[JD.ml, 'fit'], [JD.full, 'fit'], [JD.mobile, 'fit-near'], [JD.nurse, 'sass'], [JD.odd, 'sass'],
  ['is he a fit for a senior ML engineer role?', 'fit'], ['we are hiring a frontend developer', 'fit'], ['We’re looking for a backend engineer who knows Go', 'fit'], ['Software Engineer', 'fit'], ['senior data scientist', 'fit'], ['full stack developer with React and Node', 'fit'], ['AI engineer', 'fit'], ['GenAI Engineer, New York', 'fit'],
  ['software engineer mobile', 'fit-near'], ['iOS developer', 'fit-near'], ['would he suit a DevOps engineer role', 'fit-near'], ['data engineer', 'fit-near'], ['we need an embedded firmware engineer', 'fit-near'], ['product manager', 'fit-near'], ['UX designer', 'fit-near'], ['hiring a security engineer', 'fit-near'], ['we need someone who knows Rust', 'fit-near'], ['blockchain developer', 'fit-near'],
  ['electrician', 'sass'], ['We are hiring a plumber', 'sass'], ['is ketan a good plumber', 'sass'], ['can he be a chef?', 'sass'], ['truck driver job', 'sass'], ['is he a fit for an electrician role?', 'sass'], ['professional quidditch player', 'sass'], ['mechanical engineer', 'sass'], ['looking for a wizard', 'sass'], ['would he work as a nurse', 'sass'],
  ['is he looking for a software engineer role?', 'private'], ['what does a data engineer do?', 'sass|null|data'], ['is he a software engineer?', 'who|experience|skills|null'], ['is he a good developer', 'why'], ['is he married to a doctor?', 'nosy'], ['Is Ketan a fit for my role?', 'job']];
// The same, just after the owl has asked for a job description
const J = [['python, react, aws', 'fit'], ['Python', 'fit'], ['plumber', 'sass'], ['what is 2+2', 'sass'], ['what is ticketdude?', 'ticketdude'], ['COBOL', 'fit-near'], ['machine learning', 'fit|ml'], ['hmm', 'job'], ['mobile', 'fit-near'], [JD.ml, 'fit'], ['pizza', 'sass']];
let wrong = 0;
const got = (r) => (r ? [r.topic, r.kind] : ['null']);
for (const [set, memory] of [[T, {}], [J, { job: true }]]) for (const [q, want] of set) {
  const r = think(q, memory), g = got(r);
  if (!want.split('|').some((w) => g.includes(w))) { wrong++; console.log(`✗ ${memory.job ? '(asked) ' : ''}${q.slice(0, 60)} → ${g.filter(Boolean).join('/')}, wanted ${want}`); }
  if (r?.topic === 'fit' && r.text.filter((t) => /^\*\*[123]\./.test(t)).length !== 3) { wrong++; console.log(`✗ ${q.slice(0, 60)}: a good match needs three reasons`); }
  if (process.argv.includes('--show') && /fit|sass/.test(g.join())) console.log(`\n> ${q.slice(0, 90)}\n${r.text.join('\n')}`);
}
console.log(`Jobs: ${T.length + J.length - wrong} of ${T.length + J.length} right`);
process.exitCode = wrong ? 1 : 0;
