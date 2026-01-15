const mongoose = require('mongoose');

const LabSubmissionSchema = new mongoose.Schema({
  studentId: { type: String, ref: 'student_id', required: true },
  labId: { type: mongoose.Schema.Types.ObjectId, ref: 'labs', required: true },
  sublabId: { type: mongoose.Schema.Types.ObjectId, ref: 'sublabs', required: true },
  answer: { type: String, default: '' },
  score: { type: Number, default: 0 },
  status: { type: String, enum: ['submitted', 'graded'], default: 'submitted' },
}, { timestamps: true });

LabSubmissionSchema.index({ studentId: 1, labId: 1, sublabId: 1 }, { unique: true });
module.exports = mongoose.model('labsubmission', LabSubmissionSchema);
