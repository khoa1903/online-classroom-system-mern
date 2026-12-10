import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  BookOpen,
  Video,
  FileText,
  Download,
  CheckCircle2,
  Circle,
  Clock,
  Users,
  FileCheck2,
  Upload,
  Send,
  Lock,
  ExternalLink,
  Award,
  Calendar,
  ArrowLeft,
} from 'lucide-react';
import api, { getAssetUrl, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProgressBar from '../components/ProgressBar';
import Modal from '../components/Modal';

const getYouTubeEmbedUrl = (url) => {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith('/embed/')) return url;
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    return null;
  }
  return null;
};

function ReadingContent({ text }) {
  if (!text) return null;
  const blocks = text.split('\n\n');
  return (
    <div className="space-y-4 text-slate-700 leading-relaxed text-sm sm:text-base">
      {blocks.map((block, idx) => {
        if (block.startsWith('```')) {
          const lines = block.split('\n');
          const codeBody = lines.slice(1, lines[lines.length - 1] === '```' ? -1 : undefined).join('\n');
          return (
            <pre
              key={idx}
              className="bg-slate-900 text-slate-100 rounded-xl p-4 overflow-x-auto text-xs sm:text-sm font-mono"
            >
              <code>{codeBody}</code>
            </pre>
          );
        }
        const lines = block.split('\n');
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              if (line.startsWith('### ')) {
                return (
                  <h3 key={lIdx} className="text-lg font-bold text-slate-900 pt-2">
                    {line.replace('### ', '')}
                  </h3>
                );
              }
              if (line.startsWith('- ') || /^\d+\.\s/.test(line)) {
                return (
                  <p key={lIdx} className="pl-4 flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>{formatInline(line.replace(/^(-\s|\d+\.\s)/, ''))}</span>
                  </p>
                );
              }
              return <p key={lIdx}>{formatInline(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

function formatInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-slate-100 text-indigo-700 font-mono text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export default function CourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [canAccess, setCanAccess] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [activeTab, setActiveTab] = useState('materials');
  const [selectedMaterialId, setSelectedMaterialId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  // Submission Modal state
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionFile, setSubmissionFile] = useState(null);
  const [submittingWork, setSubmittingWork] = useState(false);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/courses/${id}`);
      setCourse(data.course);
      setEnrollment(data.enrollment);
      setCanAccess(data.canAccessContent);

      const mats = data.course.materials || [];
      if (mats.length > 0) {
        setSelectedMaterialId((prev) =>
          prev && mats.some((m) => m._id === prev) ? prev : mats[0]._id
        );
      }

      if (data.canAccessContent) {
        const assignRes = await api.get(`/courses/${id}/assignments`);
        setAssignments(assignRes.data.assignments || []);
      } else {
        setAssignments([]);
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      showToast('Vui lòng đăng nhập tài khoản Sinh viên để ghi danh', 'info');
      navigate('/login');
      return;
    }
    setEnrolling(true);
    try {
      const { data } = await api.post('/enrollments', { courseId: id });
      showToast(data.message, 'success');
      await loadCourse();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleToggleMaterial = async (materialId) => {
    if (!enrollment) return;
    try {
      const { data } = await api.patch(
        `/enrollments/${id}/materials/${materialId}/toggle`
      );
      setEnrollment(data.enrollment);
      showToast(data.message, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const openSubmitModal = (assignment) => {
    setActiveAssignment(assignment);
    setSubmissionText(assignment.mySubmission?.content || '');
    setSubmissionFile(null);
    setSubmitModalOpen(true);
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    if (!activeAssignment) return;
    setSubmittingWork(true);
    try {
      const formData = new FormData();
      if (submissionText.trim()) formData.append('content', submissionText.trim());
      if (submissionFile) formData.append('file', submissionFile);

      const { data } = await api.post(
        `/assignments/${activeAssignment._id}/submit`,
        formData
      );
      showToast(data.message, 'success');
      setSubmitModalOpen(false);
      await loadCourse();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingWork(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-48 bg-slate-200 rounded-2xl animate-pulse mb-6" />
        <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900">Không tìm thấy khóa học</h2>
        <Link to="/" className="inline-block mt-4 text-indigo-600 font-semibold">
          ← Quay lại danh sách khóa học
        </Link>
      </div>
    );
  }

  const materials = course.materials || [];
  const activeMaterial =
    materials.find((m) => m._id === selectedMaterialId) || materials[0] || null;
  const completedIds = new Set(
    (enrollment?.completedMaterials || []).map((x) => x.toString())
  );
  const accentColor = course.category?.color || '#4f46e5';

  const isTeacherOwner =
    user && (user.role === 'admin' || course.teacher?._id === user._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" />
        Danh sách khóa học
      </Link>

      {/* Course Header Banner */}
      <div
        className="rounded-3xl p-6 sm:p-8 text-white shadow-sm relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${accentColor} 0%, #0f172a 100%)`,
        }}
      >
        <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-lg bg-white/20 text-xs font-bold tracking-wider">
                {course.code}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                {course.category?.name}
              </span>
              <span className="px-3 py-1 rounded-full bg-black/25 text-xs font-medium">
                {course.level}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              {course.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
              {course.description}
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs sm:text-sm text-slate-200">
              <span>
                Giảng viên: <strong className="text-white">{course.teacher?.fullName}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> {materials.length} tài liệu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4" /> {course.assignmentsCount || 0} bài tập
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4" /> {course.enrolledCount || 0} sinh viên
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5 space-y-3">
            {enrollment ? (
              <>
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span className="text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Đã ghi danh lớp học
                  </span>
                  <span className="text-white font-bold">
                    {completedIds.size}/{materials.length} bài
                  </span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-emerald-400 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${enrollment.progressPercent || 0}%` }}
                  />
                </div>
                <p className="text-xs text-slate-200">
                  Tiến độ hoàn thành: <strong>{enrollment.progressPercent || 0}%</strong>
                </p>
              </>
            ) : isTeacherOwner ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold">Bạn đang xem với quyền Giảng viên / Quản trị</p>
                {user.role === 'teacher' && (
                  <Link
                    to="/teacher"
                    className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-slate-100"
                  >
                    Quản lý trong Bảng Giảng viên
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-100">
                  {user?.role === 'teacher' || user?.role === 'admin'
                    ? 'Chỉ tài khoản Sinh viên mới có thể ghi danh học tập.'
                    : 'Ghi danh ngay để mở khóa toàn bộ video, slide PDF và nộp bài tập.'}
                </p>
                {(!isAuthenticated || user?.role === 'student') && (
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm shadow-lg transition-colors disabled:opacity-60"
                  >
                    {enrolling ? 'Đang xử lý...' : 'Ghi danh vào lớp học ngay'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px overflow-x-auto">
        <button
          onClick={() => setActiveTab('materials')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'materials'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Nội dung & Tài liệu ({materials.length})
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'assignments'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Bài tập & Nộp bài ({assignments.length || course.assignmentsCount || 0})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'materials' && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Curriculum Sidebar */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-2 h-fit">
            <h2 className="text-sm font-bold text-slate-900 px-2 pb-2 border-b border-slate-100">
              Danh sách bài giảng & tài liệu
            </h2>
            {materials.length === 0 ? (
              <p className="text-sm text-slate-500 p-4 text-center">
                Giảng viên chưa đăng tải tài liệu nào.
              </p>
            ) : (
              materials.map((mat, index) => {
                const isSelected = activeMaterial?._id === mat._id;
                const isDone = completedIds.has(mat._id.toString());
                const TypeIcon =
                  mat.type === 'video'
                    ? Video
                    : mat.type === 'pdf'
                    ? FileText
                    : BookOpen;

                return (
                  <div
                    key={mat._id}
                    className={`rounded-xl border p-3 transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'bg-indigo-50 border-indigo-300'
                        : 'bg-white border-slate-200 hover:border-indigo-200'
                    }`}
                    onClick={() => setSelectedMaterialId(mat._id)}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        mat.type === 'video'
                          ? 'bg-rose-100 text-rose-600'
                          : mat.type === 'pdf'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      <TypeIcon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-400">
                        {mat.type.toUpperCase()} • {mat.durationMinutes || 15} phút
                      </p>
                      <h3 className="text-sm font-semibold text-slate-800 leading-snug mt-0.5">
                        {index + 1}. {mat.title}
                      </h3>
                    </div>

                    {enrollment ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleMaterial(mat._id);
                        }}
                        title={isDone ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                        className="shrink-0 mt-1"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-300 hover:text-indigo-500" />
                        )}
                      </button>
                    ) : !canAccess ? (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          {/* Lesson Viewer */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
            {!canAccess ? (
              <div className="py-12 text-center max-w-md mx-auto space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Nội dung dành cho sinh viên đã ghi danh
                </h3>
                <p className="text-sm text-slate-500">
                  Bạn có thể xem trước danh sách bài học bên trái. Nhấn nút{' '}
                  <strong>Ghi danh vào lớp học</strong> ở phía trên để xem video, đọc bài giảng và
                  tải tài liệu PDF.
                </p>
              </div>
            ) : !activeMaterial ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Chọn một bài học bên trái để bắt đầu.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <span className="inline-block text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
                      {activeMaterial.type === 'pdf'
                        ? 'Tài liệu PDF'
                        : activeMaterial.type === 'video'
                        ? 'Bài giảng Video'
                        : 'Bài đọc lý thuyết'}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900">
                      {activeMaterial.title}
                    </h2>
                    {activeMaterial.description && (
                      <p className="text-sm text-slate-500 mt-1">
                        {activeMaterial.description}
                      </p>
                    )}
                  </div>

                  {enrollment && (
                    <button
                      onClick={() => handleToggleMaterial(activeMaterial._id)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold shrink-0 transition-colors ${
                        completedIds.has(activeMaterial._id.toString())
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {completedIds.has(activeMaterial._id.toString())
                        ? 'Đã hoàn thành'
                        : 'Đánh dấu hoàn thành'}
                    </button>
                  )}
                </div>

                {/* Material Renderer */}
                {activeMaterial.type === 'video' && (
                  <div className="space-y-3">
                    {getYouTubeEmbedUrl(activeMaterial.videoUrl) ? (
                      <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
                        <iframe
                          className="w-full h-full"
                          src={getYouTubeEmbedUrl(activeMaterial.videoUrl)}
                          title={activeMaterial.title}
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                        <Video className="w-10 h-10 text-indigo-600 mx-auto" />
                        <p className="text-sm text-slate-700 font-medium">
                          Liên kết Video bài giảng ngoài hệ thống:
                        </p>
                        <a
                          href={activeMaterial.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                        >
                          Mở Video bài giảng
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {activeMaterial.type === 'pdf' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-amber-700 shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {activeMaterial.fileName || 'Tai-lieu-bai-giang.pdf'}
                          </p>
                          <p className="text-xs text-slate-600">
                            Dung lượng:{' '}
                            {activeMaterial.fileSize
                              ? `${(activeMaterial.fileSize / 1024).toFixed(1)} KB`
                              : 'PDF'}
                          </p>
                        </div>
                      </div>
                      <a
                        href={getAssetUrl(activeMaterial.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        download={activeMaterial.fileName || true}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
                      >
                        <Download className="w-4 h-4" />
                        Tải xuống PDF
                      </a>
                    </div>
                    <div className="h-[520px] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <iframe
                        src={`${getAssetUrl(activeMaterial.fileUrl)}#navpanes=0&view=FitH`}
                        title={activeMaterial.title}
                        className="w-full h-full"
                      />
                    </div>
                  </div>
                )}

                {activeMaterial.type === 'reading' && (
                  <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-5 sm:p-6">
                    <ReadingContent text={activeMaterial.content} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {!canAccess ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <Lock className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">
                Vui lòng ghi danh để xem và nộp bài tập
              </h3>
            </div>
          ) : assignments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
              Khóa học này chưa có bài tập nào được giao.
            </div>
          ) : (
            assignments.map((assign) => {
              const sub = assign.mySubmission;
              const isGraded = sub?.status === 'graded';
              const duePassed = new Date(assign.dueDate) < new Date();

              return (
                <div
                  key={assign._id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-bold text-slate-900">{assign.title}</h3>
                        {isGraded ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                            Đã chấm: {sub.score}/{assign.maxScore} điểm
                          </span>
                        ) : sub ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-700">
                            Đã nộp — Chờ giảng viên chấm
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                            Chưa nộp bài
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {assign.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Hạn nộp: {new Date(assign.dueDate).toLocaleString('vi-VN')}
                          {duePassed && !sub && (
                            <span className="text-rose-600 font-semibold ml-1">(Quá hạn)</span>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          Thang điểm: {assign.maxScore}
                        </span>
                      </div>
                    </div>

                    {user?.role === 'student' && !isGraded && (
                      <button
                        onClick={() => openSubmitModal(assign)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shrink-0"
                      >
                        <Upload className="w-4 h-4" />
                        {sub ? 'Cập nhật bài nộp' : 'Nộp bài tập'}
                      </button>
                    )}
                  </div>

                  {sub && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Bài nộp của bạn</span>
                        <span>Nộp lúc: {new Date(sub.submittedAt).toLocaleString('vi-VN')}</span>
                      </div>
                      {sub.content && (
                        <p className="text-sm text-slate-700 whitespace-pre-line">{sub.content}</p>
                      )}
                      {sub.fileUrl && (
                        <a
                          href={getAssetUrl(sub.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Tệp đính kèm: {sub.fileName}
                        </a>
                      )}
                      {isGraded && (
                        <div className="mt-2 pt-3 border-t border-slate-200 bg-emerald-50/70 rounded-lg p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-emerald-800">
                              ĐÁNH GIÁ TỪ GIẢNG VIÊN
                            </span>
                            <span className="text-base font-extrabold text-emerald-700">
                              {sub.score} / {assign.maxScore} điểm
                            </span>
                          </div>
                          {sub.feedback && (
                            <p className="text-sm text-emerald-900 mt-1">{sub.feedback}</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Submit Assignment Modal */}
      <Modal
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        title={`Nộp bài: ${activeAssignment?.title || ''}`}
      >
        <form onSubmit={handleSubmitAssignment} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nội dung bài làm (văn bản / giải thích)
            </label>
            <textarea
              rows={5}
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              placeholder="Nhập câu trả lời hoặc ghi chú về bài nộp của bạn..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Hoặc tải lên tệp bài làm (PDF, DOCX, ZIP, TXT, PNG/JPG - tối đa 15MB)
            </label>
            <input
              type="file"
              onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSubmitModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingWork}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submittingWork ? 'Đang gửi...' : 'Gửi bài nộp'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
