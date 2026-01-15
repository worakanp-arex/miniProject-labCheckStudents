var express = require("express");
var router = express.Router();
const Activity = require("../models/activity");
const Seat = require("../models/seat");
const LabSubmission = require("../models/labsubmission");

router.get("/", async (req, res) => {
  try {
    const seats = await Activity.find().sort({ s_number: 1 });
    const activityData = req.session.activityData || null;

    console.log("GET /activity - activityData:", activityData);

    res.render("activity", {
      seats,
      activityData,
      studentName: activityData ? activityData.studentName : "",
    });
  } catch (err) {
    console.error(err);
    res.render("activity", { seats: [], activityData: null, studentName: "" });
  }
});

router.post("/update-seat", async (req, res) => {
  console.log("POST /activity/update-seat ถูกเรียกแล้ว");
  console.log("Body ที่ได้รับ:", req.body);

  const { seatNumber, status, studentId, studentName } = req.body;

  if (!seatNumber) {
    return res.json({ success: false, message: "ไม่มีหมายเลขที่นั่ง" });
  }

  try {
    const updated = await Activity.findOneAndUpdate(
      { s_number: seatNumber },
      {
        activity_status: status,
        student_id: studentId || "",
        student_name: studentName || "",
        timestamp: Date.now(),
      },
      { upsert: true, new: true } 
    );

    console.log("อัปเดตสำเร็จ:", updated);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: err.message });
  }
});

router.get("/logout", async (req, res) => {
  try {
    const activityData = req.session.activityData;

    if (activityData && activityData.seat != null) {
      const seatNumber = activityData.seat;

      const delRes = await Activity.deleteOne({ s_number: seatNumber });
      console.log(`Activity.deleteOne result for seat ${seatNumber}:`, delRes);

      const seatUpdate = await Seat.findOneAndUpdate(
        { s_number: seatNumber },
        { seat_status: false },
        { new: true }
      );
      console.log(`Seat updated for seat ${seatNumber}:`, seatUpdate);
    }


    req.session.destroy((err) => {
      if (err) {
        console.error("Session destroy error:", err);
        return res.redirect("/");
      }

      res.clearCookie("connect.sid", { path: "/" });
      return res.redirect("/");
    });
  } catch (err) {
    console.error("Logout error:", err);
    return res.redirect("/");
  }
});


router.get("/score/me", async (req, res) => {
  try {
    const activityData = req.session.activityData;
    const studentId = activityData.studentId; 
    const submissions = await LabSubmission.find({ studentId })
      .populate("labId")
      .populate("sublabId"); 

    const labsMap = {};
    submissions.forEach(sub => {
      const labId = sub.labId._id.toString();
      if (!labsMap[labId]) {
        labsMap[labId] = {
          labNumber: sub.labId.labNumber,
          title: sub.labId.title,
          week: sub.labId.week,
          sublabs: [],
          totalScore: 0,
          maxTotalScore: 0
        };
      }
      const maxScore = sub.sublabId?.maxScore || 10; 
      labsMap[labId].sublabs.push({
        title: sub.sublabId?.title,
        score: sub.score,
        maxScore
      });
      labsMap[labId].totalScore += sub.score;
      labsMap[labId].maxTotalScore += maxScore;
    });

    const labs = Object.values(labsMap);

    res.render("check_scores", { labs });

  } catch (err) {
    console.error(err);
    res.status(500).send("เกิดข้อผิดพลาดในการโหลดคะแนน");
  }
});


module.exports = router;
