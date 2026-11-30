const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk');

const provider = process.env.API_PROVIDER || 'openai';

let openaiClient = null;
let anthropicClient = null;
let modelName = 'gpt-4o-mini';

if (provider === 'gemini') {
  openaiClient = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
  });
  modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
} else if (provider === 'claude') {
  anthropicClient = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });
  modelName = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
} else {
  // OpenAI / OpenRouter fallback
  const defaultHeaders = {};
  if (process.env.OPENAI_REFERER) {
    defaultHeaders['HTTP-Referer'] = process.env.OPENAI_REFERER;
  }
  if (process.env.OPENAI_TITLE) {
    defaultHeaders['X-Title'] = process.env.OPENAI_TITLE;
  }
  openaiClient = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
    defaultHeaders: Object.keys(defaultHeaders).length > 0 ? defaultHeaders : undefined,
  });
  modelName = process.env.OPENAI_MODEL || 'gpt-4o-mini';
}

const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const MAX_TOPIC_LENGTH = 120;
const MAX_CONTEXT_LENGTH = 4000;
const MIN_QUESTION_COUNT = 1;
const MAX_QUESTION_COUNT = 30;

function stripControlChars(str, preserveNewlines = false) {
  if (typeof str !== 'string') return '';
  if (preserveNewlines) {
    return str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
  }
  return str.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ').trim();
}

function validateQuizInputs({ topic, difficulty = 'medium', questionCount = 10, context = '' }) {
  if (typeof topic !== 'string') {
    throw Object.assign(new Error('Topic must be a non-empty string.'), { statusCode: 400 });
  }
  const cleanTopic = stripControlChars(topic, false);
  if (cleanTopic.length === 0 || cleanTopic.length > MAX_TOPIC_LENGTH) {
    throw Object.assign(
      new Error(`Topic must be between 1 and ${MAX_TOPIC_LENGTH} characters.`),
      { statusCode: 400 }
    );
  }

  const cleanDifficulty = typeof difficulty === 'string' ? difficulty.trim().toLowerCase() : '';
  if (!VALID_DIFFICULTIES.has(cleanDifficulty)) {
    throw Object.assign(
      new Error('Difficulty must be one of: easy, medium, hard.'),
      { statusCode: 400 }
    );
  }

  const parsedCount = Number(questionCount);
  if (!Number.isInteger(parsedCount) || parsedCount < MIN_QUESTION_COUNT || parsedCount > MAX_QUESTION_COUNT) {
    throw Object.assign(
      new Error(`Question count must be an integer between ${MIN_QUESTION_COUNT} and ${MAX_QUESTION_COUNT}.`),
      { statusCode: 400 }
    );
  }

  if (context !== undefined && context !== null && typeof context !== 'string') {
    throw Object.assign(new Error('Context must be a string.'), { statusCode: 400 });
  }
  const cleanContext = stripControlChars(context || '', true);
  if (cleanContext.length > MAX_CONTEXT_LENGTH) {
    throw Object.assign(
      new Error(`Context cannot exceed ${MAX_CONTEXT_LENGTH} characters.`),
      { statusCode: 400 }
    );
  }

  return {
    topic: cleanTopic,
    difficulty: cleanDifficulty,
    questionCount: parsedCount,
    context: cleanContext,
  };
}

function validateGeneratedQuestions(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('AI returned an empty or non-array question list.');
  }

  return questions.map((q, index) => {
    if (!q || typeof q !== 'object') {
      throw new Error(`Malformed question object at index ${index}.`);
    }
    const questionText = stripControlChars(q.question, true);
    if (!questionText) {
      throw new Error(`Missing question text at index ${index}.`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      throw new Error(`Question at index ${index} must have exactly 4 options.`);
    }
    const cleanOptions = q.options.map((opt, optIdx) => {
      const cleanOpt = stripControlChars(opt, false);
      if (!cleanOpt) {
        throw new Error(`Empty option ${optIdx} at question index ${index}.`);
      }
      return cleanOpt;
    });
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) {
      throw new Error(`Invalid correct answer index at question index ${index}.`);
    }
    const cleanExplanation = stripControlChars(q.explanation || '', true) || 'No explanation provided.';

    return {
      question: questionText,
      options: cleanOptions,
      correct: q.correct,
      explanation: cleanExplanation,
    };
  });
}

/**
 * Generate quiz questions
 */
async function generateQuizQuestions(topic, difficulty = 'medium', count = 10, context = '') {
  const validated = validateQuizInputs({ topic, difficulty, questionCount: count, context });
  topic = validated.topic;
  difficulty = validated.difficulty;
  count = validated.questionCount;
  context = validated.context;
  const difficultyGuide = {
    easy: 'basic concepts, definitions, and simple recall questions. Suitable for beginners.',
    medium: 'intermediate understanding, application of concepts, and analytical thinking. Suitable for someone with moderate knowledge.',
    hard: 'advanced topics, edge cases, critical analysis, and deep understanding. Suitable for experts.',
  };

  const contextSection = context
    ? `\n\nUse the following text as the primary source material for generating questions:\n"""${context}"""\n`
    : '';

  const systemPrompt = `You are QuizForge AI, an expert quiz generator. You create high-quality multiple-choice questions that are educational and engaging. Always return valid JSON.`;

  const userPrompt = `Generate exactly ${count} multiple-choice questions about "${topic}".

Difficulty Level: ${difficulty.toUpperCase()} - ${difficultyGuide[difficulty]}
${contextSection}

REQUIREMENTS:
- Each question must have exactly 4 options
- Only ONE correct answer per question
- Include a brief but insightful explanation for each answer
- Questions should progressively build on the topic
- Avoid trivially obvious incorrect options
- Make distractors plausible

Return ONLY a valid JSON array in this exact format (no markdown, no code blocks):
[
  {
    "question": "What is...",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct": 0,
    "explanation": "The correct answer is Option A because..."
  }
]

The "correct" field is the zero-based index of the correct option.`;

  try {
    let responseText = '';

    if (provider === 'claude') {
      const message = await anthropicClient.messages.create({
        model: modelName,
        max_tokens: 4000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      });
      responseText = message.content[0].text;
    } else {
      const completion = await openaiClient.chat.completions.create({
        model: modelName,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      });
      responseText = completion.choices[0].message.content.trim();
    }

    // Clean up response - remove markdown code blocks if present
    let cleanJSON = responseText;
    if (cleanJSON.startsWith('```')) {
      cleanJSON = cleanJSON.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const questions = JSON.parse(cleanJSON);
    return validateGeneratedQuestions(questions);
  } catch (error) {
    if (error.statusCode === 400) {
      throw error;
    }
    console.error('[AI SERVICE] Error generating questions:', error.message);
    if (
      error instanceof SyntaxError ||
      error.message.startsWith('AI returned') ||
      error.message.startsWith('Malformed question') ||
      error.message.startsWith('Missing question') ||
      error.message.startsWith('Question at index') ||
      error.message.startsWith('Empty option') ||
      error.message.startsWith('Invalid correct')
    ) {
      throw Object.assign(new Error('AI returned malformed question data. Please try again.'), { statusCode: 502 });
    }
    throw Object.assign(new Error('AI generation failed. Please try again later.'), { statusCode: 502 });
  }
}

/**
 * Generate explanation for a specific question
 */
async function generateExplanation(question, correctAnswer, userAnswer) {
  const systemPrompt = 'You are a patient and encouraging teacher. Explain why the correct answer is right and why the student\'s answer was wrong. Be concise (2-3 sentences max).';
  const userPrompt = `Question: ${question}\nCorrect Answer: ${correctAnswer}\nStudent's Answer: ${userAnswer}\n\nExplain briefly.`;

  try {
    if (provider === 'claude') {
      const message = await anthropicClient.messages.create({
        model: modelName,
        max_tokens: 200,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      });
      return message.content[0].text.trim();
    } else {
      const completion = await openaiClient.chat.completions.create({
        model: modelName,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.5,
        max_tokens: 200,
      });
      return completion.choices[0].message.content.trim();
    }
  } catch (error) {
    return 'Explanation unavailable.';
  }
}

module.exports = {
  generateQuizQuestions,
  generateExplanation,
  validateQuizInputs,
  validateGeneratedQuestions,
};
