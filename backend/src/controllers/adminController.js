const User = require('../models/User');
const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    lockedUsers,
    studentCount,
    teacherCount,
    adminCount,
    totalCourses,
    openCourses,
    draftCourses,
    archivedCourses,
    totalCategories,
    totalEnrollments,
    totalAssignments,
    totalSubmissions,
    gradedSubmissions,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isLocked: true }),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ role: 'admin' }),
    Course.countDocuments(),
    Course.countDocuments({ status: 'open' }),
    Course.countDocuments({ status: 'draft' }),
    Course.countDocuments({ status: 'archived' }),
    Category.countDocuments(),
    Enrollment.countDocuments(),
    Assignment.countDocuments(),
    Submission.countDocuments(),
    Submission.countDocuments({ status: 'graded' }),
  ]);

  res.json({
    success: true,
    stats: {
      users: {
        total: totalUsers,
        active: totalUsers - lockedUsers,
        locked: lockedUsers,
        students: studentCount,
        teachers: teacherCount,
        admins: adminCount,
      },
      courses: {
        total: totalCourses,
        open: openCourses,
        draft: draftCourses,
        archived: archivedCourses,
      },
      categories: totalCategories,
      enrollments: totalEnrollments,
      assignments: totalAssignments,
      submissions: {
        total: totalSubmissions,
        graded: gradedSubmissions,
      },
    },
  });
});

exports.getAllUsers = asyncHandler(async (req, res) => {
  const { search, role, status } = req.query;
  const query = {};

  if (role && ['admin', 'teacher', 'student'].includes(role)) {
    query.role = role;
  }
  if (status === 'locked') {
    query.isLocked = true;
  } else if (status === 'active') {
    query.isLocked = false;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { fullName: regex },
      { email: regex },
      { studentCode: regex },
    ];
  }

  const users = await User.find(query).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    count: users.length,
    users,
  });
});

exports.toggleUserLock = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) {
    throw new ApiError(404, 'Không tìm thấy tài khoản người dùng');
  }

  if (target._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'Không thể tự khóa tài khoản quản trị đang đăng nhập');
  }

  target.isLocked = !target.isLocked;
  if (target.isLocked) {
    target.lockReason = req.body.lockReason
      ? req.body.lockReason.trim()
      : 'Tài khoản bị tạm khóa bởi quản trị viên';
  } else {
    target.lockReason = '';
  }

  await target.save();

  res.json({
    success: true,
    message: target.isLocked
      ? `Đã khóa tài khoản ${target.email}`
      : `Đã mở khóa tài khoản ${target.email}`,
    user: target.toSafeJSON(),
  });
});

exports.updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'teacher', 'student'].includes(role)) {
    throw new ApiError(400, 'Vai trò không hợp lệ');
  }

  const target = await User.findById(req.params.id);
  if (!target) {
    throw new ApiError(404, 'Không tìm thấy tài khoản người dùng');
  }

  if (target._id.toString() === req.user._id.toString() && role !== 'admin') {
    throw new ApiError(400, 'Không thể tự hạ quyền của tài khoản đang đăng nhập');
  }

  target.role = role;
  await target.save();

  res.json({
    success: true,
    message: `Đã cập nhật vai trò người dùng thành ${role}`,
    user: target.toSafeJSON(),
  });
});

exports.getAllCoursesAdmin = asyncHandler(async (req, res) => {
  const { search, category, status } = req.query;
  const query = {};

  if (category) query.category = category;
  if (status && ['open', 'draft', 'archived'].includes(status)) {
    query.status = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { code: regex }];
  }

  const courses = await Course.find(query)
    .populate('category', 'name slug color')
    .populate('teacher', 'fullName email isLocked')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const [enrollCounts, assignCounts] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    Assignment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
  ]);

  const enrollMap = new Map(enrollCounts.map((e) => [e._id.toString(), e.count]));
  const assignMap = new Map(assignCounts.map((a) => [a._id.toString(), a.count]));

  const data = courses.map((c) => ({
    ...c,
    materialsCount: (c.materials || []).length,
    enrolledCount: enrollMap.get(c._id.toString()) || 0,
    assignmentsCount: assignMap.get(c._id.toString()) || 0,
  }));

  res.json({
    success: true,
    count: data.length,
    courses: data,
  });
});

exports.updateCourseStatusAdmin = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['open', 'draft', 'archived'].includes(status)) {
    throw new ApiError(400, 'Trạng thái khóa học không hợp lệ (open, draft, archived)');
  }

  const course = await Course.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  )
    .populate('category', 'name slug color')
    .populate('teacher', 'fullName email');

  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  res.json({
    success: true,
    message: `Đã chuyển trạng thái khóa học sang "${status}"`,
    course,
  });
});
