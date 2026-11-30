const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { requireClassroomAccess } = require('../middleware/classroomAuth');
const { classroomJoinLimiter } = require('../middleware/rateLimiter');
const {
  getClassroom,
  updateClassroom,
  archiveClassroom,
  assignTeacher,
  removeTeacher,
  joinClassroom,
  getClassroomStudents,
  removeClassroomStudent,
  addClassroomSubject,
  getClassroomSubjects,
  removeClassroomSubject,
} = require('../controllers/classroomController');

// Specific route MUST precede parameterized :classroomId routes
router.post('/join', protect, classroomJoinLimiter, joinClassroom);

router.get(
  '/:classroomId',
  protect,
  requireClassroomAccess({ allowAdmin: true, allowAssignedTeacher: true, allowEnrolledStudent: true }),
  getClassroom
);
router.patch(
  '/:classroomId',
  protect,
  requireClassroomAccess({ allowAdmin: true }),
  updateClassroom
);
router.delete(
  '/:classroomId',
  protect,
  requireClassroomAccess({ allowAdmin: true }),
  archiveClassroom
);

// Teacher assignments (admin only)
router.post(
  '/:classroomId/teachers',
  protect,
  requireClassroomAccess({ allowAdmin: true }),
  assignTeacher
);
router.delete(
  '/:classroomId/teachers/:teacherId',
  protect,
  requireClassroomAccess({ allowAdmin: true }),
  removeTeacher
);

// Student roster (admin or assigned teacher only)
router.get(
  '/:classroomId/students',
  protect,
  requireClassroomAccess({ allowAdmin: true, allowAssignedTeacher: true }),
  getClassroomStudents
);
router.delete(
  '/:classroomId/students/:studentId',
  protect,
  requireClassroomAccess({ allowAdmin: true, allowAssignedTeacher: true }),
  removeClassroomStudent
);

// Classroom subjects (admin or assigned teacher to modify; enrolled student can view)
router.post(
  '/:classroomId/subjects',
  protect,
  requireClassroomAccess({ allowAdmin: true, allowAssignedTeacher: true }),
  addClassroomSubject
);
router.get(
  '/:classroomId/subjects',
  protect,
  requireClassroomAccess({ allowAdmin: true, allowAssignedTeacher: true, allowEnrolledStudent: true }),
  getClassroomSubjects
);
router.delete(
  '/:classroomId/subjects/:subjectId',
  protect,
  requireClassroomAccess({ allowAdmin: true, allowAssignedTeacher: true }),
  removeClassroomSubject
);

module.exports = router;
