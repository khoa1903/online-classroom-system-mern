const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.split(' ')[1];
};

const protect = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new ApiError(401, 'Bạn cần đăng nhập để truy cập tài nguyên này');
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }
    throw new ApiError(401, 'Token xác thực không hợp lệ');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'Tài khoản không tồn tại hoặc đã bị xóa');
  }

  if (user.isLocked) {
    throw new ApiError(
      403,
      user.lockReason
        ? `Tài khoản của bạn đã bị khóa. Lý do: ${user.lockReason}`
        : 'Tài khoản của bạn đã bị khóa bởi quản trị viên'
    );
  }

  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }
  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (user && !user.isLocked) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens for public endpoints
  }
  next();
});

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'Bạn không có quyền thực hiện thao tác này')
      );
    }
    next();
  };
};

module.exports = { protect, optionalAuth, authorize };
