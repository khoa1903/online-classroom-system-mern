import React from 'react';
import { GraduationCap } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-slate-700">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Hệ thống Lớp học Trực tuyến (Online Classroom)
            </p>
            <p className="text-xs text-slate-500">
              Tiểu luận cuối kỳ Lập trình Web — MERN Stack (MongoDB, Express, React, Node.js)
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-500 text-center sm:text-right">
          <p>Thực hiện: Nguyễn Hoàng Xuân Khoa (MSSV: 1822041299)</p>
          <p className="mt-0.5">© 2026 EduClass MERN Platform</p>
        </div>
      </div>
    </footer>
  );
}
