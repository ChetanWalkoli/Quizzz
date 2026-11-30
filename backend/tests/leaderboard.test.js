const request = require('supertest');
const app = require('../src/server');
const User = require('../src/models/User');
const Quiz = require('../src/models/Quiz');
const Attempt = require('../src/models/Attempt');

describe('Leaderboard API', () => {
  it('returns empty array when no users exist', async () => {
    const res = await request(app).get('/api/leaderboard');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  it('ranks users accurately with tied XP, supports pagination, and handles invalid pagination params', async () => {
    await User.create([
      { username: 'u_top', email: 'top@example.com', password: 'Password123!', xp: 12000, level: 25 },
      { username: 'u_tie1', email: 'tie1@example.com', password: 'Password123!', xp: 5000, level: 11 },
      { username: 'u_tie2', email: 'tie2@example.com', password: 'Password123!', xp: 5000, level: 11 },
      { username: 'u_low', email: 'low@example.com', password: 'Password123!', xp: 200, level: 1 },
    ]);

    const res = await request(app).get('/api/leaderboard?page=1&limit=3');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[0].rank).toBe(1);
    expect(res.body.data[1].rank).toBe(2);
    expect(res.body.data[2].rank).toBe(2);
    expect(res.body.pagination.total).toBe(4);
    expect(res.body.pagination.pages).toBe(2);

    // Invalid pagination params gracefully clamp to valid defaults
    const clamped = await request(app).get('/api/leaderboard?page=-5&limit=abc');
    expect(clamped.status).toBe(200);
    expect(clamped.body.pagination.page).toBe(1);
    expect(clamped.body.pagination.limit).toBe(50);
  });

  it('returns quiz-specific leaderboard and rejects invalid quizId', async () => {
    const badRes = await request(app).get('/api/leaderboard/invalid-id');
    expect(badRes.status).toBe(400);

    const user = await User.create({
      username: 'quiz_scorer',
      email: 'scorer@example.com',
      password: 'Password123!',
    });
    const quiz = await Quiz.create({
      title: 'LB Quiz',
      topic: 'Math',
      creator: user._id,
      questions: [{ question: '1+1?', options: ['1', '2', '3', '4'], correct: 1 }],
    });
    await Attempt.create({
      user: user._id,
      quiz: quiz._id,
      totalQuestions: 1,
      score: 1,
      accuracy: 100,
      status: 'completed',
      completedAt: new Date(),
    });

    const okRes = await request(app).get(`/api/leaderboard/${quiz._id}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data).toHaveLength(1);
    expect(okRes.body.data[0].rank).toBe(1);
    expect(okRes.body.data[0].accuracy).toBe(100);
  });
});
