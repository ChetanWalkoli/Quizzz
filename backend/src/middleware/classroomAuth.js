const mongoose = require('mongoose');
const Institution = require('../models/Institution');
const InstitutionMembership = require('../models/InstitutionMembership');
const Classroom = require('../models/Classroom');
const ClassroomTeacher = require('../models/ClassroomTeacher');
const ClassroomEnrollment = require('../models/ClassroomEnrollment');
const Subject = require('../models/Subject');

function requireValidObjectId(id, label = 'ID') {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Verify authenticated user has an active membership (optionally with specific roles) in :institutionId
 */
function requireInstitutionMember(allowedRoles = ['admin', 'teacher', 'student']) {
  return async (req, res, next) => {
    try {
      const { institutionId } = req.params;
      if (!requireValidObjectId(institutionId)) {
        return res.status(400).json({ success: false, error: '[ERR] Invalid institution ID.' });
      }

      const institution = await Institution.findById(institutionId);
      if (!institution || institution.status === 'archived') {
        return res.status(404).json({ success: false, error: '[ERR] Institution not found.' });
      }

      const membership = await InstitutionMembership.findOne({
        institution: institutionId,
        user: req.user._id,
        status: 'active',
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          error: '[ERR] Unauthorized: active institution membership required.',
        });
      }

      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({
          success: false,
          error: '[ERR] Forbidden: insufficient institution permissions.',
        });
      }

      req.institution = institution;
      req.membership = membership;
      next();
    } catch (error) {
      res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
    }
  };
}

/**
 * Verify authenticated user is authorized for :classroomId within its institution
 */
function requireClassroomAccess({
  allowAdmin = true,
  allowAssignedTeacher = false,
  allowEnrolledStudent = false,
  allowArchived = false,
} = {}) {
  return async (req, res, next) => {
    try {
      const { classroomId } = req.params;
      if (!requireValidObjectId(classroomId)) {
        return res.status(400).json({ success: false, error: '[ERR] Invalid classroom ID.' });
      }

      const classroom = await Classroom.findById(classroomId);
      if (!classroom || (!allowArchived && classroom.status === 'archived')) {
        return res.status(404).json({ success: false, error: '[ERR] Classroom not found.' });
      }

      const membership = await InstitutionMembership.findOne({
        institution: classroom.institution,
        user: req.user._id,
        status: 'active',
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          error: '[ERR] Unauthorized: you do not belong to this institution.',
        });
      }

      const isAdmin = membership.role === 'admin';
      // Check both teacher assignments AND student enrollment regardless of
      // membership role, so a user who is a teacher in Classroom A can also be
      // recognised as an enrolled student in Classroom B within the same institution.
      const [teacherAssignment, studentEnrollment] = await Promise.all([
        ClassroomTeacher.exists({ classroom: classroom._id, teacher: req.user._id }),
        ClassroomEnrollment.exists({
          classroom: classroom._id,
          student: req.user._id,
          status: 'active',
        }),
      ]);

      const isAssignedTeacher = Boolean(teacherAssignment);
      const isEnrolledStudent = Boolean(studentEnrollment);

      const permitted =
        (allowAdmin && isAdmin) ||
        (allowAssignedTeacher && isAssignedTeacher) ||
        (allowEnrolledStudent && isEnrolledStudent);

      if (!permitted) {
        return res.status(403).json({
          success: false,
          error: '[ERR] Forbidden: you do not have access to this classroom.',
        });
      }

      req.classroom = classroom;
      req.membership = membership;
      req.isAdmin = isAdmin;
      req.isAssignedTeacher = isAssignedTeacher;
      req.isEnrolledStudent = isEnrolledStudent;
      next();
    } catch (error) {
      res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
    }
  };
}

/**
 * Verify authenticated user is an active admin of the institution owning :subjectId
 */
async function requireSubjectAdmin(req, res, next) {
  try {
    const { subjectId } = req.params;
    if (!requireValidObjectId(subjectId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid subject ID.' });
    }

    const subject = await Subject.findById(subjectId);
    if (!subject || subject.status === 'archived') {
      return res.status(404).json({ success: false, error: '[ERR] Subject not found.' });
    }

    const membership = await InstitutionMembership.findOne({
      institution: subject.institution,
      user: req.user._id,
      status: 'active',
      role: 'admin',
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        error: '[ERR] Forbidden: institution admin access required.',
      });
    }

    req.subject = subject;
    req.membership = membership;
    next();
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
}

module.exports = {
  requireInstitutionMember,
  requireClassroomAccess,
  requireSubjectAdmin,
};
