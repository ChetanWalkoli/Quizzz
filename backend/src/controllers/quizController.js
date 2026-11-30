const mongoose = require('mongoose');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const { generateQuizQuestions, validateQuizInputs } = require('../services/aiService');
const { terminalLog } = require('../utils/helpers');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeQuizForViewer(quiz, viewerId) {
  const quizObj = typeof quiz.toObject === 'function' ? quiz.toObject() : { ...quiz };
  const creatorId = quizObj.creator?._id ? quizObj.creator._id.toString() : quizObj.creator?.toString();
  const isCreator = Boolean(viewerId && creatorId && creatorId === viewerId.toString());

  if (isCreator) {
    return quizObj;
  }

  return {
    ...quizObj,
    questions: Array.isArray(quizObj.questions)
      ? quizObj.questions.map((q) => ({
          _id: q._id,
          question: q.question,
          options: q.options,
        }))
      : [],
  };
}

// @desc    Generate a new quiz using AI
// @route   POST /api/quiz/generate
exports.generateQuiz = async (req, res) => {
  try {
    const { topic, difficulty, questionCount, timePerQuestion, isPublic, context } = req.body;

    const validated = validateQuizInputs({
      topic,
      difficulty: difficulty || 'medium',
      questionCount: questionCount !== undefined ? questionCount : 10,
      context: context || '',
    });

    const parsedTimePerQuestion = timePerQuestion !== undefined ? Number(timePerQuestion) : 30;
    if (!Number.isInteger(parsedTimePerQuestion) || parsedTimePerQuestion < 5 || parsedTimePerQuestion > 300) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Time per question must be an integer between 5 and 300 seconds.',
      });
    }

    terminalLog('AI', `Generating ${validated.questionCount} ${validated.difficulty} questions on "${validated.topic}"...`);

    // Generate questions with AI
    const questions = await generateQuizQuestions(
      validated.topic,
      validated.difficulty,
      validated.questionCount,
      validated.context
    );

    // Create quiz
    const quiz = await Quiz.create({
      title: `${validated.topic} - ${validated.difficulty.toUpperCase()} Challenge`,
      topic: validated.topic,
      difficulty: validated.difficulty,
      questions,
      questionCount: questions.length,
      timePerQuestion: parsedTimePerQuestion,
      creator: req.user._id,
      isPublic: isPublic !== false,
    });

    // Update user's created quizzes
    await User.findByIdAndUpdate(req.user._id, {
      $push: { quizzesCreated: quiz._id },
    });

    terminalLog('AI', `Quiz generated successfully: ${quiz._id} [${quiz.shareCode}]`);

    res.status(201).json({
      success: true,
      message: '[OK] Quiz generated successfully.',
      data: {
        id: quiz._id,
        title: quiz.title,
        topic: quiz.topic,
        difficulty: quiz.difficulty,
        questionCount: quiz.questions.length,
        timePerQuestion: quiz.timePerQuestion,
        shareCode: quiz.shareCode,
        isPublic: quiz.isPublic,
      },
    });
  } catch (error) {
    terminalLog('ERR', error.message);
    const status = error.statusCode || 500;
    res.status(status).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    Get quiz by ID
// @route   GET /api/quiz/:id
exports.getQuiz = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Invalid quiz ID.',
      });
    }

    const quiz = await Quiz.findById(req.params.id)
      .populate('creator', 'username');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        error: '[ERR] Quiz not found.',
      });
    }

    const creatorId = quiz.creator?._id ? quiz.creator._id.toString() : quiz.creator?.toString();
    const isCreator = Boolean(req.user && creatorId && creatorId === req.user._id.toString());

    if (!quiz.isPublic && !isCreator) {
      return res.status(403).json({
        success: false,
        error: '[ERR] Unauthorized to access this private quiz.',
      });
    }

    res.json({
      success: true,
      data: sanitizeQuizForViewer(quiz, req.user?._id),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    Get quiz by share code
// @route   GET /api/quiz/share/:code
exports.getQuizByShareCode = async (req, res) => {
  try {
    const normalizedCode = (req.params.code || '').trim().toUpperCase();
    const quiz = await Quiz.findOne({ shareCode: normalizedCode })
      .populate('creator', 'username');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        error: '[ERR] Quiz not found.',
      });
    }

    res.json({
      success: true,
      data: sanitizeQuizForViewer(quiz, req.user?._id),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `[ERR] ${error.message}`,
    });
  }
};

// @desc    List public quizzes
// @route   GET /api/quiz/public
exports.getPublicQuizzes = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { isPublic: true };

    if (req.query.difficulty) {
      filter.difficulty = req.query.difficulty;
    }
    if (req.query.topic) {
      filter.topic = { $regex: escapeRegex(String(req.query.topic).trim()), $options: 'i' };
    }

    const [quizzes, total] = await Promise.all([
      Quiz.find(filter)
        .populate('creator', 'username')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-questions')
        .lean(),
      Quiz.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: quizzes,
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

// @desc    Get user's created quizzes
// @route   GET /api/quiz/my
exports.getMyQuizzes = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { creator: req.user._id };

    const [quizzes, total] = await Promise.all([
      Quiz.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-questions')
        .lean(),
      Quiz.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: quizzes,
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
