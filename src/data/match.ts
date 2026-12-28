/** What the crowd holds up during each round. Keep each line short enough to read at full speed. */
export const banners: string[][] = [
  ['25+ hackathons won', 'Trains language models at EY', 'Built for 10M+ people a day', 'Five Databricks certifications', 'M.S. from Northeastern'],
  ['100K+ tickets sold on Ticketdude', '75K+ people checked in', 'Test coverage: 40% to 85%', 'Best Design, Civic Tech Hackathon', 'An advising bot for 10,000+ students'],
  ['A full night scored in under 2 seconds', 'Saved Northeastern $40,000+', 'Reports: 3 hours to 15 minutes', '“An exceptional software developer”', 'Long-time IEEE volunteer'],
];
/** What it says when an iron ball lands. They come from the essays on expensive failures. */
export const ouch = ['Still cheaper than the £10B NHS project', 'Healthcare.gov took a $630M hit', 'Denver’s baggage system had it worse', 'Even Antennagate cost $175M'];
/** The list under the game, for people who would rather read. Link targets are inside the site. */
export const facts: [string, string, string][] = [
  ['25+', 'hackathons won, including Best Design at the 2025 Civic Tech Hackathon', 'animago/'],
  ['100K+', 'tickets sold through Ticketdude, with 75K+ people checked in', 'ticketdude/'],
  ['Under 2 seconds', 'to score a full night of sleep at Apnimed', 'sleep-staging/'],
  ['10M+', 'people a day used the chat features I worked on at Gupshup', '#experience'],
  ['$40,000+', 'saved for my department at Northeastern', '#recommendations'],
  ['Right now', 'I build the platform that trains small language models at EY', 'fine-tuning/'],
];
/** The commentary, by what just happened. */
export const calls = {
  start: ['The balls are up, and they’re off!', 'Here come the iron balls. Watch the beaters!', 'A flash of gold! Both seekers have seen it.'],
  pass: 'Fly into the red ball to catch it', carry: 'Line up with an open hoop, and it throws itself',
  goal: ['It’s in! Ten points to Scarlet.', 'Past the keeper! Ten more to Scarlet.', 'What a throw! Ten points.', 'Scarlet score again!'],
  save: ['Saved! The keeper had that one covered.', 'The keeper gets a hand to it.', 'Blocked. Another hoop was open.'],
  wide: ['Off the rim! So close.', 'Between the hoops. No goal.'],
  drop: ['Dropped! Emerald pick it up and score.', 'Emerald steal it. Ten points to them.'],
  hit: ['That hurt. Emerald score while Scarlet recover.', 'Straight off the bat! Ten to Emerald.'],
  near: 'What a dodge!',
  chase: ['It’s gone again!', 'The Emerald seeker is right there!', 'Shoulder to shoulder now.', 'It’s slowing down. Go!'],
  caught: 'Caught! 150 points, and the match is over!',
};
