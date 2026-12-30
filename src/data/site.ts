export const links = {
  email: 'keshava.ke@northeastern.edu',
  phone: '(857) 379-6284',
  whatsapp: 'https://wa.me/18573796284',
  linkedin: 'https://www.linkedin.com/in/ketan-keshav/',
  github: 'https://github.com/KetanKeshava',
  githubEarlier: 'https://github.com/KetanKeshav',
  medium: 'https://medium.com/@ketan.keshav7',
  substack: 'https://ketanbuilds.substack.com',
  credentials: 'https://www.credential.net/profile/ketank598082/wallet',
  ticketdude: 'https://www.ticketdude.app',
};

export interface Role {
  id: string;
  company: string;
  title: string;
  dates: string;
  place: string;
  headline: string;
  points: string[];
  stack: string[];
  page?: string;
  cta?: string;
  /** Panel beside the role: its color, the figure to remember and what it means. */
  tone: string;
  big: string;
  means: string;
}

export const roles: Role[] = [
  {
    id: 'ey', tone: 'tuning', big: 'LoRA, QLoRA', means: 'training a small part of a model instead of all of it', page: 'fine-tuning', cta: 'Try fine-tuning in your browser', company: 'EY', title: 'Senior Machine Learning Engineer',
    dates: 'Sep 2026 to now', place: 'Dallas, TX',
    headline: 'Building the platform that trains small language models for an enterprise.',
    points: [
      'Built core components of the training platform: configuration-driven pipelines for supervised fine-tuning and parameter-efficient methods (LoRA, QLoRA).',
      'Designed versioned training recipes across base models, datasets, hyperparameters and checkpoints, with DPO for post-training alignment.',
      'Designed an agent that reads Teams Copilot meeting recaps and proposes RAID entries in Microsoft Lists. A person approves every entry before it is logged.',
    ],
    stack: ['Python', 'Hugging Face Transformers', 'PEFT', 'SFT', 'DPO', 'NVIDIA NeMo'],
  },
  {
    id: 'apnimed', tone: 'sleep', big: 'Under 2 seconds', means: 'to score a full night of sleep, on a CPU', page: 'sleep-staging', company: 'Apnimed', title: 'Full-Stack Software and Machine Learning Engineer',
    dates: 'Jan to Dec 2025, Mar to Aug 2026', place: 'Cambridge, MA',
    headline: 'Eight hours of sleep, scored in under two seconds.',
    points: [
      'Built and owned the production sleep-staging service: 8 versioned CNN-BiLSTM models behind one stable API. It scores a full night (28,800 samples) in under 2 seconds on a CPU.',
      'Designed a five-stage preprocessing pipeline for noisy wearable data. It masks bad epochs one at a time, so one sensor dropout no longer throws away a whole night.',
      'Owned the evaluation harness that gated every model release, scoring candidates against PSG-annotated ground truth.',
      'Generated hypnograms for 34,335 recordings with a batch pipeline that resumes where it stopped, across about 31 hours of compute.',
      'Shipped the clinician portal in React and TypeScript (+40% operational efficiency) and a Flutter app with real-time snore detection.',
    ],
    stack: ['PyTorch', 'FastAPI', 'React', 'TypeScript', 'Flutter', 'SwiftUI', 'PostgreSQL', 'Redis', 'Docker'],
  },
  {
    id: 'gupshup', tone: 'bot', big: '10M+', means: 'people using it every day', company: 'Gupshup', title: 'Software Engineer',
    dates: 'Mar 2022 to Aug 2023', place: 'Bangalore, India',
    headline: 'Conversational features for more than 10 million people a day.',
    points: [
      'Developed and maintained conversational AI features for 10M+ daily active users, lifting engagement by 22%.',
      'Created an internal React component library that several teams adopted.',
      'Architected role-based access control across microservices, and automated builds, tests and deploys with GitHub Actions and AWS.',
      'Placed in the top 3 of 20+ teams at the company AI hackathon with a travel chatbot built on Hugging Face models.',
    ],
    stack: ['React', 'Next.js', 'TypeScript', 'Python', 'MySQL', 'AWS', 'Playwright'],
  },
  {
    id: 'kreditbee', tone: 'animal', big: '40% to 85%', means: 'test coverage', company: 'KreditBee', title: 'Software Engineer',
    dates: 'Oct 2020 to Mar 2022', place: 'Bangalore, India',
    headline: 'Loan tooling, with the tests to back it up.',
    points: [
      'Raised test coverage from 40% to 85% by putting Cypress end-to-end tests into CI, and cut QA time by 60%.',
      'Shipped a loan pre-approval dashboard in React and Go that automated eligibility checks.',
      'Developed and optimized an admin portal managing 100K+ loan records.',
      'Built a mobile verification module with image recognition that lowered fraud rates by 15%.',
    ],
    stack: ['React', 'Go', 'AWS', 'Cypress', 'MySQL'],
  },
];

export const ticketdude = {
  stats: [
    ['100K+', 'tickets sold'], ['75K+', 'attendee check-ins'], ['40+', 'event organizers'], ['30+', 'events in one month'],
  ],
  stack: ['React', 'Flutter', 'Python', 'Django', 'LLaMA', 'Redis', 'Celery', 'MySQL', 'DigitalOcean', 'fastlane'],
};

export interface Project { name: string; line: string; detail: string; page?: string; stack: string[]; links: [string, string][];
  /** Time before and after, as a label and in minutes. */
  saved?: [string, number, string, number];
  /** Drawing in Small.astro and the color it sits on. A wide one gets a row to itself. */
  art?: string; tone?: string; wide?: boolean }
export const projects: Project[] = [
  {
    name: 'Live fine-tuning', page: 'fine-tuning', line: 'A small language model, before and after training',
    detail: 'Type a message and watch the same model answer it twice: once as it came, and once with a LoRA adapter that turns messy text into structured data. Both run in your browser.',
    stack: ['PyTorch', 'LoRA', 'ONNX', 'WebAssembly', 'TypeScript'], links: [['Code', 'https://github.com/KetanKeshava/myspace/tree/main/lab']],
  },
  {
    name: 'COE Advising Bot', page: 'advising-bot', line: 'Answers for 10,000+ Northeastern students, at any hour',
    detail: 'After the college piloted vendor tools, I designed and built its own advising bot. Guided conversations handle the questions advisors were answering again and again.',
    stack: ['React', 'JavaScript', 'Flask', 'OpenAI API', 'Python'], links: [['Try the bot', 'https://coehusky.vercel.app/']],
  },
  {
    name: 'AnimaGo', page: 'animago', line: 'Best Design, Civic Tech Hackathon 2025',
    detail: 'An AR mobile game for finding and cataloging real wildlife. Point your phone at an animal, let computer vision identify it, and add it to your collection. Sightings feed a global heatmap, and players can donate to conservation groups.',
    stack: ['Python', 'FastAPI', 'PyTorch', 'YOLOv8', 'SAM', 'OpenCV', 'Firebase', 'Flet'],
    links: [['Devpost', 'https://devpost.com/software/animago'], ['Code', 'https://github.com/Tetraslam/AnimaGo'], ['Boston University coverage', 'https://www.bu.edu/spark/2025/03/05/2025-civic-tech-hackathon-breaks-record-in-attendance-and-creativity/']],
  },
  {
    name: 'In-house LLM for sleep analysis', saved: ['3 hours', 180, '15 minutes', 15], line: 'Clinical report review, from 3 hours to 15 minutes',
    detail: 'An internal language model at Apnimed, fine-tuned on sleep data, with retrieval and an API that automates clinical report generation. Proprietary work.',
    stack: ['Python', 'LLaMA', 'RAG', 'OpenAI'], links: [],
  },
  {
    name: 'Cerebra Auto CLI', saved: ['3 hours', 180, '20 minutes', 20], line: 'Sleep-study setup, from 3 hours to 20 minutes',
    detail: 'A command-line tool that automates EDF file ingestion, patch validation and scoring workflows, using multithreading and centralized logging. Proprietary work.',
    stack: ['Python', 'CLI', 'EDF'], links: [],
  },
  {
    name: 'Warehouse automation using drones', page: 'warehouse-drones', art: 'drone', tone: 'ticket', wide: true, line: 'Hackathon win: third place, TCS EngiNX 2019',
    detail: 'Drones that take over some of the manual work in a warehouse. I built it in a team of four during my undergraduate degree. Over 100,000 students from 400 institutes across India registered for the contest, and five teams reached the final in Kolkata. We came home with third place and a ₹100,000 prize.',
    stack: ['Drones'], links: [['Our 2019 video', 'https://www.youtube.com/watch?v=TtpQThhIE7E'], ['TCS announcement', 'https://www.tcs.com/who-we-are/newsroom/press-release/tcs-enginx-2019'], ['News coverage', 'https://www.equitybulls.com/news/256445/bangalore-students-emerge-as-2nd-runners-up-of-tcs-enginx-2019']],
  },
  {
    name: 'Sleep apnea mobile app', art: 'snore', tone: 'sleep', line: 'Snore detection in real time, on the phone',
    detail: 'A cross-platform iOS and Android app that captures audio, processes the signal and analyzes snore patterns. Proprietary work.',
    stack: ['Flutter', 'Dart', 'SwiftUI', 'Signal processing'], links: [],
  },
  {
    name: 'RedCap Cloud automation', saved: ['All day', 480, 'Under 30 minutes', 30], line: 'An all-day data export, done in under 30 minutes',
    detail: 'Browser automation that extracts clinical data in parallel batches instead of one report at a time. Proprietary work.',
    stack: ['Python', 'Playwright', 'Selenium'], links: [],
  },
  {
    name: 'Cloud infrastructure on GCP', art: 'cloud', tone: 'cloud', line: 'A complete deployment, written as code',
    detail: 'Terraform for the network, load balancer, Cloud SQL, KMS and autoscaled instances. Packer builds the machine images, GitHub Actions ships them, and Pub/Sub triggers serverless functions.',
    stack: ['Terraform', 'GCP', 'Packer', 'Node.js', 'GitHub Actions'], links: [['Code', 'https://github.com/orgs/Ketan-Keshava-CSYE6225/repositories']],
  },
  {
    name: 'Anime recommender', art: 'search', tone: 'tuning', line: 'A chatbot that searches before it answers',
    detail: 'Finds matching shows in a vector database, then has a language model running on your own machine write the recommendation. It comes with a Docker image and load tests.',
    stack: ['Python', 'RAG', 'ChromaDB', 'FastAPI', 'Streamlit', 'Docker', 'Locust'], links: [['Code', 'https://github.com/KetanKeshav/anime-recommendation-rag']],
  },
  {
    name: 'Universe', art: 'people', tone: 'bot', line: 'A community app for Northeastern students',
    detail: 'Posts, messaging, suggested connections and an admin view with user analytics. A team project for a web design course.',
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'AWS EC2', 'Hugging Face'], links: [['Code', 'https://github.com/KetanKeshava/Universe']],
  },
  {
    name: 'Phoenix', art: 'steps', tone: 'animal', line: 'From a shelter to a job, in one system',
    detail: 'A desktop application that connects the NGOs, shelters, clinics and employers helping people out of homelessness in Boston, from registration through health checks and training to a job.',
    stack: ['Java', 'Swing'], links: [['Code', 'https://github.com/KetanKeshava/Phoenix']],
  },
  {
    name: 'Certificate generator', art: 'certs', tone: 'ticket', line: 'A spreadsheet in, personal certificates out',
    detail: 'A script that reads names from a spreadsheet, prints each one on a certificate and emails it to its owner.',
    stack: ['Python', 'Pillow'], links: [['Code', 'https://github.com/KetanKeshav/Certificate-Generator-cum-Mailing']],
  },
];

const gh = 'https://github.com/KetanKeshava/';
/** Concept prototypes, one per Microsoft product. Each image is a close-up captured from the running prototype. */
export const reimagined: { name: string; img: string; tone: string; size: [number, number]; phone?: [number, number]; alt: string; idea: string; text: string; url: string }[] = [
  { name: 'Word', img: 'word', tone: 'cloud', phone: [900, 1044], size: [1200, 761], alt: 'A generic opening sentence crossed out, with a rewrite that raises the voice match from 27% to 72%', url: gh + 'word-voice', idea: 'Keep your own voice', text: 'Measures how you write, then flags the sentences AI has flattened and offers them back in your style.' },
  { name: 'PowerPoint', img: 'powerpoint', tone: 'tuning', size: [960, 948], alt: 'One proposed step showing the slide now and after, with edit, reject and approve buttons', url: gh + 'powerpoint-buildplan', idea: 'See the plan before the edit', text: 'The agent proposes numbered steps. You approve, change or reject each one before it touches a slide.' },
  { name: 'Edge', img: 'edge', tone: 'animal', size: [960, 774], alt: 'A booking step marked as needing you, because the agent guessed an aisle seat', url: gh + 'edge-trust', idea: 'An agent that asks first', text: 'Every browsing step comes with a reason and a confidence rating, and the agent stops itself when it’s unsure.' },
  { name: 'Teams', img: 'teams', tone: 'ticket', size: [960, 495], alt: 'An email quoted in a meeting recap, with the reason it was matched', url: gh + 'teams-context', idea: 'Meetings that stay connected', text: 'A recap that links decisions and action items to the emails, files and tasks around them.' },
  { name: 'SharePoint', img: 'sharepoint', tone: 'sleep', size: [960, 1060], alt: 'A page scoring 55 for content health, with a checklist of what is missing', url: gh + 'sharepoint-health', idea: 'A health score for every page', text: 'Shows authors, as they type, how useful their page will be to the AI that reads it.' },
];

/** Subject, level, date, credential and emblem. The Professional one hangs in the middle. */
export const certs: [string, 'Associate' | 'Professional', string, string, 'stars' | 'wand' | 'cauldron' | 'stairs' | 'ball'][] = [
  ['Generative AI Engineer', 'Associate', 'Nov 2026', '3b600b7e-0b93-44ad-a2c8-99036b331203', 'wand'],
  ['Machine Learning Engineer', 'Associate', 'Oct 2026', 'f619214e-3729-401f-8f3a-46b2f7851a8c', 'cauldron'],
  ['Machine Learning', 'Professional', 'Nov 2026', 'acecc053-e10e-49ba-9189-f2c42515b05c', 'stars'],
  ['Data Engineer', 'Associate', 'Dec 2026', '5f383639-dd1e-4a3d-b626-ddaaf8849556', 'stairs'],
  ['Data Analyst', 'Associate', 'Dec 2026', '62a26c09-8c09-4191-a6a9-4248a43ba3b9', 'ball'],
];

const m = 'https://medium.com/@ketan.keshav7/';
/** Amount, the same in millions, story and link. */
export const failures: [string, number, string, string][] = [
  ['£10B', 10000, 'The NHS IT program that imploded', m + 'the-10-billion-question-how-the-worlds-biggest-it-project-imploded-0bb0235cd122'],
  ['$630M', 630, 'How organizational failure sank Healthcare.gov', m + 'the-630-million-lesson-how-organizational-failure-sank-healthcare-gov-b73c2ce0ce06'],
  ['$400M', 400, 'Denver Airport’s baggage fiasco', m + 'the-400-million-lesson-what-the-denver-airport-baggage-fiasco-taught-us-about-escalation-and-c6f0bbc37305'],
  ['$175M', 175, 'What project leaders learned from Antennagate', m + 'the-175-million-lesson-what-project-leaders-learned-from-apples-antennagate-99e9143beda1'],
  ['$170M', 170, 'The failure that made the FBI rewrite the rulebook', m + 'the-170-million-lesson-how-a-post-9-11-tech-disaster-forced-the-fbi-to-rewrite-the-rulebook-2acc3889efe0'],
];
export const essays: [string, string][] = [
  ['The Enterprise UI Playbook, part 1', m + 'the-enterprise-ui-playbook-building-an-in-house-component-system-for-accelerated-client-delivery-b3b1ae0f0a44'],
  ['The Enterprise UI Playbook, part 2', m + 'the-enterprise-ui-playbook-building-an-in-house-component-system-for-accelerated-client-delivery-850460596c66'],
  ['The Invisible Handshake: how AI is redefining what it means to be human', m + 'the-invisible-handshake-how-ai-is-redefining-what-it-means-to-be-human-fd4be34abff3'],
  ['How American Airlines planned a merger to avert an IT disaster', m + 'the-unseen-architecture-of-a-merger-how-american-airlines-mastered-resource-strategy-to-avert-it-b76deb085c0d'],
  ['Redesigning the Walmart shopping cart', m + 'redesigning-the-walmart-shopping-cart-experience-a-user-first-approach-c0923ca6b9ac'],
];

export const recommendations: { name: string; role: string; how: string; img: string; url?: string; pull: string; full: string[]; facts?: [string, string][] }[] = [
  {
    name: 'Lindsay Werner', role: 'Director of Graduate Student Services, Northeastern University', how: 'Supervised me from July 2024 to December 2025',
    facts: [['$40,000+', 'saved by moving the department to Adobe Sign'], ['5,000+', 'people moved over'], ['40,000', 'submissions a year']],
    img: 'lindsay', url: 'https://coe.northeastern.edu/people/werner-lindsay/',
    pull: 'An exceptional software developer who combines technical depth with strong user empathy and collaboration.',
    full: [
      'I am pleased to recommend Ketan Keshava for software development roles. As Director of Graduate Student Services at Northeastern University, I supervised Ketan from July 2024 to December 2025, during which he consistently demonstrated outstanding technical skill, creativity, and user-focused problem-solving.',
      'Ketan’s most significant contribution was leading the design and development of an interactive AI Advising chatbot, now actively assisting graduate students. After piloting vendor solutions, Ketan architected a custom in-house system that improved accessibility, reduced response time, and enhanced student engagement – a testament to his ability to evaluate, design, develop and implement effective technical solutions.',
      'In addition, Ketan led the migration from DocuSign to Adobe Sign, impacting 5,000+ users and 40,000 annual submissions, saving the department over $40,000 while improving workflow efficiency and data reliability. He also developed automation tools and ETL pipelines using Python, Power Automate, and Tableau, showcasing his versatility across multiple stacks.',
      'Ketan’s technical excellence was matched by his communication and leadership – he created documentation, training videos, and sessions that enabled non-technical staff to easily adopt new systems. His adaptability, attention to detail, and drive for continuous learning made him an invaluable member of our team. I wholeheartedly recommend Ketan as an exceptional software developer who combines technical depth with strong user empathy and collaboration.',
    ],
  },
  {
    name: 'Chengappa Munjandira, PhD', role: 'Senior Technologist, Hewlett Packard Enterprise', how: 'Supervised me on IEEE projects and initiatives', img: 'chengappa', url: 'https://www.linkedin.com/in/chengappa-munjandira/',
    pull: 'One of the most dedicated professionals I’ve worked with.',
    full: [
      'I have had the opportunity to collaborate with many IEEE volunteers throughout IEEE days, but I must admit that Ketan came across as a unique IEEE volunteer to collaborate with; Ketan’s commitment to IEEE is pristine, and he is easily adjustable to any given situation. His ability to go out of his way to help others has made him stand out.',
      'He is also one of the most dedicated professionals I’ve worked with and is willing to cover that extra mile whenever the situation demands it. His expertise as a developer is appreciable, and it has helped IEEE Bangalore Section come up with more efficient solutions on different occasions. Ketan’s contribution as an IEEE volunteer is valuable to the section and beyond, and I highly recommend Ketan and endorse his skill set; would always look forward to collaborating with such a volunteer.',
    ],
  },
  {
    name: 'Puneet Kumar Mishra', role: 'Scientist/Engineer-SG, U R Rao Satellite Centre', how: 'Supervised me on IEEE projects and initiatives', img: 'puneet', url: 'https://www.linkedin.com/in/puneet-kumar-mishra-252aba5/',
    pull: 'He quickly grasps complex concepts and adapts to new technologies with remarkable speed.',
    full: [
      'I had the pleasure of working with Ketan Keshava on several technical projects at the IEEE and I was consistently impressed by his strong engineering acumen, problem-solving mindset, and dedication to excellence. Ketan brings a unique blend of technical expertise and curiosity to every task he undertakes. He quickly grasps complex concepts and adapts to new technologies with remarkable speed, often going beyond what is required to deliver thoughtful and well-engineered solutions. His approach to challenges is both analytical and innovative, which made him an invaluable contributor to our team.',
      'Beyond his technical skills, Ketan stands out for his commitment to continuous learning and his willingness to take initiative. He approaches every project with professionalism, a positive attitude, and a genuine passion for building impactful systems. His ability to collaborate effectively and his eagerness to learn make him a pleasure to work with. I have no doubt that Ketan will continue to excel in his career and make significant contributions wherever he goes. I strongly recommend him to any organization looking for a talented, motivated, and forward-thinking engineer.',
    ],
  },
  {
    name: 'Dr. Aditya Pai H', role: 'Associate Professor, Dayananda Sagar University', how: 'My undergraduate professor, who mentored our drone project', img: 'pai', url: 'https://www.linkedin.com/in/dr-aditya-pai-h-2a757921/',
    facts: [['Third place', 'at TCS EngiNX 2019'], ['₹100,000', 'prize for our team of four']],
    pull: 'A great team player.',
    full: [
      'I know Ketan Keshav closely for having mentoring him for the project work, “Warehouse Automation Using Drones”. The main aim of this project is to reduce the human effort handling using drones. The team of four had secured the second runner-up in TCS EngiNX 2019 and eventually won Rs. 1,00,000 cash prize money. Ketan has been more proactive and completed all his tasks in the given time. Ketan is also a great team player as he had shared great bondage with his teammates for completing his project.',
      'Here’s wishing Ketan all the best for his future endeavours.',
    ],
  },
];

/** Shelf, tools, and other languages I know. */
export const skills: [string, string[], string[]?][] = [
  ['Languages', ['Python', 'TypeScript', 'JavaScript', 'Go', 'Java'], ['C', 'C++', 'C#']],
  ['Machine learning', ['PyTorch', 'Hugging Face Transformers', 'LLaMA', 'scikit-learn', 'OpenCV', 'YOLOv8', 'NumPy', 'Pandas']],
  ['Web and mobile', ['React', 'Next.js', 'Angular', 'Flutter', 'SwiftUI', 'Android']],
  ['Backend', ['FastAPI', 'Django', 'Flask', 'Node.js', 'Express']],
  ['Data', ['PostgreSQL', 'MySQL', 'MongoDB', 'DocumentDB', 'Firebase', 'SQLite']],
  ['Cloud', ['AWS', 'Docker', 'Kubernetes', 'Kafka', 'Terraform', 'GitHub Actions']],
];
