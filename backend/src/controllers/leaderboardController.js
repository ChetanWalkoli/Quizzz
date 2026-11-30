const mongoose = require('mongoose');
const User = require('../models/User');
const Attempt = require('../models/Attempt');

function getPrestigeTier(xp) {
  if (xp >= 10000) return 'Legendary Elite';
  if (xp >= 5000) return 'Neuro-Hacker';
  if (xp >= 1000) return 'Core Operative';
  return 'Initiate';
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// @desc    Get global leaderboard
// @route   GET /api/leaderboard
exports.getGlobalLeaderboard = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : null;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    // Build filter query
    const query = {};

    if (req.query.tier) {
      const tier = String(req.query.tier).toLowerCase();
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
      query.username = { $regex: escapeRegex(String(req.query.search).trim()), $options: 'i' };
    }

    // Fetch paginated operatives with lean projection
    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ xp: -1 })
        .skip(skip)
        .limit(limit)
        .select('username xp level streak badges favoriteTopic createdAt')
        .lean(),
      User.countDocuments(query),
    ]);

    // Compute exact global rank for all returned users in a single aggregation (eliminates N+1)
    let rankByXp = new Map();
    if (users.length > 0) {
      const minXp = users[users.length - 1].xp;
      const xpBuckets = await User.aggregate([
        { $match: { xp: { $gt: minXp } } },
        { $group: { _id: '$xp', count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
      ]);

      let higherCount = 0;
      for (const bucket of xpBuckets) {
        rankByXp.set(bucket._id, higherCount + 1);
        higherCount += bucket.count;
      }
      if (!rankByXp.has(minXp)) {
        rankByXp.set(minXp, higherCount + 1);
      }
    }

    const leaderboard = users.map((user) => ({
      rank: rankByXp.get(user.xp) || 1,
      username: user.username,
      xp: user.xp,
      level: user.level,
      streak: user.streak,
      badges: user.badges || [],
      favoriteTopic: user.favoriteTopic || 'None Detected',
      prestigeTier: getPrestigeTier(user.xp),
      createdAt: user.createdAt,
    }));

    // Gather current user's relative ranking if logged in
    let currentUserRank = null;
    if (userId) {
      const currentUser = await User.findById(userId).select('username xp level').lean();
      if (currentUser) {
        const [higherCount, aheadUser] = await Promise.all([
          User.countDocuments({ xp: { $gt: currentUser.xp } }),
          User.findOne({ xp: { $gt: currentUser.xp } })
            .sort({ xp: 1 })
            .select('username xp')
            .lean(),
        ]);

        currentUserRank = {
          rank: higherCount + 1,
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
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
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
    if (!mongoose.Types.ObjectId.isValid(req.params.quizId)) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Invalid quiz ID.',
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const filter = {
      quiz: req.params.quizId,
      status: 'completed',
    };

    const [attempts, total] = await Promise.all([
      Attempt.find(filter)
        .populate('user', 'username')
        .sort({ accuracy: -1, completedAt: 1 })
        .skip(skip)
        .limit(limit)
        .select('user score accuracy totalQuestions completedAt')
        .lean(),
      Attempt.countDocuments(filter),
    ]);

    const leaderboard = attempts.map((attempt, index) => ({
      rank: skip + index + 1,
      username: attempt.user ? attempt.user.username : 'ghost_operative',
      score: attempt.score,
      accuracy: attempt.accuracy,
      totalQuestions: attempt.totalQuestions,
      completedAt: attempt.completedAt,
    }));

    res.json({
      success: true,
      data: leaderboard,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};
