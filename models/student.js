const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  student_id: String,
  student_name: String,
  student_major: String,
  student_section: Number,
  student_bonus_points:Number
});

module.exports = mongoose.model("students", studentSchema, "students");

