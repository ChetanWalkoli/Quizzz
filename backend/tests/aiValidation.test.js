const request = require('supertest');
const app = require('../src/server');
const { validateQuizInputs, validateGeneratedQuestions } = require('../src/services/aiService');

describe('AI Input & Output Validation', () => {
  it('validates and sanitizes quiz generation inputs', () => {
    const valid = validateQuizInputs({
      topic: '  TypeScript\x00Generics  ',
      difficulty: 'HARD',
      questionCount: 5,
      context: 'Type\x07 parameters',
    });
    expect(valid.topic).toBe('TypeScript Generics');
    expect(valid.difficulty).toBe('hard');
    expect(valid.questionCount).toBe(5);
    expect(valid.context).toBe('Type parameters');

    expect(() => validateQuizInputs({ topic: '   ', difficulty: 'easy', questionCount: 5 })).toThrow();
    expect(() => validateQuizInputs({ topic: 'a'.repeat(121), difficulty: 'easy', questionCount: 5 })).toThrow();
    expect(() => validateQuizInputs({ topic: 'JS', difficulty: 'easy', questionCount: 5, context: 'x'.repeat(4001) })).toThrow();
    expect(() => validateQuizInputs({ topic: 'JS', difficulty: 'impossible', questionCount: 5 })).toThrow();
    expect(() => validateQuizInputs({ topic: 'JS', difficulty: 'easy', questionCount: 0 })).toThrow();
    expect(() => validateQuizInputs({ topic: 'JS', difficulty: 'easy', questionCount: 31 })).toThrow();
  });

  it('rejects malformed AI question responses', () => {
    expect(() => validateGeneratedQuestions('not-array')).toThrow();
    expect(() => validateGeneratedQuestions([])).toThrow();
    expect(() =>
      validateGeneratedQuestions([{ question: 'Q1?', options: ['A', 'B'], correct: 0 }])
    ).toThrow();
    expect(() =>
      validateGeneratedQuestions([{ question: 'Q1?', options: ['A', 'B', 'C', 'D'], correct: 4 }])
    ).toThrow();
    expect(() =>
      validateGeneratedQuestions([{ question: 'Q1?', options: ['A', 'B', 'C', 'D'], correct: '1' }])
    ).toThrow();

    const ok = validateGeneratedQuestions([
      { question: 'Q1?', options: ['A', 'B', 'C', 'D'], correct: 2, explanation: 'C is right' },
    ]);
    expect(ok).toHaveLength(1);
    expect(ok[0].correct).toBe(2);
  });

  it('rejects invalid AI parameters at POST /api/quiz/generate', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      username: 'ai_tester',
      email: 'aitester@example.com',
      password: 'Password123!',
    });
    const token = reg.body.data.token;

    const badTopic = await request(app)
      .post('/api/quiz/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ topic: '', difficulty: 'medium', questionCount: 5 });
    expect(badTopic.status).toBe(400);

    const badCount = await request(app)
      .post('/api/quiz/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ topic: 'Node.js', difficulty: 'medium', questionCount: 50 });
    expect(badCount.status).toBe(400);

    const badDiff = await request(app)
      .post('/api/quiz/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ topic: 'Node.js', difficulty: 'godmode', questionCount: 5 });
    expect(badDiff.status).toBe(400);
  });
});
