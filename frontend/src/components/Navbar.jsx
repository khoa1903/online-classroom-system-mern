import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  Award,
  User,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './StatusBadge';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-16 py-2 gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm group-hover:shadow transition-shadow">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-lg block leading-none">
                EduClass
              </span>
              <span className="text-[11px] font-semibold text-indigo-600 tracking-wider uppercase">
                MERN Classroom
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <BookOpen className="w-4 h-4" />
              Khám phá khóa học
            </NavLink>

            {isAuthenticated && user?.role === 'student' && (
              <>
                <NavLink to="/my-courses" className={navLinkClass}>
                  <LayoutDashboard className="w-4 h-4" />
                  Khóa học của tôi
                </NavLink>
                <NavLink to="/my-grades" className={navLinkClass}>
                  <Award className="w-4 h-4" />
                  Bảng điểm & Bài nộp
                </NavLink>
              </>
            )}

            {isAuthenticated && user?.role === 'teacher' && (
              <NavLink to="/teacher" className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4" />
                Quản lý giảng dạy
              </NavLink>
            )}

            {isAuthenticated && user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4" />
                Quản trị hệ thống
              </NavLink>
            )}
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                    {user?.fullName?.charAt(0)?.toUpperCase() || <User className="w-4 h-4" />}
                  </div>
                  <div className="text-left leading-tight">
                    <div className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                      {user?.fullName}
                    </div>
                    <RoleBadge role={user?.role} compact />
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 whitespace-nowrap transition-colors"
                  title="Đăng xuất"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm whitespace-nowrap transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  Đăng ký
                </Link>
              </div>
            )}
          </div>

          {/* Mobile/Tablet Hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <BookOpen className="w-4 h-4" />
            Khám phá khóa học
          </NavLink>

          {isAuthenticated && user?.role === 'student' && (
            <>
              <NavLink
                to="/my-courses"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <LayoutDashboard className="w-4 h-4" />
                Khóa học của tôi
              </NavLink>
              <NavLink
                to="/my-grades"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Award className="w-4 h-4" />
                Bảng điểm & Bài nộp
              </NavLink>
            </>
          )}

          {isAuthenticated && user?.role === 'teacher' && (
            <NavLink
              to="/teacher"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <LayoutDashboard className="w-4 h-4" />
              Quản lý giảng dạy
            </NavLink>
          )}

          {isAuthenticated && user?.role === 'admin' && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <ShieldCheck className="w-4 h-4" />
              Quản trị hệ thống
            </NavLink>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-col gap-1.5">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50"
                >
                  <span className="text-sm font-semibold text-slate-800">
                    {user?.fullName}
                  </span>
                  <RoleBadge role={user?.role} />
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="w-4 h-4" />
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
