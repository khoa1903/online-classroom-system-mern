import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, FileCheck2, ArrowRight, CheckCircle2 } from 'lucide-react';
import ProgressBar from './ProgressBar';

export default function CourseCard({ course }) {
  const accentColor = course.category?.color || '#4f46e5';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-200 transition-all flex flex-col">
      {/* Crisp decorative banner */}
      <div
        className="h-32 p-5 flex flex-col justify-between relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${accentColor} 0%, #1e1b4b 100%)`,
        }}
      >
        <div className="flex items-center justify-between gap-2 relative z-10">
          <span className="px-2.5 py-1 rounded-lg bg-white/20 backdrop-blur-sm text-white text-xs font-bold tracking-wide">
            {course.code}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-black/25 text-white text-xs font-medium">
            {course.level}
          </span>
        </div>
        <div className="relative z-10">
          <span className="inline-block text-xs font-semibold text-white/90 bg-white/15 px-2.5 py-0.5 rounded-md">
            {course.category?.name || 'Khóa học'}
          </span>
        </div>
        <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-white/10" />
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col">
        <Link to={`/courses/${course._id}`}>
          <h3 className="text-base font-bold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-2 min-h-[3rem]">
            {course.title}
          </h3>
        </Link>

        <p className="text-sm text-slate-600 mt-2 line-clamp-2 flex-1">
          {course.description}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
          <span className="font-medium text-slate-700 truncate">
            GV: {course.teacher?.fullName || 'Giảng viên'}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="inline-flex items-center gap-1" title="Số tài liệu/bài học">
              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
              {course.materialsCount ?? course.materials?.length ?? 0}
            </span>
            <span className="inline-flex items-center gap-1" title="Số bài tập">
              <FileCheck2 className="w-3.5 h-3.5 text-amber-500" />
              {course.assignmentsCount ?? 0}
            </span>
            <span className="inline-flex items-center gap-1" title="Sinh viên ghi danh">
              <Users className="w-3.5 h-3.5 text-emerald-500" />
              {course.enrolledCount ?? 0}
            </span>
          </div>
        </div>

        {course.isEnrolled ? (
          <div className="mt-4 space-y-2.5">
            <ProgressBar percent={course.myProgress || 0} size="sm" />
            <Link
              to={`/courses/${course._id}`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-sm font-semibold transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              Vào học tiếp
            </Link>
          </div>
        ) : (
          <Link
            to={`/courses/${course._id}`}
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-sm font-semibold transition-colors"
          >
            Xem chi tiết lớp học
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
