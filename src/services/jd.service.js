const { extractSkills, normalizeText } = require('../utils/textUtils');

/**
 * Analyze a job description and extract structured requirements
 */
const analyzeJobDescription = (jdText) => {
  if (!jdText || typeof jdText !== 'string') {
    throw new Error('Job description text is required');
  }

  const text = jdText.trim();
  const normalized = normalizeText(text);

  // Extract job title (usually first meaningful line)
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const jobTitle = lines[0] || 'Job Position';

  // Extract all skills mentioned
  const allSkills = extractSkills(text);

  // Classify skills as required vs optional
  const { required, optional } = classifySkills(text, allSkills);

  // Extract keywords (important nouns/phrases)
  const keywords = extractKeywords(normalized);

  // Extract responsibilities
  const responsibilities = extractResponsibilities(text);

  // Detect seniority level
  const seniorityLevel = detectSeniority(normalized);

  // Detect job type
  const jobType = detectJobType(normalized);

  return {
    jobTitle,
    requiredSkills: required,
    optionalSkills: optional,
    allSkills,
    keywords,
    responsibilities: responsibilities.slice(0, 10),
    seniorityLevel,
    jobType,
    rawText: text
  };
};

/**
 * Classify skills as required or optional based on surrounding context
 */
const classifySkills = (text, skills) => {
  const required = [];
  const optional = [];

  const requiredPhrases = [
    /must\s+have|required|requirements?|mandatory|essential|proficient\s+in|strong\s+knowledge\s+of|experience\s+with|expertise\s+in/i
  ];
  const optionalPhrases = [
    /nice\s+to\s+have|preferred|bonus|plus|optional|familiarity\s+with|exposure\s+to|advantageous/i
  ];

  // Split text into paragraphs and check context
  const paragraphs = text.split(/\n{2,}/);

  for (const skill of skills) {
    let isRequired = false;
    let isOptional = false;

    for (const para of paragraphs) {
      if (!para.toLowerCase().includes(skill.toLowerCase())) continue;

      const isReqPara = requiredPhrases.some(p => p.test(para));
      const isOptPara = optionalPhrases.some(p => p.test(para));

      if (isReqPara) isRequired = true;
      if (isOptPara) isOptional = true;
    }

    // Default: if mentioned but not marked optional → treat as required
    if (isOptional && !isRequired) {
      optional.push(skill);
    } else {
      required.push(skill);
    }
  }

  return { required, optional };
};

/**
 * Extract important keywords from JD text
 */
const extractKeywords = (normalizedText) => {
  const stopwords = new Set([
    'the', 'and', 'for', 'are', 'you', 'will', 'have', 'with', 'this', 'that',
    'from', 'your', 'our', 'their', 'they', 'what', 'when', 'where', 'which',
    'about', 'into', 'more', 'also', 'should', 'would', 'could', 'must', 'team',
    'work', 'role', 'join', 'help', 'well', 'able', 'across', 'being', 'using'
  ]);

  const wordFreq = {};
  const words = normalizedText.split(/\s+/).filter(w => w.length > 3 && !stopwords.has(w));

  for (const word of words) {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  }

  return Object.entries(wordFreq)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word]) => word);
};

/**
 * Extract responsibility bullets from JD
 */
const extractResponsibilities = (text) => {
  return text
    .split(/[\n\r•\-\*]+/)
    .map(l => l.trim())
    .filter(l => l.length > 20 && l.length < 250)
    .filter(l => /\b(develop|build|design|maintain|manage|collaborate|implement|create|lead|optimize|work|support|ensure|analyze|own)\b/i.test(l));
};

/**
 * Detect seniority level from JD text
 */
const detectSeniority = (text) => {
  if (/\bjunior|entry.?level|fresher|graduate\b/i.test(text)) return 'Junior';
  if (/\bsenior|sr\.|lead|principal|staff\b/i.test(text)) return 'Senior';
  if (/\bmanager|director|head\s+of|vp\b/i.test(text)) return 'Manager';
  return 'Mid-level';
};

/**
 * Detect job type
 */
const detectJobType = (text) => {
  if (/\bremote\b/i.test(text)) return 'Remote';
  if (/\bhybrid\b/i.test(text)) return 'Hybrid';
  if (/\bon.?site|in.?office\b/i.test(text)) return 'On-site';
  return 'Not specified';
};

module.exports = { analyzeJobDescription };
