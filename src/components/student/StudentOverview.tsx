import React from 'react';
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
  // 1. Dynamic Sessions statistics (NO capped 24 limit)
  const conductedSessions = sessions.filter(
    (s) => s.isConducted || s.status === 'COMPLETED'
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
    (s) => !s.isConducted && s.type !== 'CANCELLED' && s.status !== 'COMPLETED'
  );

  // 6. Latest graded assignment for feedback card
  const latestGraded = assignments.find((a) => a.status === 'GRADED' && a.feedback);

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
                Chưa có kế hoạch hỗ trợ 1-1
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Khi giảng viên thiết lập lộ trình bồi dưỡng phát âm hoặc ngữ pháp riêng cho bạn, kế hoạch sẽ hiển thị tại đây.
              </p>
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

            {latestGraded ? (
              <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md border border-surface-container-high/60">
                {/* Teacher header badge */}
                <div className="flex items-center justify-between pb-space-sm border-b border-surface-container-high/60">
                  <div className="flex items-center gap-space-sm">
                    <div className="w-11 h-11 rounded-full overflow-hidden bg-primary-container shrink-0 border border-primary/20">
                      <img
                        className="w-full h-full object-cover"
                        alt="Chân dung giáo viên"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDFzTbM_hbe3gd0brDnY1tcL1g5upUp9kvllIba-JkfsOTU-f9LkRxN5fscBldsbCPO2V3HtxjPAvcSdyFvJOYIU2GJUrlU2OKXQfgdaZdIG-B-XXyUujbYzIpOeKaKthrqRHYPLimtkq1k8jvKPD9AbQfV6e0dUlU_gawRY-AWWf-XqwrnfV9wHCtY0fOBF8TVQVxGvzpg4dYkYGRzGkpTwoOiPQX7dPB2SyxB0EhSpapnr92FH2S0"
                      />
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="font-label-md text-label-md text-primary font-bold">
                          {latestGraded.feedback?.teacherName || 'Cô Quỳnh Anh'}
                        </span>
                        <span
                          className="material-symbols-outlined text-tertiary-container text-[16px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          verified
                        </span>
                      </div>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Chấm bài {latestGraded.code} • {latestGraded.feedback?.gradedDate || 'Mới cập nhật'}
                      </span>
                    </div>
                  </div>

                  {/* Grade display or status badge */}
                  <div className="flex flex-col items-end">
                    {latestGraded.type === 'SBT' && latestGraded.sbtGradeResult?.isFullyGraded ? (
                      <>
                        <div className="flex items-baseline gap-0.5 px-2.5 py-1 rounded-lg bg-surface-container-high text-primary">
                          <span className="font-headline-sm text-headline-sm font-bold text-primary">
                            {latestGraded.sbtGradeResult.totalScore}
                          </span>
                          <span className="font-label-sm text-label-sm text-secondary font-medium">/300 điểm</span>
                        </div>
                        <span className="font-label-sm text-label-sm text-on-tertiary-container font-semibold mt-0.5">
                          Đã chấm chuẩn SBT
                        </span>
                      </>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full font-label-sm text-label-sm font-semibold bg-tertiary-fixed text-on-tertiary-fixed border border-tertiary-fixed-dim">
                        {latestGraded.status === 'COMPLETED' ? 'Hoàn thành' : 'Đã duyệt'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Feedback content */}
                <div className="flex flex-col gap-space-sm">
                  <div className="p-space-sm rounded-lg bg-surface-container-low text-primary leading-relaxed border border-surface-container-high/60">
                    <p className="font-body-md text-body-md text-on-surface">
                      "{latestGraded.sbtGradeResult?.teacherComment ||
                        latestGraded.feedback?.comment ||
                        'Học viên làm bài đầy đủ, phát âm chuẩn xác.'}"
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-space-xs pt-space-xs">
                    <div className="flex flex-col p-space-sm rounded-lg bg-surface-container-low/70">
                      <span className="font-label-sm text-label-sm text-secondary">
                        {latestGraded.type === 'SBT' ? 'Phần Trắc nghiệm' : 'Đánh giá phát âm'}
                      </span>
                      <span className="font-label-md text-label-md text-on-tertiary-container font-bold">
                        {latestGraded.type === 'SBT' && latestGraded.sbtGradeResult
                          ? `${latestGraded.sbtGradeResult.mcqScore}/270 điểm`
                          : 'Chuẩn âm vị Pinyin'}
                      </span>
                    </div>
                    <div className="flex flex-col p-space-sm rounded-lg bg-surface-container-low/70">
                      <span className="font-label-sm text-label-sm text-secondary">
                        {latestGraded.type === 'SBT' ? 'Phần Tự luận' : 'Đánh giá chữ Hán'}
                      </span>
                      <span className="font-label-md text-label-md text-primary font-bold">
                        {latestGraded.type === 'SBT' && latestGraded.sbtGradeResult
                          ? `${Object.values(latestGraded.sbtGradeResult.essayScores).reduce((a, b) => a + b, 0)}/30 điểm`
                          : 'Căn tâm ô chữ tốt'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab('hoc_vien_ket_qua')}
                  className="w-full text-center py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md transition-colors flex items-center justify-center gap-1 font-semibold"
                >
                  <span className="material-symbols-outlined text-[16px]">visibility</span>
                  <span>Xem chi tiết lời phê & file chữa bài</span>
                </button>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col items-center justify-center text-center gap-space-sm border border-surface-container-high/60 py-10">
                <span className="material-symbols-outlined text-[36px] text-secondary/60">
                  rate_review
                </span>
                <p className="font-headline-sm text-headline-sm text-primary font-bold">
                  Chưa có nhận xét chấm bài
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
