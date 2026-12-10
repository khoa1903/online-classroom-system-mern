const mongoose = require('mongoose');

const AssignmentSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Bài tập phải gắn với một khóa học'],
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin giảng viên tạo bài tập'],
    },
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề bài tập'],
      trim: true,
      maxlength: [180, 'Tiêu đề bài tập không vượt quá 180 ký tự'],
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập hướng dẫn / yêu cầu bài tập'],
      trim: true,
      maxlength: [4000, 'Mô tả bài tập không vượt quá 4000 ký tự'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Vui lòng chọn hạn nộp bài tập'],
    },
    maxScore: {
      type: Number,
      default: 10,
      min: [1, 'Điểm tối đa phải lớn hơn 0'],
      max: [100, 'Điểm tối đa không vượt quá 100'],
    },
    attachmentUrl: {
      type: String,
      default: '',
    },
    attachmentName: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

AssignmentSchema.index({ course: 1, dueDate: 1 });

module.exports = mongoose.model('Assignment', AssignmentSchema);
