// ─────────────────────────────────────────────────────────────
//  Everything on the site comes from this file.
// ─────────────────────────────────────────────────────────────
export const content = {
  name: 'Sumanth Reddy Gurram',
  short: 'Sumanth',
  title: 'The Odyssey of Sumanth',
  roles: ['Frontend Engineer', 'Full-Stack Developer', 'AEM & CMS Specialist', 'Accessibility Advocate'],
  tagline: 'Building fast, accessible, high-traffic financial platforms — five years and counting.',

  about: {
    heading: 'Interfaces that carry real weight.',
    paragraphs: [
      'I’m a frontend and full-stack engineer with 5+ years of experience designing, building and administering high-traffic financial portals, corporate microsites and CMS platforms — in AEM / Adobe CQ5, React, Vue.js, TypeScript and Java.',
      'I turn business goals into ADA / WCAG 2.1 AA compliant interfaces, hold the line on OWASP security standards, and enjoy mentoring the developers around me.',
    ],
    facts: [
      ['Based in', 'Charlotte, NC'],
      ['Experience', '5+ years'],
      ['Education', 'M.S. Computer Science, UNC Charlotte'],
    ],
  },

  // Skills become a constellation. `group` colours the stars; links draw the lines.
  skills: [
    { name: 'AEM', x: 0.12, y: 0.30, group: 0 },
    { name: 'Vue.js', x: 0.26, y: 0.15, group: 0 },
    { name: 'React', x: 0.40, y: 0.33, group: 0 },
    { name: 'TypeScript', x: 0.55, y: 0.15, group: 0 },
    { name: 'JavaScript', x: 0.69, y: 0.33, group: 0 },
    { name: 'Java', x: 0.85, y: 0.18, group: 1 },
    { name: 'Node.js', x: 0.17, y: 0.55, group: 1 },
    { name: 'Spring Boot', x: 0.33, y: 0.66, group: 1 },
    { name: 'Azure', x: 0.50, y: 0.52, group: 2 },
    { name: 'PostgreSQL', x: 0.67, y: 0.63, group: 2 },
    { name: 'AWS', x: 0.84, y: 0.48, group: 2 },
    { name: 'WCAG 2.1 AA', x: 0.13, y: 0.84, group: 3 },
    { name: 'Jest', x: 0.36, y: 0.86, group: 3 },
    { name: 'OWASP', x: 0.58, y: 0.84, group: 3 },
    { name: 'Docker', x: 0.80, y: 0.82, group: 3 },
  ],
  skillLinks: [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [2, 6], [6, 7], [5, 7], [7, 8], [2, 8],
    [8, 9], [9, 10], [8, 10], [6, 11], [11, 12], [12, 8], [12, 13], [13, 14], [14, 10], [9, 13],
  ],
  skillGroups: ['CMS & Frontend', 'Backend & APIs', 'Cloud & Data', 'Quality & Security'],

  experience: [
    {
      period: 'Jan 2024 — Present',
      role: 'Software Engineer',
      org: 'CrossCountry Mortgage · Charlotte, NC',
      text: 'Architecting AEM + Vue.js borrower portals, loan-officer tools and calculators. Lifted component clicks 71% (35K → 60K+) with Adobe Analytics, shipped WCAG 2.1 AA components in a Storybook design system (30% faster UI delivery), and drove 80%+ test coverage.',
    },
    {
      period: 'Jun 2023 — Dec 2023',
      role: 'Software Development Engineer',
      org: 'Shrive Solutions · Charlotte, NC',
      text: 'Built DTIS on AWS EKS with React, Redux, TypeScript and Node.js — migrating 70,000+ records into a searchable UI with 35% faster retrieval — and cut critical-incident MTTR by 25%.',
    },
    {
      period: 'Oct 2020 — Dec 2021',
      role: 'Associate Software Engineer',
      org: 'Infor · Hyderabad, India',
      text: 'Developed and administered enterprise sites in Adobe CQ5: custom Sling servlets, JCR structures, DAM workflows, Adobe Tag Manager tracking and Azure Queue/Blob pipelines for secure customer intake.',
    },
    {
      period: 'May 2019 — Jul 2020',
      role: 'Software Engineer',
      org: 'Ridhan Technologies · Hyderabad, India',
      text: 'Built responsive web views and enforced role-based access control across Node.js and MySQL services during zero-downtime migrations — cutting production defects by 15%.',
    },
  ],

  // Islands on the voyage: two projects, then education and certifications.
  projects: [
    {
      name: 'ADA Web Accessibility Auditor',
      kind: 'AI-Powered Project',
      text: 'An automated scanner that crawls live pages, flags WCAG 2.1 AA / ADA violations across the DOM, and uses LLMs to generate code-level HTML and ARIA fixes.',
      tags: ['React', 'TypeScript', 'Node.js', 'Puppeteer', 'axe-core', 'OpenAI API'],
      links: { code: '', live: '' },
    },
    {
      name: 'Whack-a-Witch',
      kind: '3D Web Game',
      text: 'A 60 FPS browser game with raycasting hit-detection, procedural lighting and animation, and responsive HUD overlays across desktop and mobile.',
      tags: ['Three.js', 'TypeScript', 'WebGL', 'Canvas', 'CSS3'],
      links: { code: '', live: '' },
    },
    {
      name: 'UNC Charlotte',
      kind: 'Education · 2022 – 2023',
      text: 'M.S. in Computer Science, graduating with a 3.9 / 4.0 GPA.',
      tags: ['M.S. Computer Science', 'GPA 3.9'],
      links: { code: '', live: '' },
    },
    {
      name: 'Certifications',
      kind: 'Cloud',
      text: 'Credentials across both major clouds, earned alongside shipping production work.',
      tags: ['AWS Solutions Architect – Associate', 'Azure Developer Associate', 'Azure Fundamentals (AZ-900)'],
      links: { code: '', live: '' },
    },
  ],

  contact: {
    heading: 'Land ahoy.',
    text: 'The voyage ends here — but the next one could begin with a message. Tell me about your project, your team, or just say hello.',
    email: 'sumanth00100@gmail.com',
    links: [
      ['LinkedIn', 'https://linkedin.com/in/gurramsumanthreddy'],
      ['GitHub', 'https://github.com/sumanth00100'],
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
