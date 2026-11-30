const mongoose = require('mongoose');

const classroomTeacherSchema = new mongoose.Schema({
  institution: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    required: true,
  },
  classroom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classroom',
    required: true,
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

classroomTeacherSchema.index({ classroom: 1, teacher: 1 }, { unique: true });
classroomTeacherSchema.index({ institution: 1, teacher: 1 });

module.exports = mongoose.model('ClassroomTeacher', classroomTeacherSchema);
