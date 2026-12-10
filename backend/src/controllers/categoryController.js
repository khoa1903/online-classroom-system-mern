const Category = require('../models/Category');
const Course = require('../models/Course');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const slugify = (text) =>
  text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

exports.getCategories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.activeOnly === 'true') {
    filter.isActive = true;
  }

  const categories = await Category.find(filter).sort({ createdAt: 1 }).lean();
  const counts = await Course.aggregate([
    { $group: { _id: '$category', totalCourses: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.totalCourses]));

  const data = categories.map((cat) => ({
    ...cat,
    courseCount: countMap.get(cat._id.toString()) || 0,
  }));

  res.json({
    success: true,
    categories: data,
  });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description, color, isActive } = req.body;
  if (!name || !name.trim()) {
    throw new ApiError(400, 'Vui lòng nhập tên danh mục');
  }

  const slug = slugify(name);
  if (!slug) {
    throw new ApiError(400, 'Tên danh mục không hợp lệ');
  }

  const category = await Category.create({
    name: name.trim(),
    slug,
    description: description ? description.trim() : '',
    color: color || '#4f46e5',
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Tạo danh mục khóa học thành công',
    category,
  });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Không tìm thấy danh mục khóa học');
  }

  const { name, description, color, isActive } = req.body;
  if (name !== undefined) {
    if (!name.trim()) throw new ApiError(400, 'Tên danh mục không được để trống');
    category.name = name.trim();
    category.slug = slugify(name);
  }
  if (description !== undefined) category.description = description.trim();
  if (color !== undefined) category.color = color;
  if (isActive !== undefined) category.isActive = Boolean(isActive);

  await category.save();

  res.json({
    success: true,
    message: 'Cập nhật danh mục thành công',
    category,
  });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Không tìm thấy danh mục khóa học');
  }

  const linkedCourses = await Course.countDocuments({ category: category._id });
  if (linkedCourses > 0) {
    throw new ApiError(
      400,
      `Không thể xóa danh mục vì vẫn còn ${linkedCourses} khóa học đang sử dụng danh mục này`
    );
  }

  await category.deleteOne();

  res.json({
    success: true,
    message: 'Đã xóa danh mục khóa học',
  });
});
