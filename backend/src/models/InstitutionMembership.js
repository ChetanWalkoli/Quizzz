const mongoose = require('mongoose');

const institutionMembershipSchema = new mongoose.Schema({
  institution: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student'],
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'pending', 'suspended'],
    default: 'active',
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

institutionMembershipSchema.index({ institution: 1, user: 1 }, { unique: true });
institutionMembershipSchema.index({ user: 1, status: 1 });
institutionMembershipSchema.index({ institution: 1, role: 1, status: 1 });

module.exports = mongoose.model('InstitutionMembership', institutionMembershipSchema);
