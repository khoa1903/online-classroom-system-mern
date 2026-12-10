const mongoose = require('mongoose');

const MaterialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề tài liệu'],
      trim: true,
      maxlength: [160, 'Tiêu đề tài liệu không vượt quá 160 ký tự'],
    },
    type: {
      type: String,
      enum: {
        values: ['pdf', 'video', 'reading'],
        message: 'Loại tài liệu chỉ chấp nhận: pdf, video, reading',
      },
      required: [true, 'Vui lòng chọn loại tài liệu'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Mô tả ngắn không vượt quá 500 ký tự'],
      default: '',
    },
    fileUrl: {
      type: String,
      default: '',
    },
    fileName: {
      type: String,
      default: '',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    videoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    content: {
      type: String,
      default: '',
    },
    durationMinutes: {
      type: Number,
      min: [1, 'Thời lượng tối thiểu 1 phút'],
      default: 15,
    },
    order: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
  }
);

const CourseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tên khóa học / lớp học'],
      trim: true,
      maxlength: [150, 'Tên khóa học không vượt quá 150 ký tự'],
    },
    code: {
      type: String,
      required: [true, 'Vui lòng nhập mã lớp học'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [30, 'Mã lớp học không vượt quá 30 ký tự'],
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập mô tả khóa học'],
      trim: true,
      maxlength: [2500, 'Mô tả khóa học không vượt quá 2500 ký tự'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Vui lòng chọn danh mục khóa học'],
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Khóa học phải thuộc về một giảng viên'],
    },
    level: {
      type: String,
      enum: ['Cơ bản', 'Trung cấp', 'Nâng cao'],
      default: 'Cơ bản',
    },
    thumbnail: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'draft', 'archived'],
        message: 'Trạng thái khóa học không hợp lệ (open, draft, archived)',
      },
      default: 'open',
    },
    materials: [MaterialSchema],
  },
  {
    timestamps: true,
  }
);

CourseSchema.index({ teacher: 1, status: 1 });
CourseSchema.index({ category: 1, status: 1 });
CourseSchema.index({ title: 'text', description: 'text', code: 'text' });

module.exports = mongoose.model('Course', CourseSchema);
