import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Download, CheckCircle2, Clock, ExternalLink } from 'lucide-react';
import api, { getAssetUrl, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function StudentGradesPage() {
  const { showToast } = useToast();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/submissions/my');
        setSubmissions(data.submissions || []);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showToast]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Bảng điểm & Bài tập đã nộp</h1>
        <p className="text-sm text-slate-500 mt-1">
          Tổng hợp điểm số, trạng thái chấm bài và nhận xét của giảng viên trên các khóa học.
        </p>
      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : submissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Award className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Chưa có bài nộp nào</h3>
          <p className="text-sm text-slate-500 mt-1">
            Truy cập các khóa học của bạn để hoàn thành bài tập được giao.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                  <th className="py-3.5 px-4">Khóa học</th>
                  <th className="py-3.5 px-4">Bài tập</th>
                  <th className="py-3.5 px-4">Thời gian nộp</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Điểm số</th>
                  <th className="py-3.5 px-4">Nhận xét của giảng viên</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {submissions.map((sub) => (
                  <tr key={sub._id} className="hover:bg-slate-50/70">
                    <td className="py-4 px-4 align-top">
                      <Link
                        to={`/courses/${sub.course?._id}`}
                        className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                      >
                        {sub.course?.code}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <div className="text-xs text-slate-500 max-w-[180px] truncate">
                        {sub.course?.title}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="font-semibold text-slate-900">
                        {sub.assignment?.title}
                      </div>
                      {sub.fileUrl && (
                        <a
                          href={getAssetUrl(sub.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline mt-1"
                        >
                          <Download className="w-3 h-3" /> {sub.fileName}
                        </a>
                      )}
                    </td>
                    <td className="py-4 px-4 align-top text-xs text-slate-500 whitespace-nowrap">
                      {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-4 px-4 align-top">
                      {sub.status === 'graded' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Đã chấm
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                          <Clock className="w-3.5 h-3.5" /> Chờ chấm
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 align-top">
                      {sub.status === 'graded' ? (
                        <span className="text-base font-extrabold text-emerald-700">
                          {sub.score} / {sub.assignment?.maxScore || 10}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4 align-top text-xs text-slate-600 max-w-xs">
                      {sub.feedback || <span className="text-slate-400 italic">Chưa có nhận xét</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
