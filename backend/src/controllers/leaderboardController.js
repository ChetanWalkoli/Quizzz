const User = require('../models/User');
const Attempt = require('../models/Attempt');
const jwt = require('jsonwebtoken');

// @desc    Get global leaderboard
// @route   GET /api/leaderboard
exports.getGlobalLeaderboard = async (req, res) => {
  try {
    // 1. Identify current user optionally from Auth token
    let userId = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.id;
      } catch (err) {
        // Continue without authentication details
      }
    }

    // 2. Build filter query
    const query = {};

    if (req.query.tier) {
      const tier = req.query.tier.toLowerCase();
      if (tier === 'legendary') {
        query.xp = { $gte: 10000 };
      } else if (tier === 'neuro-hacker') {
        query.xp = { $gte: 5000, $lt: 10000 };
      } else if (tier === 'core') {
        query.xp = { $gte: 1000, $lt: 5000 };
      } else if (tier === 'initiate') {
        query.xp = { $lt: 1000 };
      }
    }

    if (req.query.search) {
      query.username = { $regex: req.query.search, $options: 'i' };
    }

    // 3. Fetch top operatives
    const users = await User.find(query)
      .sort({ xp: -1 })
      .limit(50)
      .select('username xp level streak badges favoriteTopic createdAt');

    // 4. Calculate actual global rank for each returned user
    const leaderboard = await Promise.all(
      users.map(async (user) => {
        const globalRank = await User.countDocuments({ xp: { $gt: user.xp } }) + 1;
        return {
          rank: globalRank,
          username: user.username,
          xp: user.xp,
          level: user.level,
          streak: user.streak,
          badges: user.badges || [],
          favoriteTopic: user.favoriteTopic || 'None Detected',
          prestigeTier: user.prestigeTier,
          createdAt: user.createdAt,
        };
      })
    );

    // 5. Gather current user's relative ranking if logged in
    let currentUserRank = null;
    if (userId) {
      const currentUser = await User.findById(userId).select('username xp level');
      if (currentUser) {
        const myRank = await User.countDocuments({ xp: { $gt: currentUser.xp } }) + 1;
        
        // Find the operative immediately ahead of us
        const aheadUser = await User.findOne({ xp: { $gt: currentUser.xp } })
          .sort({ xp: 1 }) // Smallest XP that is greater than ours
          .select('username xp');

        currentUserRank = {
          rank: myRank,
          username: currentUser.username,
          xp: currentUser.xp,
          xpToNext: aheadUser ? (aheadUser.xp - currentUser.xp) : 0,
          nextOperative: aheadUser ? aheadUser.username : null,
        };
      }
    }

    res.json({
      success: true,
      data: leaderboard,
      currentUserRank,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    Get quiz-specific leaderboard
// @route   GET /api/leaderboard/:quizId
exports.getQuizLeaderboard = async (req, res) => {
  try {
    const attempts = await Attempt.find({
      quiz: req.params.quizId,
      status: 'completed',
    })
      .populate('user', 'username')
      .sort({ accuracy: -1, completedAt: 1 })
      .limit(50);

    const leaderboard = attempts.map((attempt, index) => ({
      rank: index + 1,
      username: attempt.user ? attempt.user.username : 'ghost_operative',
      score: attempt.score,
      accuracy: attempt.accuracy,
      totalQuestions: attempt.totalQuestions,
      completedAt: attempt.completedAt,
    }));

    res.json({
      success: true,
      data: leaderboard,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};
