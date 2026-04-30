const { keywordFrequency, normalizeSkill } = require('../utils/textUtils');

/**
 * ATS Scoring Engine
 * Pure logic — no AI dependency. Uses weighted keyword matching.
 *
 * Weights:
 *   Required skill match    → 2.0 per skill
 *   Optional skill match    → 1.0 per skill
 *   Keyword frequency boost → 0.5 per unique keyword (capped)
 *   Experience match bonus  → up to 10 points
 */
const calculateScore = (resumeData, jdData) => {
  const { skills: resumeSkills, experienceYears, rawText: resumeText } = resumeData;
  const { requiredSkills, optionalSkills, keywords } = jdData;

  // Normalize all resume skills to canonical form for comparison
  const resumeSkillsNormalized = resumeSkills.map(s => normalizeSkill(s));

  // --- Required Skills Matching ---
  const matchedRequired = [];
  const missingRequired = [];

  for (const skill of requiredSkills) {
    if (resumeSkillsNormalized.includes(normalizeSkill(skill))) {
      matchedRequired.push(skill);
    } else {
      missingRequired.push(skill);
    }
  }

  // --- Optional Skills Matching ---
  const matchedOptional = [];
  const missingOptional = [];

  for (const skill of optionalSkills) {
    if (resumeSkillsNormalized.includes(normalizeSkill(skill))) {
      matchedOptional.push(skill);
    } else {
      missingOptional.push(skill);
    }
  }


  // --- Keyword Density Score ---
  const keywordFreq = keywordFrequency(resumeText, keywords);
  const keywordsFound = Object.values(keywordFreq).filter(v => v > 0).length;
  const keywordDensityPercent = keywords.length > 0
    ? Math.round((keywordsFound / keywords.length) * 100)
    : 0;

  // --- Score Calculation ---
  const requiredWeight = 2.0;
  const optionalWeight = 1.0;
  const keywordWeight = 0.5;

  const maxRequiredScore = requiredSkills.length * requiredWeight;
  const maxOptionalScore = optionalSkills.length * optionalWeight;
  const maxKeywordScore = Math.min(keywords.length * keywordWeight, 20); // cap at 20

  const earnedRequired = matchedRequired.length * requiredWeight;
  const earnedOptional = matchedOptional.length * optionalWeight;
  const earnedKeyword = Math.min(keywordsFound * keywordWeight, 20);

  const totalMax = maxRequiredScore + maxOptionalScore + maxKeywordScore;
  const totalEarned = earnedRequired + earnedOptional + earnedKeyword;

  let rawScore = totalMax > 0 ? (totalEarned / totalMax) * 100 : 50;

  // Experience bonus (up to +5 points if experience years match)
  // (Simple heuristic: if resume has experience years > 0 → small bonus)
  if (experienceYears > 0) {
    rawScore = Math.min(rawScore + 3, 100);
  }

  const matchScore = Math.round(Math.max(Math.min(rawScore, 100), 0));

  // --- Strengths (matched skills) ---
  const strengths = [...matchedRequired, ...matchedOptional];

  // --- Missing Skills (prioritized: required first) ---
  const missingSkills = [...missingRequired, ...missingOptional];

  // --- Score Breakdown ---
  const scoreBreakdown = {
    requiredSkillsMatch: `${matchedRequired.length}/${requiredSkills.length}`,
    optionalSkillsMatch: `${matchedOptional.length}/${optionalSkills.length}`,
    keywordDensity: `${keywordDensityPercent}%`,
    matchedRequired,
    matchedOptional,
    missingRequired,
    missingOptional
  };

  // --- Score Label ---
  let scoreLabel, scoreColor;
  if (matchScore >= 80) {
    scoreLabel = 'Excellent Match';
    scoreColor = 'green';
  } else if (matchScore >= 60) {
    scoreLabel = 'Good Match';
    scoreColor = 'yellow';
  } else if (matchScore >= 40) {
    scoreLabel = 'Partial Match';
    scoreColor = 'orange';
  } else {
    scoreLabel = 'Low Match';
    scoreColor = 'red';
  }

  // --- Score Explanation ---
  const explanations = [];
  if (missingRequired.length > 0) {
    explanations.push(`Missing ${missingRequired.length} critical skill${missingRequired.length > 1 ? 's' : ''} → ${missingRequired.slice(0, 3).join(', ')}`);
  }
  if (matchedRequired.length > 0) {
    explanations.push(`Strong match on ${matchedRequired.length} required skill${matchedRequired.length > 1 ? 's' : ''} → ${matchedRequired.slice(0, 3).join(', ')}`);
  }
  if (keywordDensityPercent < 50) {
    explanations.push(`Low keyword density (${keywordDensityPercent}%) — consider adding more JD-specific terms`);
  }

  return {
    matchScore,
    scoreLabel,
    scoreColor,
    strengths,
    missingSkills,
    scoreBreakdown,
    explanations,
    keywordDensityPercent
  };
};

module.exports = { calculateScore };
