import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  BookOpen,
  Users,
  FileText,
  Video,
  FileCheck2,
  Download,
  CheckCircle2,
  ClipboardCheck,
  Upload,
} from 'lucide-react';
import api, { getAssetUrl, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ProgressBar from '../components/ProgressBar';
import { CourseStatusBadge } from '../components/StatusBadge';

export default function TeacherDashboardPage() {
  const { showToast } = useToast();

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [courseDetail, setCourseDetail] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [studioTab, setStudioTab] = useState('materials');
  const [loading, setLoading] = useState(true);

  // Course Modal (Create/Edit)
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    code: '',
    description: '',
    category: '',
    level: 'Cơ bản',
    status: 'open',
  });

  // Material Modal
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [materialForm, setMaterialForm] = useState({
    title: '',
    type: 'pdf',
    description: '',
    videoUrl: '',
    content: '',
    durationMinutes: 20,
  });
  const [materialFile, setMaterialFile] = useState(null);

  // Assignment Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxScore: 10,
  });

  // Grading Modal
  const [gradingModalOpen, setGradingModalOpen] = useState(false);
  const [gradingAssignment, setGradingAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [notSubmitted, setNotSubmitted] = useState([]);
  const [gradeInputs, setGradeInputs] = useState({});

  const loadTeacherOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, catRes] = await Promise.all([
        api.get('/courses?mine=true'),
        api.get('/categories'),
      ]);
      const list = cRes.data.courses || [];
      setCourses(list);
      setCategories(catRes.data.categories || []);
      if (list.length > 0) {
        setSelectedCourseId((prev) =>
          prev && list.some((c) => c._id === prev) ? prev : list[0]._id
        );
      } else {
        setSelectedCourseId(null);
        setCourseDetail(null);
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadSelectedCourseWorkspace = useCallback(
    async (courseId) => {
      if (!courseId) return;
      try {
        const [detailRes, assignRes, stuRes] = await Promise.all([
          api.get(`/courses/${courseId}`),
          api.get(`/courses/${courseId}/assignments`),
          api.get(`/courses/${courseId}/students`),
        ]);
        setCourseDetail(detailRes.data.course);
        setAssignments(assignRes.data.assignments || []);
        setStudents(stuRes.data.students || []);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadTeacherOverview();
  }, [loadTeacherOverview]);

  useEffect(() => {
    if (selectedCourseId) {
      loadSelectedCourseWorkspace(selectedCourseId);
    }
  }, [selectedCourseId, loadSelectedCourseWorkspace]);

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      code: '',
      description: '',
      category: categories[0]?._id || '',
      level: 'Cơ bản',
      status: 'open',
    });
    setCourseModalOpen(true);
  };

  const openEditCourse = (c) => {
    setEditingCourse(c);
    setCourseForm({
      title: c.title,
      code: c.code,
      description: c.description,
      category: c.category?._id || c.category || '',
      level: c.level || 'Cơ bản',
      status: c.status || 'open',
    });
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      if (editingCourse) {
        const { data } = await api.put(`/courses/${editingCourse._id}`, courseForm);
        showToast(data.message, 'success');
      } else {
        const { data } = await api.post('/courses', courseForm);
        showToast(data.message, 'success');
        setSelectedCourseId(data.course._id);
      }
      setCourseModalOpen(false);
      await loadTeacherOverview();
      if (selectedCourseId) await loadSelectedCourseWorkspace(selectedCourseId);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteCourse = async (course) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa khóa học "${course.title}"? Toàn bộ tài liệu, bài tập và bài nộp sẽ bị xóa.`
      )
    ) {
      return;
    }
    try {
      const { data } = await api.delete(`/courses/${course._id}`);
      showToast(data.message, 'success');
      await loadTeacherOverview();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    try {
      const formData = new FormData();
      formData.append('title', materialForm.title);
      formData.append('type', materialForm.type);
      formData.append('description', materialForm.description);
      formData.append('durationMinutes', materialForm.durationMinutes);
      if (materialForm.type === 'pdf' && materialFile) {
        formData.append('file', materialFile);
      } else if (materialForm.type === 'video') {
        formData.append('videoUrl', materialForm.videoUrl);
      } else if (materialForm.type === 'reading') {
        formData.append('content', materialForm.content);
      }

      const { data } = await api.post(`/courses/${selectedCourseId}/materials`, formData);
      showToast(data.message, 'success');
      setMaterialModalOpen(false);
      setMaterialForm({
        title: '',
        type: 'pdf',
        description: '',
        videoUrl: '',
        content: '',
        durationMinutes: 20,
      });
      setMaterialFile(null);
      await Promise.all([
        loadTeacherOverview(),
        loadSelectedCourseWorkspace(selectedCourseId),
      ]);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!window.confirm('Xóa tài liệu này khỏi khóa học?')) return;
    try {
      const { data } = await api.delete(
        `/courses/${selectedCourseId}/materials/${materialId}`
      );
      showToast(data.message, 'success');
      await Promise.all([
        loadTeacherOverview(),
        loadSelectedCourseWorkspace(selectedCourseId),
      ]);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    try {
      const { data } = await api.post(
        `/courses/${selectedCourseId}/assignments`,
        assignForm
      );
      showToast(data.message, 'success');
      setAssignModalOpen(false);
      setAssignForm({ title: '', description: '', dueDate: '', maxScore: 10 });
      await Promise.all([
        loadTeacherOverview(),
        loadSelectedCourseWorkspace(selectedCourseId),
      ]);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (!window.confirm('Xóa bài tập này cùng toàn bộ bài nộp?')) return;
    try {
      const { data } = await api.delete(`/assignments/${assignmentId}`);
      showToast(data.message, 'success');
      await loadSelectedCourseWorkspace(selectedCourseId);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const openGradingModal = async (assignment) => {
    setGradingAssignment(assignment);
    setGradingModalOpen(true);
    try {
      const { data } = await api.get(`/assignments/${assignment._id}/submissions`);
      const subs = data.submissions || [];
      setSubmissions(subs);
      setNotSubmitted(data.notSubmittedStudents || []);
      const initInputs = {};
      subs.forEach((s) => {
        initInputs[s._id] = {
          score: s.score !== null && s.score !== undefined ? String(s.score) : '',
          feedback: s.feedback || '',
        };
      });
      setGradeInputs(initInputs);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveGrade = async (submissionId) => {
    const input = gradeInputs[submissionId];
    if (!input) return;
    try {
      const { data } = await api.patch(`/submissions/${submissionId}/grade`, {
        score: input.score,
        feedback: input.feedback,
      });
      showToast(data.message, 'success');
      setSubmissions((prev) =>
        prev.map((s) => (s._id === submissionId ? data.submission : s))
      );
      await loadSelectedCourseWorkspace(selectedCourseId);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const totalStudents = courses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
  const totalMaterials = courses.reduce((sum, c) => sum + (c.materialsCount || 0), 0);
  const totalAssignments = courses.reduce((sum, c) => sum + (c.assignmentsCount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Bảng điều khiển Giảng viên
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý lớp học, đăng tải tài liệu (PDF/Video/Bài đọc), giao và chấm điểm bài tập.
          </p>
        </div>
        <button
          onClick={openCreateCourse}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" />
          Tạo khóa học mới
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Khóa học phụ trách</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{courses.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Lượt sinh viên ghi danh</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{totalStudents}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Tài liệu đã đăng</p>
          <p className="text-2xl font-extrabold text-indigo-600 mt-1">{totalMaterials}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">Bài tập đã giao</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{totalAssignments}</p>
        </div>
      </div>

      {/* Main Split: My Courses List + Selected Course Studio */}
      {loading ? (
        <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Bạn chưa tạo khóa học nào</h3>
          <button
            onClick={openCreateCourse}
            className="mt-4 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            + Tạo khóa học đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Courses Selector */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider px-1">
              Danh sách lớp học của tôi
            </h2>
            {courses.map((c) => {
              const active = c._id === selectedCourseId;
              return (
                <div
                  key={c._id}
                  onClick={() => setSelectedCourseId(c._id)}
                  className={`rounded-2xl border p-4 cursor-pointer transition-all ${
                    active
                      ? 'bg-indigo-50/70 border-indigo-400 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-indigo-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                      {c.code}
                    </span>
                    <CourseStatusBadge status={c.status} />
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm leading-snug">
                    {c.title}
                  </h3>
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-200/70">
                    <span className="text-xs text-slate-500">
                      {c.enrolledCount || 0} SV • {c.materialsCount || 0} tài liệu
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditCourse(c);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white"
                        title="Chỉnh sửa khóa học"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCourse(c);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white"
                        title="Xóa khóa học"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Course Studio */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
            {courseDetail && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-indigo-600">
                        {courseDetail.code}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500">
                        {courseDetail.category?.name}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                      {courseDetail.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setMaterialModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Thêm tài liệu
                    </button>
                    <button
                      onClick={() => setAssignModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tạo bài tập
                    </button>
                  </div>
                </div>

                {/* Studio Tabs */}
                <div className="flex gap-2 border-b border-slate-200">
                  {[
                    {
                      key: 'materials',
                      label: `Tài liệu (${courseDetail.materials?.length || 0})`,
                    },
                    {
                      key: 'assignments',
                      label: `Bài tập & Chấm điểm (${assignments.length})`,
                    },
                    {
                      key: 'students',
                      label: `Sinh viên ghi danh (${students.length})`,
                    },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setStudioTab(tab.key)}
                      className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
                        studioTab === tab.key
                          ? 'border-indigo-600 text-indigo-600'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Tab 1: Materials */}
                {studioTab === 'materials' && (
                  <div className="space-y-3">
                    {(courseDetail.materials || []).length === 0 ? (
                      <p className="text-sm text-slate-500 py-8 text-center">
                        Chưa có tài liệu nào. Hãy nhấn &ldquo;Thêm tài liệu&rdquo; để đăng tải PDF, Video hoặc Bài đọc.
                      </p>
                    ) : (
                      courseDetail.materials.map((mat, idx) => {
                        const Icon =
                          mat.type === 'video'
                            ? Video
                            : mat.type === 'pdf'
                            ? FileText
                            : BookOpen;
                        return (
                          <div
                            key={mat._id}
                            className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="p-2 rounded-lg bg-white border border-slate-200 text-indigo-600 shrink-0">
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-400 uppercase">
                                  {mat.type} • {mat.durationMinutes} phút
                                </p>
                                <h4 className="text-sm font-bold text-slate-900 truncate">
                                  {idx + 1}. {mat.title}
                                </h4>
                                {mat.fileUrl && (
                                  <a
                                    href={getAssetUrl(mat.fileUrl)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline mt-0.5"
                                  >
                                    <Download className="w-3 h-3" /> {mat.fileName}
                                  </a>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteMaterial(mat._id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                              title="Xóa tài liệu"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Tab 2: Assignments & Grading */}
                {studioTab === 'assignments' && (
                  <div className="space-y-3">
                    {assignments.length === 0 ? (
                      <p className="text-sm text-slate-500 py-8 text-center">
                        Chưa có bài tập nào. Nhấn &ldquo;Tạo bài tập&rdquo; để giao bài cho sinh viên.
                      </p>
                    ) : (
                      assignments.map((assign) => (
                        <div
                          key={assign._id}
                          className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <h4 className="font-bold text-slate-900 text-sm">
                              {assign.title}
                            </h4>
                            <p className="text-xs text-slate-500 line-clamp-2">
                              {assign.description}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-slate-600 pt-1">
                              <span>
                                Hạn nộp: {new Date(assign.dueDate).toLocaleDateString('vi-VN')}
                              </span>
                              <span>Điểm tối đa: {assign.maxScore}</span>
                              <span className="font-semibold text-indigo-600">
                                Đã nộp: {assign.submissionCount || 0} (Đã chấm:{' '}
                                {assign.gradedCount || 0})
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => openGradingModal(assign)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                            >
                              <ClipboardCheck className="w-4 h-4" />
                              Xem & Chấm điểm
                            </button>
                            <button
                              onClick={() => handleDeleteAssignment(assign._id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Xóa bài tập"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Tab 3: Enrolled Students */}
                {studioTab === 'students' && (
                  <div className="overflow-x-auto">
                    {students.length === 0 ? (
                      <p className="text-sm text-slate-500 py-8 text-center">
                        Chưa có sinh viên nào ghi danh vào lớp học này.
                      </p>
                    ) : (
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                            <th className="py-3 px-3">Sinh viên</th>
                            <th className="py-3 px-3">Mã SV</th>
                            <th className="py-3 px-3 w-48">Tiến độ học</th>
                            <th className="py-3 px-3">Bài tập</th>
                            <th className="py-3 px-3">Điểm TB</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {students.map((item) => (
                            <tr key={item.enrollmentId}>
                              <td className="py-3 px-3">
                                <div className="font-semibold text-slate-900">
                                  {item.student?.fullName}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {item.student?.email}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-xs font-mono text-slate-600">
                                {item.student?.studentCode || '—'}
                              </td>
                              <td className="py-3 px-3">
                                <ProgressBar
                                  percent={item.progressPercent}
                                  label={`${item.completedCount}/${item.totalMaterials} bài`}
                                  size="sm"
                                />
                              </td>
                              <td className="py-3 px-3 text-xs text-slate-600">
                                {item.submittedCount}/{item.totalAssignments} đã nộp
                              </td>
                              <td className="py-3 px-3 font-bold text-indigo-700">
                                {item.avgScore !== null ? item.avgScore : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Course Modal */}
      <Modal
        isOpen={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        title={editingCourse ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tên khóa học
              </label>
              <input
                type="text"
                required
                value={courseForm.title}
                onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                placeholder="VD: Lập trình Node.js Thực chiến"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mã lớp
              </label>
              <input
                type="text"
                required
                value={courseForm.code}
                onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                placeholder="NODE302"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Danh mục
              </label>
              <select
                required
                value={courseForm.category}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, category: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Trình độ
              </label>
              <select
                value={courseForm.level}
                onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="Cơ bản">Cơ bản</option>
                <option value="Trung cấp">Trung cấp</option>
                <option value="Nâng cao">Nâng cao</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Trạng thái
              </label>
              <select
                value={courseForm.status}
                onChange={(e) => setCourseForm({ ...courseForm, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="open">Mở đăng ký</option>
                <option value="draft">Bản nháp</option>
                <option value="archived">Lưu trữ</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mô tả khóa học
            </label>
            <textarea
              rows={4}
              required
              value={courseForm.description}
              onChange={(e) =>
                setCourseForm({ ...courseForm, description: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCourseModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              {editingCourse ? 'Lưu cập nhật' : 'Tạo khóa học'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Material Modal */}
      <Modal
        isOpen={materialModalOpen}
        onClose={() => setMaterialModalOpen(false)}
        title="Đăng tải tài liệu bài học"
      >
        <form onSubmit={handleAddMaterial} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tiêu đề bài học / tài liệu
              </label>
              <input
                type="text"
                required
                value={materialForm.title}
                onChange={(e) =>
                  setMaterialForm({ ...materialForm, title: e.target.value })
                }
                placeholder="VD: Slide Chương 3 - Express Middleware"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Thời lượng (phút)
              </label>
              <input
                type="number"
                min={1}
                value={materialForm.durationMinutes}
                onChange={(e) =>
                  setMaterialForm({ ...materialForm, durationMinutes: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Loại tài liệu
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 'pdf', label: 'Tài liệu PDF' },
                { val: 'video', label: 'Video Link' },
                { val: 'reading', label: 'Bài đọc' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setMaterialForm({ ...materialForm, type: opt.val })}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                    materialForm.type === opt.val
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mô tả ngắn
            </label>
            <input
              type="text"
              value={materialForm.description}
              onChange={(e) =>
                setMaterialForm({ ...materialForm, description: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {materialForm.type === 'pdf' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Chọn tệp PDF tải lên
              </label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                required
                onChange={(e) => setMaterialFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
              />
            </div>
          )}

          {materialForm.type === 'video' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Đường dẫn Video (YouTube URL hoặc link bài giảng)
              </label>
              <input
                type="url"
                required
                value={materialForm.videoUrl}
                onChange={(e) =>
                  setMaterialForm({ ...materialForm, videoUrl: e.target.value })
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          {materialForm.type === 'reading' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nội dung bài đọc (hỗ trợ Markdown cơ bản)
              </label>
              <textarea
                rows={6}
                required
                value={materialForm.content}
                onChange={(e) =>
                  setMaterialForm({ ...materialForm, content: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMaterialModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              Đăng tải tài liệu
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Assignment Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Giao bài tập mới cho lớp"
      >
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tiêu đề bài tập
            </label>
            <input
              type="text"
              required
              value={assignForm.title}
              onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
              placeholder="VD: Bài tập 3 - Kết nối MongoDB Mongoose"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Hạn nộp bài
              </label>
              <input
                type="datetime-local"
                required
                value={assignForm.dueDate}
                onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Thang điểm tối đa
              </label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={assignForm.maxScore}
                onChange={(e) =>
                  setAssignForm({ ...assignForm, maxScore: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Yêu cầu / Đề bài chi tiết
            </label>
            <textarea
              rows={4}
              required
              value={assignForm.description}
              onChange={(e) =>
                setAssignForm({ ...assignForm, description: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Giao bài tập
            </button>
          </div>
        </form>
      </Modal>

      {/* Grading Submissions Modal */}
      <Modal
        isOpen={gradingModalOpen}
        onClose={() => setGradingModalOpen(false)}
        title={`Chấm điểm: ${gradingAssignment?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6">
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-900">
              Bài nộp của sinh viên ({submissions.length})
            </h4>
            {submissions.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">Chưa có sinh viên nào nộp bài.</p>
            ) : (
              submissions.map((sub) => {
                const inp = gradeInputs[sub._id] || { score: '', feedback: '' };
                return (
                  <div
                    key={sub._id}
                    className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 text-sm">
                          {sub.student?.fullName}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">
                          ({sub.student?.studentCode || sub.student?.email})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">
                          Nộp: {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                        </span>
                        {sub.status === 'graded' ? (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                            Đã chấm: {sub.score}/{gradingAssignment?.maxScore}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
                            Chờ chấm
                          </span>
                        )}
                      </div>
                    </div>

                    {sub.content && (
                      <div className="p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-700">
                        {sub.content}
                      </div>
                    )}

                    {sub.fileUrl && (
                      <a
                        href={getAssetUrl(sub.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Tải tệp bài làm: {sub.fileName}
                      </a>
                    )}

                    <div className="grid sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-200">
                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          step="0.25"
                          min={0}
                          max={gradingAssignment?.maxScore || 10}
                          placeholder={`Điểm (0-${gradingAssignment?.maxScore || 10})`}
                          value={inp.score}
                          onChange={(e) =>
                            setGradeInputs({
                              ...gradeInputs,
                              [sub._id]: { ...inp, score: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <input
                          type="text"
                          placeholder="Nhận xét / góp ý cho sinh viên..."
                          value={inp.feedback}
                          onChange={(e) =>
                            setGradeInputs({
                              ...gradeInputs,
                              [sub._id]: { ...inp, feedback: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <button
                          type="button"
                          onClick={() => handleSaveGrade(sub._id)}
                          className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Lưu điểm
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {notSubmitted.length > 0 && (
            <div className="pt-4 border-t border-slate-200">
              <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">
                Sinh viên chưa nộp bài ({notSubmitted.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {notSubmitted.map((stu) => (
                  <span
                    key={stu._id}
                    className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {stu.fullName} ({stu.studentCode || stu.email})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
