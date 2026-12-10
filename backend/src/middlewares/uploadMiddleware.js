const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { UPLOADS_ROOT } = require('../utils/fileHelper');

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const sanitizeFilename = (originalName) => {
  const ext = path.extname(originalName).toLowerCase();
  const base = path
    .basename(originalName, ext)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 60);
  return `${Date.now()}-${Math.round(Math.random() * 1e6)}-${base || 'file'}${ext}`;
};

const createStorage = (subfolder) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      const targetDir = path.join(UPLOADS_ROOT, subfolder);
      ensureDir(targetDir);
      cb(null, targetDir);
    },
    filename: (req, file, cb) => {
      cb(null, sanitizeFilename(file.originalname));
    },
  });

const pdfFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  if (ext !== '.pdf' || !isPdfMime) {
    return cb(new ApiError(400, 'Chỉ chấp nhận tệp tài liệu định dạng PDF (.pdf)'));
  }
  cb(null, true);
};

const submissionFileFilter = (req, file, cb) => {
  const allowedExts = ['.pdf', '.doc', '.docx', '.zip', '.rar', '.txt', '.md', '.png', '.jpg', '.jpeg'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExts.includes(ext)) {
    return cb(
      new ApiError(
        400,
        `Định dạng tệp không được hỗ trợ. Chấp nhận: ${allowedExts.join(', ')}`
      )
    );
  }
  cb(null, true);
};

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

const uploadMaterialPdf = multer({
  storage: createStorage('materials'),
  fileFilter: pdfFileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

const uploadSubmissionFile = multer({
  storage: createStorage('submissions'),
  fileFilter: submissionFileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

module.exports = {
  uploadMaterialPdf,
  uploadSubmissionFile,
};
