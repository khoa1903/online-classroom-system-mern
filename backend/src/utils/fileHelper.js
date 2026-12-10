const fs = require('fs');
const path = require('path');

const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

/**
 * Remove a locally uploaded file if it lives inside backend/uploads.
 * Safely ignores missing files or external URLs.
 */
const removeUploadedFile = (fileUrl) => {
  if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) {
    return;
  }
  const relativePath = fileUrl.replace(/^\/uploads\//, '');
  const resolved = path.resolve(UPLOADS_ROOT, relativePath);
  if (!resolved.startsWith(UPLOADS_ROOT)) {
    return;
  }
  if (fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup failures so API operations remain resilient
    }
  }
};

/**
 * Recalculate completed materials and percentage against current course materials.
 */
const syncEnrollmentProgress = (enrollment, course) => {
  const validIds = new Set((course.materials || []).map((m) => m._id.toString()));
  enrollment.completedMaterials = (enrollment.completedMaterials || []).filter((id) =>
    validIds.has(id.toString())
  );
  const total = validIds.size;
  if (total === 0) {
    enrollment.progressPercent = 0;
    enrollment.status = 'active';
  } else {
    const pct = Math.round((enrollment.completedMaterials.length / total) * 100);
    enrollment.progressPercent = Math.min(100, Math.max(0, pct));
    enrollment.status = enrollment.progressPercent === 100 ? 'completed' : 'active';
  }
  return enrollment;
};

module.exports = {
  UPLOADS_ROOT,
  removeUploadedFile,
  syncEnrollmentProgress,
};
