const { parseResume } = require('../services/resume.service');
const { analyzeJobDescription } = require('../services/jd.service');
const { calculateScore } = require('../services/scoring.service');
const { generateAIContent } = require('../services/ai.service');

/**
 * Main analysis controller — orchestrates all services
 */
const analyzeApplication = async (req, res) => {
  try {
    const { resumeText, jobDescription } = req.body;

    // Validation
    if (!resumeText || resumeText.trim().length < 50) {
      return res.status(400).json({
        error: 'Resume text is too short. Please provide a detailed resume (minimum 50 characters).'
      });
    }
    if (!jobDescription || jobDescription.trim().length < 50) {
      return res.status(400).json({
        error: 'Job description is too short. Please provide a complete job description.'
      });
    }

    console.log(`[Analyze] Processing request — Resume: ${resumeText.length} chars, JD: ${jobDescription.length} chars`);

    // Step 1: Parse resume
    const resumeData = parseResume(resumeText);
    console.log(`[Analyze] Resume parsed — ${resumeData.skills.length} skills found, ${resumeData.experienceYears}y exp`);

    // Step 2: Analyze job description
    const jdData = analyzeJobDescription(jobDescription);
    console.log(`[Analyze] JD analyzed — ${jdData.requiredSkills.length} required, ${jdData.optionalSkills.length} optional skills`);

    // Step 3: Calculate ATS score (pure logic, no AI)
    const scoringData = calculateScore(resumeData, jdData);
    console.log(`[Analyze] ATS Score: ${scoringData.matchScore}% (${scoringData.scoreLabel})`);

    // Step 4: Generate AI content (cover letter, suggestions)
    const aiContent = await generateAIContent(resumeData, jdData, scoringData);
    console.log(`[Analyze] AI content generated — aiEnabled: ${aiContent.aiEnabled}`);

    // Build final response
    const response = {
      // Core scoring
      matchScore: scoringData.matchScore,
      scoreLabel: scoringData.scoreLabel,
      scoreColor: scoringData.scoreColor,
      explanations: scoringData.explanations,

      // Skills analysis
      strengths: scoringData.strengths,
      missingSkills: scoringData.missingSkills,
      scoreBreakdown: scoringData.scoreBreakdown,

      // AI-generated content
      coverLetter: aiContent.coverLetter,
      resumeSuggestions: aiContent.resumeSuggestions,
      tailoredResume: aiContent.tailoredResume,
      missingKeywords: aiContent.missingKeywords || scoringData.missingSkills.slice(0, 5),
      summaryStatement: aiContent.summaryStatement,
      additionalTips: aiContent.additionalTips || [],

      // Resume info
      candidateName: resumeData.name,
      experienceYears: resumeData.experienceYears,
      detectedSkills: resumeData.skills,

      // JD info
      jobTitle: jdData.jobTitle,
      seniorityLevel: jdData.seniorityLevel,
      jobType: jdData.jobType,

      // Meta
      aiEnabled: aiContent.aiEnabled,
      processedAt: new Date().toISOString()
    };

    res.json(response);

  } catch (err) {
    console.error('[analyzeApplication Error]', err);
    res.status(500).json({
      error: 'Analysis failed',
      message: err.message
    });
  }
};

module.exports = { analyzeApplication };
