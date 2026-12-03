import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  HomeworkAssignment,
  StudentSupportPlan,
  UserAccount,
  LessonSession,
  VocabDeck,
} from '../../types';
import { calculateSbtAverage } from '../../utils/assignmentHelpers';

interface StudentOverviewProps {
  onNavigateTab: (tabId: string) => void;
  currentUser: UserAccount;
  supportPlan: StudentSupportPlan;
  sessions?: LessonSession[];
  assignments?: HomeworkAssignment[];
  vocabDecks?: VocabDeck[];
  masteredWordIds?: Set<string>;
}

export const StudentOverview: React.FC<StudentOverviewProps> = ({
  onNavigateTab,
  currentUser,
  supportPlan,
  sessions = [],
  assignments = [],
  vocabDecks = [],
  masteredWordIds = new Set<string>(),
}) => {
  const [activeSupportPlan, setActiveSupportPlan] = useState<{ title: string; status: string; review_date: string | null } | null>(null);
  const [supportPlanLoading, setSupportPlanLoading] = useState(true);
  useEffect(() => {
    let active = true;
    if (!currentUser.supabaseId) { setSupportPlanLoading(false); return; }
    setSupportPlanLoading(true);
    void supabase.from('support_workflow_plans')
      .select('title,status,review_date')
      .eq('student_id', currentUser.supabaseId)
      .in('status', ['ACTIVE', 'ADJUSTMENT'])
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data, error }) => {
        if (!active) return;
        if (!error) setActiveSupportPlan(data?.[0] || null);
        setSupportPlanLoading(false);
      });
    return () => { active = false; };
  }, [currentUser.supabaseId]);
  // 1. Dynamic Sessions statistics (NO capped 24 limit)
  const conductedSessions = sessions.filter(
    (s) => (s.isConducted || s.status === 'COMPLETED') && s.type !== 'CANCELLED' && s.type !== 'RESCHEDULED'
  );
  const conductedSessionsCount = conductedSessions.length;

  // 2. Dynamic Assignments statistics
  const totalAssignmentsCount = assignments.length;
  const completedAssignmentsCount = assignments.filter(
    (a) => a.status !== 'NOT_SUBMITTED'
  ).length;
  const pendingAssignments = assignments
    .filter((a) => a.status === 'NOT_SUBMITTED' || a.status === 'NEEDS_REVISION')
    .slice()
    .sort((a, b) => a.lessonNumber - b.lessonNumber ||
      ['SBT', 'SGK', 'HOI_THOAI', 'BO_SUNG'].indexOf(a.type) -
      ['SBT', 'SGK', 'HOI_THOAI', 'BO_SUNG'].indexOf(b.type));
  const assignmentPercent =
    totalAssignmentsCount > 0
      ? Math.round((completedAssignmentsCount / totalAssignmentsCount) * 100)
      : 0;

  // 3. Dynamic Attendance rate for current student
  const attendanceRate = conductedSessionsCount > 0 ? 100 : 0;

  // 4. Dynamic Vocab statistics
  const publishedDecks = vocabDecks.filter((d) => d.isPublished);
  const totalVocabWords = publishedDecks.reduce((sum, d) => sum + d.words.length, 0);
  const masteredVocabWords = publishedDecks.reduce(
    (sum, d) => sum + d.words.filter((w) => masteredWordIds.has(w.id)).length,
    0
  );
  const vocabPercent =
    totalVocabWords > 0 ? Math.round((masteredVocabWords / totalVocabWords) * 100) : 0;

  // 5. Dynamic next upcoming session
  const upcomingSession = sessions.find(
    (s) => !s.isConducted && s.type !== 'CANCELLED' && s.type !== 'RESCHEDULED' && s.status !== 'COMPLETED'
  );

  type GradedFeedback = {
    assignment_id: string;
    status: string;
    feedback: string | null;
    total_score: number | null;
    graded_at: string | null;
    answers: { grading?: { mcqScore?: number; essayScores?: Record<string, number> } } | null;
  };
  const [feedbackRows, setFeedbackRows] = useState<GradedFeedback[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackError, setFeedbackError] = useState('');
  useEffect(() => {
    let active = true;
    setFeedbackRows([]);
    setFeedbackError('');
    if (!currentUser.supabaseId) {
      setFeedbackLoading(false);
      setFeedbackError('Tài khoản chưa liên kết dữ liệu bài nộp.');
      return;
    }
    setFeedbackLoading(true);
    void supabase.from('submissions')
      .select('assignment_id,status,feedback,total_score,graded_at,answers')
      .eq('student_id', currentUser.supabaseId)
      .eq('status', 'GRADED')
      .order('graded_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setFeedbackError('Không tải được lời phê: ' + error.message);
        else setFeedbackRows((data || []) as GradedFeedback[]);
        setFeedbackLoading(false);
      });
    return () => { active = false; };
  }, [currentUser.supabaseId]);
  const latestFeedback = feedbackRows.find((row) => row.feedback?.trim());
  const feedbackAssignment = assignments.find((item) => item.id === latestFeedback?.assignment_id);

  // Format date helper
  const formatDateFriendly = (dateStr?: string) => {
    if (!dateStr) return 'Sắp diễn ra';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Top Welcome & Learning Pulse Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-primary-container text-on-primary shadow-xl">
        <div className="absolute -right-16 -top-24 w-80 h-80 rounded-full bg-secondary/20 blur-3xl pointer-events-none"></div>
        <div className="absolute right-1/4 -bottom-20 w-64 h-64 rounded-full bg-tertiary-container/30 blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between p-space-lg lg:p-space-xl gap-space-lg">
          <div className="flex flex-col gap-space-xs max-w-xl">
            <div className="flex items-center gap-space-sm flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-label-sm font-label-sm bg-tertiary-container text-tertiary-fixed font-bold tracking-wide uppercase border border-tertiary-fixed/30">
                HSK3 Cấp tốc • {currentUser.className || 'Khóa K01'}
              </span>
              <span className="text-on-primary-container font-label-sm text-label-sm">
                Mã HV: <strong className="text-on-primary">{currentUser.id}</strong>
              </span>
            </div>
            <h1 className="font-display-lg text-display-lg text-on-primary tracking-tight leading-snug">
              Chào buổi học, <span className="text-tertiary-fixed">{currentUser.name}</span>!
            </h1>
            <p className="font-body-md text-body-md text-on-primary-container leading-relaxed">
              Bạn đang đồng bộ trực tiếp tiến độ học tập cùng{' '}
              <strong className="text-on-primary font-semibold">
                {currentUser.assignedTeacher || 'Cô Quỳnh Anh'}
              </strong>
              . Đã học <strong className="text-on-primary">{conductedSessionsCount} buổi thực tế</strong>,
              hoàn thành <strong className="text-on-primary">{completedAssignmentsCount}/{totalAssignmentsCount} bài tập</strong> và nắm vững{' '}
              <strong className="text-on-primary">{masteredVocabWords} từ vựng</strong>.
            </p>
          </div>

          {/* Quick Metrics Ribbon (NO capped 24 limit) */}
          <div className="grid grid-cols-3 gap-space-sm w-full lg:w-auto bg-surface-container-lowest/10 backdrop-blur-md p-space-sm rounded-xl border border-surface-container-lowest/15">
            {/* Metric 1: Số buổi đã học thực tế */}
            <div className="flex flex-col items-center justify-center px-space-md py-space-sm rounded-lg bg-surface-container-lowest/5 text-center min-w-[110px]">
              <div className="flex items-baseline gap-1">
                <span className="font-headline-lg text-headline-lg font-bold text-on-primary">
                  {conductedSessionsCount}
                </span>
                <span className="font-label-sm text-label-sm text-on-primary-container">buổi</span>
              </div>
              <span className="font-label-sm text-label-sm text-on-primary-container mt-0.5 font-medium">
                Số buổi đã học
              </span>
              <div className="flex items-center gap-1 text-[11px] text-tertiary-fixed font-semibold mt-1">
                <span className="material-symbols-outlined text-[13px]">verified</span>
                <span>Tích lũy thực tế</span>
              </div>
            </div>

            {/* Metric 2: Chuyên cần */}
            <div className="flex flex-col items-center justify-center px-space-md py-space-sm rounded-lg bg-surface-container-lowest/5 text-center min-w-[110px]">
              <div className="flex items-baseline gap-0.5">
                <span className="font-headline-lg text-headline-lg font-bold text-tertiary-fixed">
                  {attendanceRate}%
                </span>
              </div>
              <span className="font-label-sm text-label-sm text-on-primary-container mt-0.5 font-medium">
                Chuyên cần
              </span>
              <div className="w-full bg-surface-container-lowest/20 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-tertiary-fixed h-full rounded-full transition-all duration-500"
                  style={{ width: `${attendanceRate}%` }}
                ></div>
              </div>
            </div>

            {/* Metric 3: Bài tập hoàn tất */}
            <div className="flex flex-col items-center justify-center px-space-md py-space-sm rounded-lg bg-surface-container-lowest/5 text-center min-w-[110px]">
              <div className="flex items-baseline gap-0.5">
                <span className="font-headline-lg text-headline-lg font-bold text-on-primary">
                  {completedAssignmentsCount}
                </span>
                <span className="font-label-sm text-label-sm text-on-primary-container">
                  /{totalAssignmentsCount}
                </span>
              </div>
              <span className="font-label-sm text-label-sm text-on-primary-container mt-0.5 font-medium">
                Bài tập hoàn tất
              </span>
              <div className="w-full bg-surface-container-lowest/20 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-tertiary-fixed h-full rounded-full transition-all duration-500"
                  style={{ width: `${assignmentPercent}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vocabulary Flashcard Quick Banner */}
      <div className="bg-gradient-to-r from-surface-container-lowest via-surface-container-low to-surface-container-lowest p-space-md md:p-space-lg rounded-2xl border border-surface-container-high/70 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-md">
          <div className="w-12 h-12 rounded-2xl bg-tertiary-container text-tertiary-fixed flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[28px]">style</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-label-xs text-label-xs font-bold uppercase tracking-wider text-secondary">
                Ôn từ vựng Quizlet theo bài
              </span>
              <span className="px-2 py-0.2 rounded-full text-[11px] font-bold bg-primary/10 text-primary">
                {masteredVocabWords}/{totalVocabWords} từ đã thuộc ({vocabPercent}%)
              </span>
            </div>
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
              Luyện phản xạ thẻ từ HSK3 bài học hiện tại
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Lật thẻ xem Pinyin & nghĩa, đánh dấu Đã thuộc / Chưa thuộc để lưu tiến độ riêng.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('hoc_vien_tu_vung')}
          className="inline-flex items-center justify-center gap-2 px-space-lg py-2.5 rounded-xl bg-primary hover:bg-primary/95 text-on-primary font-label-md text-label-md font-bold transition-all shadow-sm shrink-0"
        >
          <span>Mở Flashcard ngay</span>
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </button>
      </div>

      {/* Primary Working Area: 2 Columns Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column: Urgent Actions (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse"></span>
              <h2 className="font-headline-md text-headline-md text-primary tracking-tight font-bold">
                Việc khẩn cấp cần làm hôm nay
              </h2>
            </div>
            <span className="font-label-sm text-label-sm px-2 py-0.5 rounded bg-error-container text-on-error-container font-semibold">
              {pendingAssignments.length} đầu việc cần chú ý
            </span>
          </div>

          {/* Bài chưa nộp hoặc cần sửa của học viên hiện tại */}
          {pendingAssignments.length ? pendingAssignments.map((assignment) => (
            <div key={assignment.id} className="group relative bg-surface-container-lowest rounded-xl p-space-lg shadow-sm hover:shadow-md transition-all duration-200 border border-surface-container-high/60">
              <div className="flex flex-col gap-space-md">
                <div className="flex items-start justify-between gap-space-md">
                  <div className="flex items-start gap-space-md">
                    <div className="w-12 h-12 rounded-xl bg-surface-container-high text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[26px]">assignment_late</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-space-sm flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-primary text-on-primary font-label-sm text-label-sm font-semibold">
                          {assignment.code || assignment.type}
                        </span>
                        <span className="text-error font-label-md text-label-md flex items-center gap-1 font-semibold">
                          <span className="material-symbols-outlined text-[16px]">schedule</span>
                          {assignment.status === 'NEEDS_REVISION' ? 'Cần sửa bài' : assignment.dueDate ? `Hạn nộp: ${formatDateFriendly(assignment.dueDate)}` : 'Chưa nộp'}
                        </span>
                      </div>
                      <h3 className="font-headline-sm text-headline-sm text-on-surface mt-1 group-hover:text-secondary transition-colors font-bold">
                        {assignment.title}
                      </h3>
                      <p className="font-body-md text-body-md text-on-surface-variant">
                        Hoàn thành bài tập theo hướng dẫn của giảng viên.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-space-xs bg-surface-container-low/60 -mx-space-lg -mb-space-lg px-space-lg py-space-sm rounded-b-xl border-t border-surface-container-high/50">
                  <div className="flex items-center gap-space-xs text-on-surface-variant font-label-sm text-label-sm">
                    <span className="material-symbols-outlined text-[16px] text-tertiary-container">assignment</span>
                    <span>{assignment.type === 'SBT' ? 'SBT (300 điểm)' : assignment.type === 'SGK' ? 'SGK' : assignment.type === 'HOI_THOAI' ? 'Video bài khóa (3 đoạn)' : 'Bài bổ sung'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('hoc_vien_bai_tap')}
                    className="inline-flex items-center gap-1.5 px-space-md py-2 rounded-lg bg-tertiary-container text-on-tertiary font-label-md text-label-md hover:bg-tertiary transition-all shadow-sm font-semibold"
                  >
                    <span>Làm bài ngay</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            </div>
          )) : (
            <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-high/60 flex items-center gap-space-md">
              <div className="w-12 h-12 rounded-xl bg-surface-container-low text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">task_alt</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Chưa có bài tập cần nộp gấp
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Giảng viên chưa giao bài tập mới. Hãy ôn tập từ vựng Flashcard trong lúc chờ buổi học tiếp theo.
                </p>
              </div>
            </div>
          )}

          {/* Urgent Task 2: Personalized Improvement Goal */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-high/60 flex items-center gap-space-md">
            <div className="w-12 h-12 rounded-xl bg-surface-container-low text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]">record_voice_over</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                {activeSupportPlan ? activeSupportPlan.title : supportPlanLoading ? 'Đang tải kế hoạch hỗ trợ...' : 'Chưa có kế hoạch hỗ trợ 1-1'}
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {activeSupportPlan
                  ? `${activeSupportPlan.status === 'ADJUSTMENT' ? 'Cần điều chỉnh' : 'Đang thực hiện'}${activeSupportPlan.review_date ? ` · Đánh giá lại: ${formatDateFriendly(activeSupportPlan.review_date)}` : ''}`
                  : 'Kế hoạch được quản lý phê duyệt sẽ hiển thị tại đây.'}
              </p>
              {activeSupportPlan && <button type="button" onClick={() => onNavigateTab('hoc_vien_ke_hoach')} className="mt-1 text-left text-sm font-semibold text-primary underline">Xem kế hoạch hỗ trợ</button>}
            </div>
          </div>

          {/* Quick Shortcuts Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md mt-space-xs">
            <button
              type="button"
              onClick={() => onNavigateTab('hoc_vien_lich_hoc')}
              className="flex items-center justify-between p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-left border border-surface-container-high/60"
            >
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-secondary text-[22px]">menu_book</span>
                <div className="flex flex-col">
                  <span className="font-label-md text-label-md text-primary font-semibold">
                    Lịch học & Tài liệu
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary">
                    Lịch cố định T2 & T6 (21:00)
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-secondary text-[18px]">chevron_right</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('hoc_vien_phan_hoi')}
              className="flex items-center justify-between p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-left border border-surface-container-high/60"
            >
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-secondary text-[22px]">help_center</span>
                <div className="flex flex-col">
                  <span className="font-label-md text-label-md text-primary font-semibold">
                    Gặp khó khăn ngữ pháp?
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary">
                    Gửi câu hỏi tới {currentUser.assignedTeacher || 'Cô Quỳnh Anh'}
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-secondary text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>

        {/* Right Column: Teacher Feedback & Upcoming Class (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-space-md">
          {/* Latest Feedback Card */}
          <div className="flex flex-col gap-space-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-md text-headline-md text-primary tracking-tight font-bold">
                Nhận xét mới nhất
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('hoc_vien_ket_qua')}
                className="text-secondary hover:text-primary font-label-sm text-label-sm flex items-center gap-0.5 font-semibold"
              >
                <span>Tất cả nhận xét</span>
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>

            {latestFeedback ? (
              <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md border border-surface-container-high/60">
                <div className="flex items-center justify-between gap-3 pb-space-sm border-b border-surface-container-high/60">
                  <div className="flex items-center gap-space-sm min-w-0">
                    <span className="w-11 h-11 rounded-full bg-primary-container text-on-primary flex items-center justify-center shrink-0 font-bold">GV</span>
                    <div className="min-w-0">
                      <p className="font-label-md text-label-md text-primary font-bold">Nhận xét của giáo viên</p>
                      <p className="font-label-sm text-label-sm text-secondary">
                        {feedbackAssignment?.title || 'Bài tập đã chấm'}
                        {latestFeedback.graded_at ? ` • ${new Date(latestFeedback.graded_at).toLocaleDateString('vi-VN')}` : ''}
                      </p>
                    </div>
                  </div>
                  {feedbackAssignment?.type === 'SBT' && latestFeedback.total_score !== null && (
                    <span className="shrink-0 px-2.5 py-1 rounded-lg bg-surface-container-high text-primary font-bold">
                      {latestFeedback.total_score}/300
                    </span>
                  )}
                </div>
                <p className="p-space-sm rounded-lg bg-surface-container-low text-on-surface leading-relaxed border border-surface-container-high/60">
                  “{latestFeedback.feedback}”
                </p>
                {feedbackAssignment?.type === 'SBT' && latestFeedback.answers?.grading?.mcqScore !== undefined && (
                  <div className="text-sm text-secondary">
                    Trắc nghiệm: {latestFeedback.answers.grading.mcqScore}/270 điểm
                    {latestFeedback.answers.grading.essayScores && ` • Tự luận: ${Object.values(latestFeedback.answers.grading.essayScores).reduce((sum, score) => sum + Number(score), 0)}/30 điểm`}
                  </div>
                )}
                <button type="button" onClick={() => onNavigateTab('hoc_vien_ket_qua')}
                  className="w-full py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md font-semibold">
                  Xem tất cả nhận xét
                </button>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col items-center justify-center text-center gap-space-sm border border-surface-container-high/60 py-10">
                <span className="material-symbols-outlined text-[36px] text-secondary/60">
                  rate_review
                </span>
                <p className="font-headline-sm text-headline-sm text-primary font-bold">
                  {feedbackLoading ? 'Đang tải nhận xét...' : feedbackError || 'Chưa có nhận xét chấm bài'}
                </p>
                <p className="font-body-sm text-body-sm text-secondary max-w-xs">
                  Khi giảng viên chấm bài tập của bạn, lời phê và điểm số chi tiết sẽ hiển thị tại đây.
                </p>
              </div>
            )}
          </div>

          {/* Upcoming Class Schedule Card (DYNAMIC from sessions) */}
          <div className="flex flex-col gap-space-sm">
            <h2 className="font-headline-md text-headline-md text-primary tracking-tight font-bold">
              Lịch học sắp tới
            </h2>
            {upcomingSession ? (
              <div className="relative overflow-hidden bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-high/60">
                <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-tertiary-container"></div>
                <div className="flex flex-col gap-space-sm pl-space-xs">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary font-label-sm text-label-sm font-bold">
                      {upcomingSession.type === 'MAKEUP' ? 'Buổi học bù' : 'Buổi tiếp theo'}
                    </span>
                    <span className="text-secondary font-label-sm text-label-sm flex items-center gap-1 font-semibold">
                      <span className="material-symbols-outlined text-[16px] text-teal-600">
                        video_camera_front
                      </span>
                      Google Meet trực tuyến
                    </span>
                  </div>

                  <div className="flex flex-col">
                    <div className="flex items-center gap-space-sm text-primary">
                      <span className="material-symbols-outlined text-tertiary-container text-[20px]">
                        calendar_today
                      </span>
                      <span className="font-headline-sm text-headline-sm text-primary font-bold">
                        Ngày {formatDateFriendly(upcomingSession.date)}
                      </span>
                    </div>
                    <span className="font-label-md text-label-md text-secondary ml-7">
                      {upcomingSession.startTime || '21:00'}
                      {upcomingSession.endTime ? ` — ${upcomingSession.endTime}` : ''} (Giờ Việt Nam)
                    </span>
                  </div>

                  <div className="p-space-sm rounded-lg bg-surface-container-low flex flex-col gap-1 mt-space-xs border border-surface-container-high/50">
                    <span className="font-label-sm text-label-sm text-secondary font-semibold uppercase tracking-wider">
                      Chương / Bài giảng:
                    </span>
                    <p className="font-body-md text-body-md text-primary font-bold">
                      {upcomingSession.chapterLesson || 'Nội dung đang được cập nhật'}
                    </p>
                    {upcomingSession.content && (
                      <p className="font-body-sm text-body-sm text-secondary line-clamp-2 mt-0.5">
                        {upcomingSession.content}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-space-sm mt-space-xs border-t border-surface-container-high/60">
                    <div className="flex items-center gap-1 text-on-surface-variant font-label-sm text-label-sm">
                      <span className="material-symbols-outlined text-[16px]">
                        {upcomingSession.slideFile ? 'download_done' : 'schedule'}
                      </span>
                      <span>
                        {upcomingSession.slideFile
                          ? 'Đã tải lên tài liệu'
                          : 'Đang chuẩn bị học liệu'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('hoc_vien_lich_hoc')}
                      className="text-primary hover:text-secondary font-label-md text-label-md flex items-center gap-1 font-semibold"
                    >
                      <span>Vào trang tài liệu</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-space-lg rounded-xl bg-surface-container-lowest border border-surface-container-high/60 text-center text-secondary">
                Chưa có buổi học mới nào được lên lịch.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
