const express = require('express');
const {
  getDashboardStats,
  getAllUsers,
  toggleUserLock,
  updateUserRole,
  getAllCoursesAdmin,
  updateCourseStatusAdmin,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/toggle-lock', toggleUserLock);
router.patch('/users/:id/role', updateUserRole);
router.get('/courses', getAllCoursesAdmin);
router.patch('/courses/:id/status', updateCourseStatusAdmin);

module.exports = router;
