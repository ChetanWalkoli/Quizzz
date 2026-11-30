const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: '[ERR] User already exists with that email or username.',
      });
    }

    // Create user
    const user = await User.create({
      username,
      email,
      password,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: '[OK] User registered successfully.',
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          xp: user.xp,
          level: user.level,
          streak: user.streak,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Please provide email and password.',
      });
    }

    // Find user with password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: '[ERR] Invalid credentials.',
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: '[ERR] Invalid credentials.',
      });
    }

    // Update streak
    const now = new Date();
    const lastActive = new Date(user.lastActive);
    const diffDays = Math.floor((now - lastActive) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      user.streak += 1;
    } else if (diffDays > 1) {
      user.streak = 1;
    }
    user.lastActive = now;
    await user.save();

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: '[OK] Login successful.',
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          xp: user.xp,
          level: user.level,
          streak: user.streak,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('quizzesCreated', 'title topic difficulty')
      .populate({
        path: 'quizzesTaken',
        populate: { path: 'quiz', select: 'title topic' },
      });

    res.json({
      success: true,
      data: {
        id: user._id,
        username: user.username,
        email: user.email,
        xp: user.xp,
        level: user.level,
        streak: user.streak,
        lastActive: user.lastActive,
        quizzesCreated: user.quizzesCreated,
        quizzesTaken: user.quizzesTaken,
        weakAreas: user.weakAreas,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};
