import React, { useEffect, useState } from 'react';
import {
  UserAccount,
  HomeworkAssignment,
  StudentInquiry,
  StudentSupportPlan,
  LessonSession,
} from '../../types';
import {
  calculateMonthlyAttendance,
  getMonthDateRange,
  getVietnamCurrentDate,
  getVietnamCurrentYearMonth,
} from '../../utils/monthStatsHelper';
import { supabase } from '../../lib/supabase';
import { MonthSelectorBanner } from '../common/MonthSelectorBanner';

interface TeacherOverviewProps {
  onNavigateTab: (tabId: string) => void;
  assignments: HomeworkAssignment[];
  inquiries: StudentInquiry[];
  supportPlan: StudentSupportPlan;
  students: UserAccount[];
  sessions?: LessonSession[];
}

type SubmissionRow = { id: string; assignment_id: string; student_id: string; status: string; total_score: number | null };
type AttendanceRow = { lesson_id: string; student_id: string; status: string };
type SupportRequestRow = { id: string; student_id: string; status: string; created_at: string };
type SupportPlanRow = { id: string; request_id: string; student_id: string; status: string; outcome: string | null; created_at: string };
type SupportReportRow = { plan_id: string };

export const TeacherOverview: React.FC<TeacherOverviewProps> = ({
  onNavigateTab,
  assignments,
  inquiries,
  supportPlan,
  students,
  sessions = [],
}) => {
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [attendanceRows, setAttendanceRows] = useState<AttendanceRow[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequestRow[]>([]);
  const [supportPlans, setSupportPlans] = useState<SupportPlanRow[]>([]);
  const [supportReports, setSupportReports] = useState<SupportReportRow[]>([]);
  const [supportError, setSupportError] = useState('');
  const [dataError, setDataError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedYearMonth, setSelectedYearMonth] = useState<string>(() =>
    getVietnamCurrentYearMonth()
  );
  const [showMissingModal, setShowMissingModal] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [submissionResult, attendanceResult, requestResult, planResult, reportResult] = await Promise.all([
        supabase.from('submissions').select('id, assignment_id, student_id, status, total_score'),
        supabase.from('attendance').select('lesson_id, student_id, status'),
        supabase.from('support_requests').select('id, student_id, status, created_at'),
        supabase.from('support_workflow_plans').select('id, request_id, student_id, status, outcome, created_at'),
        supabase.from('support_reports').select('plan_id'),
      ]);
      if (!active) return;
      setDataError([submissionResult.error?.message, attendanceResult.error?.message].filter(Boolean).join(' · '));
      if (!submissionResult.error) setSubmissions((submissionResult.data || []) as SubmissionRow[]);
      if (!attendanceResult.error) setAttendanceRows((attendanceResult.data || []) as AttendanceRow[]);
      setSupportError([requestResult.error?.message, planResult.error?.message, reportResult.error?.message].filter(Boolean).join(' · '));
      if (!requestResult.error) setSupportRequests((requestResult.data || []) as SupportRequestRow[]);
      if (!planResult.error) setSupportPlans((planResult.data || []) as SupportPlanRow[]);
      if (!reportResult.error) setSupportReports((reportResult.data || []) as SupportReportRow[]);
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, []);

  // Active students
  const activeStudents = students.filter(
    (s) => s.role === 'STUDENT' && s.status !== 'LOCKED'
  );

  // Dynamic statistics based on selected month (Rules 1, 5, 6, 7)
  const attendanceRecords = Object.fromEntries(activeStudents.map((student) => [student.id,
    Object.fromEntries(attendanceRows.filter((row) => row.student_id === student.supabaseId)
      .map((row) => [row.lesson_id, row.status]))]));
  const attendanceResult = calculateMonthlyAttendance(sessions, activeStudents, attendanceRecords, selectedYearMonth);
  const today = getVietnamCurrentDate();
  const dueAssignments = assignments.filter((assignment) => assignment.type !== 'BO_SUNG' &&
    assignment.dueDate?.startsWith(selectedYearMonth) && assignment.dueDate <= today);
  const missingStudents = dueAssignments.length ? activeStudents.map((student) => ({
    studentId: student.id, studentName: student.name, avatarText: student.avatarText || student.name.charAt(0),
    missingTasks: dueAssignments.filter((assignment) => !submissions.some((submission) =>
      submission.student_id === student.supabaseId && submission.assignment_id === assignment.id))
      .map((assignment) => assignment.title),
  })).filter((student) => student.missingTasks.length > 0) : [];
  const completionResult = {
    displayRate: dueAssignments.length ? `${((activeStudents.length - missingStudents.length) / Math.max(activeStudents.length, 1) * 100).toFixed(1)}%` : 'Chưa có bài đến hạn',
    subText: dueAssignments.length ? `${activeStudents.length - missingStudents.length}/${activeStudents.length} học viên nộp đủ` : 'Chưa có bài tập đến hạn trong tháng này',
    bCount: missingStudents.length, missingText: `${missingStudents.length} học viên còn thiếu bài`, missingStudents,
  };
  const sbtAssignmentIds = new Set(assignments.filter((a) => a.type === 'SBT' && a.dueDate?.startsWith(selectedYearMonth)).map((a) => a.id));
  const gradedSbt = submissions.filter((row) => sbtAssignmentIds.has(row.assignment_id) && row.status === 'GRADED' && row.total_score != null);
  const sbtResult = {
    displayScore: gradedSbt.length ? (gradedSbt.reduce((sum, row) => sum + Number(row.total_score), 0) / gradedSbt.length).toFixed(1) : 'Chưa có điểm',
    gradedCount: gradedSbt.length,
    pendingCount: submissions.filter((row) => sbtAssignmentIds.has(row.assignment_id) && row.status !== 'GRADED').length,
    subText: 'Chưa có bài SBT đã chấm trong tháng',
  };

  const { displayMonthTitle, formattedRange } = getMonthDateRange(selectedYearMonth);

  const assignmentIds = new Set(assignments.map((assignment) => assignment.id));
  const pendingAssignments = submissions.filter((row) => assignmentIds.has(row.assignment_id) &&
    ['SUBMITTED', 'PENDING_REVIEW', 'NEEDS_REVISION'].includes(row.status));
  const unansweredCount = supportRequests.filter((request) => request.status === 'WAITING').length;
  const respondedRequestCount = supportRequests.filter((request) =>
    request.status === 'ANSWERED' || request.status === 'PLAN_NEEDED'
  ).length;
  const responseRate = supportRequests.length
    ? `${(respondedRequestCount / supportRequests.length * 100).toFixed(1)}%`
    : null;
  const submittedPlanIds = new Set(supportReports.map((report) => report.plan_id));
  const awaitingEvaluationCount = supportPlans.filter((plan) => plan.status === 'ACTIVE' && submittedPlanIds.has(plan.id)).length;
  const evaluatedPlanCount = supportPlans.filter((plan) =>
    submittedPlanIds.has(plan.id) && (plan.outcome === 'MET' || plan.outcome === 'NOT_MET')
  ).length;
  // Đã đánh giá sẽ không còn ở trạng thái chờ, nên giữ cả hai nhóm trong mẫu số.
  const plansToEvaluateCount = awaitingEvaluationCount + evaluatedPlanCount;
  const evaluationRate = plansToEvaluateCount
    ? `${(evaluatedPlanCount / plansToEvaluateCount * 100).toFixed(1)}%`
    : null;

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {loading && <p role="status" className="rounded-lg bg-surface-container p-3">Đang tải số liệu lớp học...</p>}
      {dataError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">Không thể tải đủ số liệu: {dataError}</p>}
      {supportError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">Không thể tải số liệu hỗ trợ: {supportError}</p>}

      {/* Top Welcome Banner Matching Image 19 & 20 */}
      <section className="relative w-full rounded-xl bg-surface-container-lowest p-space-lg shadow-sm overflow-hidden border border-surface-container">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-secondary-container/20 blur-3xl pointer-events-none"></div>
        <div className="absolute right-32 bottom-0 w-64 h-64 rounded-full bg-tertiary-fixed/30 blur-2xl pointer-events-none"></div>
        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-space-lg">
          <div className="flex flex-col md:flex-row md:items-center gap-space-lg">
            <div className="relative flex-shrink-0">
              <img
                className="w-20 h-20 rounded-full object-cover shadow-md border-2 border-surface-container-high"
                alt="Chân dung cô giáo Quỳnh Anh"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCs8qRzAfnaKpaN6nRqfnF-tDOqaBBjojw6A4KELOe7SR9oplNow5BTZUKPtbSgJW5EKIXz_aj_SOizVrpnN3Zb4t_Z37pVU-bcTDrLZH5Hu7-VHO_5_qHa1Vkz4KKjX1-clU8M_rqUvQCxXyHVgUy63gDY8UYBpvShPEOpC7AEZDRhyNUgFZIISY58zYfgcPgxZfCrRicisKlNrbRWWUDleNU9oDaU4DxAsFN1VFf2-d7UyioE2irt"
              />
              <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-tertiary-container flex items-center justify-center text-on-tertiary text-[10px] font-bold shadow">
                HSK
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-space-sm">
                <span className="px-2 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md tracking-wide">
                  TỔNG QUAN GIẢNG DẠY
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
                  Asia/Ho_Chi_Minh (GMT+7)
                </span>
                <span className="flex items-center gap-1 font-label-sm text-label-sm text-secondary">
                  <span className="w-2 h-2 rounded-full bg-on-tertiary-container animate-pulse"></span>
                  Học kỳ HSK3 - K01
                </span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
                Bảng Điều Khiển Giáo Viên • Cô Quỳnh Anh
              </h1>
              <p className="font-body-md text-body-md text-secondary">
                Tổng hợp dữ liệu theo dõi lớp học, chỉ số chuyên cần và các đầu việc cần xử lý trong ngày.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-space-sm bg-surface-container-low p-space-sm rounded-xl self-start xl:self-center">
            <div className="flex items-center gap-space-xs px-space-md py-1.5 rounded-lg bg-surface-container-lowest text-primary shadow-sm border border-surface-container">
              <span className="material-symbols-outlined text-[18px] text-on-tertiary-container">event</span>
              <span className="font-label-md text-label-md">Dữ liệu lớp học đang đồng bộ</span>
            </div>
            <div className="flex items-center gap-space-xs px-space-md py-1.5 rounded-lg bg-surface-container-lowest text-on-surface-variant shadow-sm border border-surface-container">
              <span className="material-symbols-outlined text-[18px] text-secondary">school</span>
              <span className="font-label-md text-label-md">Lớp HSK3 Cấp tốc K01</span>
            </div>
          </div>
        </div>
      </section>

      {/* Month Selector & Range Banner (Rule 1: Dynamic month selection & Vietnam timezone) */}
      <MonthSelectorBanner
        selectedYearMonth={selectedYearMonth}
        onChangeYearMonth={(ym) => setSelectedYearMonth(ym)}
        title={`Chỉ số lớp học • ${displayMonthTitle}`}
        badgeText="HSK3 K01"
      />

      {/* KPI Cards (Rules 5, 6, 7) */}
      <section className="flex flex-col gap-space-sm">
        <div>
          <h2 className="font-headline-md text-headline-md text-primary">Chỉ số tổng quan lớp phụ trách</h2>
          <p className="font-body-md text-body-md text-secondary">
            Hiệu suất học tập và chuyên cần tính theo {displayMonthTitle} ({formattedRange})
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
          {/* Card 1: Sĩ số */}
          <div className="p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Quy mô lớp
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1 block">Tổng học viên</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">groups</span>
              </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
              <span className="font-display-lg text-display-lg text-primary font-bold">
                {activeStudents.length}
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container text-primary font-label-sm text-label-sm">
                học viên
              </span>
            </div>
            <p className="mt-2 font-body-md text-body-md text-on-surface-variant">Sĩ số hoạt động thường xuyên</p>
          </div>

          {/* Card 2: Chuyên cần (Rule 5) */}
          <div className="p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-label-sm text-label-sm text-on-tertiary-container uppercase tracking-wider">
                  Chuyên cần
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1 block">Tỷ lệ chuyên cần</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">event_available</span>
              </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
              <span
                className={`font-display-lg text-display-lg font-bold ${
                  attendanceResult.rate !== null ? 'text-on-tertiary-container' : 'text-slate-500'
                }`}
              >
                {attendanceResult.displayRate}
              </span>
              {attendanceResult.rate !== null && (
                <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold">
                  {attendanceResult.rate >= 90 ? 'Đạt chuẩn' : 'Cần theo dõi'}
                </span>
              )}
            </div>
            <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
              {attendanceResult.totalRequired > 0
                ? `${attendanceResult.totalPresent}/${attendanceResult.totalRequired} lượt có mặt (${attendanceResult.finalizedSessionsCount} buổi)`
                : 'Chưa có buổi học hoàn tất điểm danh'}
            </p>
          </div>

          {/* Card 3: Tỷ lệ học viên nộp đủ bài (Rule 6) */}
          <div className="p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Bài tập đến hạn
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1 block">
                  Tỷ lệ học viên nộp đủ bài
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">task_alt</span>
              </div>
            </div>
            <div className="mt-auto pt-space-md flex items-baseline justify-between gap-2">
              <span className={`${dueAssignments.length ? 'font-display-lg text-display-lg' : 'text-xl'} text-primary font-bold`}>
                {completionResult.displayRate}
              </span>
              {dueAssignments.length > 0 && <span className="px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-semibold">{completionResult.subText}</span>}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 min-h-6">
              <span className="text-xs text-on-surface-variant min-w-0 flex-1 leading-snug">
                {completionResult.subText}
              </span>
              {completionResult.bCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowMissingModal(true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-800 text-[11px] font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                  title="Bấm để xem danh sách học viên còn thiếu bài"
                >
                  <span className="material-symbols-outlined text-[14px]">visibility</span>
                  <span>{completionResult.bCount} còn thiếu bài</span>
                </button>
              ) : dueAssignments.length > 0 ? (
                <span className="text-[11px] text-emerald-700 font-semibold">Nộp đủ toàn bộ</span>
              ) : null}
            </div>
          </div>

          {/* Card 4: Điểm SBT trung bình trên 300 (Rule 7) */}
          <div className="p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Chất lượng SBT
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1 block">
                  Điểm SBT TB trên 300
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">score</span>
              </div>
            </div>
            <div className="mt-auto pt-space-md flex items-baseline justify-between gap-2">
              <span className={`${gradedSbt.length ? 'font-display-lg text-display-lg' : 'text-xl'} text-primary font-bold`}>
                {sbtResult.displayScore}
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container text-primary font-label-sm text-label-sm font-semibold">
                / 300 điểm
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-h-6">
              <span className="text-xs text-on-surface-variant min-w-0">
                {sbtResult.gradedCount > 0
                  ? `Tính trên ${sbtResult.gradedCount} bài đã chấm`
                  : sbtResult.subText}
              </span>
              {sbtResult.pendingCount > 0 && (
                <span className="text-[11px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded font-medium shrink-0">
                  {sbtResult.pendingCount} chờ chấm
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Việc cần xử lý ngay */}
      <section className="flex flex-col gap-space-sm">
        <div>
          <h2 className="font-headline-md text-headline-md text-primary">Việc cần xử lý ngay</h2>
          <p className="font-body-md text-body-md text-secondary">Các tác vụ đang chờ xử lý, tính trên dữ liệu hiện tại của lớp (không giới hạn theo tháng đã chọn).</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
          {/* Action 1: Cần chấm bài */}
          <div className="relative p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Cần chấm bài
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1">Bài tập chờ chấm</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">assignment_turned_in</span>
              </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
              <span className="font-display-lg text-display-lg text-primary font-bold">
                {pendingAssignments.length}
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container text-primary font-label-sm text-label-sm">
                bài tập
              </span>
            </div>
            <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
              {pendingAssignments.length === 0
                ? 'Chưa có bài tập chờ chấm'
                : `${pendingAssignments.length} bài tập đang chờ chấm`}
            </p>
            <div className="mt-space-md pt-space-xs border-t border-surface-container">
              <button
                type="button"
                onClick={() => onNavigateTab('giao_vien_cham_bai')}
                className="w-full px-space-md py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity"
              >
                <span className="material-symbols-outlined text-[18px]">rate_review</span>
                <span>Chấm bài ngay</span>
              </button>
            </div>
          </div>

          {/* Action 2: Cảnh báo */}
          <div className="relative p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-error uppercase tracking-wider">
                  Cần theo dõi
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1">Dấu hiệu cần lưu ý</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-error-container text-on-error-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">notification_important</span>
              </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
              <span className="font-display-lg text-display-lg text-error font-bold">{missingStudents.length}</span>
              <span className="px-2 py-0.5 rounded bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold">
                học viên
              </span>
            </div>
            <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
              {missingStudents.length ? `${missingStudents.length} học viên còn thiếu bài đến hạn` : 'Chưa có học viên thiếu bài đến hạn'}
            </p>
            <div className="mt-space-md pt-space-xs border-t border-surface-container">
              <button
                type="button"
                onClick={() => setShowMissingModal(true)}
                className="w-full px-space-md py-2 rounded-lg bg-error text-on-error font-label-md text-label-md flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity"
              >
                <span className="material-symbols-outlined text-[18px]">warning_amber</span>
                <span>Xem học viên thiếu bài</span>
              </button>
            </div>
          </div>

          {/* Action 3: Hỏi đáp học vụ */}
          <div className="relative p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Hỏi đáp học vụ
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1">Khó khăn mới gửi</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">help_center</span>
              </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
              <span className="font-display-lg text-display-lg text-primary font-bold">
                {supportError ? '—' : unansweredCount}
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container-high text-on-surface font-label-sm text-label-sm">
                câu hỏi
              </span>
            </div>
            <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
              {supportError ? 'Không tải được phản hồi' : unansweredCount ? `${unansweredCount} khó khăn đang chờ giáo viên phản hồi` : 'Không có khó khăn mới chờ phản hồi'}
            </p>
            {!supportError && <p className="mt-1 text-xs text-on-surface-variant">
              Tỷ lệ trường hợp đã được xem xét: <strong className="text-primary">{responseRate ?? 'Chưa có dữ liệu'}</strong>
              {responseRate !== null && ` (${respondedRequestCount}/${supportRequests.length})`}
            </p>}
            <div className="mt-space-md pt-space-xs border-t border-surface-container">
              <button
                type="button"
                onClick={() => onNavigateTab('giao_vien_phan_hoi')}
                className="w-full px-space-md py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md flex items-center justify-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">reply</span>
                <span>Trả lời</span>
              </button>
            </div>
          </div>

          {/* Action 4: Kế hoạch cá nhân */}
          <div className="relative p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-tertiary-container uppercase tracking-wider">
                  Kế hoạch cá nhân
                </span>
                <span className="font-headline-md text-headline-md text-primary mt-1">Chờ đánh giá lại</span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">published_with_changes</span>
              </div>
            </div>
            <div className="mt-space-md flex items-baseline justify-between">
              <span className="font-display-lg text-display-lg text-on-tertiary-container font-bold">
                {supportError ? '—' : awaitingEvaluationCount}
              </span>
              <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold">
                kế hoạch
              </span>
            </div>
            <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
              {supportError ? 'Không tải được kế hoạch hỗ trợ' : awaitingEvaluationCount
                ? `${awaitingEvaluationCount} kế hoạch có bài làm hoặc báo cáo, chờ đánh giá`
                : 'Chưa có kế hoạch nào chờ đánh giá lại'}
            </p>
            {!supportError && <p className="mt-1 text-xs text-on-surface-variant">
              Tỷ lệ kế hoạch chờ đánh giá đã được đánh giá lại: <strong className="text-on-tertiary-container">{evaluationRate ?? 'Chưa có dữ liệu'}</strong>
              {evaluationRate !== null && ` (${evaluatedPlanCount}/${plansToEvaluateCount})`}
            </p>}
            <div className="mt-space-md pt-space-xs border-t border-surface-container">
              <button
                type="button"
                onClick={() => onNavigateTab('giao_vien_ke_hoach_bo_tro')}
                className="w-full px-space-md py-2 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity"
              >
                <span className="material-symbols-outlined text-[18px]">fact_check</span>
                <span>Đánh giá lại</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Class Students Roster */}
      <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm mb-space-md">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">group</span>
              Danh sách Học viên Lớp HSK3 Cấp tốc K01
            </h3>
            <p className="font-pinyin-caption text-pinyin-caption text-secondary">
              Theo dõi bài đã nộp và điểm danh từ dữ liệu lớp học
            </p>
          </div>
          <span className="font-label-sm text-label-sm px-2.5 py-1 bg-surface-container rounded-full text-secondary">
            Giảng viên chính: Cô Quỳnh Anh
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-md border-collapse">
            <thead>
              <tr className="border-b border-surface-container bg-surface-container-low/60 text-secondary font-label-md text-label-md">
                <th className="py-3 px-space-md">Mã HV & Họ Tên</th>
                <th className="py-3 px-space-md">Tiến độ bài tập</th>
                <th className="py-3 px-space-md">Điểm Pinyin</th>
                <th className="py-3 px-space-md">Chuyên cần</th>
                <th className="py-3 px-space-md">Tình trạng hỗ trợ</th>
                <th className="py-3 px-space-md text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {activeStudents.map((student) => {
                const submitted = assignments.filter((assignment) => submissions.some((row) =>
                  row.student_id === student.supabaseId && row.assignment_id === assignment.id)).length;
                const attendanceSessions = sessions.filter((session) => session.isConducted && session.type !== 'CANCELLED' && session.type !== 'RESCHEDULED');
                const recorded = attendanceSessions.filter((session) => attendanceRecords[student.id]?.[session.id] !== undefined);
                const present = recorded.filter((session) => ['PRESENT', 'LATE'].includes(String(attendanceRecords[student.id]?.[session.id]))).length;
                const studentPlans = supportPlans.filter((plan) => plan.student_id === student.supabaseId)
                  .sort((a, b) => b.created_at.localeCompare(a.created_at));
                const studentRequests = supportRequests.filter((request) => request.student_id === student.supabaseId)
                  .sort((a, b) => b.created_at.localeCompare(a.created_at));
                const latestPlan = studentPlans[0];
                const latestRequest = studentRequests[0];
                const planStatus: Record<string, string> = {
                  PENDING_APPROVAL: 'Kế hoạch chờ duyệt', REJECTED: 'Kế hoạch cần chỉnh sửa',
                  ACTIVE: submittedPlanIds.has(latestPlan?.id) ? 'Chờ đánh giá lại' : 'Đang thực hiện hỗ trợ',
                  COMPLETED: 'Đã hoàn thành hỗ trợ', ADJUSTMENT: 'Cần điều chỉnh hỗ trợ',
                };
                const requestStatus: Record<string, string> = {
                  WAITING: 'Khó khăn chờ phản hồi', ANSWERED: 'Đã phản hồi khó khăn',
                  PLAN_NEEDED: 'Đang lập kế hoạch hỗ trợ',
                };
                const supportStatus = latestPlan && (!latestRequest || latestPlan.created_at >= latestRequest.created_at)
                  ? planStatus[latestPlan.status] || 'Có kế hoạch hỗ trợ'
                  : latestRequest ? requestStatus[latestRequest.status] || 'Có yêu cầu hỗ trợ' : 'Chưa có yêu cầu hỗ trợ';
                return <tr key={student.id} className="hover:bg-surface-container-low/40 transition-colors">
                  <td className="py-3 px-space-md"><div className="flex items-center gap-2"><span className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-bold text-xs">{student.avatarText || student.name.charAt(0)}</span><div><div className="font-bold text-primary">{student.name} <span className="ml-1 rounded bg-surface-container px-1.5 py-0.5 text-[10px]">{student.id}</span></div><div className="text-secondary text-[11px]">{student.email}</div></div></div></td>
                  <td className="py-3 px-space-md font-semibold">{submitted}/{assignments.length} bài ({assignments.length ? Math.round(submitted / assignments.length * 100) : 0}%)</td>
                  <td className="py-3 px-space-md text-secondary">Chưa có điểm Pinyin</td>
                  <td className="py-3 px-space-md font-semibold">{recorded.length ? `${present}/${recorded.length} buổi (${Math.round(present / recorded.length * 100)}%)` : 'Chưa điểm danh'}</td>
                  <td className="py-3 px-space-md text-secondary">{supportError ? 'Không tải được dữ liệu hỗ trợ' : loading ? 'Đang tải...' : supportStatus}</td>
                  <td className="py-3 px-space-md text-right"><button type="button" onClick={() => onNavigateTab('giao_vien_cham_bai')} className="rounded bg-surface-container px-2.5 py-1 text-xs font-semibold text-primary hover:bg-surface-container-high">Xem bài nộp</button></td>
                </tr>;
              })}
              {!activeStudents.length && <tr><td colSpan={6} className="p-6 text-center text-secondary">Chưa có học viên hoạt động trong lớp.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {/* Missing Students Modal (Rule 6: Clicking B shows missing students & tasks) */}
      {showMissingModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl border border-surface-container max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between pb-space-sm border-b border-surface-container">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">assignment_late</span>
                </span>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                    Học viên còn thiếu bài tập ({completionResult.bCount})
                  </h3>
                  <p className="font-label-sm text-label-sm text-secondary">
                    Thống kê các bài tập bắt buộc đến hạn trong {displayMonthTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMissingModal(false)}
                className="p-1 rounded-lg text-secondary hover:text-primary hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="overflow-y-auto py-space-md flex flex-col gap-3">
              {completionResult.missingStudents.length === 0 ? (
                <div className="text-center py-6 text-sm text-secondary">
                  Không có học viên nào thiếu bài trong tháng này.
                </div>
              ) : (
                completionResult.missingStudents.map((ms) => (
                  <div
                    key={ms.studentId}
                    className="p-3 rounded-xl bg-surface-container-low border border-surface-container-high flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                          {ms.avatarText}
                        </span>
                        <div>
                          <span className="font-label-md text-label-md text-primary font-bold">
                            {ms.studentName}
                          </span>
                          <span className="text-[11px] text-secondary ml-1.5 font-mono">
                            ({ms.studentId})
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                        Thiếu {ms.missingTasks.length} bài
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 pl-9">
                      {ms.missingTasks.map((taskName, tIdx) => (
                        <div
                          key={tIdx}
                          className="flex items-center gap-1.5 text-xs text-rose-800"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                          <span>{taskName}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-space-sm border-t border-surface-container flex justify-end">
              <button
                type="button"
                onClick={() => setShowMissingModal(false)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
