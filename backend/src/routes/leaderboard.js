const express = require('express');
const router = express.Router();
const {
  getGlobalLeaderboard,
  getQuizLeaderboard,
} = require('../controllers/leaderboardController');

const { optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, getGlobalLeaderboard);
router.get('/:quizId', getQuizLeaderboard);

module.exports = router;
