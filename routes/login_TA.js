var express = require("express");
var router = express.Router();
const User = require("../models/users");
const Activity = require("../models/activity");
const Seat = require("../models/seat");

router.get("/", (req, res) => {
  res.render("login_TA");
});


router.post("/check-in", async (req, res) => {
try {
    const { username, password } = req.body;
    const user = await User.findOne({ username, password });

    if (!user) {
      return res.render("login_TA", {
        error: "Username หรือ Password ไม่ถูกต้อง"
      });
    }

    req.session.user = {
      id: user._id,
      username: user.username
    };
    return res.redirect("/ta");

  } catch (error) {
    console.error("Error during check-in:", error);
    res.render("login_TA", {
      error: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

module.exports = router;