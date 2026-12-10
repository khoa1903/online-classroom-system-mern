const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Submission = require('../models/Submission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeUploadedFile } = require('../utils/fileHelper');

exports.submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId);
  if (!assignment) {
    if (req.file) removeUploadedFile(`/uploads/submissions/${req.file.filename}`);
    throw new ApiError(404, 'Không tìm thấy bài tập');
  }

  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: assignment.course,
  });
  if (!enrollment) {
    if (req.file) removeUploadedFile(`/uploads/submissions/${req.file.filename}`);
    throw new ApiError(403, 'Bạn phải ghi danh vào khóa học mới có thể nộp bài tập');
  }

  const textContent = req.body.content ? req.body.content.trim() : '';
  if (!textContent && !req.file) {
    throw new ApiError(
      400,
      'Vui lòng nhập nội dung bài làm hoặc tải lên tệp bài tập'
    );
  }

  let submission = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id,
  });

  if (submission && submission.status === 'graded') {
    if (req.file) removeUploadedFile(`/uploads/submissions/${req.file.filename}`);
    throw new ApiError(
      400,
      'Bài tập này đã được giảng viên chấm điểm, không thể nộp lại'
    );
  }

  if (!submission) {
    submission = new Submission({
      assignment: assignment._id,
      course: assignment.course,
      student: req.user._id,
    });
  }

  if (textContent) {
    submission.content = textContent;
  }

  if (req.file) {
    if (submission.fileUrl) {
      removeUploadedFile(submission.fileUrl);
    }
    submission.fileUrl = `/uploads/submissions/${req.file.filename}`;
    submission.fileName = req.file.originalname;
    submission.fileSize = req.file.size;
  }

  submission.submittedAt = new Date();
  submission.status = 'submitted';
  await submission.save();

  res.status(201).json({
    success: true,
    message: 'Nộp bài tập thành công',
    submission,
  });
});

exports.getAssignmentSubmissions = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId).populate(
    'course',
    'title code teacher'
  );
  if (!assignment) {
    throw new ApiError(404, 'Không tìm thấy bài tập');
  }

  const isOwner = assignment.teacher.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Bạn không có quyền xem danh sách bài nộp của bài tập này');
  }

  const [submissions, enrollments] = await Promise.all([
    Submission.find({ assignment: assignment._id })
      .populate('student', 'fullName email studentCode')
      .populate('gradedBy', 'fullName')
      .sort({ submittedAt: -1 })
      .lean(),
    Enrollment.find({ course: assignment.course._id })
      .populate('student', 'fullName email studentCode')
      .lean(),
  ]);

  const submittedStudentIds = new Set(
    submissions.map((s) => s.student?._id?.toString())
  );
  const notSubmittedStudents = enrollments
    .map((e) => e.student)
    .filter((stu) => stu && !submittedStudentIds.has(stu._id.toString()));

  res.json({
    success: true,
    assignment,
    submissions,
    notSubmittedStudents,
  });
});

exports.gradeSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.id).populate('assignment');
  if (!submission) {
    throw new ApiError(404, 'Không tìm thấy bài nộp');
  }

  const course = await Course.findById(submission.course);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học liên quan');
  }

  const isOwner = course.teacher.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Bạn không có quyền chấm điểm bài nộp này');
  }

  const rawScore = req.body.score;
  const numericScore = Number(rawScore);
  const maxScore = submission.assignment?.maxScore ?? 10;

  if (
    rawScore === undefined ||
    rawScore === null ||
    rawScore === '' ||
    Number.isNaN(numericScore)
  ) {
    throw new ApiError(400, 'Vui lòng nhập điểm số hợp lệ');
  }
  if (numericScore < 0 || numericScore > maxScore) {
    throw new ApiError(400, `Điểm số phải nằm trong khoảng từ 0 đến ${maxScore}`);
  }

  submission.score = numericScore;
  submission.feedback = req.body.feedback ? req.body.feedback.trim() : '';
  submission.status = 'graded';
  submission.gradedAt = new Date();
  submission.gradedBy = req.user._id;

  await submission.save();

  const populated = await Submission.findById(submission._id)
    .populate('student', 'fullName email studentCode')
    .populate('gradedBy', 'fullName');

  res.json({
    success: true,
    message: 'Chấm điểm bài tập thành công',
    submission: populated,
  });
});

exports.getMySubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ student: req.user._id })
    .populate('assignment', 'title dueDate maxScore')
    .populate('course', 'title code')
    .sort({ submittedAt: -1 })
    .lean();

  res.json({
    success: true,
    count: submissions.length,
    submissions,
  });
});
