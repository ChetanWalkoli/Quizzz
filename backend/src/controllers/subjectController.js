const Subject = require('../models/Subject');

// @desc    Create a subject in an institution (admin only)
// @route   POST /api/institutions/:institutionId/subjects
exports.createSubject = async (req, res) => {
  try {
    const { name, code, description } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Subject name must be between 2 and 100 characters.',
      });
    }

    if (!code || typeof code !== 'string' || code.trim().length < 2 || code.trim().length > 20) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Subject code must be between 2 and 20 characters.',
      });
    }

    const cleanCode = code.trim().toUpperCase();
    const existing = await Subject.findOne({ institution: req.institution._id, code: cleanCode });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: '[ERR] A subject with this code already exists in this institution.',
      });
    }

    const subject = await Subject.create({
      institution: req.institution._id,
      name: name.trim(),
      code: cleanCode,
      description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: subject });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: '[ERR] Duplicate subject code.' });
    }
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    List active subjects in an institution (any active member)
// @route   GET /api/institutions/:institutionId/subjects
exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({
      institution: req.institution._id,
      status: 'active',
    })
      .sort({ code: 1 })
      .lean();

    res.json({ success: true, data: subjects });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Update subject (admin only)
// @route   PATCH /api/subjects/:subjectId
exports.updateSubject = async (req, res) => {
  try {
    const { name, code, description } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        return res.status(400).json({
          success: false,
          error: '[ERR] Subject name must be between 2 and 100 characters.',
        });
      }
      req.subject.name = name.trim();
    }

    if (code !== undefined) {
      if (typeof code !== 'string' || code.trim().length < 2 || code.trim().length > 20) {
        return res.status(400).json({
          success: false,
          error: '[ERR] Subject code must be between 2 and 20 characters.',
        });
      }
      req.subject.code = code.trim().toUpperCase();
    }

    if (description !== undefined) {
      req.subject.description = typeof description === 'string' ? description.trim().slice(0, 500) : '';
    }

    await req.subject.save();
    res.json({ success: true, data: req.subject });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: '[ERR] Duplicate subject code.' });
    }
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Archive subject safely (admin only)
// @route   DELETE /api/subjects/:subjectId
exports.archiveSubject = async (req, res) => {
  try {
    req.subject.status = 'archived';
    await req.subject.save();
    res.json({ success: true, message: '[OK] Subject archived.', data: req.subject });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};
