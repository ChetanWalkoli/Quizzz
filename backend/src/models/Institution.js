const mongoose = require('mongoose');

const institutionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Institution name is required'],
    trim: true,
    minlength: [2, 'Institution name must be at least 2 characters'],
    maxlength: [100, 'Institution name cannot exceed 100 characters'],
  },
  slug: {
    type: String,
    required: [true, 'Institution slug is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens only'],
    minlength: [2, 'Slug must be at least 2 characters'],
    maxlength: [60, 'Slug cannot exceed 60 characters'],
  },
  description: {
    type: String,
    default: '',
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  logo: {
    type: String,
    default: '',
    trim: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
  },
}, {
  timestamps: true,
});

institutionSchema.index({ owner: 1 });
institutionSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Institution', institutionSchema);
