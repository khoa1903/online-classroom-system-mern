import React from 'react';

export function RoleBadge({ role, compact = false }) {
  const map = {
    admin: {
      label: 'Quản trị viên',
      cls: 'bg-purple-100 text-purple-700 border-purple-200',
    },
    teacher: {
      label: 'Giảng viên',
      cls: 'bg-sky-100 text-sky-700 border-sky-200',
    },
    student: {
      label: 'Sinh viên',
      cls: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    },
  };
  const info = map[role] || map.student;

  if (compact) {
    return (
      <span className="text-[11px] font-medium text-indigo-600">{info.label}</span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${info.cls}`}
    >
      {info.label}
    </span>
  );
}

export function CourseStatusBadge({ status }) {
  const map = {
    open: { label: 'Đang mở', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    draft: { label: 'Bản nháp', cls: 'bg-amber-100 text-amber-700 border-amber-200' },
    archived: { label: 'Đã lưu trữ', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  };
  const info = map[status] || map.open;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${info.cls}`}
    >
      {info.label}
    </span>
  );
}
