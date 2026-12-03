import React, { useEffect, useRef, useState } from 'react';
import { UserAccount, HomeworkAssignment, LessonSession } from '../../types';
import {
  calculateMonthlyAttendance,
  calculateMonthlySessionStats,
  getMonthDateRange,
  getVietnamCurrentYearMonth,
} from '../../utils/monthStatsHelper';
import { supabase } from '../../lib/supabase';
import { MonthSelectorBanner } from '../common/MonthSelectorBanner';

interface AdminReportsProps {
  accounts: UserAccount[];
  assignments: HomeworkAssignment[];
  sessions?: LessonSession[];
  attendanceRecords?: Record<string, Record<string | number, boolean | string>>;
}

export const AdminReports: React.FC<AdminReportsProps> = ({
  accounts,
  assignments,
  sessions = [],
  attendanceRecords = {},
}) => {
  const [selectedCohort, setSelectedCohort] = useState('HSK3-K01');
  const [reportType, setReportType] = useState<'overview' | 'pinyin' | 'attendance'>('overview');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [selectedYearMonth, setSelectedYearMonth] = useState<string>(() =>
    getVietnamCurrentYearMonth()
  );

  type Submission = { assignment_id: string; student_id: string; status: string; total_score: number | null };
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(true);
  const [submissionsError, setSubmissionsError] = useState('');
  useEffect(() => {
    let active = true;
    void supabase.from('submissions').select('assignment_id, student_id, status, total_score')
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setSubmissionsError(`Không tải được bài nộp: ${error.message}`);
        else setSubmissions((data || []) as Submission[]);
        setSubmissionsLoading(false);
      });
    return () => { active = false; };
  }, []);
  const monthInitialized = useRef(false);
  useEffect(() => {
    if (monthInitialized.current || !sessions.length) return;
    const latest = sessions.filter((session) => session.isConducted && session.type !== 'CANCELLED' && session.type !== 'RESCHEDULED' && /^\d{4}-\d{2}-\d{2}$/.test(session.date))
      .map((session) => session.date.slice(0, 7)).sort().at(-1);
    if (latest) { setSelectedYearMonth(latest); monthInitialized.current = true; }
  }, [sessions]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const activeStudents = accounts.filter(
    (a) => a.role === 'STUDENT' && a.status !== 'LOCKED'
  );

  // Month Statistics
  const { displayMonthTitle, formattedRange } = getMonthDateRange(selectedYearMonth);
  const sessionStats = calculateMonthlySessionStats(sessions, selectedYearMonth);
  const attendanceResult = calculateMonthlyAttendance(
    sessions,
    accounts,
    attendanceRecords,
    selectedYearMonth
  );
  const dueAssignments = assignments.filter((assignment) => assignment.type !== 'BO_SUNG' &&
    assignment.dueDate?.startsWith(selectedYearMonth) && assignment.dueDate <= new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date()));
  const missingStudents = dueAssignments.length ? activeStudents.map((student) => ({
    studentId: student.id,
    missingTasks: dueAssignments.filter((assignment) => !submissions.some((row) =>
      row.student_id === student.supabaseId && row.assignment_id === assignment.id)),
  })).filter((item) => item.missingTasks.length > 0) : [];
  const completedStudents = activeStudents.length - missingStudents.length;
  const completionResult = {
    displayRate: submissionsLoading ? 'Đang tải...' : submissionsError ? 'Không tải được' : dueAssignments.length && activeStudents.length
      ? `${(completedStudents / activeStudents.length * 100).toFixed(1)}%` : 'Chưa có bài đến hạn',
    subText: dueAssignments.length ? `${completedStudents}/${activeStudents.length} học viên nộp đủ` : 'Chưa có bài tập đến hạn trong tháng này',
  };
  const sbtIds = new Set(assignments.filter((assignment) => assignment.type === 'SBT' &&
    assignment.dueDate?.startsWith(selectedYearMonth)).map((assignment) => assignment.id));
  const gradedSbt = submissions.filter((row) => sbtIds.has(row.assignment_id) && row.status === 'GRADED' && row.total_score !== null);
  const sbtResult = {
    average: gradedSbt.length ? gradedSbt.reduce((sum, row) => sum + Number(row.total_score), 0) / gradedSbt.length : null,
    displayScore: submissionsLoading ? 'Đang tải...' : submissionsError ? 'Không tải được' : gradedSbt.length
      ? (gradedSbt.reduce((sum, row) => sum + Number(row.total_score), 0) / gradedSbt.length).toFixed(1) : 'Chưa có điểm',
    gradedCount: gradedSbt.length,
    pendingCount: submissions.filter((row) => sbtIds.has(row.assignment_id) && row.status !== 'GRADED').length,
    subText: 'Chưa có bài SBT đã chấm trong tháng',
  };
  const conductedInMonth = sessions.filter((session) => session.date.startsWith(selectedYearMonth) && session.isConducted && session.type !== 'CANCELLED' && session.type !== 'RESCHEDULED');


  return (
    <div className="flex flex-col w-full gap-space-lg">
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary-container flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">check_circle</span>
          <span className="font-label-md text-label-md">{toastMsg}</span>
        </div>
      )}

      {submissionsError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">{submissionsError}</p>}
      {/* Banner */}
      <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div>
          <span className="px-2 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md">
            HỌC VỤ & BÁO CÁO TỔNG HỢP
          </span>
          <h1 className="font-headline-lg text-headline-lg text-primary mt-1 font-bold">
            Báo cáo Chuẩn Hóa &amp; Tiến độ Khóa học
          </h1>
          <p className="font-body-md text-body-md text-secondary">
            Giám sát chất lượng học vụ, số buổi học thực tế, chuyên cần và tỷ lệ nộp bài theo từng tháng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCohort}
            onChange={(e) => setSelectedCohort(e.target.value)}
            aria-label="Chọn lớp học"
            className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high text-xs font-bold text-primary"
          >
            <option value="HSK3-K01">Lớp HSK3-K01</option>
            <option value="HSK3-K02">Lớp HSK3-K02</option>
            <option value="ALL">Tất cả các lớp</option>
          </select>
          <button
            type="button"
            onClick={() => {
              if (submissionsLoading || submissionsError) { showToast("Chưa tải đủ dữ liệu bài nộp để xuất báo cáo."); return; }
              const headers = ['Ma_HV', 'Ho_Ten', 'Email', 'Bai_den_han', 'Bai_da_nop', 'Diem_SBT_TB_300', 'Buoi_co_mat', 'Buoi_diem_danh'];
              const rows = activeStudents.map((student) => {
                const studentRows = submissions.filter((row) => row.student_id === student.supabaseId);
                const submitted = dueAssignments.filter((assignment) => studentRows.some((row) => row.assignment_id === assignment.id)).length;
                const scores = studentRows.filter((row) => sbtIds.has(row.assignment_id) && row.status === 'GRADED' && row.total_score !== null);
                const recorded = conductedInMonth.filter((session) => attendanceRecords[student.id]?.[session.id] !== undefined);
                const present = recorded.filter((session) => ['PRESENT', 'LATE', 'true'].includes(String(attendanceRecords[student.id]?.[session.id]))).length;
                return [student.id, student.name, student.email, dueAssignments.length, submitted,
                  scores.length ? (scores.reduce((sum, row) => sum + Number(row.total_score), 0) / scores.length).toFixed(1) : '',
                  present, recorded.length].map((value) => `"${String(value).replaceAll('"', '""')}"`);
              });
              const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
              const blob = new Blob([csvContent], {
                type: 'text/csv;charset=utf-8;',
              });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.setAttribute(
                'download',
                `Bao_cao_hoc_vu_${selectedCohort}_${selectedYearMonth}.csv`
              );
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
              showToast(`Đã xuất báo cáo CSV (${selectedCohort} • ${selectedYearMonth}).`);
            }}
            className="px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 flex items-center gap-1.5 transition-opacity cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">table_chart</span>
            <span>Xuất báo cáo CSV</span>
          </button>
        </div>
      </section>

      {/* Month Selector Banner */}
      <MonthSelectorBanner
        selectedYearMonth={selectedYearMonth}
        onChangeYearMonth={(ym) => setSelectedYearMonth(ym)}
        title={`Báo cáo học vụ • ${displayMonthTitle}`}
        badgeText={selectedCohort}
      />

      {/* Cohort Selector and Metrics (Rules 2, 5, 6, 7) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        {/* Metric 1: Số buổi dự kiến & đã học */}
        <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-container shadow-sm flex flex-col justify-between">
          <span className="text-xs uppercase font-bold text-secondary">Số buổi học</span>
          <div className="text-2xl font-bold text-primary mt-1">
            {sessionStats.conductedSessions} / {sessionStats.expectedSessions}
          </div>
          <span className="text-xs text-secondary mt-1">
            {sessionStats.conductedSessions} buổi đã học • {sessionStats.expectedSessions} buổi dự kiến
          </span>
        </div>

        {/* Metric 2: Tỷ lệ chuyên cần */}
        <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-container shadow-sm flex flex-col justify-between">
          <span className="text-xs uppercase font-bold text-secondary">Tỷ lệ chuyên cần</span>
          <div className="text-2xl font-bold text-on-tertiary-container mt-1">
            {attendanceResult.displayRate}
          </div>
          <span className="text-xs text-secondary mt-1">
            {attendanceResult.totalRequired > 0
              ? `${attendanceResult.totalPresent}/${attendanceResult.totalRequired} lượt có mặt`
              : 'Chưa có buổi học chốt điểm danh'}
          </span>
        </div>

        {/* Metric 3: Tỷ lệ học viên nộp đủ bài */}
        <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-container shadow-sm flex flex-col justify-between">
          <span className="text-xs uppercase font-bold text-secondary">Học viên nộp đủ bài</span>
          <div className="text-2xl font-bold text-primary mt-1">
            {completionResult.displayRate}
          </div>
          <span className="text-xs text-secondary mt-1">
            {completionResult.subText}
          </span>
        </div>

        {/* Metric 4: Điểm SBT trung bình trên 300 */}
        <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-container shadow-sm flex flex-col justify-between">
          <span className="text-xs uppercase font-bold text-secondary">Điểm SBT TB trên 300</span>
          <div className="text-2xl font-bold text-primary mt-1">
            {sbtResult.displayScore} {sbtResult.average !== null ? '/ 300' : ''}
          </div>
          <span className="text-xs text-secondary mt-1">
            {sbtResult.gradedCount > 0
              ? `Tính trên ${sbtResult.gradedCount} bài đã chấm (${sbtResult.pendingCount} chờ)`
              : sbtResult.subText}
          </span>
        </div>
      </div>

      {/* Performance Matrix */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container">
        <div className="flex items-center justify-between mb-space-md">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
              Bảng dữ liệu học viên theo {displayMonthTitle}
            </h3>
            <p className="text-xs text-secondary mt-0.5">{formattedRange}</p>
          </div>
          <div className="flex items-center gap-1 bg-surface-container p-1 rounded-lg">
            <button
              onClick={() => setReportType('overview')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                reportType === 'overview' ? 'bg-primary text-on-primary' : 'text-secondary hover:text-primary'
              }`}
            >
              Tổng quan
            </button>
            <button
              onClick={() => setReportType('pinyin')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                reportType === 'pinyin' ? 'bg-primary text-on-primary' : 'text-secondary hover:text-primary'
              }`}
            >
              Nộp bài tập
            </button>
            <button
              onClick={() => setReportType('attendance')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                reportType === 'attendance' ? 'bg-primary text-on-primary' : 'text-secondary hover:text-primary'
              }`}
            >
              Chuyên cần
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-secondary border-b border-surface-container">
                <th className="py-3 px-4">Mã HV</th>
                <th className="py-3 px-4">Họ và tên</th>
                <th className="py-3 px-4">Tình trạng nộp bài</th>
                <th className="py-3 px-4">Điểm SBT trong tháng (Thang 300)</th>
                <th className="py-3 px-4">Chuyên cần tháng</th>
                <th className="py-3 px-4">Trạng thái tài khoản</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {activeStudents.map((st) => {
                const studentRows = submissions.filter((row) => row.student_id === st.supabaseId);
                const missingTasks = dueAssignments.filter((assignment) => !studentRows.some((row) => row.assignment_id === assignment.id));
                const studentSbt = studentRows.filter((row) => sbtIds.has(row.assignment_id) && row.status === 'GRADED' && row.total_score !== null);
                const sbtScore = submissionsLoading ? 'Đang tải...' : submissionsError ? 'Không tải được' : studentSbt.length
                  ? `${(studentSbt.reduce((sum, row) => sum + Number(row.total_score), 0) / studentSbt.length).toFixed(1)}/300`
                  : studentRows.some((row) => sbtIds.has(row.assignment_id)) ? 'Chờ chấm' : 'Chưa có điểm';
                const recordedSessions = conductedInMonth.filter((session) => attendanceRecords[st.id]?.[session.id] !== undefined);
                const attended = recordedSessions.filter((session) => ['PRESENT', 'LATE', 'true'].includes(String(attendanceRecords[st.id]?.[session.id]))).length;
                const attendanceText = recordedSessions.length
                  ? `${attended}/${recordedSessions.length} buổi (${Math.round(attended / recordedSessions.length * 100)}%)`
                  : 'Chưa có dữ liệu';

                return (
                  <tr key={st.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3 px-4 font-mono font-bold text-primary">{st.id}</td>
                    <td className="py-3 px-4 font-bold text-primary">{st.name}</td>
                    <td className="py-3 px-4">
                      {submissionsLoading ? 'Đang tải...' : submissionsError ? 'Không tải được' : !dueAssignments.length ? 'Chưa có bài đến hạn' : missingTasks.length ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-semibold">Thiếu {missingTasks.length} bài</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">Nộp đủ</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-primary">
                      {sbtScore}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-surface-container text-primary font-medium">
                        {attendanceText}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-primary font-medium">
                        {st.status === 'ACTIVE' ? 'Đang theo học' : 'Bảo lưu'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
