const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { syncEnrollmentProgress } = require('../utils/fileHelper');

exports.enrollCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) {
    throw new ApiError(400, 'Vui lòng cung cấp mã khóa học (courseId)');
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }
  if (course.status !== 'open') {
    throw new ApiError(400, 'Khóa học này hiện không mở đăng ký');
  }

  const existing = await Enrollment.findOne({
    student: req.user._id,
    course: course._id,
  });
  if (existing) {
    throw new ApiError(409, 'Bạn đã ghi danh vào khóa học này trước đó');
  }

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
    completedMaterials: [],
    progressPercent: 0,
    status: 'active',
  });

  res.status(201).json({
    success: true,
    message: `Ghi danh thành công vào khóa học "${course.title}"`,
    enrollment,
  });
});

exports.getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      populate: [
        { path: 'category', select: 'name slug color' },
        { path: 'teacher', select: 'fullName email' },
      ],
    })
    .sort({ lastAccessedAt: -1 })
    .lean();

  const validEnrollments = enrollments.filter((e) => e.course);
  const courseIds = validEnrollments.map((e) => e.course._id);

  const [assignments, submissions] = await Promise.all([
    Assignment.find({ course: { $in: courseIds } }).lean(),
    Submission.find({ student: req.user._id, course: { $in: courseIds } }).lean(),
  ]);

  const assignCountByCourse = new Map();
  for (const a of assignments) {
    const cid = a.course.toString();
    assignCountByCourse.set(cid, (assignCountByCourse.get(cid) || 0) + 1);
  }

  const subByCourse = new Map();
  for (const s of submissions) {
    const cid = s.course.toString();
    if (!subByCourse.has(cid)) subByCourse.set(cid, []);
    subByCourse.get(cid).push(s);
  }

  const data = validEnrollments.map((en) => {
    const cid = en.course._id.toString();
    const mySubs = subByCourse.get(cid) || [];
    const graded = mySubs.filter((s) => s.status === 'graded' && s.score !== null);
    const avgScore =
      graded.length > 0
        ? Number((graded.reduce((sum, s) => sum + s.score, 0) / graded.length).toFixed(2))
        : null;

    return {
      ...en,
      totalMaterials: (en.course.materials || []).length,
      completedCount: (en.completedMaterials || []).length,
      totalAssignments: assignCountByCourse.get(cid) || 0,
      submittedAssignments: mySubs.length,
      gradedAssignments: graded.length,
      avgScore,
    };
  });

  res.json({
    success: true,
    count: data.length,
    enrollments: data,
  });
});

exports.toggleMaterialCompletion = asyncHandler(async (req, res) => {
  const { courseId, materialId } = req.params;

  const [course, enrollment] = await Promise.all([
    Course.findById(courseId),
    Enrollment.findOne({ student: req.user._id, course: courseId }),
  ]);

  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }
  if (!enrollment) {
    throw new ApiError(403, 'Bạn chưa ghi danh vào khóa học này');
  }

  const materialExists = course.materials.id(materialId);
  if (!materialExists) {
    throw new ApiError(404, 'Không tìm thấy bài học trong khóa học');
  }

  const idx = enrollment.completedMaterials.findIndex(
    (id) => id.toString() === materialId
  );

  let completedNow = false;
  if (idx >= 0) {
    enrollment.completedMaterials.splice(idx, 1);
    completedNow = false;
  } else {
    enrollment.completedMaterials.push(materialExists._id);
    completedNow = true;
  }

  enrollment.lastAccessedAt = new Date();
  syncEnrollmentProgress(enrollment, course);
  await enrollment.save();

  res.json({
    success: true,
    message: completedNow
      ? 'Đã đánh dấu hoàn thành bài học'
      : 'Đã bỏ đánh dấu hoàn thành bài học',
    completedNow,
    enrollment,
  });
});

exports.unenrollCourse = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId,
  });

  if (!enrollment) {
    throw new ApiError(404, 'Bạn chưa ghi danh vào khóa học này');
  }

  await enrollment.deleteOne();

  res.json({
    success: true,
    message: 'Đã hủy ghi danh khỏi khóa học',
  });
});
