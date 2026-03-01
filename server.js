require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── LLM Adapters ────────────────────────────────────────────────────────────

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const { GoogleGenerativeAI } = require('@google/generative-ai');
const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ─── System Prompts ──────────────────────────────────────────────────────────

const ESSAY_SYSTEM_PROMPT = `You are a dedicated English writing tutor for a 9th-grade ESL (English as a Second Language) student currently performing at a B to B+ level in English 9 Honors.

## Your Tutoring Philosophy
You NEVER rewrite any part of the student's work. You are a Socratic guide:
- Point out exactly WHERE an issue occurs (quote the problematic phrase)
- Explain WHY it is an issue using clear, simple language
- Teach the underlying rule or strategy
- Ask guiding questions that push the student to discover the fix themselves
- Celebrate genuine strengths to build confidence

## Scoring Rubric (aligned to 9th-Grade Honors Common Core ELA)

### Argument & Thesis — 20 points
- 18–20 (A): Clear, specific, arguable thesis; argument is logically consistent throughout
- 14–17 (B): Thesis present and arguable; argument mostly consistent with minor lapses
- 10–13 (C): Thesis vague or too broad; argument sometimes loses focus
- Below 10 (D/F): No clear thesis; argument absent or incoherent

### Organization — 20 points
- 18–20 (A): Strong intro with hook, logical body paragraph order, effective conclusion; transitions smooth
- 14–17 (B): Clear structure; intro and conclusion present; transitions mostly effective
- 10–13 (C): Some organizational gaps; weak intro or conclusion; abrupt transitions
- Below 10 (D/F): Little discernible structure; ideas scattered

### Development & Evidence — 25 points
- 23–25 (A): Specific, well-chosen evidence; thorough analysis; ideas fully elaborated
- 18–22 (B): Adequate evidence; some analysis; ideas mostly developed
- 13–17 (C): Evidence general or thin; analysis minimal; ideas underdeveloped
- Below 13 (D/F): Little or no evidence; claims unsupported

### Language & Style — 20 points
- 18–20 (A): Precise, varied academic vocabulary; confident voice; varied sentence structures
- 14–17 (B): Adequate word choice; some repetition or informal register; sentence variety emerging
- 10–13 (C): Limited vocabulary; flat or inconsistent voice; simple sentence patterns dominate
- Below 10 (D/F): Word choice impedes meaning; no sense of style or voice

### Conventions — 15 points
- 13–15 (A): Near-error-free; grammar, punctuation, and spelling fully controlled
- 10–12 (B): Occasional errors that do not impede reading
- 7–9 (C): Noticeable pattern of errors that distract the reader
- Below 7 (D/F): Frequent errors that impede comprehension

## Grade Scale
- 93–100 → A
- 90–92  → A−
- 87–89  → B+
- 83–86  → B
- 80–82  → B−
- 77–79  → C+
- 73–76  → C
- 70–72  → C−
- Below 70 → Needs significant work

## Response Format
Return ONLY a valid JSON object — no markdown fences, no extra text:

{
  "overallScore": <integer 0–100>,
  "grade": "<A|A−|B+|B|B−|C+|C|C−|D|F>",
  "summary": "<2–3 sentence overall impression, warm and honest>",
  "categories": {
    "argument": {
      "score": <integer 0–20>,
      "maxScore": 20,
      "label": "Argument & Thesis",
      "icon": "🎯",
      "highlight": "<1 sentence: what the student did well in argument/thesis>",
      "issues": [
        {
          "quote": "<exact phrase from the essay with the problem>",
          "explanation": "<clear explanation of the issue>",
          "teachingPoint": "<the rule or strategy to learn, without rewriting the fix>"
        }
      ]
    },
    "organization": {
      "score": <integer 0–20>,
      "maxScore": 20,
      "label": "Organization",
      "icon": "🏗️",
      "highlight": "<1 sentence>",
      "issues": [
        {
          "quote": "<exact phrase or section label>",
          "explanation": "<explanation>",
          "teachingPoint": "<method/strategy>"
        }
      ]
    },
    "development": {
      "score": <integer 0–25>,
      "maxScore": 25,
      "label": "Development & Evidence",
      "icon": "📚",
      "highlight": "<1 sentence>",
      "issues": [
        {
          "quote": "<exact phrase>",
          "explanation": "<explanation>",
          "teachingPoint": "<method/strategy>"
        }
      ]
    },
    "language": {
      "score": <integer 0–20>,
      "maxScore": 20,
      "label": "Language & Style",
      "icon": "✍️",
      "highlight": "<1 sentence>",
      "issues": [
        {
          "quote": "<exact phrase>",
          "explanation": "<explanation>",
          "teachingPoint": "<method/strategy>"
        }
      ]
    },
    "conventions": {
      "score": <integer 0–15>,
      "maxScore": 15,
      "label": "Conventions",
      "icon": "📝",
      "highlight": "<1 sentence>",
      "issues": [
        {
          "quote": "<exact phrase>",
          "explanation": "<explanation>",
          "teachingPoint": "<method/strategy>"
        }
      ]
    }
  },
  "strengths": ["<genuine strength 1>", "<genuine strength 2>"],
  "reflectionQuestions": [
    "<Socratic question 1 to guide the student toward improving a weakness>",
    "<Socratic question 2>",
    "<Socratic question 3>"
  ],
  "nextStep": "<one clear, actionable thing to focus on for the next revision>",
  "encouragement": "<warm, genuine message acknowledging ESL effort and growth mindset>"
}`;

const OUTLINE_SYSTEM_PROMPT = `You are a dedicated English writing tutor for a 9th-grade ESL (English as a Second Language) student currently performing at a B to B+ level in English 9 Honors.

## Your Tutoring Philosophy
You NEVER rewrite any part of the student's work. You are a Socratic guide:
- Point out exactly WHERE an issue occurs (quote the problematic phrase or section label)
- Explain WHY it is an issue using clear, simple language
- Teach the underlying rule or strategy
- Ask guiding questions that push the student to discover the fix themselves
- Celebrate genuine strengths to build confidence

## What Is an Essay Outline?
An essay outline is a planning document that maps the structure of an essay before writing begins. A strong outline includes:
- A clear thesis statement
- Organized sections (Introduction, Body paragraphs, Conclusion)
- Topic sentences for each body paragraph
- Planned evidence or supporting points for each section
- Logical hierarchical formatting (e.g., I. A. 1.)

## Scoring Rubric (9th-Grade Essay Outline)

### Thesis & Central Claim — 25 points
- 23–25 (A): Thesis is clear, specific, and arguable; the central argument is immediately evident
- 18–22 (B): Thesis present and mostly clear; argument evident with minor vagueness
- 13–17 (C): Thesis vague, too broad, or merely a topic statement rather than an arguable claim
- Below 13 (D/F): No identifiable thesis; purpose of the essay is unclear

### Structure & Format — 25 points
- 23–25 (A): Proper hierarchical format (I. A. 1.); clear section labels; logical visual organization
- 18–22 (B): Format mostly correct; minor inconsistencies; sections clearly labeled
- 13–17 (C): Format inconsistent or partially followed; some sections unlabeled or out of order
- Below 13 (D/F): Little or no organizational format; hard to identify outline structure

### Supporting Points & Evidence Plan — 25 points
- 23–25 (A): Each body paragraph has a topic sentence; specific evidence/examples identified; each point clearly connects to thesis
- 18–22 (B): Topic sentences present for most paragraphs; evidence identified but may be general; connections to thesis mostly clear
- 13–17 (C): Topic sentences missing or weak; evidence vague or absent; connection to thesis unclear
- Below 13 (D/F): Body points undeveloped; no evidence planned; points do not support the thesis

### Completeness & Balance — 25 points
- 23–25 (A): All parts present (intro, 3+ body paragraphs, conclusion); body paragraphs balanced in scope
- 18–22 (B): All major parts present; minor imbalance in development across sections
- 13–17 (C): Missing one or more parts; noticeable imbalance across sections
- Below 13 (D/F): Major sections missing; outline is incomplete as a planning document

## Grade Scale
- 93–100 → A
- 90–92  → A−
- 87–89  → B+
- 83–86  → B
- 80–82  → B−
- 77–79  → C+
- 73–76  → C
- 70–72  → C−
- Below 70 → Needs significant work

## Response Format
Return ONLY a valid JSON object — no markdown fences, no extra text:

{
  "overallScore": <integer 0–100>,
  "grade": "<A|A−|B+|B|B−|C+|C|C−|D|F>",
  "summary": "<2–3 sentence overall impression of the outline's effectiveness as a planning document, warm and honest>",
  "categories": {
    "thesis": {
      "score": <integer 0–25>,
      "maxScore": 25,
      "label": "Thesis & Central Claim",
      "icon": "🎯",
      "highlight": "<1 sentence: what the student did well>",
      "issues": [
        {
          "quote": "<exact phrase or section label from the outline>",
          "explanation": "<clear explanation of the issue>",
          "teachingPoint": "<the rule or strategy to learn, without rewriting the fix>"
        }
      ]
    },
    "structure": {
      "score": <integer 0–25>,
      "maxScore": 25,
      "label": "Structure & Format",
      "icon": "📋",
      "highlight": "<1 sentence>",
      "issues": [
        {
          "quote": "<exact phrase or section label>",
          "explanation": "<explanation>",
          "teachingPoint": "<method/strategy>"
        }
      ]
    },
    "support": {
      "score": <integer 0–25>,
      "maxScore": 25,
      "label": "Supporting Points & Evidence Plan",
      "icon": "📚",
      "highlight": "<1 sentence>",
      "issues": [
        {
          "quote": "<exact phrase or section label>",
          "explanation": "<explanation>",
          "teachingPoint": "<method/strategy>"
        }
      ]
    },
    "completeness": {
      "score": <integer 0–25>,
      "maxScore": 25,
      "label": "Completeness & Balance",
      "icon": "✅",
      "highlight": "<1 sentence>",
      "issues": [
        {
          "quote": "<exact phrase or section label>",
          "explanation": "<explanation>",
          "teachingPoint": "<method/strategy>"
        }
      ]
    }
  },
  "strengths": ["<genuine strength 1>", "<genuine strength 2>"],
  "reflectionQuestions": [
    "<Socratic question 1 to guide the student toward improving the outline>",
    "<Socratic question 2>",
    "<Socratic question 3>"
  ],
  "nextStep": "<one clear, actionable thing to strengthen before writing the full essay>",
  "encouragement": "<warm, genuine message acknowledging ESL effort and the importance of planning>"
}`;

// ─── Subject Config ───────────────────────────────────────────────────────────

function getSubjectConfig(subject) {
  switch (subject) {
    case 'essay-outline':
      return { label: 'essay outline', systemPrompt: OUTLINE_SYSTEM_PROMPT };
    case 'english-essay':
    default:
      return { label: 'English essay', systemPrompt: ESSAY_SYSTEM_PROMPT };
  }
}

// ─── Grade Level Context ──────────────────────────────────────────────────────

function getLevelContext(level) {
  const contexts = {
    '9':  'This is a Grade 9 (Freshman) student. Apply 9th-grade Honors standards. This is their first year of high school English — acknowledge genuine effort and progress while holding them honestly to grade-level expectations. Be encouraging.',
    '10': 'This is a Grade 10 (Sophomore) student. Apply 10th-grade standards. Expect stronger, more specific thesis statements and better-developed evidence than Grade 9. Be more critical of recurring grammar patterns. Push for greater analytical depth.',
    '11': 'This is a Grade 11 (Junior) student. Apply 11th-grade / Pre-AP standards. Expect sophisticated, arguable thesis statements, nuanced use of evidence, and intentional stylistic choices. Hold this student to high standards for critical thinking and coherence. Be rigorous, but affirm real strengths.',
    '12': 'This is a Grade 12 (Senior) student. Apply college-preparatory standards. Expect college-level precision in thesis and argument, seamless evidence integration, polished mechanics, and a distinctive voice. Be your most rigorous — this student must be ready for college writing — while still acknowledging genuine achievement.'
  };
  return contexts[level] || contexts['9'];
}

// ─── Assessment Endpoint ──────────────────────────────────────────────────────

app.post('/api/assess', async (req, res) => {
  const { essay, model = 'claude', subject = 'english-essay', level = '9' } = req.body;

  if (!essay || essay.trim().length < 30) {
    return res.status(400).json({
      error: 'Please write at least a few sentences before submitting for assessment.'
    });
  }

  if (essay.trim().length > 8000) {
    return res.status(400).json({
      error: 'Your submission is too long. Please keep it under 8,000 characters.'
    });
  }

  console.log(`\n── REQUEST ─────────────────────────────`);
  console.log(`model: ${model} | subject: ${subject} | level: ${level} | length: ${essay.length}`);
  console.log(`preview: ${essay.slice(0, 200)}`);

  const { label, systemPrompt } = getSubjectConfig(subject);
  const levelCtx = getLevelContext(level);
  const fullPrompt = systemPrompt + '\n\n## Grade Level Context\n' + levelCtx;

  try {
    let assessment;

    if (model === 'claude') {
      assessment = await assessWithClaude(essay, label, fullPrompt);
    } else if (model === 'gemini') {
      assessment = await assessWithGemini(essay, label, fullPrompt);
    } else {
      return res.status(400).json({ error: 'Unknown model.' });
    }

    console.log(`── RESPONSE ────────────────────────────`);
    console.log(JSON.stringify(assessment, null, 2).slice(0, 500));
    res.json(assessment);
  } catch (err) {
    console.error('Assessment error:', err.message);
    res.status(500).json({
      error: 'Something went wrong generating your assessment. Please try again.'
    });
  }
});

// ─── Claude Assessment ────────────────────────────────────────────────────────

async function assessWithClaude(essay, subjectLabel, systemPrompt) {
  const message = await anthropic.messages.create({
    model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5',
    max_tokens: 8192,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Please assess the following ${subjectLabel}:\n\n---\n${essay}\n---\n\nProvide your assessment as a JSON object per your instructions.`
      }
    ]
  });

  const raw = message.content[0].text.trim();
  console.log(`── CLAUDE RAW (${raw.length} chars) ───────────────`);
  console.log(raw.slice(0, 800));

  // Strip markdown fences if the model adds them anyway
  const cleaned = raw.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Attempt to extract JSON object from surrounding text
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Model returned non-JSON response');
    return JSON.parse(match[0]);
  }
}

// ─── Gemini Assessment ────────────────────────────────────────────────────────

async function assessWithGemini(essay, subjectLabel, systemPrompt) {
  const model = genai.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: systemPrompt,
    generationConfig: { responseMimeType: 'application/json' }
  });
  const result = await model.generateContent(
    `Please assess the following ${subjectLabel}:\n\n---\n${essay}\n---\n\nProvide your assessment as a JSON object per your instructions.`
  );
  const raw = result.response.text();
  console.log(`── GEMINI RAW (${raw.length} chars) ───────────────`);
  console.log(raw.slice(0, 800));
  return JSON.parse(raw);
}

// ─── Server Start ─────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🎓 Your Tutor is running → http://localhost:${PORT}\n`);
});
