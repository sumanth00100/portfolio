// ─────────────────────────────────────────────────────────────
//  EDIT ME — everything on the site comes from this file.
//  Items marked (placeholder) are sample text: replace with yours.
// ─────────────────────────────────────────────────────────────
export const content = {
  name: 'Sumanth Reddy Gurram',
  short: 'Sumanth',
  title: 'The Odyssey of Sumanth',
  roles: ['Software Engineer', 'Full-Stack Developer', 'Problem Solver', 'Builder of Things'], // (placeholder)
  tagline: 'Every great journey begins at the harbour. Mine is written in code.', // (placeholder)

  about: {
    heading: 'A restless mind, a steady hand.',
    paragraphs: [
      'I build software the way sailors read the sea — patiently, with respect for what I cannot control, and with a firm grip on the things I can.', // (placeholder)
      'From first sketch to shipped product, I care about craft: clean architecture, thoughtful interfaces and details that people feel without noticing.', // (placeholder)
    ],
    facts: [
      ['Based in', 'Your City, Country'], // (placeholder)
      ['Currently', 'Open to new voyages'], // (placeholder)
      ['Focus', 'Web · Cloud · Product'], // (placeholder)
    ],
  },

  // Skills become a constellation. `group` colours the stars; links draw the lines.
  skills: [
    { name: 'JavaScript', x: 0.16, y: 0.30, group: 0 },
    { name: 'TypeScript', x: 0.30, y: 0.18, group: 0 },
    { name: 'React', x: 0.42, y: 0.34, group: 0 },
    { name: 'Node.js', x: 0.55, y: 0.22, group: 1 },
    { name: 'Python', x: 0.68, y: 0.36, group: 1 },
    { name: 'SQL', x: 0.80, y: 0.24, group: 1 },
    { name: 'Three.js', x: 0.26, y: 0.58, group: 2 },
    { name: 'WebGL', x: 0.40, y: 0.70, group: 2 },
    { name: 'Git', x: 0.54, y: 0.56, group: 3 },
    { name: 'Docker', x: 0.66, y: 0.72, group: 3 },
    { name: 'AWS', x: 0.80, y: 0.58, group: 3 },
  ], // (placeholder)
  skillLinks: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 8], [2, 6], [6, 7], [7, 8], [8, 9], [9, 10], [8, 4], [4, 10]],
  skillGroups: ['Frontend', 'Backend', 'Graphics', 'Craft & Cloud'],

  experience: [
    { period: '2024 — Present', role: 'Software Engineer', org: 'Company Name', text: 'Led the rebuild of a core product surface, cutting load times by half and shipping features to thousands of users.' }, // (placeholder)
    { period: '2022 — 2024', role: 'Full-Stack Developer', org: 'Another Company', text: 'Designed APIs and interfaces end to end, from database schema to pixel-perfect UI, in a small fast-moving team.' }, // (placeholder)
    { period: '2020 — 2022', role: 'Junior Developer', org: 'First Harbour Co.', text: 'Learned to sail: shipped my first production features, broke things, fixed them, and fell in love with the craft.' }, // (placeholder)
  ],

  projects: [
    { name: 'Project One', kind: 'Web App', text: 'A short, vivid description of what this project does and why it matters. Replace with your own.', tags: ['React', 'Node.js', 'PostgreSQL'], links: { code: 'https://github.com/sumanth00100', live: '' } },
    { name: 'Project Two', kind: 'Open Source', text: 'Describe the problem you solved, the approach you took, and the impact it had on real people.', tags: ['TypeScript', 'CLI'], links: { code: 'https://github.com/sumanth00100', live: '' } },
    { name: 'Project Three', kind: 'Data / ML', text: 'Numbers, models, or pipelines — explain the interesting part in a sentence or two.', tags: ['Python', 'Pandas', 'Scikit-learn'], links: { code: 'https://github.com/sumanth00100', live: '' } },
    { name: 'Project Four', kind: 'Graphics', text: 'Something visual and fun: a shader, a game, an experiment that made you smile.', tags: ['WebGL', 'GLSL'], links: { code: 'https://github.com/sumanth00100', live: '' } },
    { name: 'Project Five', kind: 'Mobile', text: 'An app people carry in their pocket. Tell the story of how it came together.', tags: ['Flutter', 'Firebase'], links: { code: 'https://github.com/sumanth00100', live: '' } },
    { name: 'Project Six', kind: 'Cloud', text: 'Infrastructure, automation, reliability — the unglamorous work that keeps ships afloat.', tags: ['AWS', 'Docker', 'CI/CD'], links: { code: 'https://github.com/sumanth00100', live: '' } },
  ], // (placeholder — all six)

  contact: {
    heading: 'Land ahoy.',
    text: 'The voyage ends here — but the next one could begin with a message. Tell me about your project, your team, or just say hello.',
    email: 'you@example.com', // (placeholder) ← your real email goes here
    links: [
      ['GitHub', 'https://github.com/sumanth00100'],
      ['LinkedIn', 'https://www.linkedin.com/'], // (placeholder)
      ['Résumé', '#'], // (placeholder)
    ],
  },
};

export const chapters = [
  { n: 'I', name: 'The Harbour', from: 0.0 },
  { n: 'II', name: 'Setting Sail', from: 0.15 },
  { n: 'III', name: 'The Open Sea', from: 0.30 },
  { n: 'IV', name: 'The Storm', from: 0.485 },
  { n: 'V', name: 'The Islands', from: 0.665 },
  { n: 'VI', name: 'Homecoming', from: 0.895 },
];

export const TOTAL_DISTANCE = 4000;      // metres sailed across the whole scroll
export const PROJECT_RANGE = [0.69, 0.875]; // where islands sit along the voyage
