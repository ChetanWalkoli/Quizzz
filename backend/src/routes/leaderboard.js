const express = require('express');
const router = express.Router();
const {
  getGlobalLeaderboard,
  getQuizLeaderboard,
} = require('../controllers/leaderboardController');

router.get('/', getGlobalLeaderboard);
router.get('/:quizId', getQuizLeaderboard);

module.exports = router;
