var express = require("express");
var router = express.Router();

const Lab = require("../models/labs");
const SubLab = require("../models/sublab");
const LabSubmission = require("../models/labsubmission");
const Student = require("../models/student");

router.get("/", async (req, res) => {
  try {
    const labs = await Lab.find().sort({ labNumber: 1 });

    const labsWithDetails = await Promise.all(
      labs.map(async (lab) => {
        const sublabs = await SubLab.find({ labId: lab._id }).sort({
          problemNumber: 1,
        });

        const totalStudents = await Student.countDocuments();
        const studentsWithGrades = await LabSubmission.distinct("studentId", {
          labId: lab._id,
          status: "graded",
        });
        const totalGraded = await LabSubmission.countDocuments({
          labId: lab._id,
          status: "graded",
        });

        const totalPossibleGrades = totalStudents * sublabs.length;

        const problemProgress = await Promise.all(
          sublabs.map(async (sublab) => {
            const gradedCount = await LabSubmission.countDocuments({
              labId: lab._id,
              problemId: sublab._id,
              status: "graded",
            });
            return {
              problemNumber: sublab.problemNumber,
              gradedCount,
              totalStudents,
              percentage:
                totalStudents > 0 ? (gradedCount / totalStudents) * 100 : 0,
            };
          })
        );

        return {
          ...lab.toObject(),
          sublabs,
          stats: {
            studentsWithGrades: studentsWithGrades.length,
            studentsWithoutGrades: totalStudents - studentsWithGrades.length,
            totalGraded,
            totalPossibleGrades,
            totalStudents,
            progressPercentage:
              totalPossibleGrades > 0
                ? (totalGraded / totalPossibleGrades) * 100
                : 0,
          },
          problemProgress,
        };
      })
    );

    res.render("lab", {
      labs: labsWithDetails,
      sublabs: [],
      title: "รายการ Lab ทั้งหมด",
    });
  } catch (error) {
    console.error("Error fetching labs:", error);
    res.render("lab", {
      labs: [],
      title: "รายการ Lab ทั้งหมด",
      error: "เกิดข้อผิดพลาดในการโหลดข้อมูล",
    });
  }
});

router.get("/lab_list", async (req, res) => {
  try {
    const labs = await Lab.find().sort({ labNumber: 1 });

    const labsWithSublabs = await Promise.all(
      labs.map(async (lab) => {
        const sublabs = await SubLab.find({ labId: lab._id }).sort({
          problemNumber: 1,
        });
        return {
          ...lab.toObject(),
          sublabs, 
        };
      })
    );

    res.render("lab_list", { labs: labsWithSublabs });
  } catch (err) {
    console.error(err);
    res.render("lab_list", { labs: [] });
  }
});

router.get("/create", (req, res) => {
  res.render("create_lab", {
    title: "สร้าง Lab ใหม่",
    labs: null,
    sublabs: [],
  });
});

router.post("/create", async (req, res) => {
  try {
    const { labNumber, title, description, week, problems } = req.body;

    if (!labNumber || !title || !week) {
      return res.json({
        success: false,
        message: "กรุณากรอกหมายเลข Lab, ชื่อ Lab และสัปดาห์",
      });
    }

    if (!problems || !Array.isArray(problems) || problems.length === 0) {
      return res.json({
        success: false,
        message: "กรุณาเพิ่มข้อย่อยอย่างน้อย 1 ข้อ",
      });
    }

    const invalidProblems = problems.filter((p) => {
      if (!p.title || !p.maxScore) return true;
      const score = parseFloat(p.maxScore);
      return isNaN(score) || score <= 0;
    });

    if (invalidProblems.length > 0) {
      return res.json({
        success: false,
        message: "กรุณากรอกชื่อข้อและคะแนนเต็มให้ครบทุกข้อ",
      });
    }

    const existingLab = await Lab.findOne({ labNumber: parseInt(labNumber) });
    if (existingLab) {
      return res.json({
        success: false,
        message: `Lab หมายเลข ${labNumber} มีอยู่แล้ว`,
      });
    }

    const newLab = new Lab({
      labNumber: parseInt(labNumber),
      title,
      description: description || "",
      week: parseInt(week),
      status: "draft",
    });

    await newLab.save();

    for (let i = 0; i < problems.length; i++) {
      const problem = problems[i];
      const sublab = new SubLab({
        labId: newLab._id,
        problemNumber: i + 1,
        title: problem.title,
        description: problem.description || "",
        maxScore: parseFloat(problem.maxScore),
      });
      await sublab.save();
    }

    await newLab.calculateTotalScore();

    res.json({
      success: true,
      message: `สร้าง Lab ${labNumber}: ${title} เรียบร้อยแล้ว`,
      labId: newLab._id,
    });
  } catch (error) {
    console.error("Error creating lab:", error);
    res.json({ success: false, message: "เกิดข้อผิดพลาด: " + error.message });
  }
});

router.post("/start-grading/:id", async (req, res) => {
  try {
    const lab = await Lab.findById(req.params.id);
    if (!lab)
      return res.json({ success: false, message: "ไม่พบ Lab ที่ต้องการ" });

    await lab.startGrading();
    res.json({
      success: true,
      message: `เริ่มให้คะแนน Lab ${lab.labNumber} แล้ว`,
    });
  } catch (error) {
    res.json({ success: false, message: "เกิดข้อผิดพลาด: " + error.message });
  }
});

router.post("/complete-grading/:id", async (req, res) => {
  try {
    const lab = await Lab.findById(req.params.id);
    if (!lab)
      return res.json({ success: false, message: "ไม่พบ Lab ที่ต้องการ" });

    await lab.completeGrading();
    res.json({
      success: true,
      message: `จบการให้คะแนน Lab ${lab.labNumber} แล้ว`,
    });
  } catch (error) {
    res.json({ success: false, message: "เกิดข้อผิดพลาด: " + error.message });
  }
});


router.get("/score/:studentId/:labId", async (req, res) => {
  try {
    const { studentId, labId } = req.params;

    const sublabs = await SubLab.find({ labId: labId }).sort({
      problemNumber: 1,
    });
    const submission = await LabSubmission.findOne({
      studentId: studentId,
      labId: labId,
    });

    const result = sublabs.map((s) => ({
      _id: s._id,
      subLab_name: s.title,
      maxScore: s.maxScore,
      score:
        submission?.scores?.find(
          (x) => x.sublabId.toString() === s._id.toString()
        )?.score || 0,
    }));

    res.json({ success: true, sublabs: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/save-score", async (req, res) => {
  try {
    const { studentId, labId, scores } = req.body;

    if (!studentId || !labId || !Array.isArray(scores) || scores.length === 0) {
      return res.status(400).json({
        success: false,
        message: "ข้อมูลไม่ครบถ้วนหรือไม่มีคะแนนที่จะบันทึก",
      });
    }

    for (const s of scores) {
      if (!s.sublabId) continue;
      const scoreNum = parseFloat(s.score) || 0;
      await LabSubmission.findOneAndUpdate(
        {
          studentId,
          labId,
          sublabId: s.sublabId ,
        },
        {
          $set: {
            score: scoreNum,
            status: "graded",
            feedback: s.feedback || "",
            gradedAt: new Date(),
            gradedBy: "TA",
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    res.json({
      success: true,
      message: "บันทึกคะแนนเรียบร้อยแล้ว",
    });
  } catch (err) {
    console.error("Error saving batch scores:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/grade/:id", async (req, res) => {
  try {
    const lab = await Lab.findById(req.params.id);
    if (!lab) return res.redirect("/lab?error=ไม่พบ Lab ที่ต้องการ");

    const sublabs = await SubLab.find({ labId: lab._id }).sort({
      problemNumber: 1,
    });
    const students = await Student.find().sort({ student_id: 1 });
    const existingSubmissions = await LabSubmission.find({ labId: lab._id });

    const studentsWithGrades = students.map((student) => {
      const studentSubmissions = existingSubmissions.filter(
        (sub) => sub.studentId.toString() === student._id.toString()
      );

      const grades = sublabs.map((sublab) => {
        let submissionScore = 0;
        let status = "pending";
        let feedback = "";

        studentSubmissions.forEach((sub) => {
          const scoreObj = sub.scores.find(
            (x) => x.sublabId.toString() === sublab._id.toString()
          );
          if (scoreObj) {
            submissionScore = scoreObj.score;
            status = sub.status;
            feedback = sub.feedback || "";
          }
        });

        return {
          problemId: sublab._id,
          problemNumber: sublab.problemNumber,
          maxScore: sublab.maxScore,
          score: submissionScore,
          feedback,
          status,
        };
      });

      return {
        ...student.toObject(),
        grades,
        totalScore: grades.reduce((sum, g) => sum + (g.score || 0), 0),
        isComplete: grades.every((g) => g.status === "graded"),
      };
    });

    res.render("grade_lab", {
      title: `ให้คะแนน ${lab.title}`,
      lab,
      sublabs,
      students: studentsWithGrades,
    });
  } catch (error) {
    console.error("Error loading grading page:", error);
    res.redirect("/lab?error=เกิดข้อผิดพลาดในการโหลดหน้าให้คะแนน");
  }
});

router.post("/save-grade", async (req, res) => {
  try {
    const { studentId, labId, sublabId, score, feedback } = req.body;

    if (
      !studentId ||
      !labId ||
      !sublabId ||
      score === undefined ||
      score === null
    ) {
      return res.json({ success: false, message: "ข้อมูลไม่ครบถ้วน" });
    }

    const sublab = await SubLab.findById(sublabId);
    if (!sublab)
      return res.json({
        success: false,
        message: "ไม่พบข้อที่ต้องการให้คะแนน",
      });

    const scoreNum = parseFloat(score);
    if (isNaN(scoreNum) || scoreNum < 0 || scoreNum > sublab.maxScore) {
      return res.json({
        success: false,
        message: `คะแนนต้องอยู่ระหว่าง 0 - ${sublab.maxScore}`,
      });
    }

    await LabSubmission.findOneAndUpdate(
      { studentId, labId, sublabId },
      { score: scoreNum, status: "graded", feedback: feedback || "" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({
      success: true,
      message: `บันทึกคะแนนข้อ ${sublab.problemNumber} สำหรับ ${studentId} เรียบร้อยแล้ว`,
    });
  } catch (error) {
    console.error("Error saving grade:", error);
    res.json({ success: false, message: "เกิดข้อผิดพลาด: " + error.message });
  }
});

router.post("/edit/:id", async (req, res) => {
  try {
    const { title, description, week, problems } = req.body;
    const lab = await Lab.findById(req.params.id);

    if (!lab) return res.json({ success: false, message: "ไม่พบ Lab" });

    lab.title = title;
    lab.description = description;
    lab.week = parseInt(week);
    await lab.save();

    if (!Array.isArray(problems) || problems.length === 0) {
      return res.json({
        success: false,
        message: "ไม่มีข้อมูลปัญหาที่จะอัปเดต กรุณาเพิ่มอย่างน้อย 1 ข้อ",
      });
    }

    await SubLab.deleteMany({ labId: lab._id });

    for (let i = 0; i < problems.length; i++) {
      const p = problems[i];
      await new SubLab({
        labId: lab._id,
        problemNumber: i + 1,
        title: p.title,
        description: p.description || "",
        maxScore: parseInt(p.maxScore),
      }).save();
    }

    await lab.calculateTotalScore();
    return res.redirect(`/lab/lab_list`);
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: err.message });
  }
});


router.get("/edit/:id", async (req, res) => {
  try {
    const lab = await Lab.findById(req.params.id);
    if (!lab) return res.status(404).send("Lab not found");

    const sublabs = await SubLab.find({ labId: lab._id }).sort({
      problemNumber: 1,
    });
    res.render("lab_edit", { lab, sublabs });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

router.get("/view/:id", async (req, res) => {
  try {
    const lab = await Lab.findById(req.params.id);
    if (!lab) return res.status(404).send("Lab not found");

    const sublabs = await SubLab.find({ labId: lab._id }).sort({
      problemNumber: 1,
    });
    res.render("lab_view", { lab, sublabs });
  } catch (err) {
    res.status(500).send("Server error");
  }
});

module.exports = router;
