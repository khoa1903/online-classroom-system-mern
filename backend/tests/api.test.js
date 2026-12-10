process.env.NODE_ENV = 'test';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/online_classroom_mern_test';
process.env.JWT_SECRET = 'test_secret_key_for_automated_suite';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');

describe('Online Classroom MERN RESTful API Integration Tests', () => {
  let adminToken;
  let teacherToken;
  let otherTeacherToken;
  let studentToken;
  let studentId;
  let teacherId;
  let categoryId;
  let courseId;
  let materialId;
  let assignmentId;
  let submissionId;

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();

    // Seed an Admin directly (self-registration blocks admin creation)
    const admin = await User.create({
      fullName: 'System Admin',
      email: 'admin.test@educlass.vn',
      password: 'password123',
      role: 'admin',
    });
    assert.ok(admin._id);
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('Authentication: blocks self-registering as admin, registers teacher & student, logs in admin', async () => {
    const blockedAdmin = await request(app).post('/api/auth/register').send({
      fullName: 'Fake Admin',
      email: 'fake@educlass.vn',
      password: 'password123',
      role: 'admin',
    });
    assert.equal(blockedAdmin.status, 403);

    const regTeacher = await request(app).post('/api/auth/register').send({
      fullName: 'Giảng viên Test',
      email: 'teacher.test@educlass.vn',
      password: 'password123',
      role: 'teacher',
    });
    assert.equal(regTeacher.status, 201);
    teacherToken = regTeacher.body.token;
    teacherId = regTeacher.body.user._id;

    const regOtherTeacher = await request(app).post('/api/auth/register').send({
      fullName: 'Giảng viên Khác',
      email: 'other.teacher@educlass.vn',
      password: 'password123',
      role: 'teacher',
    });
    assert.equal(regOtherTeacher.status, 201);
    otherTeacherToken = regOtherTeacher.body.token;

    const regStudent = await request(app).post('/api/auth/register').send({
      fullName: 'Sinh viên Test',
      email: 'student.test@educlass.vn',
      password: 'password123',
      role: 'student',
      studentCode: 'SV001',
    });
    assert.equal(regStudent.status, 201);
    studentToken = regStudent.body.token;
    studentId = regStudent.body.user._id;

    const loginAdmin = await request(app).post('/api/auth/login').send({
      email: 'admin.test@educlass.vn',
      password: 'password123',
    });
    assert.equal(loginAdmin.status, 200);
    adminToken = loginAdmin.body.token;
  });

  it('Admin: creates category, verifies student cannot create category (403)', async () => {
    const forbidden = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Hack Category' });
    assert.equal(forbidden.status, 403);

    const created = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Lập trình Web',
        description: 'Khóa học MERN Stack',
        color: '#4f46e5',
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.category.slug, 'lap-trinh-web');
    categoryId = created.body.category._id;
  });

  it('Teacher: creates course, uploads PDF + reading material, enforces ownership', async () => {
    const createCourse = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Khóa học MERN Kiểm thử',
        code: 'MERN101',
        description: 'Xây dựng ứng dụng lớp học trực tuyến',
        category: categoryId,
        level: 'Trung cấp',
      });
    assert.equal(createCourse.status, 201);
    courseId = createCourse.body.course._id;

    // Another teacher cannot edit or delete this course
    const forbiddenUpdate = await request(app)
      .put(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${otherTeacherToken}`)
      .send({ title: 'Sửa trái phép' });
    assert.equal(forbiddenUpdate.status, 403);

    // Add reading material
    const addReading = await request(app)
      .post(`/api/courses/${courseId}/materials`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .field('title', 'Bài 1: Giới thiệu MERN')
      .field('type', 'reading')
      .field('content', 'Nội dung bài học chi tiết về MERN Stack');
    assert.equal(addReading.status, 201);

    // Add PDF material via multipart upload
    const pdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF', 'utf8');
    const addPdf = await request(app)
      .post(`/api/courses/${courseId}/materials`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .field('title', 'Bài 2: Slide PDF')
      .field('type', 'pdf')
      .attach('file', pdfBuffer, {
        filename: 'lecture.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(addPdf.status, 201);
    materialId = addPdf.body.material._id;
    assert.ok(addPdf.body.material.fileUrl.endsWith('.pdf'));
  });

  it('Teacher: creates assignment in the course', async () => {
    const res = await request(app)
      .post(`/api/courses/${courseId}/assignments`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Bài tập 1: Thiết kế Schema',
        description: 'Mô tả các collection chính',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
        maxScore: 10,
      });
    assert.equal(res.status, 201);
    assignmentId = res.body.assignment._id;
  });

  it('Student: enrolls, prevents duplicate enrollment, tracks progress, submits assignment', async () => {
    const enrollRes = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId });
    assert.equal(enrollRes.status, 201);

    const dupRes = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId });
    assert.equal(dupRes.status, 409);

    // Complete 1 of 2 materials => progressPercent should be 50
    const toggleRes = await request(app)
      .patch(`/api/enrollments/${courseId}/materials/${materialId}/toggle`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.body.enrollment.progressPercent, 50);

    // Submit assignment with text content
    const submitRes = await request(app)
      .post(`/api/assignments/${assignmentId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .field('content', 'Bài làm chi tiết của sinh viên');
    assert.equal(submitRes.status, 201);
    submissionId = submitRes.body.submission._id;
  });

  it('Teacher: views enrolled students and grades assignment; Student sees grade', async () => {
    const stuListRes = await request(app)
      .get(`/api/courses/${courseId}/students`)
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(stuListRes.status, 200);
    assert.equal(stuListRes.body.count, 1);
    assert.equal(stuListRes.body.students[0].progressPercent, 50);

    const gradeRes = await request(app)
      .patch(`/api/submissions/${submissionId}/grade`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ score: 9.5, feedback: 'Làm bài tốt!' });
    assert.equal(gradeRes.status, 200);
    assert.equal(gradeRes.body.submission.score, 9.5);
    assert.equal(gradeRes.body.submission.status, 'graded');

    const mySubs = await request(app)
      .get('/api/submissions/my')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(mySubs.status, 200);
    assert.equal(mySubs.body.submissions[0].score, 9.5);
  });

  it('Admin: locks student account, blocks login & token access (403), then unlocks', async () => {
    const lockRes = await request(app)
      .patch(`/api/admin/users/${studentId}/toggle-lock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ lockReason: 'Kiểm thử khóa tài khoản' });
    assert.equal(lockRes.status, 200);
    assert.equal(lockRes.body.user.isLocked, true);

    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: 'student.test@educlass.vn',
      password: 'password123',
    });
    assert.equal(blockedLogin.status, 403);

    const blockedMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(blockedMe.status, 403);

    // Unlock
    const unlockRes = await request(app)
      .patch(`/api/admin/users/${studentId}/toggle-lock`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(unlockRes.status, 200);
    assert.equal(unlockRes.body.user.isLocked, false);
  });

  it('Error Handling: returns 400 on malformed ObjectId and 404 on unknown route', async () => {
    const badId = await request(app).get('/api/courses/invalid-object-id');
    assert.equal(badId.status, 400);

    const notFound = await request(app).get('/api/unknown-endpoint');
    assert.equal(notFound.status, 404);
  });
});
