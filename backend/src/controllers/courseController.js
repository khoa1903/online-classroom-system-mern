const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeUploadedFile, syncEnrollmentProgress } = require('../utils/fileHelper');

const ensureCourseOwnerOrAdmin = (course, user) => {
  const isOwner = course.teacher.toString() === user._id.toString();
  const isAdmin = user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Bạn không có quyền chỉnh sửa khóa học này');
  }
};

exports.getCourses = asyncHandler(async (req, res) => {
  const { search, category, level, mine, status } = req.query;
  const query = {};

  if (mine === 'true' && req.user) {
    query.teacher = req.user._id;
    if (status && ['open', 'draft', 'archived'].includes(status)) {
      query.status = status;
    }
  } else {
    query.status = 'open';
  }

  if (category) {
    query.category = category;
  }
  if (level && ['Cơ bản', 'Trung cấp', 'Nâng cao'].includes(level)) {
    query.level = level;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { code: regex }, { description: regex }];
  }

  const courses = await Course.find(query)
    .populate('category', 'name slug color')
    .populate('teacher', 'fullName email avatar bio')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);

  const [enrollCounts, assignCounts, myEnrollments] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    Assignment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    req.user && req.user.role === 'student'
      ? Enrollment.find({ student: req.user._id, course: { $in: courseIds } }).lean()
      : Promise.resolve([]),
  ]);

  const enrollMap = new Map(enrollCounts.map((e) => [e._id.toString(), e.count]));
  const assignMap = new Map(assignCounts.map((a) => [a._id.toString(), a.count]));
  const myEnrollMap = new Map(myEnrollments.map((e) => [e.course.toString(), e]));

  const data = courses.map((c) => {
    const idStr = c._id.toString();
    const myEnroll = myEnrollMap.get(idStr) || null;
    return {
      ...c,
      materialsCount: (c.materials || []).length,
      enrolledCount: enrollMap.get(idStr) || 0,
      assignmentsCount: assignMap.get(idStr) || 0,
      isEnrolled: Boolean(myEnroll),
      myProgress: myEnroll ? myEnroll.progressPercent : 0,
    };
  });

  res.json({
    success: true,
    count: data.length,
    courses: data,
  });
});

exports.getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('category', 'name slug color')
    .populate('teacher', 'fullName email bio avatar');

  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  const isOwner = req.user && course.teacher._id.toString() === req.user._id.toString();
  const isAdmin = req.user && req.user.role === 'admin';

  if (course.status !== 'open' && !isOwner && !isAdmin) {
    throw new ApiError(403, 'Khóa học hiện chưa mở công khai');
  }

  const [enrolledCount, assignmentsCount, enrollment] = await Promise.all([
    Enrollment.countDocuments({ course: course._id }),
    Assignment.countDocuments({ course: course._id }),
    req.user && req.user.role === 'student'
      ? Enrollment.findOne({ student: req.user._id, course: course._id })
      : Promise.resolve(null),
  ]);

  const courseObj = course.toObject();
  courseObj.materials = (courseObj.materials || []).sort((a, b) => a.order - b.order);

  // Restrict full lesson contents to enrolled students, owning teacher, or admin
  const canViewContent = isOwner || isAdmin || Boolean(enrollment);
  if (!canViewContent) {
    courseObj.materials = courseObj.materials.map((m) => ({
      _id: m._id,
      title: m.title,
      type: m.type,
      description: m.description,
      durationMinutes: m.durationMinutes,
      order: m.order,
      locked: true,
    }));
  }

  res.json({
    success: true,
    course: {
      ...courseObj,
      enrolledCount,
      assignmentsCount,
    },
    enrollment,
    canAccessContent: canViewContent,
  });
});

exports.createCourse = asyncHandler(async (req, res) => {
  const { title, code, description, category, level, thumbnail, status } = req.body;

  if (!title || !code || !description || !category) {
    throw new ApiError(
      400,
      'Vui lòng nhập đầy đủ tên khóa học, mã lớp, mô tả và danh mục'
    );
  }

  const categoryDoc = await Category.findById(category);
  if (!categoryDoc) {
    throw new ApiError(404, 'Danh mục khóa học không tồn tại');
  }

  const course = await Course.create({
    title: title.trim(),
    code: code.trim().toUpperCase(),
    description: description.trim(),
    category: categoryDoc._id,
    teacher: req.user._id,
    level: level || 'Cơ bản',
    thumbnail: thumbnail ? thumbnail.trim() : '',
    status: ['open', 'draft', 'archived'].includes(status) ? status : 'open',
  });

  const populated = await Course.findById(course._id)
    .populate('category', 'name slug color')
    .populate('teacher', 'fullName email');

  res.status(201).json({
    success: true,
    message: 'Tạo khóa học mới thành công',
    course: populated,
  });
});

exports.updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  ensureCourseOwnerOrAdmin(course, req.user);

  const { title, code, description, category, level, thumbnail, status } = req.body;

  if (category !== undefined) {
    const catDoc = await Category.findById(category);
    if (!catDoc) {
      throw new ApiError(404, 'Danh mục khóa học không tồn tại');
    }
    course.category = catDoc._id;
  }
  if (title !== undefined) course.title = title.trim();
  if (code !== undefined) course.code = code.trim().toUpperCase();
  if (description !== undefined) course.description = description.trim();
  if (level !== undefined) course.level = level;
  if (thumbnail !== undefined) course.thumbnail = thumbnail.trim();
  if (status !== undefined && ['open', 'draft', 'archived'].includes(status)) {
    course.status = status;
  }

  await course.save();

  const updated = await Course.findById(course._id)
    .populate('category', 'name slug color')
    .populate('teacher', 'fullName email');

  res.json({
    success: true,
    message: 'Cập nhật khóa học thành công',
    course: updated,
  });
});

exports.deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  ensureCourseOwnerOrAdmin(course, req.user);

  // Clean up material PDFs
  for (const mat of course.materials || []) {
    if (mat.fileUrl) {
      removeUploadedFile(mat.fileUrl);
    }
  }

  // Clean up submissions & assignments
  const submissions = await Submission.find({ course: course._id });
  for (const sub of submissions) {
    if (sub.fileUrl) removeUploadedFile(sub.fileUrl);
  }

  await Promise.all([
    Submission.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    Enrollment.deleteMany({ course: course._id }),
    course.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'Đã xóa khóa học và toàn bộ dữ liệu liên quan',
  });
});

exports.addMaterial = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    if (req.file) removeUploadedFile(`/uploads/materials/${req.file.filename}`);
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  ensureCourseOwnerOrAdmin(course, req.user);

  const { title, type, description, videoUrl, content, durationMinutes, order } = req.body;

  if (!title || !type) {
    if (req.file) removeUploadedFile(`/uploads/materials/${req.file.filename}`);
    throw new ApiError(400, 'Vui lòng cung cấp tiêu đề và loại tài liệu');
  }

  if (!['pdf', 'video', 'reading'].includes(type)) {
    if (req.file) removeUploadedFile(`/uploads/materials/${req.file.filename}`);
    throw new ApiError(400, 'Loại tài liệu không hợp lệ (pdf, video, reading)');
  }

  const materialData = {
    title: title.trim(),
    type,
    description: description ? description.trim() : '',
    durationMinutes: Number(durationMinutes) || 15,
    order: Number(order) || course.materials.length + 1,
  };

  if (type === 'pdf') {
    if (!req.file) {
      throw new ApiError(400, 'Vui lòng tải lên tệp PDF cho tài liệu loại PDF');
    }
    materialData.fileUrl = `/uploads/materials/${req.file.filename}`;
    materialData.fileName = req.file.originalname;
    materialData.fileSize = req.file.size;
  } else if (type === 'video') {
    if (!videoUrl || !videoUrl.trim()) {
      throw new ApiError(400, 'Vui lòng nhập đường dẫn video (YouTube/Video URL)');
    }
    materialData.videoUrl = videoUrl.trim();
  } else if (type === 'reading') {
    if (!content || !content.trim()) {
      throw new ApiError(400, 'Vui lòng nhập nội dung bài đọc');
    }
    materialData.content = content.trim();
  }

  course.materials.push(materialData);
  await course.save();

  // Recalculate progress for already-enrolled students
  const enrollments = await Enrollment.find({ course: course._id });
  await Promise.all(
    enrollments.map((enrollment) => {
      syncEnrollmentProgress(enrollment, course);
      return enrollment.save();
    })
  );

  const added = course.materials[course.materials.length - 1];

  res.status(201).json({
    success: true,
    message: 'Đăng tải tài liệu bài học thành công',
    material: added,
    materials: course.materials,
  });
});

exports.deleteMaterial = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  ensureCourseOwnerOrAdmin(course, req.user);

  const material = course.materials.id(req.params.materialId);
  if (!material) {
    throw new ApiError(404, 'Không tìm thấy tài liệu trong khóa học');
  }

  if (material.fileUrl) {
    removeUploadedFile(material.fileUrl);
  }

  material.deleteOne();
  await course.save();

  const enrollments = await Enrollment.find({ course: course._id });
  await Promise.all(
    enrollments.map((enrollment) => {
      syncEnrollmentProgress(enrollment, course);
      return enrollment.save();
    })
  );

  res.json({
    success: true,
    message: 'Đã xóa tài liệu khỏi khóa học',
    materials: course.materials,
  });
});

exports.getCourseStudents = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, 'Không tìm thấy khóa học');
  }

  ensureCourseOwnerOrAdmin(course, req.user);

  const [enrollments, assignments, submissions] = await Promise.all([
    Enrollment.find({ course: course._id })
      .populate('student', 'fullName email studentCode isLocked createdAt')
      .sort({ enrolledAt: -1 })
      .lean(),
    Assignment.find({ course: course._id }).lean(),
    Submission.find({ course: course._id }).lean(),
  ]);

  const subsByStudent = new Map();
  for (const s of submissions) {
    const sid = s.student.toString();
    if (!subsByStudent.has(sid)) subsByStudent.set(sid, []);
    subsByStudent.get(sid).push(s);
  }

  const students = enrollments.map((en) => {
    const sid = en.student?._id?.toString();
    const stuSubs = subsByStudent.get(sid) || [];
    const gradedSubs = stuSubs.filter((s) => s.status === 'graded' && s.score !== null);
    const avgScore =
      gradedSubs.length > 0
        ? Number(
            (
              gradedSubs.reduce((acc, item) => acc + item.score, 0) / gradedSubs.length
            ).toFixed(2)
          )
        : null;

    return {
      enrollmentId: en._id,
      student: en.student,
      progressPercent: en.progressPercent,
      completedCount: (en.completedMaterials || []).length,
      totalMaterials: (course.materials || []).length,
      status: en.status,
      enrolledAt: en.enrolledAt,
      submittedCount: stuSubs.length,
      totalAssignments: assignments.length,
      avgScore,
    };
  });

  res.json({
    success: true,
    count: students.length,
    students,
  });
});
