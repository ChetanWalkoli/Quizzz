const mongoose = require('mongoose');
const Classroom = require('../models/Classroom');
const ClassroomTeacher = require('../models/ClassroomTeacher');
const ClassroomEnrollment = require('../models/ClassroomEnrollment');
const ClassroomSubject = require('../models/ClassroomSubject');
const InstitutionMembership = require('../models/InstitutionMembership');
const Subject = require('../models/Subject');

// @desc    Create a classroom in an institution (admin only)
// @route   POST /api/institutions/:institutionId/classrooms
exports.createClassroom = async (req, res) => {
  try {
    const { name, academicYear, description } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Classroom name must be between 2 and 100 characters.',
      });
    }

    const classroom = await Classroom.create({
      institution: req.institution._id,
      name: name.trim(),
      academicYear: typeof academicYear === 'string' ? academicYear.trim().slice(0, 30) : '',
      description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: classroom });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    List classrooms in an institution scoped to user's role
// @route   GET /api/institutions/:institutionId/classrooms
exports.getInstitutionClassrooms = async (req, res) => {
  try {
    const { role } = req.membership;
    const instId = req.institution._id;

    let classrooms = [];
    if (role === 'admin') {
      classrooms = await Classroom.find({ institution: instId, status: 'active' })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      // For teachers AND students, merge both assigned and enrolled classrooms
      // so a teacher assigned to Classroom A who is also enrolled as a student
      // in Classroom B sees both.
      const [assignments, enrollments] = await Promise.all([
        ClassroomTeacher.find({
          institution: instId,
          teacher: req.user._id,
        }).select('classroom').lean(),
        ClassroomEnrollment.find({
          institution: instId,
          student: req.user._id,
          status: 'active',
        }).select('classroom').lean(),
      ]);
      const idSet = new Set();
      assignments.forEach((a) => idSet.add(a.classroom.toString()));
      enrollments.forEach((e) => idSet.add(e.classroom.toString()));
      const ids = [...idSet];
      classrooms = ids.length > 0
        ? await Classroom.find({ _id: { $in: ids }, institution: instId, status: 'active' })
            .sort({ createdAt: -1 })
            .lean()
        : [];
    }

    res.json({ success: true, data: classrooms });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Get single classroom details
// @route   GET /api/classrooms/:classroomId
exports.getClassroom = async (req, res) => {
  try {
    const [teachers, subjects] = await Promise.all([
      ClassroomTeacher.find({ classroom: req.classroom._id })
        .populate('teacher', 'username email')
        .lean(),
      ClassroomSubject.find({ classroom: req.classroom._id })
        .populate('subject', 'name code description status')
        .lean(),
    ]);

    const classroomObj = req.classroom.toObject();
    // Hide join classCode from students unless needed? Actually students already used it; keep or expose to admin/teacher
    res.json({
      success: true,
      data: {
        ...classroomObj,
        myRole: req.membership.role,
        isAssignedTeacher: req.isAssignedTeacher,
        isEnrolledStudent: req.isEnrolledStudent,
        teachers: teachers.map((t) => t.teacher).filter(Boolean),
        subjects: subjects
          .map((s) => s.subject)
          .filter((s) => s && s.status === 'active'),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Update classroom (admin only)
// @route   PATCH /api/classrooms/:classroomId
exports.updateClassroom = async (req, res) => {
  try {
    const { name, academicYear, description } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        return res.status(400).json({
          success: false,
          error: '[ERR] Classroom name must be between 2 and 100 characters.',
        });
      }
      req.classroom.name = name.trim();
    }
    if (academicYear !== undefined) {
      req.classroom.academicYear = typeof academicYear === 'string' ? academicYear.trim().slice(0, 30) : '';
    }
    if (description !== undefined) {
      req.classroom.description = typeof description === 'string' ? description.trim().slice(0, 500) : '';
    }

    await req.classroom.save();
    res.json({ success: true, data: req.classroom });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Archive classroom safely (admin only)
// @route   DELETE /api/classrooms/:classroomId
exports.archiveClassroom = async (req, res) => {
  try {
    req.classroom.status = 'archived';
    await req.classroom.save();
    res.json({ success: true, message: '[OK] Classroom archived.', data: req.classroom });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Assign an active institution teacher to a classroom (admin only)
// @route   POST /api/classrooms/:classroomId/teachers
exports.assignTeacher = async (req, res) => {
  try {
    const { teacherId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid teacher ID.' });
    }

    const teacherMembership = await InstitutionMembership.findOne({
      institution: req.classroom.institution,
      user: teacherId,
      role: 'teacher',
      status: 'active',
    });

    if (!teacherMembership) {
      return res.status(400).json({
        success: false,
        error: '[ERR] User must be an active teacher in this institution.',
      });
    }

    const existing = await ClassroomTeacher.findOne({
      classroom: req.classroom._id,
      teacher: teacherId,
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Teacher is already assigned to this classroom.',
      });
    }

    const assignment = await ClassroomTeacher.create({
      institution: req.classroom.institution,
      classroom: req.classroom._id,
      teacher: teacherId,
      assignedBy: req.user._id,
    });

    res.status(201).json({ success: true, data: assignment });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Remove a teacher from a classroom (admin only)
// @route   DELETE /api/classrooms/:classroomId/teachers/:teacherId
exports.removeTeacher = async (req, res) => {
  try {
    const { teacherId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid teacher ID.' });
    }

    const deleted = await ClassroomTeacher.findOneAndDelete({
      classroom: req.classroom._id,
      teacher: teacherId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, error: '[ERR] Teacher assignment not found.' });
    }

    res.json({ success: true, message: '[OK] Teacher removed from classroom.' });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Join a classroom using classCode (supports re-enrollment of removed records)
// @route   POST /api/classrooms/join
exports.joinClassroom = async (req, res) => {
  try {
    const rawCode = req.body?.classCode;
    if (!rawCode || typeof rawCode !== 'string' || rawCode.trim().length < 4) {
      return res.status(400).json({ success: false, error: '[ERR] Valid class code is required.' });
    }

    const classCode = rawCode.trim().toUpperCase();
    const classroom = await Classroom.findOne({ classCode, status: 'active' });
    if (!classroom) {
      return res.status(404).json({ success: false, error: '[ERR] Classroom not found for this code.' });
    }

    // Ensure user has active institution membership atomically (auto-create student membership if none)
    let membership;
    try {
      membership = await InstitutionMembership.findOneAndUpdate(
        { institution: classroom.institution, user: req.user._id },
        {
          $setOnInsert: {
            institution: classroom.institution,
            user: req.user._id,
            role: 'student',
            status: 'active',
          },
        },
        { upsert: true, new: true }
      );
    } catch (memErr) {
      if (memErr.code === 11000) {
        membership = await InstitutionMembership.findOne({
          institution: classroom.institution,
          user: req.user._id,
        });
      } else {
        throw memErr;
      }
    }

    if (membership && membership.status === 'suspended') {
      return res.status(403).json({
        success: false,
        error: '[ERR] Your membership in this institution is suspended.',
      });
    }

    if (membership && membership.status === 'pending') {
      membership = await InstitutionMembership.findOneAndUpdate(
        { _id: membership._id, status: 'pending' },
        { $set: { status: 'active' } },
        { new: true }
      ) || membership;
    }

    const existingEnrollment = await ClassroomEnrollment.findOne({
      classroom: classroom._id,
      student: req.user._id,
    });

    if (existingEnrollment) {
      if (existingEnrollment.status === 'active') {
        return res.status(400).json({
          success: false,
          error: '[ERR] You are already enrolled in this classroom.',
        });
      }

      // Atomically reactivate removed or pending enrollment while preserving history
      const reactivated = await ClassroomEnrollment.findOneAndUpdate(
        { _id: existingEnrollment._id, status: { $ne: 'active' } },
        {
          $set: { status: 'active', enrolledAt: new Date(), removedAt: null },
          $push: { history: { action: 'reenrolled', at: new Date(), by: req.user._id } },
        },
        { new: true }
      );

      if (!reactivated) {
        return res.status(400).json({
          success: false,
          error: '[ERR] You are already enrolled in this classroom.',
        });
      }

      return res.status(200).json({
        success: true,
        message: '[OK] Re-enrolled in classroom.',
        data: { classroom, enrollment: reactivated },
      });
    }

    let enrollment;
    try {
      enrollment = await ClassroomEnrollment.create({
        institution: classroom.institution,
        classroom: classroom._id,
        student: req.user._id,
        status: 'active',
        history: [{ action: 'enrolled', at: new Date(), by: req.user._id }],
      });
    } catch (enrollErr) {
      if (enrollErr.code === 11000) {
        return res.status(400).json({
          success: false,
          error: '[ERR] You are already enrolled in this classroom.',
        });
      }
      throw enrollErr;
    }

    res.status(201).json({
      success: true,
      message: '[OK] Enrolled in classroom.',
      data: { classroom, enrollment },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Get enrolled students in a classroom (admin or assigned teacher only)
// @route   GET /api/classrooms/:classroomId/students
exports.getClassroomStudents = async (req, res) => {
  try {
    const enrollments = await ClassroomEnrollment.find({
      classroom: req.classroom._id,
      status: 'active',
    })
      .populate('student', 'username email')
      .sort({ enrolledAt: -1 })
      .lean();

    const students = enrollments.map((e) => ({
      enrollmentId: e._id,
      studentId: e.student?._id,
      username: e.student?.username,
      email: e.student?.email,
      enrolledAt: e.enrolledAt,
      status: e.status,
    }));

    res.json({ success: true, data: students });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Remove student from classroom safely (preserves enrollment history)
// @route   DELETE /api/classrooms/:classroomId/students/:studentId
exports.removeClassroomStudent = async (req, res) => {
  try {
    const { studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid student ID.' });
    }

    const enrollment = await ClassroomEnrollment.findOne({
      classroom: req.classroom._id,
      student: studentId,
      status: 'active',
    });

    if (!enrollment) {
      return res.status(404).json({ success: false, error: '[ERR] Active student enrollment not found.' });
    }

    enrollment.status = 'removed';
    enrollment.removedAt = new Date();
    enrollment.history.push({
      action: 'removed',
      at: new Date(),
      by: req.user._id,
    });
    await enrollment.save();

    res.json({ success: true, message: '[OK] Student removed from classroom.' });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Link an institution subject to a classroom (admin or assigned teacher)
// @route   POST /api/classrooms/:classroomId/subjects
exports.addClassroomSubject = async (req, res) => {
  try {
    const { subjectId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid subject ID.' });
    }

    const subject = await Subject.findById(subjectId);
    if (!subject || subject.status === 'archived') {
      return res.status(404).json({ success: false, error: '[ERR] Subject not found.' });
    }

    // Prevent cross-institution subject linking
    if (subject.institution.toString() !== req.classroom.institution.toString()) {
      return res.status(403).json({
        success: false,
        error: '[ERR] Forbidden: subject belongs to a different institution.',
      });
    }

    const existing = await ClassroomSubject.findOne({
      classroom: req.classroom._id,
      subject: subject._id,
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Subject is already linked to this classroom.',
      });
    }

    const link = await ClassroomSubject.create({
      institution: req.classroom.institution,
      classroom: req.classroom._id,
      subject: subject._id,
      addedBy: req.user._id,
    });

    res.status(201).json({ success: true, data: link });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    List subjects linked to a classroom
// @route   GET /api/classrooms/:classroomId/subjects
exports.getClassroomSubjects = async (req, res) => {
  try {
    const links = await ClassroomSubject.find({ classroom: req.classroom._id })
      .populate('subject')
      .lean();

    const subjects = links
      .map((l) => l.subject)
      .filter((s) => s && s.status === 'active');

    res.json({ success: true, data: subjects });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Unlink subject from a classroom (admin or assigned teacher)
// @route   DELETE /api/classrooms/:classroomId/subjects/:subjectId
exports.removeClassroomSubject = async (req, res) => {
  try {
    const { subjectId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid subject ID.' });
    }

    const deleted = await ClassroomSubject.findOneAndDelete({
      classroom: req.classroom._id,
      subject: subjectId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, error: '[ERR] Classroom subject link not found.' });
    }

    res.json({ success: true, message: '[OK] Subject unlinked from classroom.' });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};
