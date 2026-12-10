import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Award, CheckCircle2, ArrowRight, FileCheck2 } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import ProgressBar from '../components/ProgressBar';

export default function StudentMyCoursesPage() {
  const { showToast } = useToast();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEnrollments = async () => {
      try {
        const { data } = await api.get('/enrollments/my');
        setEnrollments(data.enrollments || []);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchEnrollments();
  }, [showToast]);

  const completedCourses = enrollments.filter((e) => e.progressPercent === 100).length;
  const totalSubmitted = enrollments.reduce((sum, e) => sum + (e.submittedAssignments || 0), 0);
  const gradedEnrollments = enrollments.filter((e) => e.avgScore !== null);
  const overallAvg =
    gradedEnrollments.length > 0
      ? (
          gradedEnrollments.reduce((sum, e) => sum + e.avgScore, 0) /
          gradedEnrollments.length
        ).toFixed(2)
      : '—';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Khóa học của tôi</h1>
          <p className="text-sm text-slate-500 mt-1">
            Theo dõi tiến trình học tập và bài tập trên tất cả các lớp đã ghi danh.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold w-fit"
        >
          <BookOpen className="w-4 h-4" />
          Khám phá thêm khóa học
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Đang theo học</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{enrollments.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Hoàn thành 100%</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{completedCourses}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Bài tập đã nộp</p>
          <p className="text-2xl font-extrabold text-indigo-600 mt-1">{totalSubmitted}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Điểm trung bình</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{overallAvg}</p>
        </div>
      </div>

      {/* Enrolled Course List */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : enrollments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Bạn chưa ghi danh khóa học nào</h3>
          <p className="text-sm text-slate-500 mt-1">
            Hãy truy cập trang Khám phá để đăng ký lớp học đầu tiên.
          </p>
          <Link
            to="/"
            className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            Xem danh sách khóa học
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {enrollments.map((en) => {
            const c = en.course;
            return (
              <div
                key={en._id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-4 hover:border-indigo-200 shadow-sm transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                      {c.code}
                    </span>
                    {en.progressPercent === 100 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                        <CheckCircle2 className="w-4 h-4" /> Hoàn thành
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500">
                        {c.category?.name}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{c.title}</h3>
                  <p className="text-xs text-slate-500">
                    Giảng viên: <strong className="text-slate-700">{c.teacher?.fullName}</strong>
                  </p>
                </div>

                <div className="space-y-3">
                  <ProgressBar
                    percent={en.progressPercent}
                    label={`Tiến độ bài giảng (${en.completedCount}/${en.totalMaterials} tài liệu)`}
                  />

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1">
                      <FileCheck2 className="w-3.5 h-3.5 text-indigo-500" />
                      Bài tập: {en.submittedAssignments}/{en.totalAssignments} đã nộp
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      Điểm TB: {en.avgScore !== null ? en.avgScore : 'Chưa có'}
                    </span>
                  </div>

                  <Link
                    to={`/courses/${c._id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
                  >
                    Tiếp tục học tập
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
