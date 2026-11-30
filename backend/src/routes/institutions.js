const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { requireInstitutionMember } = require('../middleware/classroomAuth');
const { institutionCreateLimiter, invitationLimiter } = require('../middleware/rateLimiter');
const {
  createInstitution,
  getMyInstitutions,
  getInstitution,
  updateInstitution,
  getMembers,
  updateMember,
  removeMember,
  createInvitation,
  getInvitations,
  revokeInvitation,
  acceptInvitation,
} = require('../controllers/institutionController');
const { createClassroom, getInstitutionClassrooms } = require('../controllers/classroomController');
const { createSubject, getSubjects } = require('../controllers/subjectController');

// Specific routes MUST precede parameterized :institutionId routes
router.post('/invitations/accept', protect, invitationLimiter, acceptInvitation);

router.post('/', protect, institutionCreateLimiter, createInstitution);
router.get('/', protect, getMyInstitutions);

router.get('/:institutionId', protect, requireInstitutionMember(), getInstitution);
router.patch('/:institutionId', protect, requireInstitutionMember(['admin']), updateInstitution);

// Memberships
router.get('/:institutionId/members', protect, requireInstitutionMember(['admin']), getMembers);
router.patch('/:institutionId/members/:memberId', protect, requireInstitutionMember(['admin']), updateMember);
router.delete('/:institutionId/members/:memberId', protect, requireInstitutionMember(['admin']), removeMember);

// Invitations
router.post('/:institutionId/invitations', protect, invitationLimiter, requireInstitutionMember(['admin']), createInvitation);
router.get('/:institutionId/invitations', protect, requireInstitutionMember(['admin']), getInvitations);
router.delete('/:institutionId/invitations/:invitationId', protect, requireInstitutionMember(['admin']), revokeInvitation);

// Institution Classrooms & Subjects
router.post('/:institutionId/classrooms', protect, requireInstitutionMember(['admin']), createClassroom);
router.get('/:institutionId/classrooms', protect, requireInstitutionMember(), getInstitutionClassrooms);

router.post('/:institutionId/subjects', protect, requireInstitutionMember(['admin']), createSubject);
router.get('/:institutionId/subjects', protect, requireInstitutionMember(), getSubjects);

module.exports = router;
