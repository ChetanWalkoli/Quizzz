const request = require('supertest');
const app = require('../src/server');
const Quiz = require('../src/models/Quiz');
const User = require('../src/models/User');

describe('Quiz Security, Share Codes & Rate Limiting', () => {
  let ownerToken;
  let otherToken;
  let ownerUser;

  beforeEach(async () => {
    const regOwner = await request(app).post('/api/auth/register').send({
      username: 'quiz_owner',
      email: 'owner@example.com',
      password: 'Password123!',
    });
    ownerToken = regOwner.body.data.token;
    ownerUser = regOwner.body.data.user;

    const regOther = await request(app).post('/api/auth/register').send({
      username: 'quiz_other',
      email: 'other@example.com',
      password: 'Password123!',
    });
    otherToken = regOther.body.data.token;
  });

  async function createSampleQuiz(isPublic = true) {
    return Quiz.create({
      title: isPublic ? 'Public Quiz' : 'Private Quiz',
      topic: 'Networking',
      difficulty: 'medium',
      creator: ownerUser.id,
      isPublic,
      timePerQuestion: 30,
      questions: [
        {
          question: 'What port does HTTPS use?',
          options: ['80', '443', '22', '53'],
          correct: 1,
          explanation: 'HTTPS uses TCP port 443.',
        },
      ],
      questionCount: 1,
    });
  }

  it('strips correct answers and explanations on public quiz retrieval for non-creators', async () => {
    const quiz = await createSampleQuiz(true);

    const anonRes = await request(app).get(`/api/quiz/${quiz._id}`);
    expect(anonRes.status).toBe(200);
    expect(anonRes.body.data.questions[0].question).toBe('What port does HTTPS use?');
    expect(anonRes.body.data.questions[0].correct).toBeUndefined();
    expect(anonRes.body.data.questions[0].explanation).toBeUndefined();

    const otherRes = await request(app)
      .get(`/api/quiz/${quiz._id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherRes.status).toBe(200);
    expect(otherRes.body.data.questions[0].correct).toBeUndefined();
    expect(otherRes.body.data.questions[0].explanation).toBeUndefined();
  });

  it('allows creator to retrieve full private quiz data and blocks unauthorized users', async () => {
    const privateQuiz = await createSampleQuiz(false);

    const ownerRes = await request(app)
      .get(`/api/quiz/${privateQuiz._id}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.data.questions[0].correct).toBe(1);
    expect(ownerRes.body.data.questions[0].explanation).toBe('HTTPS uses TCP port 443.');

    const anonRes = await request(app).get(`/api/quiz/${privateQuiz._id}`);
    expect(anonRes.status).toBe(403);

    const otherRes = await request(app)
      .get(`/api/quiz/${privateQuiz._id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherRes.status).toBe(403);
  });

  it('returns 400 on invalid quiz ID', async () => {
    const res = await request(app).get('/api/quiz/not-a-valid-id');
    expect(res.status).toBe(400);
  });

  it('strips correct answers and explanations on share-code retrieval and handles invalid codes', async () => {
    const quiz = await createSampleQuiz(true);

    const shareRes = await request(app).get(`/api/quiz/share/${quiz.shareCode.toLowerCase()}`);
    expect(shareRes.status).toBe(200);
    expect(shareRes.body.data.questions[0].correct).toBeUndefined();
    expect(shareRes.body.data.questions[0].explanation).toBeUndefined();

    const badShare = await request(app).get('/api/quiz/share/ZZZZZZ');
    expect(badShare.status).toBe(404);
  });

  it('generates unique 6-char cryptographic share codes and enforces DB uniqueness', async () => {
    const codes = new Set();
    for (let i = 0; i < 200; i++) {
      const code = Quiz.generateSecureShareCode();
      expect(code).toMatch(/^[A-Z0-9]{6}$/);
      codes.add(code);
    }
    expect(codes.size).toBeGreaterThanOrEqual(199);

    const q1 = await createSampleQuiz(true);
    await expect(
      Quiz.create({
        title: 'Dup Share Code',
        topic: 'Test',
        creator: ownerUser.id,
        shareCode: q1.shareCode,
        questions: [{ question: 'Q?', options: ['A', 'B', 'C', 'D'], correct: 0 }],
      })
    ).rejects.toThrow();
  });

  it('enforces shareCodeLimiter rate limiting after 30 requests', async () => {
    const quiz = await createSampleQuiz(true);
    let hit429 = false;
    for (let i = 0; i < 32; i++) {
      const res = await request(app).get(`/api/quiz/share/${quiz.shareCode}`);
      if (res.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);
  });
});
