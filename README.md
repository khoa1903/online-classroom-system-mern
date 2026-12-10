# Hệ thống Lớp học Trực tuyến (EduClass MERN — Online Classroom)

Đồ án Tiểu luận Cuối kỳ — **Học phần: Phát triển ứng dụng web (`037021002`) — Lập trình Web (MERN Stack)**  
Chủ đề: **Xây dựng Hệ thống Lớp học Trực tuyến (Online Classroom)** *(dựa trên danh sách 40 Best Web App Ideas for Students Project — iTechnolabs)*

- **Trường / Khoa:** Trường Đại học Công nghệ Đồng Nai (DNTU) — Khoa Công nghệ Thông tin
- **Sinh viên thực hiện:** Nguyễn Hoàng Xuân Khoa
- **Mã số sinh viên (MSSV):** 1822041299
- **Giảng viên hướng dẫn:** ThS. Trần Sơn Hải
- **Hình thức:** Cá nhân
- **Báo cáo tiểu luận hoàn chỉnh:**
  - Bản Word (`.docx`): [`Bao_Cao_Tieu_Luan_Online_Classroom_1822041299.docx`](./Bao_Cao_Tieu_Luan_Online_Classroom_1822041299.docx)
  - Bản PDF (`.pdf`): [`Bao_Cao_Tieu_Luan_Online_Classroom_1822041299.pdf`](./Bao_Cao_Tieu_Luan_Online_Classroom_1822041299.pdf)

---

## 1. Công nghệ sử dụng (MERN Stack)

- **MongoDB & Mongoose 8:** Thiết kế lược đồ chặt chẽ với 6 collections (`Users`, `Courses` nhúng `Materials`, `Enrollments`, `Assignments`, `Categories`, `Submissions`), liên kết `ObjectId` và Compound Unique Index.
- **Node.js & Express.js:** Kiến trúc RESTful API phân tầng rõ ràng (`Routes` → `Middlewares` → `Controllers` → `Models`), xử lý lỗi tập trung (`ApiError`, `asyncHandler`, `errorHandler`), xác thực JWT (`jsonwebtoken`, `bcryptjs`) và upload tệp (`Multer v2`).
- **React.js (Vite) & Tailwind CSS:** Sử dụng Functional Components + React Hooks, quản lý trạng thái tập trung với `AuthContext` (`useReducer`) và `ToastContext`, giao diện Responsive hiện đại kết hợp `lucide-react`.

---

## 2. Các tính năng cốt lõi

### Xác thực & Phân quyền (JWT + RBAC 3 vai trò)
- Đăng ký và đăng nhập bảo mật bằng JWT Bearer Token + `bcryptjs`.
- Phân quyền 3 vai trò: `admin` (Quản trị viên), `teacher` (Giảng viên), `student` (Sinh viên).
- Hỗ trợ khóa/mở khóa tài khoản tức thì (tài khoản bị khóa bị chặn đăng nhập và API với HTTP `403 Forbidden`).

### Giảng viên (Teacher)
- CRUD khóa học / lớp học của mình.
- Đăng tải tài liệu học tập: **Upload file PDF**, **Video link (YouTube)**, **Bài đọc (Markdown)**.
- Tạo và quản lý bài tập (`Assignments`).
- Xem danh sách sinh viên ghi danh kèm tiến độ học tập % và **chấm điểm + nhận xét bài nộp**.

### Sinh viên (Student)
- Tìm kiếm, lọc theo danh mục/trình độ và **ghi danh (Enroll)** vào lớp học đang mở.
- Xem bài giảng Video, đọc tài liệu lý thuyết, **xem/tải tệp PDF** trực tiếp.
- Đánh dấu hoàn thành bài học để tự động cập nhật tiến độ `%` khóa học.
- **Nộp bài tập** (tải tệp đính kèm hoặc nhập văn bản) và xem bảng điểm + nhận xét chi tiết.

### Quản trị viên (Admin)
- Thống kê tổng quan toàn hệ thống.
- Quản lý người dùng: tìm kiếm, lọc, **Khóa / Mở khóa tài khoản**, cập nhật vai trò.
- Quản lý **Danh mục khóa học** (CRUD Category) và kiểm duyệt trạng thái khóa học toàn hệ thống (`open`, `draft`, `archived`).

---

## 3. Hướng dẫn cài đặt và khởi chạy cục bộ

### Yêu cầu môi trường
- **Node.js** `>= 18.x` (đã kiểm thử trên `v24.21.0`)
- **MongoDB Server** đang chạy cục bộ (`mongodb://127.0.0.1:27017`) hoặc MongoDB Atlas URI

### Các bước thực hiện

```bash
# 1. Clone repository
git clone https://github.com/khoa1903/online-classroom-system-mern.git
cd online-classroom-system-mern

# 2. Tạo file biến môi trường cho Backend từ mẫu
cp backend/.env.example backend/.env
# (Trên Windows PowerShell: Copy-Item backend\.env.example backend\.env)

# 3. Cài đặt thư viện cho Backend và Frontend
cd backend && npm install
cd ../frontend && npm install

# 4. Nạp dữ liệu mẫu & tự động tạo tệp PDF bài giảng
cd ../backend && npm run seed

# 5. Khởi chạy Backend (Port 5000) và Frontend (Port 5173)
# Terminal 1:
cd backend && npm start

# Terminal 2:
cd frontend && npm run dev
```

Truy cập ứng dụng tại: **`http://localhost:5173`**

### Chạy kiểm thử tự động (Backend API Integration Tests)
```bash
cd backend
npm test
```

---

## 4. Tài khoản Demo kiểm thử

Sau khi chạy `npm run seed`, mật khẩu mặc định cho tất cả tài khoản bên dưới là **`password123`**:

| Vai trò | Họ và tên | Email | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Admin** | Nguyễn Hoàng Xuân Khoa | `admin@educlass.vn` | Quản trị người dùng, danh mục & khóa học |
| **Teacher** | ThS. Trần Văn Minh | `minh.teacher@educlass.vn` | Phụ trách `WEB301`, `AI105`, chấm điểm |
| **Teacher** | TS. Lê Thị Mai Hoa | `hoa.teacher@educlass.vn` | Phụ trách `FE202`, `DB204`, `UX102` |
| **Student** | Phạm Quang Huy | `huy.student@educlass.vn` | Ghi danh 3 khóa học, có điểm `9.5/10` |
| **Student** | Nguyễn Thị Thu Hà | `ha.student@educlass.vn` | Hoàn thành 100%, điểm `10/10` |
| **Locked** | Vũ Đức Thành | `locked.user@educlass.vn` | Kiểm thử chặn đăng nhập (`403 Forbidden`) |

---

## 5. Hình ảnh minh họa

| Trang chủ & Danh mục | Không gian học tập & PDF |
| :---: | :---: |
| ![Trang chủ](docs/screenshots/01_trang_chu.png) | ![PDF](docs/screenshots/05_sinh_vien_tai_lieu_pdf.png) |

| Giảng viên chấm điểm | Quản trị viên (Admin) |
| :---: | :---: |
| ![Giảng viên](docs/screenshots/09_giang_vien_cham_diem.png) | ![Admin](docs/screenshots/11_admin_quan_ly_nguoi_dung.png) |
