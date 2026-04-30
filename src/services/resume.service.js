const { extractSkills, extractExperienceYears, extractBullets } = require('../utils/textUtils');

/**
 * Parse resume text and extract structured data
 */
const parseResume = (resumeText) => {
  if (!resumeText || typeof resumeText !== 'string') {
    throw new Error('Resume text is required');
  }

  const text = resumeText.trim();

  // Extract name (first line if it looks like a name)
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const name = lines[0] && lines[0].split(' ').length <= 4 && lines[0].length < 50
    ? lines[0]
    : 'Candidate';

  // Extract email
  const emailMatch = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : null;

  // Extract phone
  const phoneMatch = text.match(/[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}/);
  const phone = phoneMatch ? phoneMatch[0] : null;

  // Extract LinkedIn / GitHub URLs
  const linkedinMatch = text.match(/linkedin\.com\/in\/[\w\-]+/i);
  const githubMatch = text.match(/github\.com\/[\w\-]+/i);

  // Extract skills
  const skills = extractSkills(text);

  // Extract experience years
  const experienceYears = extractExperienceYears(text);

  // Extract bullet points (work experience bullets)
  const bullets = extractBullets(text);

  // Try to detect sections
  const sections = detectSections(text);

  return {
    name,
    email,
    phone,
    linkedinUrl: linkedinMatch ? `https://${linkedinMatch[0]}` : null,
    githubUrl: githubMatch ? `https://${githubMatch[0]}` : null,
    skills,
    experienceYears,
    bullets: bullets.slice(0, 20), // cap at 20 bullets
    sections,
    rawText: text
  };
};

/**
 * Detect resume sections (Education, Experience, Skills, Projects)
 */
const detectSections = (text) => {
  const sectionHeaders = {
    experience: /\b(work\s+)?experience|employment\s+history|professional\s+background\b/i,
    education: /\beducation|academic|degree|university|college\b/i,
    skills: /\bskills?|technical\s+skills?|core\s+competencies\b/i,
    projects: /\bprojects?|portfolio|personal\s+projects?\b/i,
    certifications: /\bcertifications?|licenses?|credentials?\b/i,
    summary: /\bsummary|objective|profile|about\b/i
  };

  const found = {};
  for (const [section, pattern] of Object.entries(sectionHeaders)) {
    found[section] = pattern.test(text);
  }
  return found;
};

module.exports = { parseResume };
