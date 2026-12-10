const express = require('express');
const {
  enrollCourse,
  getMyEnrollments,
  toggleMaterialCompletion,
  unenrollCourse,
} = require('../controllers/enrollmentController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect, authorize('student'));

router.post('/', enrollCourse);
router.get('/my', getMyEnrollments);
router.patch('/:courseId/materials/:materialId/toggle', toggleMaterialCompletion);
router.delete('/:courseId', unenrollCourse);

module.exports = router;
