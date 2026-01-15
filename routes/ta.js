var express = require("express");
var router = express.Router();
const Activity = require("../models/activity");
const Lab = require("../models/labs");

router.get("/", async (req, res) => {
  try {
    const seats = await Activity.find().sort({ s_number: 1 });
    const labs = await Lab.find().sort({labNumber: 1 });
    res.render("ta_activity", { seats, labs});
  } catch (err) {
    console.error(err);
    res.render("ta_activity", { seats: [] });
  }
});

router.post("/done", async (req, res) => {
  const { seatNumber } = req.body;

  if (!seatNumber) {
    return res.json({ success: false, message: "ไม่มีหมายเลขที่นั่ง" });
  }

  try {
    await Activity.findOneAndUpdate(
      { s_number: seatNumber },
      { activity_status: "none", timestamp: null }
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: err.message });
  }
});

router.post("/clear-all", async (req, res) => {
  try {
    const activeSeats = await Activity.find({
      activity_status: { $in: ["question", "check", "waiting"] },
    });

    const clearedCount = activeSeats.length;

    const updateResult = await Activity.updateMany(
      {
        activity_status: { $in: ["question", "check", "waiting"] },
      },
      {
        activity_status: "none",
        timestamp: null,
      }
    );

    if (updateResult.acknowledged) {
      res.json({
        success: true,
        message: `ล้างคิวทั้งหมดเรียบร้อยแล้ว (${clearedCount} คิว)`,
        clearedCount: clearedCount,
      });
    } else {
      res.json({
        success: false,
        message: "ไม่สามารถล้างคิวได้",
      });
    }
  } catch (err) {
    console.error("Error in clear-all:", err);
    res.json({
      success: false,
      message: "เกิดข้อผิดพลาดในการล้างคิว",
      error: err.message,
    });
  }
});

router.get("/queue-count", async (req, res) => {
  try {
    const count = await Activity.countDocuments({
      activity_status: { $in: ["question", "check", "waiting"] },
    });

    res.json({ success: true, count });
  } catch (err) {
    console.error("Error getting queue count:", err);
    res.json({ success: false, count: 0 });
  }
});

module.exports = router;
