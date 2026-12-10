const express = require('express');
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial,
  getCourseStudents,
} = require('../controllers/courseController');
const {
  getCourseAssignments,
  createAssignment,
} = require('../controllers/assignmentController');
const { protect, optionalAuth, authorize } = require('../middlewares/authMiddleware');
const { uploadMaterialPdf } = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getCourses);
router.get('/:id', optionalAuth, getCourseById);

router.post('/', protect, authorize('teacher', 'admin'), createCourse);
router.put('/:id', protect, authorize('teacher', 'admin'), updateCourse);
router.delete('/:id', protect, authorize('teacher', 'admin'), deleteCourse);

router.post(
  '/:id/materials',
  protect,
  authorize('teacher', 'admin'),
  uploadMaterialPdf.single('file'),
  addMaterial
);
router.delete(
  '/:id/materials/:materialId',
  protect,
  authorize('teacher', 'admin'),
  deleteMaterial
);

router.get(
  '/:id/students',
  protect,
  authorize('teacher', 'admin'),
  getCourseStudents
);

// Course assignments nested endpoints
router.get('/:courseId/assignments', protect, getCourseAssignments);
router.post(
  '/:courseId/assignments',
  protect,
  authorize('teacher', 'admin'),
  createAssignment
);

module.exports = router;
