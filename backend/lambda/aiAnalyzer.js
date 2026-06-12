const https = require('https');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = 'gemini-1.5-flash';

const corsHeaders = {
  'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'OPTIONS,POST',
};

const response = (statusCode, body) => ({
  statusCode,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const getUserId = (event) => event.requestContext?.authorizer?.userId;

const callGemini = (prompt) => {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 2048,
        responseMimeType: 'application/json',
      },
    });

    const options = {
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) return reject(new Error(parsed.error.message));
          const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          resolve(JSON.parse(text));
        } catch (e) {
          reject(new Error('Failed to parse Gemini response'));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(25000, () => { req.destroy(); reject(new Error('Gemini API timeout')); });
    req.write(payload);
    req.end();
  });
};

const analyzeResume = async (event) => {
  try {
    const userId = getUserId(event);
    if (!userId) return response(401, { error: 'Unauthorized.' });

    if (!GEMINI_API_KEY) {
      return response(503, { error: 'AI service is not configured.' });
    }

    const { resumeText, jobDescription } = JSON.parse(event.body || '{}');

    if (!resumeText?.trim()) return response(400, { error: 'Resume text is required.' });
    if (!jobDescription?.trim()) return response(400, { error: 'Job description is required.' });
    if (resumeText.length > 8000) return response(400, { error: 'Resume text is too long (max 8000 characters).' });
    if (jobDescription.length > 4000) return response(400, { error: 'Job description is too long (max 4000 characters).' });

    const prompt = `
You are an expert technical recruiter and career coach. Analyze the following resume against the job description and provide a detailed, actionable assessment.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return ONLY a valid JSON object (no markdown, no extra text) with this exact structure:
{
  "matchPercentage": <integer 0-100>,
  "matchLevel": "<Excellent|Good|Fair|Poor>",
  "summary": "<2-3 sentence overall assessment>",
  "strengths": ["<strength1>", "<strength2>", "<strength3>"],
  "missingSkills": [
    { "skill": "<skill name>", "importance": "<Critical|Important|Nice-to-have>", "tip": "<how to address this gap>" }
  ],
  "improvements": [
    { "area": "<area of improvement>", "suggestion": "<specific actionable suggestion>", "priority": "<High|Medium|Low>" }
  ],
  "keywords": {
    "present": ["<keyword1>", "<keyword2>"],
    "missing": ["<keyword1>", "<keyword2>"],
    "recommended": ["<keyword1>", "<keyword2>"]
  },
  "atsScore": <integer 0-100>,
  "experienceMatch": "<Overqualified|Good Match|Underqualified>",
  "topRecommendation": "<single most impactful action to improve this application>"
}
`.trim();

    const analysis = await callGemini(prompt);

    
    const sanitized = {
      matchPercentage: Math.min(100, Math.max(0, parseInt(analysis.matchPercentage) || 0)),
      matchLevel: ['Excellent', 'Good', 'Fair', 'Poor'].includes(analysis.matchLevel) ? analysis.matchLevel : 'Fair',
      summary: String(analysis.summary || ''),
      strengths: Array.isArray(analysis.strengths) ? analysis.strengths.slice(0, 6) : [],
      missingSkills: Array.isArray(analysis.missingSkills) ? analysis.missingSkills.slice(0, 8) : [],
      improvements: Array.isArray(analysis.improvements) ? analysis.improvements.slice(0, 6) : [],
      keywords: {
        present: Array.isArray(analysis.keywords?.present) ? analysis.keywords.present.slice(0, 10) : [],
        missing: Array.isArray(analysis.keywords?.missing) ? analysis.keywords.missing.slice(0, 10) : [],
        recommended: Array.isArray(analysis.keywords?.recommended) ? analysis.keywords.recommended.slice(0, 10) : [],
      },
      atsScore: Math.min(100, Math.max(0, parseInt(analysis.atsScore) || 0)),
      experienceMatch: ['Overqualified', 'Good Match', 'Underqualified'].includes(analysis.experienceMatch)
        ? analysis.experienceMatch : 'Good Match',
      topRecommendation: String(analysis.topRecommendation || ''),
      analyzedAt: new Date().toISOString(),
    };

    return response(200, { analysis: sanitized });
  } catch (err) {
    console.error('Analyze resume error:', err);
    if (err.message?.includes('timeout')) {
      return response(504, { error: 'AI analysis timed out. Please try again.' });
    }
    return response(500, { error: 'AI analysis failed. Please try again.' });
  }
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return response(200, {});
  if (event.httpMethod === 'POST') return analyzeResume(event);
  return response(404, { error: 'Route not found.' });
};
