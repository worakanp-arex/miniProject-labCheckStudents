var express = require('express');
var router = express.Router();
const Seat = require('../models/seat'); 
const Student = require('../models/student');

router.get('/', async function(req, res, next) {
  try {
    const seats = await Seat.find({}).sort({ s_number: 1 });
    res.render('index', { 
      title: 'Attendance Page',
      seats: seats 
    });
  } catch (error) {
    console.error('Error fetching seats:', error);
    res.render('index', { 
      title: 'Attendance Page',
      seats: [] 
    });
  }
});

router.post('/update-seat', async (req, res) => {
  try {
    const { seatNumber, status } = req.body;
    
    await Seat.findOneAndUpdate(
      { s_number: parseInt(seatNumber) },
      { seat_status: status }
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating seat:', error);
    res.json({ success: false });
  }
});

router.get('/lecture_index', (req, res) => {
  res.render('lecture_index', { 
    title: 'Lecture Attendance Page' 
  });
});


module.exports = router;