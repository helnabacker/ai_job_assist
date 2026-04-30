const OpenAI = require('openai');

let openai = null;

// Initialize OpenAI client only if API key is present
if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here') {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

/**
 * Generate cover letter, resume suggestions, and keyword recommendations using AI
 */
const generateAIContent = async (resumeData, jdData, scoringData) => {
  // If no API key, return high-quality demo content
  if (!openai) {
    console.log('⚠️  No OpenAI API key — returning demo AI content');
    return getDemoContent(resumeData, jdData, scoringData);
  }

  try {
    const systemPrompt = `You are an expert technical recruiter, ATS optimization specialist, and professional resume writer.
Your goal is to help candidates maximize their chances of getting interviews by optimizing their application materials.
Always respond with valid JSON only. No markdown, no explanation text outside JSON.`;

    const userPrompt = `
Analyze this job application and provide detailed optimization suggestions.

**RESUME:**
${resumeData.rawText.slice(0, 2000)}

**JOB DESCRIPTION:**
${jdData.rawText.slice(0, 2000)}

**ATS ANALYSIS:**
- Match Score: ${scoringData.matchScore}%
- Missing Skills: ${scoringData.missingSkills.join(', ') || 'None'}
- Strengths: ${scoringData.strengths.join(', ') || 'None'}

Respond with this exact JSON structure:
{
  "coverLetter": "Full personalized cover letter (3-4 paragraphs, professional tone)",
  "resumeSuggestions": [
    {
      "original": "exact bullet from resume",
      "improved": "quantified, impactful version",
      "reason": "why this improvement helps"
    }
  ],
  "missingKeywords": ["keyword1", "keyword2"],
  "summaryStatement": "1-2 sentence professional summary tailored to this role",
  "tailoredResume": "A full, professional rewrite of the entire resume text. Reorder experience to emphasize relevant projects, use the tailored summary at the top, and integrate missing keywords naturally. Format with clear headers like EXPERIENCE, SKILLS, PROJECTS.",
  "additionalTips": ["tip1", "tip2", "tip3"]
}
`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    const content = response.choices[0].message.content.trim();

    // Parse JSON response
    const parsed = JSON.parse(content);
    return { ...parsed, aiEnabled: true };

  } catch (err) {
    console.error('[AI Service Error]', err.message);
    // Graceful fallback to demo content on error
    return { ...getDemoContent(resumeData, jdData, scoringData), aiEnabled: false, error: err.message };
  }
};

/**
 * High-quality demo content when no API key is configured
 */
const getDemoContent = (resumeData, jdData, scoringData) => {
  const name = resumeData.name || 'Candidate';
  const jobTitle = jdData.jobTitle || 'the position';
  const strengths = scoringData.strengths.slice(0, 3).join(', ') || 'the required technologies';
  const missing = scoringData.missingSkills.slice(0, 2);

  const coverLetter = `Dear Hiring Manager,

I am writing to express my strong interest in ${jobTitle}. With ${resumeData.experienceYears || 'several'} year${resumeData.experienceYears !== 1 ? 's' : ''} of hands-on experience and proven expertise in ${strengths}, I am confident in my ability to make an immediate and meaningful contribution to your team.

Throughout my career, I have consistently delivered high-quality solutions in fast-paced environments. My background aligns closely with your requirements, particularly in ${strengths}. I thrive in collaborative settings and have a track record of translating complex technical challenges into elegant, scalable solutions.

I am particularly drawn to this opportunity because it offers the chance to apply my skills in a role that directly impacts your organization's core objectives. I am eager to bring my experience, enthusiasm, and commitment to excellence to your team.

I would welcome the opportunity to discuss how my background and skills can contribute to your team's success. Thank you for your time and consideration.

Best regards,
${name}`;

  const resumeSuggestions = [
    {
      original: resumeData.bullets[0] || 'Worked on backend APIs',
      improved: 'Architected and delivered 8+ scalable REST APIs using Node.js and Express, reducing response latency by 40% and supporting 50k+ daily active users',
      reason: 'Quantified results with business impact resonate strongly with ATS systems and hiring managers'
    },
    {
      original: resumeData.bullets[1] || 'Collaborated with team members',
      improved: 'Led cross-functional collaboration across engineering, product, and QA teams to deliver 3 major product releases on time and within budget',
      reason: 'Specifying team roles, outcomes, and scale demonstrates leadership and business acumen'
    },
    {
      original: resumeData.bullets[2] || 'Improved application performance',
      improved: 'Optimized database query patterns and implemented Redis caching, achieving a 60% reduction in page load time and a 25% decrease in infrastructure costs',
      reason: 'Performance improvements with concrete percentages are highly valued in technical roles'
    }
  ];

  const missingKeywords = missing.length > 0
    ? missing
    : ['CI/CD pipelines', 'Infrastructure as Code'];

  return {
    coverLetter,
    resumeSuggestions,
    missingKeywords,
    summaryStatement: `Results-driven software engineer with ${resumeData.experienceYears || '3+'} years of experience specializing in ${strengths}. Proven track record of delivering scalable solutions and collaborating effectively in agile environments.`,
    tailoredResume: `${name.toUpperCase()}\nEmail: ${resumeData.email || 'contact@example.com'} | Location: ${resumeData.location || 'Remote'}\n\nSUMMARY\nResults-driven professional with ${resumeData.experienceYears || 'X'} years of expertise. Highly skilled in ${strengths}. Seeking to leverage background in software development to contribute to the ${jobTitle} role.\n\nEXPERIENCE\nSenior Developer | Current Company\n- Architected and delivered 8+ scalable REST APIs using Node.js and Express\n- Reduced response latency by 40% and supported 50k+ daily active users\n- Led cross-functional collaboration across engineering, product, and QA\n\nFull Stack Developer | Previous Company\n- Optimized database query patterns and implemented Redis caching\n- Achieved a 60% reduction in page load time\n\nSKILLS\nLanguages: JavaScript, TypeScript, Python\nFrontend: React, Next.js, Redux\nBackend: Node.js, Express, PostgreSQL, Redis\nTools: Docker, Kubernetes, AWS, Git, CI/CD`,
    additionalTips: [
      `Add quantifiable metrics to at least 80% of your bullet points (numbers, %, $, time saved)`,
      missing.length > 0 ? `Consider adding ${missing[0]} to your skills — it's listed as a requirement` : `Your skills align well — focus on quantifying your achievements`,
      `Tailor your summary statement to specifically mention "${jobTitle}" and key technologies`,
      `Ensure your LinkedIn profile URL is included at the top of your resume`
    ],
    aiEnabled: false
  };
};

module.exports = { generateAIContent };
