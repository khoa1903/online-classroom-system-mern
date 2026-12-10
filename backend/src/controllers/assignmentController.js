const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Submission = require('../models/Submission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeUploadedFile } = require('../utils/fileHelper');

exports.getCourseAssignments = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  const isOwner = course.teacher.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: course._id,
    });
    if (!enrollment) {
      throw new ApiError(403, 'Bạn cần ghi danh vào khóa học để xem bài tập');
    }
  }

  const assignments = await Assignment.find({ course: course._id })
    .sort({ dueDate: 1 })
    .lean();

  const assignmentIds = assignments.map((a) => a._id);

  if (req.user.role === 'student') {
    const mySubs = await Submission.find({
      student: req.user._id,
      assignment: { $in: assignmentIds },
    }).lean();
    const subMap = new Map(mySubs.map((s) => [s.assignment.toString(), s]));

    const enriched = assignments.map((a) => ({
      ...a,
      mySubmission: subMap.get(a._id.toString()) || null,
    }));

    return res.json({
      success: true,
      assignments: enriched,
    });
  }

  // For Teacher / Admin: attach submission counts
  const subStats = await Submission.aggregate([
    { $match: { assignment: { $in: assignmentIds } } },
    {
      $group: {
        _id: '$assignment',
        submissionCount: { $sum: 1 },
        gradedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] },
        },
      },
    },
  ]);
  const statMap = new Map(subStats.map((s) => [s._id.toString(), s]));

  const enriched = assignments.map((a) => {
    const st = statMap.get(a._id.toString());
    return {
      ...a,
      submissionCount: st ? st.submissionCount : 0,
      gradedCount: st ? st.gradedCount : 0,
    };
  });

  res.json({
    success: true,
    assignments: enriched,
  });
});

exports.createAssignment = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  if (
    course.teacher.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Bạn không có quyền tạo bài tập cho khóa học này');
  }

  const { title, description, dueDate, maxScore } = req.body;
  if (!title || !description || !dueDate) {
    throw new ApiError(400, 'Vui lòng nhập tiêu đề, mô tả và hạn nộp bài tập');
  }

  const parsedDueDate = new Date(dueDate);
  if (Number.isNaN(parsedDueDate.getTime())) {
    throw new ApiError(400, 'Định dạng hạn nộp bài tập không hợp lệ');
  }

  const assignment = await Assignment.create({
    course: course._id,
    teacher: course.teacher,
    title: title.trim(),
    description: description.trim(),
    dueDate: parsedDueDate,
    maxScore: Number(maxScore) || 10,
  });

  res.status(201).json({
    success: true,
    message: 'Tạo bài tập mới thành công',
    assignment,
  });
});

exports.updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new ApiError(404, 'Không tìm thấy bài tập');
  }

  if (
    assignment.teacher.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Bạn không có quyền chỉnh sửa bài tập này');
  }

  const { title, description, dueDate, maxScore } = req.body;
  if (title !== undefined) assignment.title = title.trim();
  if (description !== undefined) assignment.description = description.trim();
  if (dueDate !== undefined) {
    const parsed = new Date(dueDate);
    if (Number.isNaN(parsed.getTime())) {
      throw new ApiError(400, 'Hạn nộp không hợp lệ');
    }
    assignment.dueDate = parsed;
  }
  if (maxScore !== undefined) assignment.maxScore = Number(maxScore);

  await assignment.save();

  res.json({
    success: true,
    message: 'Cập nhật bài tập thành công',
    assignment,
  });
});

exports.deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new ApiError(404, 'Không tìm thấy bài tập');
  }

  if (
    assignment.teacher.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Bạn không có quyền xóa bài tập này');
  }

  const submissions = await Submission.find({ assignment: assignment._id });
  for (const sub of submissions) {
    if (sub.fileUrl) removeUploadedFile(sub.fileUrl);
  }

  await Promise.all([
    Submission.deleteMany({ assignment: assignment._id }),
    assignment.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'Đã xóa bài tập và các bài nộp liên quan',
  });
});
