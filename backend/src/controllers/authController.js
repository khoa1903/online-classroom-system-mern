const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');

exports.register = asyncHandler(async (req, res) => {
  const { fullName, email, password, role, studentCode, bio } = req.body;

  if (!fullName || !email || !password) {
    throw new ApiError(400, 'Vui lòng cung cấp đầy đủ họ tên, email và mật khẩu');
  }

  if (role === 'admin') {
    throw new ApiError(403, 'Không thể tự đăng ký tài khoản Quản trị viên');
  }

  const allowedRole = role === 'teacher' ? 'teacher' : 'student';
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'Email này đã được đăng ký trong hệ thống');
  }

  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password,
    role: allowedRole,
    studentCode: studentCode ? studentCode.trim() : '',
    bio: bio ? bio.trim() : '',
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Đăng ký tài khoản thành công',
    token,
    user: user.toSafeJSON(),
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Vui lòng nhập đầy đủ email và mật khẩu');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Email hoặc mật khẩu không chính xác');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Email hoặc mật khẩu không chính xác');
  }

  if (user.isLocked) {
    throw new ApiError(
      403,
      user.lockReason
        ? `Tài khoản đã bị khóa. Lý do: ${user.lockReason}`
        : 'Tài khoản của bạn đã bị khóa bởi quản trị viên'
    );
  }

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Đăng nhập thành công',
    token,
    user: user.toSafeJSON(),
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { fullName, bio, studentCode, avatar } = req.body;

  if (fullName !== undefined && !fullName.trim()) {
    throw new ApiError(400, 'Họ và tên không được để trống');
  }

  const updates = {};
  if (fullName !== undefined) updates.fullName = fullName.trim();
  if (bio !== undefined) updates.bio = bio.trim();
  if (studentCode !== undefined) updates.studentCode = studentCode.trim();
  if (avatar !== undefined) updates.avatar = avatar.trim();

  const updated = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Cập nhật hồ sơ cá nhân thành công',
    user: updated.toSafeJSON(),
  });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới');
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, 'Mật khẩu mới phải có ít nhất 6 ký tự');
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Mật khẩu hiện tại không chính xác');
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Đổi mật khẩu thành công',
  });
});
