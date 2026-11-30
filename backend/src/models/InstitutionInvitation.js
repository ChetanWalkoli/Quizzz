const mongoose = require('mongoose');
const crypto = require('crypto');

const institutionInvitationSchema = new mongoose.Schema({
  institution: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    required: true,
  },
  email: {
    type: String,
    required: [true, 'Invitee email is required'],
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student'],
    required: true,
  },
  tokenHash: {
    type: String,
    required: true,
    unique: true,
    select: false,
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'revoked', 'expired'],
    default: 'pending',
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  acceptedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  acceptedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

institutionInvitationSchema.index({ institution: 1, email: 1, status: 1 });
institutionInvitationSchema.index({ expiresAt: 1 });

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function generateInvitationToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return { rawToken, tokenHash: hashToken(rawToken) };
}

const InstitutionInvitation = mongoose.model('InstitutionInvitation', institutionInvitationSchema);
InstitutionInvitation.hashToken = hashToken;
InstitutionInvitation.generateInvitationToken = generateInvitationToken;
module.exports = InstitutionInvitation;
