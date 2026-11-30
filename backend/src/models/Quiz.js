const mongoose = require('mongoose');
const crypto = require('crypto');

const SHARE_CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const SHARE_CODE_LENGTH = 6;

function generateSecureShareCode() {
  let code = '';
  for (let i = 0; i < SHARE_CODE_LENGTH; i++) {
    code += SHARE_CODE_CHARS[crypto.randomInt(0, SHARE_CODE_CHARS.length)];
  }
  return code;
}

const questionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
  },
  options: [{
    type: String,
    required: true,
  }],
  correct: {
    type: Number,
    required: true,
    min: 0,
    max: 3,
  },
  explanation: {
    type: String,
    default: '',
  },
});

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Quiz title is required'],
    trim: true,
  },
  topic: {
    type: String,
    required: [true, 'Topic is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
  questions: [questionSchema],
  questionCount: {
    type: Number,
    default: 10,
  },
  timePerQuestion: {
    type: Number,
    default: 30, // seconds
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isPublic: {
    type: Boolean,
    default: true,
  },
  shareCode: {
    type: String,
    unique: true,
    sparse: true,
  },
  totalAttempts: {
    type: Number,
    default: 0,
  },
  averageScore: {
    type: Number,
    default: 0,
  },
  tags: [{
    type: String,
  }],
}, {
  timestamps: true,
});

// Generate cryptographically secure, collision-checked share code
quizSchema.pre('save', async function(next) {
  if (!this.shareCode) {
    const QuizModel = this.constructor;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateSecureShareCode();
      const exists = await QuizModel.exists({ shareCode: candidate });
      if (!exists) {
        this.shareCode = candidate;
        break;
      }
    }
    if (!this.shareCode) {
      return next(new Error('Failed to generate unique share code'));
    }
  }
  next();
});

quizSchema.index({ isPublic: 1, createdAt: -1 });
quizSchema.index({ isPublic: 1, difficulty: 1, createdAt: -1 });
quizSchema.index({ creator: 1, createdAt: -1 });

const Quiz = mongoose.model('Quiz', quizSchema);
Quiz.generateSecureShareCode = generateSecureShareCode;
module.exports = Quiz;
