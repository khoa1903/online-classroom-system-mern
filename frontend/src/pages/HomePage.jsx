import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Sparkles,
  BookOpen,
  FileText,
  Award,
  TrendingUp,
  Filter,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import CourseCard from '../components/CourseCard';

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      if (selectedLevel) params.level = selectedLevel;
      if (search.trim()) params.search = search.trim();

      const [catRes, courseRes] = await Promise.all([
        api.get('/categories?activeOnly=true'),
        api.get('/courses', { params }),
      ]);
      setCategories(catRes.data.categories || []);
      setCourses(courseRes.data.courses || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedLevel, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchData]);

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 text-white border-b border-indigo-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Nền tảng Lớp học Trực tuyến — MERN Stack
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Học tập chủ động, tương tác trực tuyến cùng giảng viên
              </h1>
              <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
                Khám phá kho bài giảng video, tài liệu PDF và bài đọc chuyên sâu. Theo dõi tiến trình
                học tập theo thời gian thực, nộp bài tập và nhận đánh giá chi tiết từ giảng viên.
              </p>

              {/* Search Bar */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2 max-w-2xl">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm kiếm khóa học theo tên, mã lớp (VD: WEB301, React)..."
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-lg"
                  />
                </div>
                {!isAuthenticated ? (
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm shadow-lg transition-colors shrink-0"
                  >
                    Bắt đầu học ngay
                  </Link>
                ) : user?.role === 'teacher' ? (
                  <Link
                    to="/teacher"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-sm shadow-lg transition-colors shrink-0"
                  >
                    Quản lý lớp dạy
                  </Link>
                ) : user?.role === 'admin' ? (
                  <Link
                    to="/admin"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-semibold text-sm shadow-lg transition-colors shrink-0"
                  >
                    Bảng Quản trị
                  </Link>
                ) : (
                  <Link
                    to="/my-courses"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-sm shadow-lg transition-colors shrink-0"
                  >
                    Khóa học của tôi
                  </Link>
                )}
              </div>
            </div>

            {/* Feature highlights card */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur border border-white/10">
                <BookOpen className="w-6 h-6 text-indigo-300 mb-2" />
                <h3 className="font-bold text-sm">Bài giảng đa phương tiện</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Video HD, Slide PDF tải về và bài đọc lý thuyết có cấu trúc.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur border border-white/10">
                <TrendingUp className="w-6 h-6 text-emerald-300 mb-2" />
                <h3 className="font-bold text-sm">Tiến trình học tập</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Đánh dấu hoàn thành từng bài học và tự động tính % tiến độ.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur border border-white/10">
                <FileText className="w-6 h-6 text-amber-300 mb-2" />
                <h3 className="font-bold text-sm">Nộp bài tập linh hoạt</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Hỗ trợ nộp tệp đính kèm (PDF, DOCX, ZIP) hoặc bài viết trực tiếp.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur border border-white/10">
                <Award className="w-6 h-6 text-sky-300 mb-2" />
                <h3 className="font-bold text-sm">Chấm điểm & Phản hồi</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Giảng viên chấm điểm, góp ý trực tiếp giúp sinh viên cải thiện.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Category & Level Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setSelectedCategory('')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                selectedCategory === ''
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
              }`}
            >
              Tất cả danh mục
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(cat._id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  selectedCategory === cat._id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                }`}
              >
                {cat.name} ({cat.courseCount || 0})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Mọi trình độ</option>
              <option value="Cơ bản">Cơ bản</option>
              <option value="Trung cấp">Trung cấp</option>
              <option value="Nâng cao">Nâng cao</option>
            </select>
          </div>
        </div>

        {/* Courses Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Danh sách Lớp học đang mở ({courses.length})
          </h2>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-80 rounded-2xl bg-white border border-slate-200 animate-pulse p-5"
              >
                <div className="h-28 bg-slate-200 rounded-xl mb-4" />
                <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                <div className="h-4 bg-slate-100 rounded w-full mb-2" />
                <div className="h-4 bg-slate-100 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              Không tìm thấy khóa học phù hợp
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setSelectedCategory('');
                setSelectedLevel('');
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-semibold hover:bg-indigo-100"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
