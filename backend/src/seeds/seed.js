const fs = require('fs');
const path = require('path');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { UPLOADS_ROOT } = require('../utils/fileHelper');

/**
 * Generate a minimal valid PDF 1.4 file on disk so seeded PDF materials
 * are genuinely downloadable and renderable in any browser PDF viewer.
 */
const writeSamplePdf = (filename, titleLine, subtitleLines) => {
  const dir = path.join(UPLOADS_ROOT, 'materials');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const filePath = path.join(dir, filename);

  const escapePdfText = (s) =>
    s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  const lines = [
    'BT',
    '/F1 18 Tf',
    '50 760 Td',
    `(${escapePdfText(titleLine)}) Tj`,
    '/F1 12 Tf',
    '0 -28 Td',
  ];

  subtitleLines.forEach((line) => {
    lines.push(`(${escapePdfText(line)}) Tj`);
    lines.push('0 -20 Td');
  });
  lines.push('ET');

  const streamContent = lines.join('\n');
  const objects = [];

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n'
  );
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  );
  objects.push(
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  );

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  fs.writeFileSync(filePath, pdf, 'utf8');
  const stat = fs.statSync(filePath);
  return {
    fileUrl: `/uploads/materials/${filename}`,
    fileName: filename,
    fileSize: stat.size,
  };
};

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing database collections...');
  await Promise.all([
    Submission.deleteMany({}),
    Assignment.deleteMany({}),
    Enrollment.deleteMany({}),
    Course.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Creating sample PDF lecture documents...');
  const pdfMernArch = writeSamplePdf(
    'Slide-Kien-Truc-MERN-Stack.pdf',
    'EduClass MERN - Bai giang Kien truc RESTful API & MERN Stack',
    [
      'Mon hoc: Lap trinh Web (MERN Stack) - Ma lop: WEB301',
      'Giang vien: ThS. Tran Van Minh',
      '1. Tong quan mo hinh Client - Server va RESTful API.',
      '2. Phan tang Express.js: Routes, Controllers, Models, Middlewares.',
      '3. Xac thuc JWT (JSON Web Token) & Phan quyen RBAC 3 vai tro.',
      '4. Ket noi MongoDB voi Mongoose ODM va thiet ke Schema.',
      '5. Luu y bao mat CORS, Helmet va xu ly loi tap trung.',
    ]
  );

  const pdfReactHooks = writeSamplePdf(
    'Tai-Lieu-React-Hooks-Context.pdf',
    'EduClass MERN - React Functional Components, Hooks & Context API',
    [
      'Mon hoc: React.js Hooks & Quan ly Trang thai - Ma lop: FE202',
      'Giang vien: TS. Le Thi Mai Hoa',
      '1. Lifecycle voi useEffect va toi uu re-render.',
      '2. Quan ly state tap trung bang React Context + useReducer.',
      '3. Toi uu giao dien Responsive voi Tailwind CSS.',
      '4. Tich hop Axios Interceptor cho JWT Bearer Token.',
    ]
  );

  const pdfMongoSchema = writeSamplePdf(
    'Giao-Trinh-MongoDB-Mongoose.pdf',
    'EduClass MERN - Thiet ke Schema MongoDB & Indexing',
    [
      'Mon hoc: Thiet ke Co so du lieu NoSQL - Ma lop: DB204',
      'Giang vien: TS. Le Thi Mai Hoa',
      '1. Embedding vs Referencing trong thiet ke document.',
      '2. Su dung ObjectId populate va Compound Index duy nhat.',
      '3. Aggregation Pipeline thong ke du lieu he thong.',
    ]
  );

  const pdfAiIntro = writeSamplePdf(
    'Slide-Nhap-Mon-Machine-Learning.pdf',
    'EduClass MERN - Nhap mon Tri tue Nhan tao & Machine Learning',
    [
      'Mon hoc: Nhap mon Tri tue Nhan tao - Ma lop: AI105',
      '1. Hoc co giam sat (Supervised Learning) va Hoc khong giam sat.',
      '2. Quy trinh huan luyen, kiem thu va danh gia mo hinh.',
    ]
  );

  console.log('Seeding Users...');
  const [adminUser, teacherMinh, teacherHoa, studentHuy, studentHa, studentLong, lockedUser] =
    await User.create([
      {
        fullName: 'Nguyễn Hoàng Xuân Khoa',
        email: 'admin@educlass.vn',
        password: 'password123',
        role: 'admin',
        studentCode: '1822041299',
        bio: 'Quản trị viên hệ thống Lớp học Trực tuyến EduClass MERN.',
      },
      {
        fullName: 'ThS. Trần Văn Minh',
        email: 'minh.teacher@educlass.vn',
        password: 'password123',
        role: 'teacher',
        studentCode: 'GV001',
        bio: 'Giảng viên Bộ môn Công nghệ Phần mềm — Chuyên sâu Node.js, Express, MongoDB & Cloud.',
      },
      {
        fullName: 'TS. Lê Thị Mai Hoa',
        email: 'hoa.teacher@educlass.vn',
        password: 'password123',
        role: 'teacher',
        studentCode: 'GV002',
        bio: 'Tiến sĩ Khoa học Máy tính — Phụ trách các học phần React.js, UI/UX và Cơ sở dữ liệu.',
      },
      {
        fullName: 'Phạm Quang Huy',
        email: 'huy.student@educlass.vn',
        password: 'password123',
        role: 'student',
        studentCode: 'SV202601',
        bio: 'Sinh viên năm 3 ngành Công nghệ Thông tin, yêu thích lập trình Fullstack.',
      },
      {
        fullName: 'Nguyễn Thị Thu Hà',
        email: 'ha.student@educlass.vn',
        password: 'password123',
        role: 'student',
        studentCode: 'SV202602',
        bio: 'Sinh viên chuyên ngành Kỹ thuật Phần mềm.',
      },
      {
        fullName: 'Lê Hoàng Long',
        email: 'long.student@educlass.vn',
        password: 'password123',
        role: 'student',
        studentCode: 'SV202603',
        bio: 'Sinh viên ngành Hệ thống Thông tin.',
      },
      {
        fullName: 'Vũ Đức Thành',
        email: 'locked.user@educlass.vn',
        password: 'password123',
        role: 'student',
        studentCode: 'SV202699',
        isLocked: true,
        lockReason: 'Vi phạm quy chế thi cử và đăng tải nội dung không phù hợp.',
      },
    ]);

  console.log('Seeding Categories...');
  const [catWeb, catData, catDb, catUx, catSec] = await Category.create([
    {
      name: 'Lập trình Web',
      slug: 'lap-trinh-web',
      description: 'Xây dựng ứng dụng web hiện đại Frontend, Backend và Fullstack MERN.',
      color: '#4f46e5',
      createdBy: adminUser._id,
    },
    {
      name: 'Khoa học Dữ liệu & AI',
      slug: 'khoa-hoc-du-lieu-ai',
      description: 'Phân tích dữ liệu, Machine Learning và Trí tuệ nhân tạo ứng dụng.',
      color: '#0ea5e9',
      createdBy: adminUser._id,
    },
    {
      name: 'Cơ sở dữ liệu',
      slug: 'co-so-du-lieu',
      description: 'Thiết kế, tối ưu và vận hành cơ sở dữ liệu SQL và NoSQL (MongoDB).',
      color: '#10b981',
      createdBy: adminUser._id,
    },
    {
      name: 'Thiết kế UI/UX',
      slug: 'thiet-ke-ui-ux',
      description: 'Thiết kế giao diện người dùng, trải nghiệm sản phẩm số với Figma.',
      color: '#ec4899',
      createdBy: adminUser._id,
    },
    {
      name: 'An toàn thông tin',
      slug: 'an-toan-thong-tin',
      description: 'Bảo mật ứng dụng web, xác thực JWT, mã hóa và phòng chống tấn công.',
      color: '#f59e0b',
      createdBy: adminUser._id,
    },
  ]);

  console.log('Seeding Courses & Materials...');
  const [courseWeb, courseReact, courseDb, courseAi, courseUx] = await Course.create([
    {
      title: 'Phát triển Ứng dụng Web Hiện đại với MERN Stack',
      code: 'WEB301',
      description:
        'Khóa học toàn diện giúp sinh viên làm chủ kiến trúc Fullstack với MongoDB, Express.js, React.js và Node.js. Nội dung bao gồm xây dựng RESTful API chuẩn MVC, xác thực bảo mật JWT, phân quyền RBAC 3 vai trò và triển khai giao diện Responsive bằng Tailwind CSS.',
      category: catWeb._id,
      teacher: teacherMinh._id,
      level: 'Trung cấp',
      status: 'open',
      materials: [
        {
          title: 'Bài 1: Tổng quan kiến trúc MERN Stack & RESTful API',
          type: 'reading',
          description: 'Tìm hiểu luồng Request/Response giữa React Client, Express API và MongoDB.',
          durationMinutes: 20,
          order: 1,
          content:
            '### 1. Giới thiệu về MERN Stack\nMERN là viết tắt của bốn công nghệ mã nguồn mở hàng đầu: **MongoDB**, **Express.js**, **React.js** và **Node.js**. Điểm mạnh lớn nhất của MERN là sử dụng thống nhất ngôn ngữ JavaScript/JSON từ tầng cơ sở dữ liệu đến tầng giao diện.\n\n### 2. Kiến trúc phân tầng Backend\n- **Routes**: Tiếp nhận URL và phương thức HTTP (GET, POST, PUT, PATCH, DELETE), gắn middleware xác thực.\n- **Controllers**: Xử lý nghiệp vụ, kiểm tra dữ liệu đầu vào và trả về JSON chuẩn.\n- **Models**: Định nghĩa lược đồ Mongoose Schema, validation và các index tối ưu truy vấn.\n- **Middlewares**: Xác thực JWT, kiểm tra phân quyền theo vai trò (Admin/Teacher/Student) và xử lý lỗi tập trung.\n\n### 3. Ghi chú thực hành\nSinh viên cần đọc kỹ tài liệu PDF đính kèm ở bài học tiếp theo trước khi làm Bài tập số 1.',
        },
        {
          title: 'Bài 2: Slide bài giảng Kiến trúc RESTful API & JWT (PDF)',
          type: 'pdf',
          description: 'Tài liệu slide PDF chi tiết về JWT, bcryptjs và cấu trúc Middleware Express.',
          durationMinutes: 25,
          order: 2,
          ...pdfMernArch,
        },
        {
          title: 'Bài 3: Video hướng dẫn xây dựng Express & MongoDB thực chiến',
          type: 'video',
          description: 'Video minh họa từng bước khởi tạo Express Server và kết nối Mongoose.',
          durationMinutes: 35,
          order: 3,
          videoUrl: 'https://www.youtube.com/watch?v=7CqJlxBYj-M',
        },
        {
          title: 'Bài 4: Xử lý lỗi tập trung & Bảo mật API trong Node.js',
          type: 'reading',
          description: 'Áp dụng ApiError, asyncHandler, Helmet, CORS và Multer upload an toàn.',
          durationMinutes: 18,
          order: 4,
          content:
            '### Xử lý lỗi tập trung (Centralized Error Handling)\nThay vì lặp lại khối `try/catch` ở mọi controller, ta sử dụng wrapper `asyncHandler` để chuyển tiếp lỗi tự động về `errorHandler` middleware của Express.\n\n### Các loại lỗi thường gặp cần chuẩn hóa:\n1. **CastError (400)**: Sai định dạng ObjectId.\n2. **Duplicate Key 11000 (409)**: Trùng email hoặc mã lớp học.\n3. **ValidationError (400)**: Thiếu trường bắt buộc hoặc sai quy tắc độ dài.\n4. **JWT Error / Expired (401)** và **Account Locked (403)**.',
        },
      ],
    },
    {
      title: 'React.js Hooks & Quản lý Trạng thái Nâng cao',
      code: 'FE202',
      description:
        'Trang bị tư duy xây dựng giao diện React hiện đại bằng Functional Components, Custom Hooks, React Context kết hợp useReducer và thiết kế hệ thống Component tái sử dụng với Tailwind CSS.',
      category: catWeb._id,
      teacher: teacherHoa._id,
      level: 'Cơ bản',
      status: 'open',
      materials: [
        {
          title: 'Bài 1: Tài liệu React Hooks & Context API (PDF)',
          type: 'pdf',
          description: 'Tổng hợp kiến thức useState, useEffect, useContext và useReducer.',
          durationMinutes: 20,
          order: 1,
          ...pdfReactHooks,
        },
        {
          title: 'Bài 2: Video hướng dẫn React Context & Protected Routes',
          type: 'video',
          description: 'Cách bảo vệ các route theo vai trò Admin, Teacher, Student trên Frontend.',
          durationMinutes: 30,
          order: 2,
          videoUrl: 'https://www.youtube.com/watch?v=TNhaISOUy6Q',
        },
        {
          title: 'Bài 3: Chuẩn hóa Axios Interceptor & Toast thông báo',
          type: 'reading',
          description: 'Tự động đính kèm JWT Bearer Token vào mọi HTTP Request.',
          durationMinutes: 15,
          order: 3,
          content:
            '### Axios Request & Response Interceptors\nKhi người dùng đăng nhập thành công, JWT token được lưu an toàn và tự động gắn vào header `Authorization: Bearer <token>` thông qua Axios Request Interceptor.\n\nNếu Server phản hồi mã lỗi `401 Unauthorized` hoặc `403 Forbidden` (tài khoản bị khóa), Response Interceptor sẽ tự động thông báo cho người dùng và điều hướng về trang đăng nhập.',
        },
      ],
    },
    {
      title: 'Thiết kế Cơ sở dữ liệu NoSQL với MongoDB',
      code: 'DB204',
      description:
        'Học cách mô hình hóa dữ liệu phi quan hệ trong MongoDB, thiết kế Mongoose Schema chuẩn hóa với ObjectId referencing, subdocuments, compound unique index và Aggregation Pipeline.',
      category: catDb._id,
      teacher: teacherHoa._id,
      level: 'Trung cấp',
      status: 'open',
      materials: [
        {
          title: 'Bài 1: Giáo trình Thiết kế Schema MongoDB (PDF)',
          type: 'pdf',
          description: 'Phân tích chiến lược Embedding và Referencing trong thực tế.',
          durationMinutes: 25,
          order: 1,
          ...pdfMongoSchema,
        },
        {
          title: 'Bài 2: Compound Index & Tính toàn vẹn dữ liệu',
          type: 'reading',
          description: 'Cách ngăn chặn ghi danh trùng lặp và nộp bài trùng bằng Unique Index.',
          durationMinutes: 15,
          order: 2,
          content:
            '### Unique Compound Index trong Mongoose\nVí dụ với collection `Enrollments`, một sinh viên chỉ có thể ghi danh một lần vào mỗi khóa học:\n```js\nEnrollmentSchema.index({ student: 1, course: 1 }, { unique: true });\n```\nTương tự với collection `Submissions`, mỗi sinh viên chỉ có một bản nộp bài đang hiệu lực cho mỗi `Assignment`.',
        },
        {
          title: 'Bài 3: Video MongoDB Aggregation Pipeline căn bản',
          type: 'video',
          description: 'Thống kê số lượng sinh viên ghi danh và điểm trung bình bằng $group, $match.',
          durationMinutes: 28,
          order: 3,
          videoUrl: 'https://www.youtube.com/watch?v=vx1FTA63K7k',
        },
      ],
    },
    {
      title: 'Nhập môn Trí tuệ Nhân tạo & Machine Learning',
      code: 'AI105',
      description:
        'Giới thiệu nền tảng về Học máy (Machine Learning), các thuật toán phân loại, hồi quy, cây quyết định và quy trình đánh giá mô hình trên bộ dữ liệu thực tế.',
      category: catData._id,
      teacher: teacherMinh._id,
      level: 'Cơ bản',
      status: 'open',
      materials: [
        {
          title: 'Bài 1: Slide Nhập môn Machine Learning (PDF)',
          type: 'pdf',
          description: 'Tổng quan Supervised Learning, Unsupervised Learning và bài toán thực tế.',
          durationMinutes: 20,
          order: 1,
          ...pdfAiIntro,
        },
        {
          title: 'Bài 2: Phân biệt Overfitting và Underfitting',
          type: 'reading',
          description: 'Hiểu về Bias-Variance Tradeoff và kỹ thuật Cross-Validation.',
          durationMinutes: 15,
          order: 2,
          content:
            '### Overfitting vs Underfitting\n- **Overfitting** xảy ra khi mô hình học quá sát nhiễu của tập huấn luyện nhưng dự đoán kém trên dữ liệu mới.\n- **Underfitting** xảy ra khi mô hình quá đơn giản không nắm bắt được quy luật dữ liệu.\nGiải pháp: Chia tập Train/Validation/Test hợp lý, dùng Regularization và thu thập thêm dữ liệu.',
        },
      ],
    },
    {
      title: 'Thiết kế Trải nghiệm Người dùng UI/UX với Figma',
      code: 'UX102',
      description:
        'Thực hành quy trình Design Thinking, xây dựng Wireframe, Design System, Component Library và Prototype tương tác cho ứng dụng web học tập trực tuyến.',
      category: catUx._id,
      teacher: teacherHoa._id,
      level: 'Cơ bản',
      status: 'open',
      materials: [
        {
          title: 'Bài 1: Nguyên lý thị giác & Hệ thống lưới (Grid System)',
          type: 'reading',
          description: 'Áp dụng khoảng trắng, phân cấp chữ và độ tương phản màu sắc WCAG.',
          durationMinutes: 20,
          order: 1,
          content:
            '### 5 Nguyên tắc cốt lõi trong thiết kế giao diện EdTech\n1. **Phân cấp thông tin rõ ràng**: Tiêu đề khóa học, tiến độ % và nút hành động chính phải nổi bật.\n2. **Nhất quán (Consistency)**: Sử dụng bảng màu và bo góc đồng bộ trên toàn bộ ứng dụng.\n3. **Phản hồi tức thì**: Hiển thị loading, toast thông báo và trạng thái hoàn thành bài học rõ ràng.',
        },
        {
          title: 'Bài 2: Video hướng dẫn Auto Layout & Design Tokens trong Figma',
          type: 'video',
          description: 'Thiết kế Responsive Card và Dashboard nhanh chóng với Auto Layout.',
          durationMinutes: 25,
          order: 2,
          videoUrl: 'https://www.youtube.com/watch?v=FTFaQWZBqQ8',
        },
      ],
    },
  ]);

  console.log('Seeding Assignments...');
  const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pastDate = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [assignWeb1, assignWeb2, assignReact1, assignDb1, assignAi1] =
    await Assignment.create([
      {
        course: courseWeb._id,
        teacher: teacherMinh._id,
        title: 'Bài tập 1: Thiết kế RESTful API & Schema Mongoose cho Module Khóa học',
        description:
          'Sinh viên trình bày cấu trúc Mongoose Schema cho User, Course, Enrollment và giải thích cách bảo vệ route bằng JWT Middleware. Nộp báo cáo ngắn dạng văn bản hoặc đính kèm file PDF/DOCX.',
        dueDate: futureDate(7),
        maxScore: 10,
      },
      {
        course: courseWeb._id,
        teacher: teacherMinh._id,
        title: 'Bài tập 2: Xây dựng trang Dashboard Giảng viên & Chấm điểm',
        description:
          'Hoàn thiện giao diện React cho phép giảng viên tạo khóa học, đăng tải tài liệu PDF và chấm điểm bài nộp của sinh viên. Mô tả ngắn luồng xử lý State hoặc đính kèm ảnh chụp màn hình.',
        dueDate: futureDate(14),
        maxScore: 10,
      },
      {
        course: courseReact._id,
        teacher: teacherHoa._id,
        title: 'Bài tập 1: Quản lý xác thực bằng React Context & Custom Hook',
        description:
          'Viết đoạn code minh họa AuthContext lưu trữ token, user và cơ chế ProtectedRoute theo vai trò.',
        dueDate: futureDate(10),
        maxScore: 10,
      },
      {
        course: courseDb._id,
        teacher: teacherHoa._id,
        title: 'Bài tập 1: Vẽ sơ đồ ERD & Viết truy vấn Aggregation thống kê',
        description:
          'Thiết kế quan hệ 1-N và N-N giữa Users, Courses, Enrollments và Assignments trong MongoDB.',
        dueDate: futureDate(9),
        maxScore: 10,
      },
      {
        course: courseAi._id,
        teacher: teacherMinh._id,
        title: 'Bài tập 1: Phân tích bài toán phân loại dữ liệu sinh viên',
        description:
          'Đề xuất đặc trưng đầu vào (features) và mô hình phù hợp để dự đoán khả năng hoàn thành khóa học.',
        dueDate: futureDate(12),
        maxScore: 10,
      },
    ]);

  console.log('Seeding Enrollments & Learning Progress...');
  const webMats = courseWeb.materials;
  const reactMats = courseReact.materials;
  const dbMats = courseDb.materials;
  const uxMats = courseUx.materials;

  await Enrollment.create([
    {
      student: studentHuy._id,
      course: courseWeb._id,
      completedMaterials: [webMats[0]._id, webMats[1]._id, webMats[2]._id],
      progressPercent: 75,
      status: 'active',
      enrolledAt: pastDate(10),
    },
    {
      student: studentHuy._id,
      course: courseReact._id,
      completedMaterials: reactMats.map((m) => m._id),
      progressPercent: 100,
      status: 'completed',
      enrolledAt: pastDate(15),
    },
    {
      student: studentHuy._id,
      course: courseDb._id,
      completedMaterials: [dbMats[0]._id],
      progressPercent: 33,
      status: 'active',
      enrolledAt: pastDate(4),
    },
    {
      student: studentHa._id,
      course: courseWeb._id,
      completedMaterials: webMats.map((m) => m._id),
      progressPercent: 100,
      status: 'completed',
      enrolledAt: pastDate(12),
    },
    {
      student: studentHa._id,
      course: courseUx._id,
      completedMaterials: [uxMats[0]._id],
      progressPercent: 50,
      status: 'active',
      enrolledAt: pastDate(5),
    },
    {
      student: studentLong._id,
      course: courseWeb._id,
      completedMaterials: [webMats[0]._id],
      progressPercent: 25,
      status: 'active',
      enrolledAt: pastDate(3),
    },
  ]);

  console.log('Seeding Submissions & Grades...');
  await Submission.create([
    {
      assignment: assignWeb1._id,
      course: courseWeb._id,
      student: studentHuy._id,
      content:
        'Em đã hoàn thành thiết kế 4 collection chính gồm Users, Courses, Enrollments, Assignments (kèm Categories và Submissions). Middleware protect giải mã JWT Bearer Token, kiểm tra isLocked trước khi gắn req.user, và authorize(...roles) giới hạn quyền Teacher/Admin/Student.',
      submittedAt: pastDate(2),
      status: 'graded',
      score: 9.5,
      feedback:
        'Bài làm rất chi tiết, cấu trúc phân tầng Controller/Model sạch sẽ và xử lý kiểm tra trạng thái khóa tài khoản hợp lý. Cần bổ sung thêm chỉ mục unique cho cặp (student, course).',
      gradedAt: pastDate(1),
      gradedBy: teacherMinh._id,
    },
    {
      assignment: assignWeb2._id,
      course: courseWeb._id,
      student: studentHuy._id,
      content:
        'Em đã xây dựng giao diện TeacherDashboard hỗ trợ CRUD khóa học, upload PDF qua FormData multipart và hiển thị bảng danh sách sinh viên kèm tiến độ %.',
      submittedAt: pastDate(0.5),
      status: 'submitted',
    },
    {
      assignment: assignWeb1._id,
      course: courseWeb._id,
      student: studentHa._id,
      content:
        'Trình bày đầy đủ lược đồ Mongoose với ObjectId ref, validation lỗi 400/401/403/409 và cơ chế cascade delete khi xóa khóa học.',
      submittedAt: pastDate(3),
      status: 'graded',
      score: 10,
      feedback: 'Xuất sắc! Phân tích đầy đủ các ràng buộc toàn vẹn dữ liệu và HTTP Status Codes.',
      gradedAt: pastDate(2),
      gradedBy: teacherMinh._id,
    },
    {
      assignment: assignWeb1._id,
      course: courseWeb._id,
      student: studentLong._id,
      content:
        'Em gửi bài mô tả sơ đồ ERD giữa User, Course, Enrollment và Assignment cùng bảng endpoint API chính.',
      submittedAt: pastDate(1),
      status: 'submitted',
    },
    {
      assignment: assignReact1._id,
      course: courseReact._id,
      student: studentHuy._id,
      content:
        'Sử dụng createContext + useReducer kết hợp localStorage để duy trì phiên đăng nhập JWT và điều hướng phân quyền qua ProtectedRoute.',
      submittedAt: pastDate(5),
      status: 'graded',
      score: 9.0,
      feedback: 'Cài đặt AuthContext mạch lạc, xử lý logout và loading state tốt.',
      gradedAt: pastDate(4),
      gradedBy: teacherHoa._id,
    },
  ]);

  console.log('Seed completed successfully!');
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
