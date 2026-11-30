const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { requireSubjectAdmin } = require('../middleware/classroomAuth');
const { updateSubject, archiveSubject } = require('../controllers/subjectController');

router.patch('/:subjectId', protect, requireSubjectAdmin, updateSubject);
router.delete('/:subjectId', protect, requireSubjectAdmin, archiveSubject);

module.exports = router;
