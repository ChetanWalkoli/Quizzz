const mongoose = require('mongoose');

const classroomSubjectSchema = new mongoose.Schema({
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
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true,
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

classroomSubjectSchema.index({ classroom: 1, subject: 1 }, { unique: true });
classroomSubjectSchema.index({ institution: 1, classroom: 1 });

module.exports = mongoose.model('ClassroomSubject', classroomSubjectSchema);
