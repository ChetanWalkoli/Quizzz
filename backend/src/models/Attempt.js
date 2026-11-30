const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionIndex: {
    type: Number,
    required: true,
  },
  selected: {
    type: Number,
    required: true,
  },
  correct: {
    type: Boolean,
    required: true,
  },
  timeTaken: {
    type: Number,
    default: 0, // seconds
  },
});

const attemptSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  quiz: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true,
  },
  answers: [answerSchema],
  score: {
    type: Number,
    default: 0,
  },
  totalQuestions: {
    type: Number,
    required: true,
  },
  accuracy: {
    type: Number,
    default: 0,
  },
  xpEarned: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'abandoned'],
    default: 'in_progress',
  },
  startedAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

// Calculate score and accuracy
attemptSchema.methods.calculateResults = function() {
  const correctAnswers = this.answers.filter(a => a.correct).length;
  this.score = correctAnswers;
  this.accuracy = this.totalQuestions > 0 
    ? Math.round((correctAnswers / this.totalQuestions) * 100) 
    : 0;
  
  // XP calculation based on accuracy and difficulty
  const baseXP = this.accuracy >= 80 ? 100 : this.accuracy >= 60 ? 75 : 50;
  this.xpEarned = Math.round(baseXP * (this.accuracy / 100));
  
  return { score: this.score, accuracy: this.accuracy, xpEarned: this.xpEarned };
};

attemptSchema.index({ user: 1, status: 1, createdAt: -1 });
attemptSchema.index({ user: 1, quiz: 1, status: 1 });
attemptSchema.index({ quiz: 1, status: 1, accuracy: -1, completedAt: 1 });

module.exports = mongoose.model('Attempt', attemptSchema);
