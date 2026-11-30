const mongoose = require('mongoose');

const enrollmentHistorySchema = new mongoose.Schema({
  action: {
    type: String,
    enum: ['enrolled', 'removed', 'reenrolled'],
    required: true,
  },
  at: {
    type: Date,
    default: Date.now,
  },
  by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, { _id: false });

const classroomEnrollmentSchema = new mongoose.Schema({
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
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'pending', 'removed'],
    default: 'active',
  },
  enrolledAt: {
    type: Date,
    default: Date.now,
  },
  removedAt: {
    type: Date,
    default: null,
  },
  history: [enrollmentHistorySchema],
}, {
  timestamps: true,
});

classroomEnrollmentSchema.index({ classroom: 1, student: 1 }, { unique: true });
classroomEnrollmentSchema.index({ student: 1, status: 1 });
classroomEnrollmentSchema.index({ institution: 1, classroom: 1, status: 1 });

module.exports = mongoose.model('ClassroomEnrollment', classroomEnrollmentSchema);
