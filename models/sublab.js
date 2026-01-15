const mongoose = require('mongoose');

const LabProblemSchema = new mongoose.Schema({
  labId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'labs',
    required: true
  },
  
  problemNumber: {
    type: Number,
    required: true
  },

  title: {
    type: String,
    required: true
  },

  description: {
    type: String,
    default: ''
  },

  maxScore: {
    type: Number,
    required: true,
    min: 0
  }
}, {
  timestamps: true
});

LabProblemSchema.index({ labId: 1, problemNumber: 1 }, { unique: true });

module.exports = mongoose.model('sublabs', LabProblemSchema);