var express = require("express");
var router = express.Router();
const Seat = require("../models/seat");
const Student = require("../models/student");

router.get("/", async (req, res) => {
  try {
    const selectedSeat = req.query.seat;

    if (!selectedSeat) {
      return res.redirect("/");
    }

    res.render("check", {
      selectedSeat: selectedSeat,
      error: false,
    });
  } catch (error) {
    console.error("Error:", error);
    res.render("check", {
      selectedSeat: req.query.seat || "",
      error: "เกิดข้อผิดพลาดในระบบ",
    });
  }
});

router.post("/check-in", async (req, res) => {
  try {
    const { student_id, seat_number } = req.body;

    if (!student_id || !seat_number) {
      return res.render("check", {
        selectedSeat: seat_number || "",
        error: "กรุณากรอกรหัสนักศึกษา",
      });
    }

    const studentIdRegex = /^[0-9]{9}-[0-9]{1}$/;
    if (!studentIdRegex.test(student_id)) {
      return res.render("check", {
        selectedSeat: seat_number,
        error: "รูปแบบรหัสนักศึกษาไม่ถูกต้อง กรุณากรอกในรูปแบบ 663380594-8",
      });
    }

    const cleanStudentId = student_id.replace("-", ""); 

    const existingStudent = await Student.findOne({
      $or: [{ student_id: student_id }, { student_id: cleanStudentId }],
    });

    if (!existingStudent) {
      return res.render("check", {
        selectedSeat: seat_number,
        error: "ไม่พบรหัสนักศึกษาในระบบ กรุณาตรวจสอบรหัสนักศึกษา",
      });
    }

    const seat = await Seat.findOne({ s_number: parseInt(seat_number) });

    if (!seat) {
      return res.render("check", {
        selectedSeat: seat_number,
        error: "ไม่พบที่นั่งในระบบ",
      });
    }

    if (seat.seat_status) {
      return res.render("check", {
        selectedSeat: seat_number,
        error: "ที่นั่งนี้ถูกจองแล้ว",
      });
    }

    const alreadyCheckedIn = await Seat.findOne({
      seat_status: true,
      $or: [
        { student_id: student_id },
        { student_id: cleanStudentId },
        { student_id: existingStudent.student_id },
      ],
    });

    if (alreadyCheckedIn) {
      return res.render("check", {
        selectedSeat: seat_number,
        error: "นักศึกษาท่านนี้เช็คชื่อแล้ว",
      });
    }

    await Seat.findOneAndUpdate(
      { s_number: parseInt(seat_number) },
      {
        seat_status: true,
        student_id: student_id, 
        student_name: existingStudent.student_name,
        check_in_time: new Date(),
      }
    );
    req.session.activityData = {
      seat: seat_number,
      studentId: existingStudent.student_id,
      studentName: existingStudent.student_name,
    };

    console.log(
      `เช็คชื่อสำเร็จ: ${existingStudent.student_name} ที่นั่ง ${seat_number}`
    );

    res.redirect("/activity");

  } catch (error) {
    console.error("Error during check-in:", error);
    res.render("check", {
      selectedSeat: req.body.seat_number || "",
      error: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});


module.exports = router;
