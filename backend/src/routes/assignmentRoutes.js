const express = require('express');
const {
  updateAssignment,
  deleteAssignment,
} = require('../controllers/assignmentController');
const {
  submitAssignment,
  getAssignmentSubmissions,
} = require('../controllers/submissionController');
const { protect, authorize } = require('../middlewares/authMiddleware');
const { uploadSubmissionFile } = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.put('/:id', protect, authorize('teacher', 'admin'), updateAssignment);
router.delete('/:id', protect, authorize('teacher', 'admin'), deleteAssignment);

router.post(
  '/:assignmentId/submit',
  protect,
  authorize('student'),
  uploadSubmissionFile.single('file'),
  submitAssignment
);
router.get(
  '/:assignmentId/submissions',
  protect,
  authorize('teacher', 'admin'),
  getAssignmentSubmissions
);

module.exports = router;
