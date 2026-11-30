const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const { calculateXPReward, analyzeWeakAreas } = require('../services/quizService');

// @desc    Start a quiz attempt
// @route   POST /api/attempt/start
exports.startAttempt = async (req, res) => {
  try {
    const { quizId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Invalid quiz ID.',
      });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        error: '[ERR] Quiz not found.',
      });
    }

    if (!quiz.isPublic && quiz.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: '[ERR] Unauthorized to access this private quiz.',
      });
    }

    // Check for existing in-progress attempt
    const existingAttempt = await Attempt.findOne({
      user: req.user._id,
      quiz: quizId,
      status: 'in_progress',
    });

    if (existingAttempt) {
      return res.json({
        success: true,
        message: '[OK] Resuming existing attempt.',
        data: {
          attemptId: existingAttempt._id,
          answeredCount: existingAttempt.answers.length,
          totalQuestions: existingAttempt.totalQuestions,
        },
      });
    }

    const attempt = await Attempt.create({
      user: req.user._id,
      quiz: quizId,
      totalQuestions: quiz.questions.length,
    });

    res.status(201).json({
      success: true,
      message: '[OK] Quiz attempt started.',
      data: {
        attemptId: attempt._id,
        totalQuestions: attempt.totalQuestions,
        timePerQuestion: quiz.timePerQuestion,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    Submit an answer
// @route   PUT /api/attempt/:id/answer
exports.submitAnswer = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Invalid attempt ID.',
      });
    }

    const { questionIndex, selected } = req.body;
    const attempt = await Attempt.findById(req.params.id);

    if (!attempt) {
      return res.status(404).json({
        success: false,
        error: '[ERR] Attempt not found.',
      });
    }

    if (attempt.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: '[ERR] Unauthorized.',
      });
    }

    if (attempt.status !== 'in_progress') {
      return res.status(400).json({
        success: false,
        error: '[ERR] Attempt already completed or expired.',
      });
    }

    const quiz = await Quiz.findById(attempt.quiz);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        error: '[ERR] Quiz not found.',
      });
    }

    // Server-side deadline enforcement (do not trust client timeTaken)
    const timePerQuestion = quiz.timePerQuestion || 30;
    const graceSeconds = 15; // network/UI transition buffer across the attempt
    const maxAllowedMs = (attempt.totalQuestions * timePerQuestion + graceSeconds) * 1000;
    const elapsedTotalMs = Date.now() - new Date(attempt.startedAt).getTime();

    if (elapsedTotalMs > maxAllowedMs) {
      attempt.status = 'abandoned';
      await attempt.save();
      return res.status(400).json({
        success: false,
        error: '[ERR] Quiz time limit exceeded. Submission rejected.',
      });
    }

    if (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= quiz.questions.length) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Invalid question index.',
      });
    }

    if (!Number.isInteger(selected) || selected < -1 || selected > 3) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Invalid answer selection.',
      });
    }

    const question = quiz.questions[questionIndex];

    const isCorrect = selected === question.correct;

    // Compute server-derived timeTaken for analytics instead of trusting client input
    const previousTimeSum = attempt.answers.reduce((sum, a) => sum + (a.timeTaken || 0), 0);
    const serverTimeTaken = Math.max(
      0,
      Math.min(timePerQuestion, Math.round(elapsedTotalMs / 1000) - previousTimeSum)
    );

    // Atomically append answer only if attempt is still in_progress and questionIndex hasn't been answered
    const updatedAttempt = await Attempt.findOneAndUpdate(
      {
        _id: attempt._id,
        user: req.user._id,
        status: 'in_progress',
        'answers.questionIndex': { $ne: questionIndex },
      },
      {
        $push: {
          answers: {
            questionIndex,
            selected,
            correct: isCorrect,
            timeTaken: serverTimeTaken,
          },
        },
      },
      { new: true }
    );

    if (!updatedAttempt) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Question already answered or attempt completed.',
      });
    }

    let finalAttempt = updatedAttempt;

    // Check if quiz is complete and atomically transition status to prevent double XP on concurrent requests
    if (updatedAttempt.answers.length >= updatedAttempt.totalQuestions) {
      const results = updatedAttempt.calculateResults();
      const xpReward = calculateXPReward(
        results.accuracy,
        quiz.difficulty
      );

      const completedAttempt = await Attempt.findOneAndUpdate(
        {
          _id: updatedAttempt._id,
          status: 'in_progress',
        },
        {
          $set: {
            status: 'completed',
            completedAt: new Date(),
            score: results.score,
            accuracy: results.accuracy,
            xpEarned: xpReward,
          },
        },
        { new: true }
      );

      if (completedAttempt) {
        finalAttempt = completedAttempt;

        // Award XP once
        await req.user.addXP(xpReward);
        await User.findByIdAndUpdate(req.user._id, {
          $addToSet: { quizzesTaken: completedAttempt._id },
        });

        // Update quiz stats
        const allAttempts = await Attempt.find({ quiz: quiz._id, status: 'completed' });
        quiz.totalAttempts = allAttempts.length;
        quiz.averageScore = Math.round(
          allAttempts.reduce((sum, a) => sum + a.accuracy, 0) / allAttempts.length
        );
        await quiz.save();
      }
    }

    res.json({
      success: true,
      data: {
        correct: isCorrect,
        correctAnswer: question.correct,
        explanation: question.explanation,
        progress: `${finalAttempt.answers.length}/${finalAttempt.totalQuestions}`,
        isComplete: finalAttempt.status === 'completed',
        ...(finalAttempt.status === 'completed' && {
          score: finalAttempt.score,
          accuracy: finalAttempt.accuracy,
          xpEarned: finalAttempt.xpEarned,
        }),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    Get attempt results
// @route   GET /api/attempt/:id/results
exports.getResults = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Invalid attempt ID.',
      });
    }

    const attempt = await Attempt.findById(req.params.id)
      .populate({
        path: 'quiz',
        select: 'title topic difficulty questions timePerQuestion',
      });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        error: '[ERR] Attempt not found.',
      });
    }

    if (attempt.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: '[ERR] Unauthorized.',
      });
    }

    if (attempt.status !== 'completed') {
      return res.status(403).json({
        success: false,
        error: '[ERR] Results are only available after completing the attempt.',
      });
    }

    res.json({
      success: true,
      data: {
        attempt,
        analytics: {
          totalTime: attempt.answers.reduce((sum, a) => sum + a.timeTaken, 0),
          avgTimePerQuestion: attempt.answers.length > 0
            ? Math.round(attempt.answers.reduce((sum, a) => sum + a.timeTaken, 0) / attempt.answers.length)
            : 0,
          fastestAnswer: attempt.answers.length > 0 ? Math.min(...attempt.answers.map(a => a.timeTaken)) : 0,
          slowestAnswer: attempt.answers.length > 0 ? Math.max(...attempt.answers.map(a => a.timeTaken)) : 0,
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

// @desc    Get user's attempt history
// @route   GET /api/attempt/history
exports.getHistory = async (req, res) => {
  try {
    const attempts = await Attempt.find({ user: req.user._id, status: 'completed' })
      .populate('quiz', 'title topic difficulty')
      .sort({ createdAt: -1 })
      .limit(20);

    const weakAreas = analyzeWeakAreas(attempts);

    res.json({
      success: true,
      data: {
        attempts,
        weakAreas,
        stats: {
          totalAttempts: attempts.length,
          completedAttempts: attempts.filter(a => a.status === 'completed').length,
          averageAccuracy: attempts.length > 0
            ? Math.round(attempts.reduce((sum, a) => sum + a.accuracy, 0) / attempts.length)
            : 0,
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
