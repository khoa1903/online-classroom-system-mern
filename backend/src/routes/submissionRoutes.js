const express = require('express');
const {
  gradeSubmission,
  getMySubmissions,
} = require('../controllers/submissionController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/my', protect, authorize('student'), getMySubmissions);
router.patch('/:id/grade', protect, authorize('teacher', 'admin'), gradeSubmission);

module.exports = router;
