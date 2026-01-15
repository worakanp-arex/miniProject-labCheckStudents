const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  user_id: String,
  username: String,
  password: String
});

module.exports = mongoose.model("users", userSchema, "users");


