const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false,
  },
  avatar: {
    type: String,
    default: '',
  },
  xp: {
    type: Number,
    default: 0,
  },
  level: {
    type: Number,
    default: 1,
  },
  streak: {
    type: Number,
    default: 0,
  },
  lastActive: {
    type: Date,
    default: Date.now,
  },
  quizzesCreated: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
  }],
  quizzesTaken: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Attempt',
  }],
  weakAreas: [{
    topic: String,
    accuracy: Number,
  }],
  badges: [{
    type: String, // e.g. 'CORE_HACKER', 'STREAK_MASTER', 'SPEED_RUNNER'
  }],
  favoriteTopic: {
    type: String,
    default: 'None Detected',
  },
}, {
  timestamps: true,
});

// Indexes for high-performance ranking queries
userSchema.index({ xp: -1 });
userSchema.index({ level: -1 });

// Virtual for Prestige Tier based on XP
userSchema.virtual('prestigeTier').get(function() {
  if (this.xp >= 10000) return 'Legendary Elite';
  if (this.xp >= 5000) return 'Neuro-Hacker';
  if (this.xp >= 1000) return 'Core Operative';
  return 'Initiate';
});

// Configure JSON serialization to include virtuals
userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Calculate level from XP
userSchema.methods.calculateLevel = function() {
  this.level = Math.floor(this.xp / 500) + 1;
  return this.level;
};

// Add XP
userSchema.methods.addXP = async function(points) {
  this.xp += points;
  this.calculateLevel();
  await this.save();
};

module.exports = mongoose.model('User', userSchema);
