const rateLimit = require('express-rate-limit');

const isTest = process.env.NODE_ENV === 'test';

// General API requests limiter (100 requests per 15 mins; relaxed in test)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: isTest ? 2000 : 100, 
  message: {
    success: false,
    error: '[SYS] Excessive request traffic detected. Rate limit exceeded.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Authentication rate limiter (15 login/register attempts per 15 mins; relaxed in test)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 500 : 15,
  message: {
    success: false,
    error: '[SYS] Excessive login activity. Access corridor locked for 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// AI generation rate limiter (5 quiz generations per hour) - protects OpenRouter API Key
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    error: '[SYS] AI core cooldown active. Maximum 5 quiz generations per hour exceeded.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Share code lookup rate limiter (30 requests per 15 mins)
const shareCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    error: '[SYS] Excessive share-code lookup attempts. Please wait 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Institution creation rate limiter (10 per hour; relaxed in test)
const institutionCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isTest ? 500 : 10,
  message: {
    success: false,
    error: '[SYS] Institution creation rate limit exceeded. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Invitation creation & acceptance limiter (30 per 15 mins; relaxed in test)
const invitationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 500 : 30,
  message: {
    success: false,
    error: '[SYS] Excessive invitation requests. Please wait 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Classroom join-code rate limiter (20 attempts per 15 mins; relaxed in test)
const classroomJoinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 500 : 20,
  message: {
    success: false,
    error: '[SYS] Excessive classroom join attempts. Please wait 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  generalLimiter,
  authLimiter,
  aiLimiter,
  shareCodeLimiter,
  institutionCreateLimiter,
  invitationLimiter,
  classroomJoinLimiter,
};
