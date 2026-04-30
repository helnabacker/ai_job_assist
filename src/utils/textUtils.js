/**
 * Text utility functions for resume and JD processing
 */

/**
 * Normalize text: lowercase, remove special chars, trim
 */
const normalizeText = (text) => {
  return text.toLowerCase().replace(/[^a-z0-9\s+#.]/g, ' ').replace(/\s+/g, ' ').trim();
};

/* ─────────────────────────────────────────────────────────────
   SKILL ALIASES
   Maps every known variant → one canonical name.
   Add more as needed.
───────────────────────────────────────────────────────────── */
const SKILL_ALIASES = {
  // Node.js variants
  'nodejs':        'node.js',
  'node js':       'node.js',
  'node':          'node.js',

  // Next.js variants
  'nextjs':        'next.js',
  'next js':       'next.js',

  // React variants
  'reactjs':       'react',
  'react js':      'react',
  'react.js':      'react',

  // Vue variants
  'vuejs':         'vue',
  'vue js':        'vue',
  'vue.js':        'vue',

  // Angular variants
  'angularjs':     'angular',
  'angular js':    'angular',

  // TypeScript
  'ts':            'typescript',

  // JavaScript
  'js':            'javascript',

  // PostgreSQL
  'postgres':      'postgresql',

  // MongoDB
  'mongo':         'mongodb',

  // Kubernetes
  'k8s':           'kubernetes',

  // GitHub Actions
  'github-actions': 'github actions',
  'gh actions':    'github actions',

  // CI/CD
  'cicd':          'ci/cd',
  'ci cd':         'ci/cd',

  // NestJS
  'nest.js':       'nestjs',
  'nest js':       'nestjs',

  // Express
  'expressjs':     'express',
  'express.js':    'express',

  // FastAPI
  'fast api':      'fastapi',

  // Python
  'py':            'python',

  // GraphQL
  'gql':           'graphql',

  // C variants
  'cplusplus':     'c++',
  'c plus plus':   'c++',
  'csharp':        'c#',
  'c sharp':       'c#',

  // AWS
  'amazon web services': 'aws',

  // GCP
  'google cloud':  'gcp',
  'google cloud platform': 'gcp',

  // Azure
  'microsoft azure': 'azure',

  // TailwindCSS
  'tailwindcss':   'tailwind',
  'tailwind css':  'tailwind',

  // Machine Learning
  'ml':            'machine learning',
};

/**
 * Normalize a single skill string to its canonical form.
 * Strips punctuation/spaces, lowercases, looks up alias map,
 * then falls back to the cleaned input.
 */
const normalizeSkill = (skill) => {
  if (!skill) return '';
  const lower = skill.toLowerCase().trim();
  // Direct alias lookup
  if (SKILL_ALIASES[lower]) return SKILL_ALIASES[lower];
  // Also try stripping dots and hyphens, e.g. "node.js" → "nodejs"
  const stripped = lower.replace(/[\.\-]/g, '');
  if (SKILL_ALIASES[stripped]) return SKILL_ALIASES[stripped];
  return lower;
};

/**
 * All canonical tech skills used for detection.
 * Only canonical names here — variants are handled by SKILL_ALIASES.
 */
const COMMON_TECH_SKILLS = [
  // Languages
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'php', 'ruby', 'swift', 'kotlin',
  // Frontend
  'react', 'vue', 'angular', 'next.js', 'svelte', 'html', 'css', 'tailwind', 'bootstrap', 'sass',
  // Backend
  'node.js', 'express', 'nestjs', 'django', 'flask', 'spring', 'fastapi', 'laravel',
  // Databases
  'mongodb', 'postgresql', 'mysql', 'redis', 'sqlite', 'elasticsearch', 'dynamodb', 'firebase',
  // DevOps & Cloud
  'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'terraform', 'ansible', 'jenkins', 'github actions', 'ci/cd',
  // APIs & Architecture
  'rest', 'graphql', 'grpc', 'microservices', 'websockets', 'oauth', 'jwt',
  // Tools
  'git', 'linux', 'nginx', 'apache', 'webpack', 'vite', 'babel',
  // Testing
  'jest', 'mocha', 'cypress', 'selenium', 'pytest',
  // AI/ML
  'machine learning', 'tensorflow', 'pytorch', 'openai', 'langchain',
  // Soft skills
  'agile', 'scrum', 'kanban', 'jira', 'confluence'
];

/**
 * All variant forms for each canonical skill (used for text scanning).
 * Built automatically from SKILL_ALIASES + the canonical name itself.
 */
const SKILL_VARIANTS = (() => {
  const map = {};
  for (const canonical of COMMON_TECH_SKILLS) {
    map[canonical] = new Set([canonical]);
  }
  for (const [variant, canonical] of Object.entries(SKILL_ALIASES)) {
    if (map[canonical]) {
      map[canonical].add(variant);
    }
  }
  return map;
})();

/**
 * Extract skills found in text.
 * Tests every variant of every canonical skill against the text,
 * so "nodejs", "node.js", "node js" all detect as "node.js".
 */
const extractSkills = (text) => {
  const normalized = normalizeText(text);
  const found = new Set();

  for (const [canonical, variants] of Object.entries(SKILL_VARIANTS)) {
    for (const variant of variants) {
      const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(normalized)) {
        found.add(canonical); // always store the canonical form
        break; // no need to test more variants once matched
      }
    }
  }

  return [...found];
};

/**
 * Count keyword frequency in text
 */
const keywordFrequency = (text, keywords) => {
  const normalized = normalizeText(text);
  const freq = {};

  for (const word of keywords) {
    // Also check via normalizeSkill so "nodejs" matches "node.js" keywords
    const canonical = normalizeSkill(word);
    const variants = SKILL_VARIANTS[canonical] ? [...SKILL_VARIANTS[canonical]] : [word];
    let count = 0;
    for (const variant of variants) {
      const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      const matches = normalized.match(regex);
      count += matches ? matches.length : 0;
    }
    freq[word] = count;
  }

  return freq;
};

/**
 * Extract years of experience from resume text
 */
const extractExperienceYears = (text) => {
  const patterns = [
    /(\d+)\+?\s*years?\s+of\s+experience/gi,
    /(\d+)\+?\s*years?\s+experience/gi,
    /experience[:\s]+(\d+)\+?\s*years?/gi,
  ];

  let maxYears = 0;
  for (const pattern of patterns) {
    const matches = [...text.matchAll(pattern)];
    for (const match of matches) {
      const years = parseInt(match[1]);
      if (years > maxYears && years < 50) maxYears = years;
    }
  }

  // Also calculate from date ranges like "2018 - 2023"
  const datePattern = /(\d{4})\s*[-–]\s*(\d{4}|present|current)/gi;
  const dateMatches = [...text.matchAll(datePattern)];
  let totalFromDates = 0;
  const currentYear = new Date().getFullYear();

  for (const match of dateMatches) {
    const start = parseInt(match[1]);
    const end = match[2].toLowerCase() === 'present' || match[2].toLowerCase() === 'current'
      ? currentYear
      : parseInt(match[2]);
    totalFromDates += (end - start);
  }

  return Math.max(maxYears, Math.min(totalFromDates, 30));
};

/**
 * Split text into bullet points / sentences
 */
const extractBullets = (text) => {
  return text
    .split(/[\n\r•\-\*]+/)
    .map(b => b.trim())
    .filter(b => b.length > 20 && b.length < 300);
};

/**
 * Capitalize first letter
 */
const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

module.exports = {
  normalizeText,
  normalizeSkill,
  extractSkills,
  keywordFrequency,
  extractExperienceYears,
  extractBullets,
  capitalize,
  COMMON_TECH_SKILLS,
  SKILL_ALIASES,
  SKILL_VARIANTS
};

