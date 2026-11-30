const request = require('supertest');
const app = require('../src/server');
const Quiz = require('../src/models/Quiz');
const Attempt = require('../src/models/Attempt');

describe('Authentication & Authorization API', () => {
  const userA = {
    username: 'alice_test',
    email: 'alice@example.com',
    password: 'Password123!',
  };

  const userB = {
    username: 'bob_test',
    email: 'bob@example.com',
    password: 'Password123!',
  };

  it('registers a new user and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send(userA);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe(userA.email);
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(userA);
    const res = await request(app).post('/api/auth/register').send({
      username: 'alice_other',
      email: userA.email,
      password: 'Password123!',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send(userA);

    const okRes = await request(app).post('/api/auth/login').send({
      email: userA.email,
      password: userA.password,
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTruthy();

    const badRes = await request(app).post('/api/auth/login').send({
      email: userA.email,
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);
  });

  it('rejects missing or invalid JWT on protected routes', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);
  });

  it('grants access to protected routes with valid JWT and blocks access to another user attempt', async () => {
    const regA = await request(app).post('/api/auth/register').send(userA);
    const regB = await request(app).post('/api/auth/register').send(userB);
    const tokenA = regA.body.data.token;
    const tokenB = regB.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.username).toBe(userA.username);

    const quiz = await Quiz.create({
      title: 'Auth Quiz',
      topic: 'Security',
      difficulty: 'easy',
      creator: regA.body.data.user.id,
      isPublic: true,
      questions: [{ question: 'Q1?', options: ['A', 'B', 'C', 'D'], correct: 0, explanation: 'Exp' }],
      questionCount: 1,
    });

    const attempt = await Attempt.create({
      user: regA.body.data.user.id,
      quiz: quiz._id,
      totalQuestions: 1,
      status: 'completed',
      score: 1,
      accuracy: 100,
    });

    const unauthResults = await request(app)
      .get(`/api/attempt/${attempt._id}/results`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(unauthResults.status).toBe(403);
  });
});
