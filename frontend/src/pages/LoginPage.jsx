import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogIn,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Shield,
  GraduationCap,
  UserCheck,
  LockKeyhole,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

const DEMO_ACCOUNTS = [
  {
    roleLabel: 'Sinh viên (Student)',
    name: 'Phạm Quang Huy',
    email: 'huy.student@educlass.vn',
    password: 'password123',
    desc: 'Đã ghi danh 3 khóa học, xem tài liệu, nộp bài tập & xem điểm',
    icon: GraduationCap,
    badgeClass: 'bg-emerald-100 text-emerald-700',
  },
  {
    roleLabel: 'Giảng viên (Teacher)',
    name: 'ThS. Trần Văn Minh',
    email: 'minh.teacher@educlass.vn',
    password: 'password123',
    desc: 'Quản lý khóa học WEB301 & AI105, đăng tải PDF, chấm điểm',
    icon: UserCheck,
    badgeClass: 'bg-sky-100 text-sky-700',
  },
  {
    roleLabel: 'Quản trị viên (Admin)',
    name: 'Nguyễn Hoàng Xuân Khoa',
    email: 'admin@educlass.vn',
    password: 'password123',
    desc: 'Quản lý người dùng (Khóa/Mở khóa), Danh mục & Khóa học hệ thống',
    icon: Shield,
    badgeClass: 'bg-purple-100 text-purple-700',
  },
  {
    roleLabel: 'Tài khoản bị khóa (Test 403)',
    name: 'Vũ Đức Thành',
    email: 'locked.user@educlass.vn',
    password: 'password123',
    desc: 'Dùng để kiểm thử cơ chế chặn đăng nhập khi tài khoản bị Admin khóa',
    icon: LockKeyhole,
    badgeClass: 'bg-rose-100 text-rose-700',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Chào mừng ${user.fullName} quay trở lại!`, 'success');
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'teacher') navigate('/teacher');
      else navigate('/my-courses');
    } catch (err) {
      const msg = extractErrorMessage(err);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setErrorMsg('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Login Form */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold text-slate-900">Đăng nhập hệ thống</h1>
            <p className="text-sm text-slate-500 mt-1">
              Xác thực bảo mật bằng JSON Web Token (JWT) theo 3 vai trò.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-700 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Địa chỉ Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@educlass.vn"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors"
            >
              <LogIn className="w-4 h-4" />
              {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
            </button>
          </form>

          <p className="text-sm text-slate-600 text-center mt-6">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
              Đăng ký tài khoản mới
            </Link>
          </p>
        </div>

        {/* Demo Accounts Box */}
        <div className="lg:col-span-6 bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm">
          <h2 className="text-lg font-bold">Tài khoản Demo kiểm thử nhanh</h2>
          <p className="text-xs text-slate-300 mt-1 mb-5">
            Nhấn vào một tài khoản bên dưới để tự động điền thông tin đăng nhập (Mật khẩu mặc định:{' '}
            <code className="px-1.5 py-0.5 bg-white/10 rounded text-indigo-300">password123</code>).
          </p>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className="w-full text-left p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-start gap-3"
                >
                  <div className="p-2 rounded-lg bg-white/10 shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-indigo-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white">{acc.name}</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${acc.badgeClass}`}>
                        {acc.roleLabel}
                      </span>
                    </div>
                    <p className="text-xs text-indigo-300 font-mono mt-0.5">{acc.email}</p>
                    <p className="text-xs text-slate-400 mt-1">{acc.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
