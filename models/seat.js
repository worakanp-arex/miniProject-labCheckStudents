const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema({
  s_number: Number,
  seat_status: Boolean,
  student_id: { type: String, default: null },
  student_name: { type: String, default: null },
  check_in_time: { type: Date, default: null },
  activity_status: { type: String, default: 'none' } 
});

module.exports = mongoose.model("seat", seatSchema, "seat");