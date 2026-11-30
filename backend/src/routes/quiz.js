const express = require('express');
const router = express.Router();
const {
  generateQuiz,
  getQuiz,
  getQuizByShareCode,
  getPublicQuizzes,
  getMyQuizzes,
} = require('../controllers/quizController');
const { protect, optionalAuth } = require('../middleware/auth');
const { aiLimiter, shareCodeLimiter } = require('../middleware/rateLimiter');

router.post('/generate', protect, aiLimiter, generateQuiz);
router.get('/public', getPublicQuizzes);
router.get('/my', protect, getMyQuizzes);
router.get('/share/:code', shareCodeLimiter, optionalAuth, getQuizByShareCode);
router.get('/:id', optionalAuth, getQuiz);

module.exports = router;
