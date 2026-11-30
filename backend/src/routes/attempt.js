const express = require('express');
const router = express.Router();
const {
  startAttempt,
  submitAnswer,
  getResults,
  getHistory,
} = require('../controllers/attemptController');
const { protect } = require('../middleware/auth');

router.post('/start', protect, startAttempt);
router.put('/:id/answer', protect, submitAnswer);
router.get('/:id/results', protect, getResults);
router.get('/history', protect, getHistory);

module.exports = router;
