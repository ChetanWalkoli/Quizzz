const request = require('supertest');
const app = require('../src/server');
const Quiz = require('../src/models/Quiz');
const Attempt = require('../src/models/Attempt');
const User = require('../src/models/User');

describe('Attempt Lifecycle, Timing, Results & Concurrency', () => {
  let ownerToken;
  let studentToken;
  let studentId;
  let publicQuiz;
  let privateQuiz;

  beforeEach(async () => {
    const regOwner = await request(app).post('/api/auth/register').send({
      username: 'att_owner',
      email: 'att_owner@example.com',
      password: 'Password123!',
    });
    ownerToken = regOwner.body.data.token;

    const regStudent = await request(app).post('/api/auth/register').send({
      username: 'att_student',
      email: 'att_student@example.com',
      password: 'Password123!',
    });
    studentToken = regStudent.body.data.token;
    studentId = regStudent.body.data.user.id;

    publicQuiz = await Quiz.create({
      title: 'Lifecycle Quiz',
      topic: 'JavaScript',
      difficulty: 'medium',
      creator: regOwner.body.data.user.id,
      isPublic: true,
      timePerQuestion: 30,
      questions: [
        { question: 'Q1?', options: ['A', 'B', 'C', 'D'], correct: 0, explanation: 'Exp 1' },
        { question: 'Q2?', options: ['A', 'B', 'C', 'D'], correct: 2, explanation: 'Exp 2' },
      ],
      questionCount: 2,
    });

    privateQuiz = await Quiz.create({
      title: 'Private Lifecycle Quiz',
      topic: 'Secret',
      difficulty: 'hard',
      creator: regOwner.body.data.user.id,
      isPublic: false,
      timePerQuestion: 30,
      questions: [
        { question: 'Priv?', options: ['A', 'B', 'C', 'D'], correct: 1, explanation: 'Priv Exp' },
      ],
      questionCount: 1,
    });
  });

  it('blocks starting an attempt on a private quiz by a non-creator', async () => {
    const res = await request(app)
      .post('/api/attempt/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: privateQuiz._id });
    expect(res.status).toBe(403);
  });

  it('completes a valid attempt, blocks pre-completion results, and computes score accurately', async () => {
    const startRes = await request(app)
      .post('/api/attempt/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: publicQuiz._id });
    expect(startRes.status).toBe(201);
    const { attemptId } = startRes.body.data;

    // Results must be blocked before completion
    const earlyResults = await request(app)
      .get(`/api/attempt/${attemptId}/results`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(earlyResults.status).toBe(403);

    // Invalid questionIndex rejected
    const badIndex = await request(app)
      .put(`/api/attempt/${attemptId}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionIndex: 99, selected: 0 });
    expect(badIndex.status).toBe(400);

    // Answer Q0 correctly
    const ans0 = await request(app)
      .put(`/api/attempt/${attemptId}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionIndex: 0, selected: 0 });
    expect(ans0.status).toBe(200);
    expect(ans0.body.data.correct).toBe(true);
    expect(ans0.body.data.isComplete).toBe(false);

    // Duplicate Q0 rejected
    const dup0 = await request(app)
      .put(`/api/attempt/${attemptId}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionIndex: 0, selected: 1 });
    expect(dup0.status).toBe(400);

    // Answer Q1 incorrectly -> completes attempt (1/2 = 50%)
    const ans1 = await request(app)
      .put(`/api/attempt/${attemptId}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionIndex: 1, selected: 0 });
    expect(ans1.status).toBe(200);
    expect(ans1.body.data.correct).toBe(false);
    expect(ans1.body.data.isComplete).toBe(true);
    expect(ans1.body.data.score).toBe(1);
    expect(ans1.body.data.accuracy).toBe(50);

    // Results allowed after completion
    const finalResults = await request(app)
      .get(`/api/attempt/${attemptId}/results`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(finalResults.status).toBe(200);
    expect(finalResults.body.data.attempt.score).toBe(1);
  });

  it('rejects late submissions and marks attempt abandoned', async () => {
    const startRes = await request(app)
      .post('/api/attempt/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: publicQuiz._id });
    const { attemptId } = startRes.body.data;

    // Backdate startedAt past totalQuestions * timePerQuestion + 15s (75s)
    await Attempt.findByIdAndUpdate(attemptId, {
      startedAt: new Date(Date.now() - 120 * 1000),
    });

    const lateRes = await request(app)
      .put(`/api/attempt/${attemptId}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionIndex: 0, selected: 0, timeTaken: 1 });
    expect(lateRes.status).toBe(400);
    expect(lateRes.body.error).toMatch(/time limit exceeded/i);

    const updated = await Attempt.findById(attemptId);
    expect(updated.status).toBe('abandoned');
  });

  it('prevents duplicate answers, double XP, and double quiz stats under concurrent submissions', async () => {
    const singleQQuiz = await Quiz.create({
      title: 'Concurrency Quiz',
      topic: 'DB',
      difficulty: 'medium',
      creator: studentId,
      isPublic: true,
      timePerQuestion: 30,
      questions: [{ question: 'Atomic?', options: ['Yes', 'No', 'Maybe', 'NA'], correct: 0 }],
      questionCount: 1,
    });

    const startRes = await request(app)
      .post('/api/attempt/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ quizId: singleQQuiz._id });
    const { attemptId } = startRes.body.data;

    const beforeUser = await User.findById(studentId);
    const initialXp = beforeUser.xp;

    // Fire 5 concurrent submissions for the exact same final question
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .put(`/api/attempt/${attemptId}/answer`)
          .set('Authorization', `Bearer ${studentToken}`)
          .send({ questionIndex: 0, selected: 0 })
      )
    );

    const okResponses = responses.filter((r) => r.status === 200);
    const rejectedResponses = responses.filter((r) => r.status === 400);

    expect(okResponses).toHaveLength(1);
    expect(rejectedResponses).toHaveLength(4);

    const finalAttempt = await Attempt.findById(attemptId);
    expect(finalAttempt.answers).toHaveLength(1);
    expect(finalAttempt.status).toBe('completed');

    const afterUser = await User.findById(studentId);
    expect(afterUser.xp).toBe(initialXp + finalAttempt.xpEarned);

    const afterQuiz = await Quiz.findById(singleQQuiz._id);
    expect(afterQuiz.totalAttempts).toBe(1);
  });
});
