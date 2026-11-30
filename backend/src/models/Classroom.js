const mongoose = require('mongoose');
const crypto = require('crypto');

const CLASS_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CLASS_CODE_LENGTH = 8;

function generateSecureClassCode() {
  let code = '';
  for (let i = 0; i < CLASS_CODE_LENGTH; i++) {
    code += CLASS_CODE_CHARS[crypto.randomInt(0, CLASS_CODE_CHARS.length)];
  }
  return code;
}

const classroomSchema = new mongoose.Schema({
  institution: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Classroom name is required'],
    trim: true,
    minlength: [2, 'Classroom name must be at least 2 characters'],
    maxlength: [100, 'Classroom name cannot exceed 100 characters'],
  },
  classCode: {
    type: String,
    unique: true,
    uppercase: true,
    trim: true,
  },
  academicYear: {
    type: String,
    default: '',
    trim: true,
    maxlength: [30, 'Academic year cannot exceed 30 characters'],
  },
  description: {
    type: String,
    default: '',
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

classroomSchema.index({ institution: 1, status: 1, createdAt: -1 });

classroomSchema.pre('save', async function(next) {
  if (!this.classCode) {
    const ClassroomModel = this.constructor;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateSecureClassCode();
      const exists = await ClassroomModel.exists({ classCode: candidate });
      if (!exists) {
        this.classCode = candidate;
        break;
      }
    }
    if (!this.classCode) {
      return next(new Error('Failed to generate unique class code'));
    }
  }
  next();
});

const Classroom = mongoose.model('Classroom', classroomSchema);
Classroom.generateSecureClassCode = generateSecureClassCode;
module.exports = Classroom;
