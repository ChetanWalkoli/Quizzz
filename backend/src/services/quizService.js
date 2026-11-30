const Quiz = require('../models/Quiz');

/**
 * Calculate adaptive difficulty based on user's past performance
 */
function calculateAdaptiveDifficulty(attempts) {
  if (!attempts || attempts.length === 0) return 'medium';

  const recentAttempts = attempts.slice(-5);
  const avgAccuracy = recentAttempts.reduce((sum, a) => sum + a.accuracy, 0) / recentAttempts.length;

  if (avgAccuracy >= 85) return 'hard';
  if (avgAccuracy >= 55) return 'medium';
  return 'easy';
}

/**
 * Calculate XP reward based on quiz performance
 */
function calculateXPReward(accuracy, difficulty, timeBonus = false) {
  const difficultyMultiplier = {
    easy: 1,
    medium: 1.5,
    hard: 2,
  };

  let baseXP = Math.round(accuracy * 1.5);
  baseXP = Math.round(baseXP * (difficultyMultiplier[difficulty] || 1));

  if (timeBonus) {
    baseXP = Math.round(baseXP * 1.2);
  }

  // Bonus XP for perfect score
  if (accuracy === 100) {
    baseXP += 50;
  }

  return baseXP;
}

/**
 * Analyze weak areas from attempt history
 */
function analyzeWeakAreas(attempts) {
  const topicAccuracy = {};

  attempts.forEach(attempt => {
    if (attempt.quiz && attempt.quiz.topic) {
      const topic = attempt.quiz.topic;
      if (!topicAccuracy[topic]) {
        topicAccuracy[topic] = { total: 0, correct: 0 };
      }
      topicAccuracy[topic].total += attempt.totalQuestions || 0;
      topicAccuracy[topic].correct += attempt.score || 0;
    }
  });

  return Object.entries(topicAccuracy)
    .map(([topic, data]) => ({
      topic,
      accuracy: Math.round((data.correct / data.total) * 100),
      attempts: data.total,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);
}

module.exports = {
  calculateAdaptiveDifficulty,
  calculateXPReward,
  analyzeWeakAreas,
};
