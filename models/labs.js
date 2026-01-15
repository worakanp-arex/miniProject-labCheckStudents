const mongoose = require('mongoose');

const LabSchema = new mongoose.Schema({
  labNumber: {
    type: Number,
    required: true,
    unique: true 
  },
  week: { type: Number, required: true },
  title: {
    type: String,
    required: true  
  },
  
  status: {
    type: String,
    enum: ['draft', 'published', 'closed'],
    default: 'draft'
  },
  
  totalScore: {
    type: Number,
    default: 0
  },
  
}, {
  timestamps: true
});
LabSchema.methods.startGrading = async function() {
  this.status = 'published';
  return await this.save();
};

LabSchema.methods.completeGrading = async function() {
  this.status = 'closed';
  return await this.save();
};


LabSchema.methods.calculateTotalScore = async function() {
  const LabProblem = mongoose.model('sublabs');
  const problems = await LabProblem.find({ labId: this._id });
  this.totalScore = problems.reduce((sum, problem) => sum + problem.maxScore, 0);
  return await this.save();
};

module.exports = mongoose.model('labs', LabSchema);