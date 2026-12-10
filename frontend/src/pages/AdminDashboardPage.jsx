import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  BookOpen,
  FolderKanban,
  Lock,
  Unlock,
  Plus,
  Edit3,
  Trash2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RoleBadge, CourseStatusBadge } from '../components/StatusBadge';
import Modal from '../components/Modal';

export default function AdminDashboardPage() {
  const { user: currentAdmin } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [courseSearch, setCourseSearch] = useState('');
  const [courseStatusFilter, setCourseStatusFilter] = useState('');

  // Lock Modal
  const [lockModalUser, setLockModalUser] = useState(null);
  const [lockReason, setLockReason] = useState('');

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    color: '#4f46e5',
    isActive: true,
  });

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, usersRes, catsRes, coursesRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users', {
          params: {
            search: userSearch || undefined,
            role: userRoleFilter || undefined,
            status: userStatusFilter || undefined,
          },
        }),
        api.get('/categories'),
        api.get('/admin/courses', {
          params: {
            search: courseSearch || undefined,
            status: courseStatusFilter || undefined,
          },
        }),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users || []);
      setCategories(catsRes.data.categories || []);
      setCourses(coursesRes.data.courses || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  }, [userSearch, userRoleFilter, userStatusFilter, courseSearch, courseStatusFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadAll();
    }, 180);
    return () => clearTimeout(t);
  }, [loadAll]);

  const handleToggleLock = async (targetUser) => {
    if (!targetUser.isLocked) {
      setLockModalUser(targetUser);
      setLockReason('');
      return;
    }
    try {
      const { data } = await api.patch(`/admin/users/${targetUser._id}/toggle-lock`);
      showToast(data.message, 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const confirmLockUser = async (e) => {
    e.preventDefault();
    if (!lockModalUser) return;
    try {
      const { data } = await api.patch(
        `/admin/users/${lockModalUser._id}/toggle-lock`,
        { lockReason }
      );
      showToast(data.message, 'success');
      setLockModalUser(null);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      showToast(data.message, 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const openNewCategory = () => {
    setEditingCategory(null);
    setCatForm({ name: '', description: '', color: '#4f46e5', isActive: true });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCategory(cat);
    setCatForm({
      name: cat.name,
      description: cat.description || '',
      color: cat.color || '#4f46e5',
      isActive: cat.isActive,
    });
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        const { data } = await api.put(`/categories/${editingCategory._id}`, catForm);
        showToast(data.message, 'success');
      } else {
        const { data } = await api.post('/categories', catForm);
        showToast(data.message, 'success');
      }
      setCatModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Xóa danh mục "${cat.name}"?`)) return;
    try {
      const { data } = await api.delete(`/categories/${cat._id}`);
      showToast(data.message, 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCourseStatusChange = async (courseId, status) => {
    try {
      const { data } = await api.patch(`/admin/courses/${courseId}/status`, { status });
      showToast(data.message, 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteCourseAdmin = async (course) => {
    if (!window.confirm(`Xóa khóa học "${course.title}" trên toàn hệ thống?`)) return;
    try {
      const { data } = await api.delete(`/courses/${course._id}`);
      showToast(data.message, 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-purple-600" />
            Trung tâm Quản trị Hệ thống (Admin)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý tài khoản người dùng (Khóa/Mở khóa), Danh mục và Khóa học trên toàn hệ thống.
          </p>
        </div>
      </div>

      {/* System KPIs */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase">Người dùng</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {stats.users.total}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {stats.users.students} SV • {stats.users.teachers} GV •{' '}
              <span className="text-rose-600 font-semibold">{stats.users.locked} khóa</span>
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase">Khóa học</p>
            <p className="text-2xl font-extrabold text-indigo-600 mt-1">
              {stats.courses.total}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {stats.courses.open} đang mở • {stats.courses.draft} nháp
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase">Danh mục</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {stats.categories}
            </p>
            <p className="text-xs text-slate-500 mt-1">Chủ đề đào tạo</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase">Ghi danh & Bài nộp</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {stats.enrollments}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {stats.submissions.graded}/{stats.submissions.total} bài nộp đã chấm
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap ${
            activeTab === 'users'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Quản lý Người dùng ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap ${
            activeTab === 'categories'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          Danh mục Khóa học ({categories.length})
        </button>
        <button
          onClick={() => setActiveTab('courses')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap ${
            activeTab === 'courses'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Khóa học Toàn hệ thống ({courses.length})
        </button>
      </div>

      {/* Tab 1: Users Management */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-col md:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm theo tên, email, mã SV..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex gap-2.5">
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Tất cả vai trò</option>
                <option value="student">Sinh viên</option>
                <option value="teacher">Giảng viên</option>
                <option value="admin">Quản trị viên</option>
              </select>
              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Mọi trạng thái</option>
                <option value="active">Đang hoạt động</option>
                <option value="locked">Đang bị khóa</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                  <th className="py-3 px-4">Người dùng</th>
                  <th className="py-3 px-4">Mã SV/GV</th>
                  <th className="py-3 px-4">Vai trò</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u._id === currentAdmin?._id;
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{u.fullName}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        {u.studentCode || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <RoleBadge role={u.role} />
                          {!isSelf && (
                            <select
                              value={u.role}
                              onChange={(e) => handleChangeRole(u._id, e.target.value)}
                              className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
                              aria-label="Đổi vai trò"
                            >
                              <option value="student">student</option>
                              <option value="teacher">teacher</option>
                              <option value="admin">admin</option>
                            </select>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {u.isLocked ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                              <Lock className="w-3 h-3" /> Đã khóa
                            </span>
                            {u.lockReason && (
                              <p className="text-[11px] text-rose-600 mt-0.5 max-w-[200px] truncate">
                                {u.lockReason}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                            Hoạt động
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {isSelf ? (
                          <span className="text-xs text-slate-400 italic">Tài khoản hiện tại</span>
                        ) : (
                          <button
                            onClick={() => handleToggleLock(u)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                              u.isLocked
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                            }`}
                          >
                            {u.isLocked ? (
                              <>
                                <Unlock className="w-3.5 h-3.5" /> Mở khóa
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" /> Khóa tài khoản
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Categories Management */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Danh mục chủ đề khóa học
            </h2>
            <button
              onClick={openNewCategory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Thêm danh mục
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className="w-4 h-4 rounded-full inline-block"
                      style={{ backgroundColor: cat.color || '#4f46e5' }}
                    />
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        cat.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cat.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900">{cat.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {cat.description || 'Không có mô tả'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs font-semibold text-indigo-600">
                    {cat.courseCount || 0} khóa học
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEditCategory(cat)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                      title="Sửa danh mục"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(cat)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                      title="Xóa danh mục"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: System-wide Courses */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Tìm theo tên hoặc mã lớp học..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <select
              value={courseStatusFilter}
              onChange={(e) => setCourseStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="open">Đang mở</option>
              <option value="draft">Bản nháp</option>
              <option value="archived">Đã lưu trữ</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                  <th className="py-3 px-4">Khóa học</th>
                  <th className="py-3 px-4">Danh mục</th>
                  <th className="py-3 px-4">Giảng viên</th>
                  <th className="py-3 px-4">Thống kê</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Quản lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{c.title}</div>
                      <div className="text-xs font-mono text-indigo-600">{c.code}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                      {c.category?.name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {c.teacher?.fullName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {c.enrolledCount} SV • {c.materialsCount} TL • {c.assignmentsCount} BT
                    </td>
                    <td className="py-3.5 px-4">
                      <CourseStatusBadge status={c.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <select
                          value={c.status}
                          onChange={(e) => handleCourseStatusChange(c._id, e.target.value)}
                          className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
                        >
                          <option value="open">Đang mở</option>
                          <option value="draft">Bản nháp</option>
                          <option value="archived">Lưu trữ</option>
                        </select>
                        <button
                          onClick={() => handleDeleteCourseAdmin(c)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Xóa khóa học"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lock User Modal */}
      <Modal
        isOpen={Boolean(lockModalUser)}
        onClose={() => setLockModalUser(null)}
        title={`Khóa tài khoản: ${lockModalUser?.fullName || ''}`}
      >
        <form onSubmit={confirmLockUser} className="space-y-4">
          <p className="text-sm text-slate-600">
            Tài khoản bị khóa sẽ lập tức bị từ chối đăng nhập và thu hồi quyền truy cập API (HTTP
            403 Forbidden).
          </p>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Lý do khóa tài khoản
            </label>
            <input
              type="text"
              required
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              placeholder="VD: Vi phạm nội quy lớp học trực tuyến"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLockModalUser(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
            >
              Xác nhận khóa
            </button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCategory ? 'Cập nhật danh mục' : 'Thêm danh mục khóa học'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tên danh mục
            </label>
            <input
              type="text"
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              placeholder="VD: Điện toán Đám mây"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mô tả
            </label>
            <textarea
              rows={3}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Màu nhận diện
              </label>
              <input
                type="color"
                value={catForm.color}
                onChange={(e) => setCatForm({ ...catForm, color: e.target.value })}
                className="h-10 w-20 rounded-lg border border-slate-300 cursor-pointer"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 pt-4">
              <input
                type="checkbox"
                checked={catForm.isActive}
                onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600"
              />
              Hiển thị công khai
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              Lưu danh mục
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
