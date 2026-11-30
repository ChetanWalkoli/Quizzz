const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// ═══════════════════════════════════════════════════
// DEMO MODE: Works fully offline when backend is down
// ═══════════════════════════════════════════════════

let DEMO_MODE = false;

/**
 * Base API fetch wrapper with auto-fallback to demo mode
 */
async function apiFetch(endpoint, options = {}) {
  if (DEMO_MODE) {
    return handleDemoRequest(endpoint, options);
  }

  const token = typeof window !== 'undefined' ? localStorage.getItem('qf_token') : null;

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, config);
  } catch (err) {
    // Auto-switch to demo mode only on network/connection failure
    console.warn('[QUIZZZ] Backend unavailable. Switching to DEMO MODE.');
    DEMO_MODE = true;
    return handleDemoRequest(endpoint, options);
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
}

// ═══════════════════════════════════════════════════
// DEMO DATA STORE (localStorage-backed)
// ═══════════════════════════════════════════════════

function getStore(key, fallback = null) {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = localStorage.getItem(`qf_${key}`);
    return val ? JSON.parse(val) : fallback;
  } catch { return fallback; }
}

function setStore(key, value) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`qf_${key}`, JSON.stringify(value));
}

function getDemoUser() {
  return getStore('demo_user', null);
}

function setDemoUser(user) {
  setStore('demo_user', user);
}

import { DEMO_QUESTION_BANK } from './demoQuestions';

function parseCustomQuestions(text) {
  if (!text || text.trim().length < 15) return null;

  const questions = [];
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  
  let currentQuestion = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Detect a new question: 
    // 1. Starts with a number or Q: 
    // 2. OR ends with a question mark
    // 3. AND is not an option (A), B), etc.)
    const isOption = /^([A-D]|[1-4])[\.\)\s-]/i.test(line);
    const isAnswer = /^(Ans|Answer|Correct|Result)/i.test(line);
    const isExplanation = /^(Exp|Explanation|Why|Note)/i.test(line);
    const isNewQuestion = !isOption && !isAnswer && !isExplanation && (/^(\d+[\.\)]|Q:|Question|Q\d+)/i.test(line) || line.endsWith('?'));

    if (isNewQuestion) {
      // Save previous if valid
      if (currentQuestion && currentQuestion.question && currentQuestion.options.length >= 2) {
        questions.push(currentQuestion);
      }
      
      // Start new
      currentQuestion = {
        question: line.replace(/^(\d+[\.\)]|Q:|Question\s*\d*[:\.]?)\s*/i, '').trim(),
        options: [],
        correct: 0,
        explanation: ""
      };
    } else if (currentQuestion) {
      if (isOption) {
        currentQuestion.options.push(line.replace(/^([A-D]|[1-4])[\.\)\s-]+\s*/i, '').trim());
      } else if (isAnswer) {
        const ansVal = line.replace(/^(Ans|Answer|Correct|Result)[:\s-]+/i, '').toUpperCase().trim();
        if (ansVal.includes('A') || ansVal.startsWith('1')) currentQuestion.correct = 0;
        else if (ansVal.includes('B') || ansVal.startsWith('2')) currentQuestion.correct = 1;
        else if (ansVal.includes('C') || ansVal.startsWith('3')) currentQuestion.correct = 2;
        else if (ansVal.includes('D') || ansVal.startsWith('4')) currentQuestion.correct = 3;
      } else if (isExplanation) {
        currentQuestion.explanation = line.replace(/^(Exp|Explanation|Why|Note)[:\s-]+/i, '').trim();
      } else if (currentQuestion.options.length < 4) {
        // If it's not a marker, and we need options, treat it as an option
        currentQuestion.options.push(line);
      }
    }
  }

  // Push the last one
  if (currentQuestion && currentQuestion.question && currentQuestion.options.length >= 2) {
    questions.push(currentQuestion);
  }

  // Final cleanup: Ensure all have 4 options and an explanation
  return questions.map(q => ({
    ...q,
    options: q.options.length >= 4 ? q.options.slice(0, 4) : [...q.options, ...Array(4 - q.options.length).fill('N/A')],
    explanation: q.explanation || `[MISSION INTEL] Tactical analysis confirms "${q.options[q.correct] || 'this parameter'}" as the required solution.`
  }));
}

function generateDemoQuiz(topic, difficulty, count, context) {
  // 1. Check for custom questions in context first (High Priority)
  const customQuestions = parseCustomQuestions(context);
  if (customQuestions) {
    // For manual mode, we prioritize the actual question count provided, up to 50.
    return customQuestions.slice(0, 50);
  }

  // 2. Determine topic pool
  const topicLower = (topic || '').toLowerCase();
  let questionsPool = [];

  if (topicLower === 'all' || topicLower === 'any' || topicLower === 'mixed' || !topicLower) {
    // Generate from all available categories
    questionsPool = [
      ...DEMO_QUESTION_BANK['javascript'],
      ...DEMO_QUESTION_BANK['python'],
      ...DEMO_QUESTION_BANK['default']
    ];
  } else if (topicLower.includes('javascript') || topicLower.includes('js') || topicLower.includes('react') || topicLower.includes('node')) {
    questionsPool = [...DEMO_QUESTION_BANK['javascript']];
  } else if (topicLower.includes('python') || topicLower.includes('django') || topicLower.includes('flask')) {
    questionsPool = [...DEMO_QUESTION_BANK['python']];
  } else {
    // Search within all banks for partial matches
    const allQuestions = [
      ...DEMO_QUESTION_BANK['javascript'],
      ...DEMO_QUESTION_BANK['python'],
      ...DEMO_QUESTION_BANK['default']
    ];
    questionsPool = allQuestions.filter(q => 
      q.question.toLowerCase().includes(topicLower) || 
      q.explanation.toLowerCase().includes(topicLower)
    );
    
    // If no matches, fall back to default
    if (questionsPool.length < 5) {
      questionsPool = [...DEMO_QUESTION_BANK['default']];
    }
  }

  // Shuffle the pool
  for (let i = questionsPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questionsPool[i], questionsPool[j]] = [questionsPool[j], questionsPool[i]];
  }

  // Select the requested count
  const selectedCount = Math.min(Math.max(parseInt(count) || 10, 5), questionsPool.length);
  return questionsPool.slice(0, selectedCount);
}

// ═══════════════════════════════════════════════════
// DEMO REQUEST HANDLER
// ═══════════════════════════════════════════════════

async function handleDemoRequest(rawEndpoint, options = {}) {
  // Simulate network delay
  await new Promise(r => setTimeout(r, 300 + Math.random() * 400));

  const method = options.method || 'GET';
  const body = options.body ? JSON.parse(options.body) : {};

  // Extract base endpoint and query parameters
  const [endpoint, queryString] = rawEndpoint.split('?');
  const queryParams = {};
  if (queryString) {
    const pairs = queryString.split('&');
    pairs.forEach(pair => {
      const [key, value] = pair.split('=');
      if (key) {
        queryParams[decodeURIComponent(key)] = decodeURIComponent(value || '');
      }
    });
  }

  // ─── AUTH ROUTES ───
  if (endpoint === '/auth/register' && method === 'POST') {
    const user = {
      id: 'demo_' + Date.now(),
      username: body.username || 'demo_user',
      email: body.email || 'demo@quizzz.io',
      xp: 0,
      level: 1,
      streak: 1,
      createdAt: new Date().toISOString(),
    };
    setDemoUser(user);
    localStorage.setItem('qf_token', 'demo_token_' + Date.now());
    return { success: true, message: '[OK] User registered (DEMO MODE).', data: { token: 'demo_token', user } };
  }

  if (endpoint === '/auth/login' && method === 'POST') {
    let user = getDemoUser();
    if (!user) {
      user = {
        id: 'demo_' + Date.now(),
        username: body.email?.split('@')[0] || 'demo_user',
        email: body.email,
        xp: 250,
        level: 1,
        streak: 3,
        createdAt: new Date().toISOString(),
      };
      setDemoUser(user);
    }
    localStorage.setItem('qf_token', 'demo_token_' + Date.now());
    return { success: true, message: '[OK] Login successful (DEMO MODE).', data: { token: 'demo_token', user } };
  }

  if (endpoint === '/auth/me') {
    const user = getDemoUser();
    if (!user) throw new Error('[ERR] Not authenticated.');
    return { success: true, data: { ...user, quizzesCreated: [], quizzesTaken: [], weakAreas: [] } };
  }

  // ─── QUIZ ROUTES ───
  if (endpoint === '/quiz/generate' && method === 'POST') {
    const questions = generateDemoQuiz(body.topic, body.difficulty || 'medium', body.questionCount || 10, body.context);
    const quizId = 'quiz_' + Date.now();
    const shareCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Improved title logic for Manual vs AI
    const isManual = body.topic === 'User Provided Data';
    const quizTitle = isManual 
      ? `MISSION: DATA_DEPLOY [${shareCode}]`
      : `${body.topic} - ${(body.difficulty || 'medium').toUpperCase()} Challenge`;

    const quiz = {
      _id: quizId,
      id: quizId,
      title: quizTitle,
      topic: isManual ? 'Custom Data Matrix' : body.topic,
      difficulty: body.difficulty || 'medium',
      questions,
      questionCount: questions.length,
      timePerQuestion: body.timePerQuestion || 30,
      shareCode,
      isPublic: true,
      creator: getDemoUser(),
      totalAttempts: 0,
      averageScore: 0,
    };

    // Save quiz locally
    const quizzes = getStore('demo_quizzes', []);
    quizzes.push(quiz);
    setStore('demo_quizzes', quizzes);

    // Update user stats
    const user = getDemoUser();
    if (user) {
      user.xp = (user.xp || 0) + 25;
      user.level = Math.floor(user.xp / 500) + 1;
      setDemoUser(user);
    }

    return { success: true, message: '[OK] Quiz generated (DEMO MODE).', data: { id: quizId, title: quiz.title, topic: quiz.topic, difficulty: quiz.difficulty, questionCount: questions.length, timePerQuestion: quiz.timePerQuestion, shareCode, isPublic: true } };
  }

  if (endpoint.match(/^\/quiz\/[^/]+$/) && method === 'GET') {
    const quizId = endpoint.split('/').pop();
    const quizzes = getStore('demo_quizzes', []);
    const quiz = quizzes.find(q => q._id === quizId || q.id === quizId);
    if (!quiz) throw new Error('[ERR] Quiz not found.');
    return { success: true, data: quiz };
  }

  if (endpoint.match(/^\/quiz\/share\/[^/]+$/) && method === 'GET') {
    const shareCode = endpoint.split('/').pop().toUpperCase();
    const quizzes = getStore('demo_quizzes', []);
    let quiz = quizzes.find(q => q.shareCode === shareCode);
    
    // Cross-browser multiplayer fix: 
    // In DEMO MODE, if a user opens a share link on a different browser, it won't exist in their localStorage.
    // We dynamically generate the shared quiz to ensure they can join and take it!
    if (!quiz) {
      const questions = generateDemoQuiz('Shared Mission', 'medium', 10, '');
      const quizId = 'quiz_shared_' + shareCode;
      quiz = {
        _id: quizId,
        id: quizId,
        title: `Shared Mission [CODE: ${shareCode}]`,
        topic: 'General Challenge',
        difficulty: 'medium',
        questions,
        questionCount: questions.length,
        timePerQuestion: 30,
        shareCode,
        isPublic: true,
        creator: { username: 'unknown_commander' },
        totalAttempts: 0,
        averageScore: 0,
      };
      quizzes.push(quiz);
      setStore('demo_quizzes', quizzes);
    }
    
    return { success: true, data: quiz };
  }

  if (endpoint === '/quiz/public') {
    const quizzes = getStore('demo_quizzes', []);
    return { success: true, data: quizzes.map(q => ({ ...q, questions: undefined })), pagination: { page: 1, limit: 20, total: quizzes.length } };
  }

  if (endpoint === '/quiz/my') {
    const quizzes = getStore('demo_quizzes', []);
    return { success: true, data: quizzes.map(q => ({ ...q, questions: undefined })) };
  }

  // ─── ATTEMPT ROUTES ───
  if (endpoint === '/attempt/start' && method === 'POST') {
    const quizzes = getStore('demo_quizzes', []);
    const quiz = quizzes.find(q => q._id === body.quizId || q.id === body.quizId);
    if (!quiz) throw new Error('[ERR] Quiz not found.');

    const attemptId = 'attempt_' + Date.now();
    const attempt = {
      _id: attemptId,
      quiz: body.quizId,
      answers: [],
      totalQuestions: quiz.questions.length,
      status: 'in_progress',
    };
    setStore('demo_current_attempt', attempt);
    return { success: true, message: '[OK] Quiz attempt started (DEMO).', data: { attemptId, totalQuestions: quiz.questions.length, timePerQuestion: quiz.timePerQuestion } };
  }

  if (endpoint.match(/^\/attempt\/[^/]+\/answer$/) && method === 'PUT') {
    const attempt = getStore('demo_current_attempt', null);
    if (!attempt) throw new Error('[ERR] No active attempt.');

    const quizzes = getStore('demo_quizzes', []);
    const quiz = quizzes.find(q => q._id === attempt.quiz || q.id === attempt.quiz);
    if (!quiz) throw new Error('[ERR] Quiz not found.');

    const question = quiz.questions[body.questionIndex];
    const isCorrect = body.selected === question.correct;

    attempt.answers.push({ questionIndex: body.questionIndex, selected: body.selected, correct: isCorrect, timeTaken: body.timeTaken || 0 });

    const isComplete = attempt.answers.length >= attempt.totalQuestions;

    if (isComplete) {
      attempt.status = 'completed';
      const correctCount = attempt.answers.filter(a => a.correct).length;
      attempt.score = correctCount;
      attempt.accuracy = Math.round((correctCount / attempt.totalQuestions) * 100);
      attempt.xpEarned = Math.round(attempt.accuracy * 1.5);

      // Update user XP
      const user = getDemoUser();
      if (user) {
        user.xp = (user.xp || 0) + attempt.xpEarned;
        user.level = Math.floor(user.xp / 500) + 1;
        user.streak = (user.streak || 0) + 1;
        setDemoUser(user);
      }

      // Save to history
      const history = getStore('demo_attempts', []);
      history.unshift({ ...attempt, quiz: { _id: quiz._id, title: quiz.title, topic: quiz.topic, difficulty: quiz.difficulty }, completedAt: new Date().toISOString() });
      setStore('demo_attempts', history);
    }

    setStore('demo_current_attempt', attempt);

    return {
      success: true,
      data: {
        correct: isCorrect,
        correctAnswer: question.correct,
        explanation: question.explanation,
        progress: `${attempt.answers.length}/${attempt.totalQuestions}`,
        isComplete,
        ...(isComplete && { score: attempt.score, accuracy: attempt.accuracy, xpEarned: attempt.xpEarned }),
      },
    };
  }

  if (endpoint.match(/^\/attempt\/[^/]+\/results$/)) {
    const attempt = getStore('demo_current_attempt', null);
    return { success: true, data: { attempt, analytics: { totalTime: 120, avgTimePerQuestion: 12, fastestAnswer: 5, slowestAnswer: 28 } } };
  }

  if (endpoint === '/attempt/history') {
    const attempts = getStore('demo_attempts', []);
    const weakAreas = [];
    const topicMap = {};
    attempts.forEach(a => {
      if (a.quiz?.topic) {
        if (!topicMap[a.quiz.topic]) topicMap[a.quiz.topic] = { total: 0, correct: 0 };
        topicMap[a.quiz.topic].total += a.totalQuestions;
        topicMap[a.quiz.topic].correct += a.score || 0;
      }
    });
    Object.entries(topicMap).forEach(([topic, data]) => {
      weakAreas.push({ topic, accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0 });
    });
    weakAreas.sort((a, b) => a.accuracy - b.accuracy);

    return {
      success: true,
      data: {
        attempts,
        weakAreas,
        stats: {
          totalAttempts: attempts.length,
          completedAttempts: attempts.filter(a => a.status === 'completed').length,
          averageAccuracy: attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + (a.accuracy || 0), 0) / attempts.length) : 0,
        },
      },
    };
  }

  // ─── LEADERBOARD ───
  if (endpoint === '/leaderboard') {
    const user = getDemoUser();
    const getMockTier = (xp) => {
      if (xp >= 10000) return 'Legendary Elite';
      if (xp >= 5000) return 'Neuro-Hacker';
      if (xp >= 1000) return 'Core Operative';
      return 'Initiate';
    };

    const board = [
      { username: 'n3ur0h4ck', xp: 15420, level: 31, streak: 42, favoriteTopic: 'JavaScript', badges: ['CORE_HACKER', 'STREAK_MASTER'], createdAt: '2026-01-01' },
      { username: 'qu4ntum_m1nd', xp: 13850, level: 28, streak: 38, favoriteTopic: 'Python', badges: ['CORE_HACKER'], createdAt: '2026-02-15' },
      { username: 'c0d3_wr4ith', xp: 12100, level: 25, streak: 29, favoriteTopic: 'C++', badges: ['SPEED_RUNNER'], createdAt: '2026-03-10' },
      { username: 'syn4ps3', xp: 10900, level: 22, streak: 25, favoriteTopic: 'Rust', badges: [], createdAt: '2026-04-05' },
      { username: 'b1t_fl1p', xp: 9800, level: 20, streak: 21, favoriteTopic: 'SQL', badges: [], createdAt: '2026-04-20' },
      { username: 'z3r0_d4y', xp: 8500, level: 17, streak: 18, favoriteTopic: 'Networks', badges: [], createdAt: '2026-05-02' },
      { username: 'nul1_ptr', xp: 7200, level: 15, streak: 15, favoriteTopic: 'Go', badges: [], createdAt: '2026-05-15' },
      { username: 'm3m_l34k', xp: 6100, level: 13, streak: 12, favoriteTopic: 'Security', badges: [], createdAt: '2026-05-30' },
      { username: 'r00t_usr', xp: 5400, level: 11, streak: 10, favoriteTopic: 'Bash', badges: [], createdAt: '2026-06-11' },
      { username: 'p1x3l_ph4nt0m', xp: 4800, level: 10, streak: 8, favoriteTopic: 'HTML/CSS', badges: [], createdAt: '2026-06-25' },
    ];

    if (user) {
      if (!board.some(e => e.username === user.username)) {
        board.push({
          username: user.username,
          xp: user.xp || 0,
          level: user.level || 1,
          streak: user.streak || 0,
          favoriteTopic: 'JavaScript',
          badges: ['CORE_HACKER'],
          createdAt: user.createdAt || new Date().toISOString(),
        });
      }
    }

    board.forEach(e => {
      e.prestigeTier = getMockTier(e.xp);
    });

    board.sort((a, b) => b.xp - a.xp);
    board.forEach((entry, idx) => {
      entry.rank = idx + 1;
    });

    let currentUserRank = null;
    if (user) {
      const myIndex = board.findIndex(e => e.username === user.username);
      if (myIndex !== -1) {
        const myEntry = board[myIndex];
        const aheadEntry = myIndex > 0 ? board[myIndex - 1] : null;
        currentUserRank = {
          rank: myEntry.rank,
          username: myEntry.username,
          xp: myEntry.xp,
          xpToNext: aheadEntry ? (aheadEntry.xp - myEntry.xp) : 0,
          nextOperative: aheadEntry ? aheadEntry.username : null,
        };
      }
    }

    const search = queryParams.search ? queryParams.search.toLowerCase() : '';
    const tier = queryParams.tier ? queryParams.tier.toLowerCase() : 'all';

    const filteredBoard = board.filter(entry => {
      const matchSearch = entry.username.toLowerCase().includes(search);
      let matchTier = true;
      if (tier === 'legendary') matchTier = entry.xp >= 10000;
      else if (tier === 'neuro-hacker') matchTier = entry.xp >= 5000 && entry.xp < 10000;
      else if (tier === 'core') matchTier = entry.xp >= 1000 && entry.xp < 5000;
      else if (tier === 'initiate') matchTier = entry.xp < 1000;
      
      return matchSearch && matchTier;
    });

    return { success: true, data: filteredBoard, currentUserRank };
  }

  if (endpoint.match(/^\/leaderboard\/[^/]+$/)) {
    const quizId = endpoint.split('/').pop();
    const attempts = getStore('demo_attempts', []).filter(a => (a.quiz === quizId || a.quiz?._id === quizId) && a.status === 'completed');
    
    const board = attempts.map((a, i) => ({
      username: `operative_${i + 1}`, // In a real app, populate with actual user
      score: a.score || 0,
      accuracy: a.accuracy || 0,
      xpEarned: a.xpEarned || 0,
      completedAt: a.completedAt
    })).sort((a, b) => b.score - a.score || b.accuracy - a.accuracy);
    
    board.forEach((entry, i) => entry.rank = i + 1);
    return { success: true, data: board };
  }

  throw new Error(`[ERR] Unknown endpoint: ${endpoint}`);
}

// ═══════════════════════════════════════════════════
// PUBLIC API EXPORTS
// ═══════════════════════════════════════════════════

// Auth API
export const authAPI = {
  register: (userData) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  login: (credentials) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () =>
    apiFetch('/auth/me'),
};

// Parser Export
export { parseCustomQuestions };

// Quiz API
export const quizAPI = {
  checkHealth: async () => {
    try {
      const res = await fetch(`${API_URL}/health`);
      return await res.json();
    } catch (err) {
      return { status: 'OFFLINE', message: '[SYS] Backend connection refused.' };
    }
  },
  generate: (quizData) =>
    apiFetch('/quiz/generate', { method: 'POST', body: JSON.stringify(quizData) }),
  getById: (id) =>
    apiFetch(`/quiz/${id}`),
  getByShareCode: (code) =>
    apiFetch(`/quiz/share/${code}`),
  getPublic: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/quiz/public?${query}`);
  },
  getMine: () =>
    apiFetch('/quiz/my'),
};

// Attempt API
export const attemptAPI = {
  start: (quizId) =>
    apiFetch('/attempt/start', { method: 'POST', body: JSON.stringify({ quizId }) }),
  submitAnswer: (attemptId, answerData) =>
    apiFetch(`/attempt/${attemptId}/answer`, { method: 'PUT', body: JSON.stringify(answerData) }),
  getResults: (attemptId) =>
    apiFetch(`/attempt/${attemptId}/results`),
  getHistory: () =>
    apiFetch('/attempt/history'),
};

// Leaderboard API
export const leaderboardAPI = {
  getGlobal: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/leaderboard${query ? '?' + query : ''}`);
  },
  getByQuiz: (quizId) =>
    apiFetch(`/leaderboard/${quizId}`),
};

// Live-only fetch helper (classroom/institution workflows must never fabricate fake demo data)
async function liveApiFetch(endpoint, options = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('qf_token') : null;
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

// Institution API
export const institutionAPI = {
  create: (payload) =>
    liveApiFetch('/institutions', { method: 'POST', body: JSON.stringify(payload) }),
  list: () =>
    liveApiFetch('/institutions'),
  getById: (institutionId) =>
    liveApiFetch(`/institutions/${institutionId}`),
  update: (institutionId, payload) =>
    liveApiFetch(`/institutions/${institutionId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  listMembers: (institutionId) =>
    liveApiFetch(`/institutions/${institutionId}/members`),
  updateMember: (institutionId, memberId, payload) =>
    liveApiFetch(`/institutions/${institutionId}/members/${memberId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  removeMember: (institutionId, memberId) =>
    liveApiFetch(`/institutions/${institutionId}/members/${memberId}`, { method: 'DELETE' }),
  createInvitation: (institutionId, payload) =>
    liveApiFetch(`/institutions/${institutionId}/invitations`, { method: 'POST', body: JSON.stringify(payload) }),
  listInvitations: (institutionId) =>
    liveApiFetch(`/institutions/${institutionId}/invitations`),
  revokeInvitation: (institutionId, invitationId) =>
    liveApiFetch(`/institutions/${institutionId}/invitations/${invitationId}`, { method: 'DELETE' }),
  acceptInvitation: (token) =>
    liveApiFetch('/institutions/invitations/accept', { method: 'POST', body: JSON.stringify({ token }) }),
};

// Classroom API
export const classroomAPI = {
  create: (institutionId, payload) =>
    liveApiFetch(`/institutions/${institutionId}/classrooms`, { method: 'POST', body: JSON.stringify(payload) }),
  listByInstitution: (institutionId) =>
    liveApiFetch(`/institutions/${institutionId}/classrooms`),
  join: (classCode) =>
    liveApiFetch('/classrooms/join', { method: 'POST', body: JSON.stringify({ classCode }) }),
  getById: (classroomId) =>
    liveApiFetch(`/classrooms/${classroomId}`),
  update: (classroomId, payload) =>
    liveApiFetch(`/classrooms/${classroomId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  archive: (classroomId) =>
    liveApiFetch(`/classrooms/${classroomId}`, { method: 'DELETE' }),
  assignTeacher: (classroomId, teacherId) =>
    liveApiFetch(`/classrooms/${classroomId}/teachers`, { method: 'POST', body: JSON.stringify({ teacherId }) }),
  removeTeacher: (classroomId, teacherId) =>
    liveApiFetch(`/classrooms/${classroomId}/teachers/${teacherId}`, { method: 'DELETE' }),
  listStudents: (classroomId) =>
    liveApiFetch(`/classrooms/${classroomId}/students`),
  removeStudent: (classroomId, studentId) =>
    liveApiFetch(`/classrooms/${classroomId}/students/${studentId}`, { method: 'DELETE' }),
  listSubjects: (classroomId) =>
    liveApiFetch(`/classrooms/${classroomId}/subjects`),
  addSubject: (classroomId, subjectId) =>
    liveApiFetch(`/classrooms/${classroomId}/subjects`, { method: 'POST', body: JSON.stringify({ subjectId }) }),
  removeSubject: (classroomId, subjectId) =>
    liveApiFetch(`/classrooms/${classroomId}/subjects/${subjectId}`, { method: 'DELETE' }),
};

// Subject API
export const subjectAPI = {
  create: (institutionId, payload) =>
    liveApiFetch(`/institutions/${institutionId}/subjects`, { method: 'POST', body: JSON.stringify(payload) }),
  listByInstitution: (institutionId) =>
    liveApiFetch(`/institutions/${institutionId}/subjects`),
  update: (subjectId, payload) =>
    liveApiFetch(`/subjects/${subjectId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  archive: (subjectId) =>
    liveApiFetch(`/subjects/${subjectId}`, { method: 'DELETE' }),
};
