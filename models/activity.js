const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema({
  s_number: { type: Number, required: true, unique: true }, 
  student_id: { type: String, default: "" },                
  student_name: { type: String, default: "" },              
  activity_status: { type: String, default: "none" },       
  timestamp: { type: Date, default: Date.now } 
});

module.exports = mongoose.model("Activity", activitySchema);
