import React, { useEffect, useState } from 'react';
import {
  HomeworkAssignment,
  UserAccount,
  LessonSession,
  VocabDeck,
} from '../../types';
import { supabase } from '../../lib/supabase';

interface StudentResultsFeedbackProps {
  assignments?: HomeworkAssignment[];
  currentUser?: UserAccount;
  attendanceRecords?: Record<string, Record<string | number, boolean | string>>;
  sessions?: LessonSession[];
  masteredWordIds?: Set<string>;
  vocabDecks?: VocabDeck[];
}

export const StudentResultsFeedback: React.FC<StudentResultsFeedbackProps> = ({
  assignments = [],
  currentUser,
  attendanceRecords = {},
  sessions = [],
  masteredWordIds = new Set<string>(),
  vocabDecks = [],
}) => {
  const studentId = currentUser?.id || 'HV0001';

  type Submission = { assignment_id: string; status: string; total_score: number | null; feedback: string | null; submitted_at: string | null };
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [resultsError, setResultsError] = useState('');
  useEffect(() => {
    let active = true;
    setSubmissions([]);
    setResultsError('');
    if (!currentUser?.supabaseId) {
      setResultsLoading(false);
      setResultsError('Tài khoản học viên chưa liên kết dữ liệu bài nộp.');
      return;
    }
    setResultsLoading(true);
    void supabase.from('submissions')
      .select('assignment_id,status,total_score,feedback,submitted_at')
      .eq('student_id', currentUser.supabaseId)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setResultsError('Không tải được kết quả bài tập: ' + error.message);
        else setSubmissions((data || []) as Submission[]);
        setResultsLoading(false);
      });
    return () => { active = false; };
  }, [currentUser?.supabaseId]);

  const assignmentById = new Map(assignments.map((item) => [item.id, item]));
  const sbtScores = submissions.filter((row) => row.status === 'GRADED' && row.total_score !== null &&
    assignmentById.get(row.assignment_id)?.type === 'SBT').map((row) => Number(row.total_score));
  const gradedSbtCount = sbtScores.length;
  const sbtAverageScore = gradedSbtCount
    ? Math.round(sbtScores.reduce((sum, score) => sum + score, 0) / gradedSbtCount * 10) / 10
    : null;
  const videoSubmissions = submissions.filter((row) => assignmentById.get(row.assignment_id)?.type === 'HOI_THOAI');
  const sgkSubmissions = submissions.filter((row) => assignmentById.get(row.assignment_id)?.type === 'SGK');
  const gradedVideos = videoSubmissions.filter((row) => row.status === 'GRADED');
  const gradedSgk = sgkSubmissions.filter((row) => row.status === 'GRADED');

  const publishedDecks = vocabDecks.filter((deck) => deck.isPublished);
  const publishedWords = publishedDecks.flatMap((deck) => deck.words);
  const totalVocabWords = new Set(publishedWords.map((word) => word.id)).size;
  const learnedVocabWords = new Set(publishedWords.filter((word) => masteredWordIds.has(word.id)).map((word) => word.id)).size;
  const learnedVocabRate = totalVocabWords ? Math.round(learnedVocabWords / totalVocabWords * 100) : null;

  // 4. Dynamic Attendance Rate from attendanceRecords
  const studentAttRecord = attendanceRecords[studentId] || {};
  let totalAttSessions = 0;
  let presentSessions = 0;

  sessions.forEach((session, idx) => {
    if (session.type === 'CANCELLED' || session.type === 'RESCHEDULED' || !session.isConducted) return;
    const sessionKey = session.id;
    const sessionNum = idx + 1;
    const attStatus = studentAttRecord[sessionKey] ?? studentAttRecord[sessionNum];

    if (attStatus !== undefined) {
      totalAttSessions++;
      if (attStatus === true || attStatus === 'PRESENT' || attStatus === 'LATE') {
        presentSessions++;
      }
    } else if (session.isConducted) {
      totalAttSessions++;
    }
  });

  const attendancePercent =
    totalAttSessions > 0 ? Math.round((presentSessions / totalAttSessions) * 100) : 0;

  // Tỷ lệ đã nộp tính từ bài được giao và bài nộp thật của học viên.
  const assignedIds = new Set(assignments.map((assignment) => assignment.id));
  const submittedIds = new Set(submissions.filter((row) => assignedIds.has(row.assignment_id)).map((row) => row.assignment_id));
  const totalAssignedTasks = assignedIds.size;
  const submittedTasks = submittedIds.size;
  const submissionRate = totalAssignedTasks && !resultsLoading && !resultsError
    ? Math.round(submittedTasks / totalAssignedTasks * 100) : null;

  // Academic Ranking
  const hasAcademicData = gradedSbtCount > 0;
  let academicRank = 'Chờ đánh giá';
  if (hasAcademicData) {
    if (sbtAverageScore && sbtAverageScore >= 270) academicRank = 'Xuất sắc (A+)';
    else if (sbtAverageScore && sbtAverageScore >= 240) academicRank = 'Giỏi (A)';
    else if (sbtAverageScore && sbtAverageScore >= 200) academicRank = 'Khá (B)';
    else academicRank = 'Cần cải thiện';
  }

  const gradedSubmissions = submissions.filter((row) => row.status === 'GRADED')
    .map((submission) => ({ submission, assignment: assignmentById.get(submission.assignment_id) }))
    .filter((entry): entry is { submission: Submission; assignment: HomeworkAssignment } => !!entry.assignment);

  const [showCounselingModal, setShowCounselingModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('slot-1');
  const [counselingBooked, setCounselingBooked] = useState(false);

  const handleBookCounseling = (e: React.FormEvent) => {
    e.preventDefault();
    setCounselingBooked(true);
    setTimeout(() => {
      setShowCounselingModal(false);
      setCounselingBooked(false);
      alert(
        'Đã đăng ký thành công khung giờ tư vấn 1-1 cùng Cô Quỳnh Anh (Zoom link đã gửi về hồ sơ cá nhân)!'
      );
    }, 600);
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-12">
      {/* 1-1 Counseling Booking Modal */}
      {showCounselingModal && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-2xl border border-surface-container-high flex flex-col gap-space-md">
            <div className="flex items-center justify-between pb-space-xs border-b border-surface-container-high">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">calendar_add_on</span>
                <span className="font-headline-sm text-headline-sm text-primary font-bold">
                  Đăng ký lịch giải đáp 1-1
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCounselingModal(false)}
                className="p-1 rounded-lg text-secondary hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleBookCounseling} className="flex flex-col gap-space-md">
              <p className="font-body-md text-body-md text-on-surface-variant">
                Buổi tư vấn 15 phút trực tiếp qua Zoom với Cô Quỳnh Anh để giải thích chi tiết điểm thi mô phỏng và lỗi chữ Hán.
              </p>

              <div className="flex flex-col gap-2">
                <label className="font-label-md text-label-md text-primary font-semibold">
                  Chọn khung giờ trống:
                </label>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-space-xs p-space-sm rounded-lg bg-surface-container-low border border-surface-container-high cursor-pointer">
                    <input
                      type="radio"
                      name="slot"
                      value="slot-1"
                      checked={selectedSlot === 'slot-1'}
                      onChange={() => setSelectedSlot('slot-1')}
                      className="accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-primary font-semibold">
                        20:00 - 20:15 (Thứ Sáu)
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Giải đáp phần Viết HSK3
                      </span>
                    </div>
                  </label>
                  <label className="flex items-center gap-space-xs p-space-sm rounded-lg bg-surface-container-low border border-surface-container-high cursor-pointer">
                    <input
                      type="radio"
                      name="slot"
                      value="slot-2"
                      checked={selectedSlot === 'slot-2'}
                      onChange={() => setSelectedSlot('slot-2')}
                      className="accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-primary font-semibold">
                        21:15 - 21:30 (Thứ Bảy)
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Chiến lược đọc lướt bài văn dài
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-space-sm pt-space-xs">
                <button
                  type="button"
                  onClick={() => setShowCounselingModal(false)}
                  className="px-space-md py-2 rounded-lg bg-surface-container-high text-primary font-label-md text-label-md font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={counselingBooked}
                  className="px-space-lg py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm"
                >
                  {counselingBooked ? 'Đang xác nhận...' : 'Xác nhận đăng ký'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Top Academic Summary Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-container via-primary to-secondary p-space-lg shadow-md text-on-primary border border-surface-container-high/20">
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none select-none">
          <span className="font-hanzi-display text-[160px] text-on-primary font-bold">成绩</span>
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-1 max-w-2xl">
            <div className="flex items-center gap-space-xs flex-wrap">
              <span className="px-2 py-0.5 rounded text-label-sm font-label-sm bg-tertiary-fixed text-on-tertiary-fixed tracking-wide uppercase font-semibold border border-tertiary-fixed-dim">
                Báo cáo học tập chính thức
              </span>
              <span className="text-on-primary-container text-body-md">•</span>
              <span className="font-label-md text-label-md text-secondary-fixed">
                Học viên: {currentUser?.name || 'Nguyễn Minh An'} ({studentId})
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-primary tracking-tight font-bold">
              Kết quả học tập & Nhận xét chuyên môn
            </h1>
            <p className="font-body-md text-body-md text-surface-variant font-light">
              Lớp <span className="font-semibold text-tertiary-fixed">{currentUser?.className || 'HSK3 Cấp tốc K01'}</span> — Tổng hợp điểm số bài tập, nhận xét phát âm và tiến độ học tập thực tế.
            </p>
          </div>

          <div className="flex items-center gap-space-sm self-start md:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 px-space-md py-2 rounded-lg bg-surface-container-lowest/15 hover:bg-surface-container-lowest/25 text-on-primary font-label-md text-label-md backdrop-blur-sm transition-all shadow-sm font-semibold border border-surface-container-lowest/20"
            >
              <span className="material-symbols-outlined text-[18px]">print</span>
              <span>In phiếu báo điểm</span>
            </button>
            <button
              type="button"
              onClick={() => alert('Đã gửi thông báo kết quả học tập tới email phụ huynh/học viên!')}
              className="flex items-center gap-2 px-space-md py-2 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed hover:bg-tertiary-fixed-dim font-label-md text-label-md transition-all shadow-sm font-semibold"
            >
              <span className="material-symbols-outlined text-[18px]">forward_to_inbox</span>
              <span>Gửi về Phụ huynh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Metric Cards (Bento 3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        {/* Metric 1: SBT Average (300 Scale Only) */}
        <div className="relative overflow-hidden rounded-xl bg-surface-container-lowest p-space-md shadow-sm flex flex-col justify-between border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
                Trung bình bài tập SBT (Thang 300)
              </span>
              <span className="font-headline-lg text-headline-lg text-primary mt-1 font-bold">
                {sbtAverageScore !== null ? (
                  <>
                    {sbtAverageScore}
                    <span className="font-body-md text-body-md text-outline font-normal"> / 300</span>
                  </>
                ) : (
                  <span className="text-secondary text-headline-md font-medium">Chưa có điểm</span>
                )}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">quiz</span>
            </div>
          </div>
          <div className="mt-4 pt-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-secondary font-label-md text-label-md font-semibold">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              <span>
                {gradedSbtCount > 0
                  ? `Tính từ ${gradedSbtCount} bài SBT đã chấm`
                  : 'Chưa có bài SBT nào có điểm'}
              </span>
            </div>
            <span className="px-2 py-0.5 rounded font-label-sm text-label-sm bg-secondary-container text-on-secondary-container font-semibold">
              Chuẩn HSK3
            </span>
          </div>
        </div>

        {/* Kết quả bài hội thoại/video theo dữ liệu chấm thực tế */}
        <div className="relative rounded-xl bg-surface-container-lowest p-space-md shadow-sm flex flex-col justify-between border border-surface-container-high/60">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">Bài hội thoại / video</span>
              <div className="font-headline-lg text-headline-lg text-primary mt-1 font-bold">
                {resultsLoading ? 'Đang tải...' : resultsError ? 'Chưa tải được' : `${gradedVideos.length}/${videoSubmissions.length} đã chấm`}
              </div>
            </div>
            <div className="w-10 h-10 shrink-0 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">record_voice_over</span>
            </div>
          </div>
          <p className="mt-4 text-sm text-secondary">
            {resultsError || (videoSubmissions.length ? `${videoSubmissions.length - gradedVideos.length} bài còn chờ chấm hoặc cần sửa` : 'Chưa có bài hội thoại/video đã nộp')}
          </p>
        </div>

        {/* Từ vựng đã học từ bộ thẻ được công bố */}
        <div className="relative rounded-xl bg-surface-container-lowest p-space-md shadow-sm flex flex-col justify-between border border-surface-container-high/60">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">Tỷ lệ từ vựng đã học</span>
              <div className="font-headline-lg text-headline-lg text-primary mt-1 font-bold">
                {learnedVocabRate === null ? 'Chưa có dữ liệu' : `${learnedVocabRate}%`}
              </div>
            </div>
            <div className="w-10 h-10 shrink-0 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">translate</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between gap-2 text-xs text-secondary mb-2">
              <span>Từ vựng đã học trong bộ thẻ</span>
              <span className="font-semibold text-primary">{learnedVocabWords}/{totalVocabWords} từ</span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
              <div className="h-full bg-tertiary-container rounded-full" style={{ width: `${learnedVocabRate ?? 0}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column: Homework Log & Teacher Observations (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col gap-space-lg">
          {/* Academic Evaluation Block: Behavior & Attendance */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-sm border-b border-surface-container-high/60">
              <div className="flex items-center gap-space-sm">
                <span className="w-2.5 h-6 bg-tertiary-container rounded-full"></span>
                <h2 className="font-headline-sm text-headline-sm text-primary tracking-tight font-bold">
                  Tình hình học tập
                </h2>
              </div>
              <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-surface-container-high text-primary font-label-md text-label-md font-bold flex items-center gap-1.5 shadow-xs border border-surface-container">
                <span
                  className="material-symbols-outlined text-[16px] text-tertiary-container"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  stars
                </span>
                <span>Xếp loại: {academicRank}</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm mt-3 pt-3 bg-surface-container-low p-space-sm rounded-xl border border-surface-container-high/50">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tỷ lệ Chuyên cần
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-headline-md text-headline-md text-primary font-bold">
                    {totalAttSessions > 0 ? `${attendancePercent}%` : 'Chưa có dữ liệu'}
                  </span>
                  {totalAttSessions > 0 && (
                    <span className="font-label-sm text-label-sm text-tertiary-container font-semibold">
                      ({presentSessions}/{totalAttSessions} buổi)
                    </span>
                  )}
                </div>
                <span className="font-body-md text-body-md text-on-surface-variant text-[12px] mt-0.5">
                  {totalAttSessions > 0
                    ? `Đã tham gia ${presentSessions}/${totalAttSessions} buổi học`
                    : 'Chưa có buổi học nào được điểm danh'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tương tác trực tiếp
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-headline-md text-headline-md text-primary font-bold">
                    {totalAttSessions > 0 ? 'Tích cực' : 'Chưa có dữ liệu'}
                  </span>
                </div>
                <span className="font-body-md text-body-md text-on-surface-variant text-[12px] mt-0.5">
                  {totalAttSessions > 0 ? 'Chủ động tham gia trả lời câu hỏi' : 'Giảng viên sẽ ghi nhận qua các buổi học'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tỷ lệ bài đã nộp
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-headline-md text-headline-md text-primary font-bold">
                    {submissionRate !== null ? `${submissionRate}%` : 'Chưa có dữ liệu'}
                  </span>
                </div>
                <span className="font-body-md text-body-md text-on-surface-variant text-[12px] mt-0.5">
                  {totalAssignedTasks > 0
                    ? `${submittedTasks}/${totalAssignedTasks} bài tập đã nộp`
                    : 'Chưa có bài tập được giao'}
                </span>
              </div>
            </div>
          </div>

          {/* Graded Assignment Ledger Cards */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-surface-container-high/60">
            <div className="p-space-md flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm bg-surface-container-lowest border-b border-surface-container-high/60">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-primary tracking-tight font-bold">
                  Chi tiết Các bài đã chấm & Lời phê Giảng viên
                </h2>
                <p className="font-body-md text-body-md text-secondary mt-0.5">
                  Phản hồi chi tiết từ Chủ nhiệm Quỳnh Anh và Trợ giảng học vụ
                </p>
              </div>
              <span className="px-2 py-1 bg-surface-container text-on-surface-variant rounded-md font-label-sm text-label-sm font-semibold">
                Bài tập đã chấm ({gradedSubmissions.length})
              </span>
            </div>

            <div className="flex flex-col p-space-md gap-space-md">
              {gradedSubmissions.length === 0 ? (
                <div className="p-space-xl rounded-xl bg-surface-container-low/40 border border-dashed border-surface-container-high text-center flex flex-col items-center justify-center gap-2 py-12">
                  <span className="material-symbols-outlined text-[36px] text-secondary/60">
                    rate_review
                  </span>
                  <p className="font-headline-sm text-headline-sm text-primary font-bold">
                    Chưa có bài tập nào được chấm
                  </p>
                  <p className="text-xs text-secondary max-w-md">
                    Các bài tập sau khi Giảng viên Quỳnh Anh hoặc Trợ giảng chấm điểm và để lại lời phê sẽ xuất hiện chi tiết tại đây.
                  </p>
                </div>
              ) : (
                gradedSubmissions.map(({ assignment, submission }) => {
                  const isSbt = assignment.type === 'SBT';
                  const hasValidScore =
                    isSbt && submission.total_score !== null;

                  return (
                    <div
                      key={assignment.id}
                      className="p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-3 border border-surface-container-high/50"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-space-sm flex-wrap">
                          <span className="px-2.5 py-1 rounded bg-primary text-on-primary font-label-md text-label-md font-bold font-mono">
                            {assignment.code}
                          </span>
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-surface-container text-primary">
                            {isSbt
                              ? 'Bài tập SBT (Thang 300)'
                              : assignment.type === 'SGK'
                              ? 'Bài tập SGK'
                              : assignment.type === 'HOI_THOAI'
                              ? 'Hội thoại ghi âm'
                              : 'Bài tập bổ sung'}
                          </span>
                          <div>
                            <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                              {assignment.title}
                            </h3>
                            <p className="font-pinyin-caption text-pinyin-caption text-secondary">
                              {assignment.hanziTitle}
                            </p>
                          </div>
                        </div>

                        {/* Score or Status display */}
                        <div className="flex items-center gap-space-md self-end sm:self-auto">
                          {isSbt ? (
                            hasValidScore ? (
                              <div className="text-right">
                                <span className="font-headline-md text-headline-md text-primary font-bold">
                                  {submission.total_score}
                                </span>
                                <span className="font-label-sm text-label-sm text-secondary font-medium">
                                  /300 điểm
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs font-semibold text-secondary px-2.5 py-1 rounded bg-surface-container-high">
                                Chưa có kết quả theo thang 300
                              </span>
                            )
                          ) : (
                            <div className="flex flex-col items-end">
                              <span
                                className={`px-2.5 py-1 rounded-full font-label-sm text-label-sm font-semibold ${
                                  submission.status === 'GRADED'
                                    ? 'bg-tertiary-fixed text-on-tertiary-fixed border border-tertiary-fixed-dim'
                                    : submission.status === 'NEEDS_REVISION'
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                    : 'bg-secondary-container text-on-secondary-container'
                                }`}
                              >
                                {submission.status === 'GRADED'
                                  ? 'Hoàn thành'
                                  : submission.status === 'NEEDS_REVISION'
                                  ? 'Cần bổ sung'
                                  : 'Đã nộp'}
                              </span>
                            </div>
                          )}
                          <span className="px-2 py-1 rounded bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm font-semibold">
                            {submission.submitted_at ? `Nộp ${new Date(submission.submitted_at).toLocaleDateString('vi-VN')}` : 'Chưa rõ ngày nộp'}
                          </span>
                        </div>
                      </div>

                      {/* Teacher quote box */}
                      {submission.feedback && (
                        <div className="relative bg-surface-container-lowest p-space-sm rounded-lg flex items-start gap-3 border border-surface-container-high/60">
                          <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center shrink-0 text-[14px] font-bold">
                            QA
                          </div>
                          <div className="flex flex-col pr-2">
                            <div className="flex items-center gap-2">
                              <span className="font-label-md text-label-md text-primary font-bold">
                                Giáo viên chấm bài
                              </span>
                              <span className="font-label-sm text-label-sm text-secondary">
                                • Nhận xét từ bài chấm
                              </span>
                            </div>
                            <p className="font-body-md text-body-md text-on-surface mt-1 leading-relaxed italic text-xs">
                              "{submission.feedback}"
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Tags & Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary font-medium">
                          {isSbt && hasValidScore ? `Tổng điểm: ${submission.total_score}/300` : 'Đã được giáo viên chấm'}
                        </span>

                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: HSK 3 Official Mock Exam Card (4 Cols) */}
        <div className="lg:col-span-4 flex flex-col gap-space-lg">
          {/* Simulation Test Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col border border-surface-container-high/60">
            <div className="bg-primary p-space-md text-on-primary">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded font-label-sm text-label-sm bg-tertiary-fixed text-on-tertiary-fixed font-bold border border-tertiary-fixed-dim">
                  HSK 3 - SIMULATION TEST
                </span>
                <span className="font-label-sm text-label-sm text-secondary-fixed font-mono">
                  Mã đề: H3-M01
                </span>
              </div>
              <h2 className="font-headline-sm text-headline-sm text-on-primary mt-2 font-bold">
                Kỳ Thi Thử Mô Phỏng HSK3
              </h2>
              <p className="font-body-md text-body-md text-secondary-fixed-dim text-[13px] mt-0.5">
                Tiêu chuẩn chuẩn hóa HSK ĐHQG Bắc Kinh
              </p>
            </div>

            <div className="p-space-md flex flex-col gap-space-md">
              {/* Day 0 Empty State for Simulation Test */}
              <div className="p-space-lg bg-surface-container-low rounded-xl border border-surface-container-high/50 flex flex-col items-center justify-center text-center gap-space-sm py-8">
                <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined text-[28px]">quiz</span>
                </div>
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Chưa có bài thi thử mô phỏng
                </h3>
                <p className="font-body-sm text-body-sm text-secondary leading-relaxed max-w-xs">
                  Học viên sẽ tham gia kỳ thi thử HSK3 mô phỏng giữa khóa và cuối khóa. Điểm thi chi tiết từng kỹ năng và bản bút phê đỏ sẽ hiển thị tại đây sau khi hoàn thành.
                </p>
                <div className="mt-2 w-full pt-3 border-t border-surface-container-high/50 flex flex-col gap-1.5 text-left text-xs text-secondary">
                  <div className="flex items-center justify-between">
                    <span>1. Nghe hiểu (听力)</span>
                    <span className="font-semibold text-primary">Chưa thi</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>2. Đọc hiểu (阅读)</span>
                    <span className="font-semibold text-primary">Chưa thi</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>3. Viết & Sắp xếp câu (书写)</span>
                    <span className="font-semibold text-primary">Chưa thi</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 1-1 Consultation Assistant Widget */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col gap-3 border border-surface-container-high/60">
            <div className="flex items-center gap-3">
              <img
                className="w-12 h-12 rounded-full object-cover shadow-sm border border-primary/20"
                alt="Chân dung cô Quỳnh Anh"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAfda7gnRV2bxN_ORnT7ydV24hDHiZWDyrZPnfne3kqrBe_ilxxzlQw2-UsGTy0Lrx9nQ1EsLRkh9AFd1QegPO5EzHePBkYgj-Xd2PEHV0nSPir8n1Z7Rj95s82d93xgliyUlNPBWE3BQjMLkzh4Nq6VwuS6wsgeBUfS6Fj_JoA-6Njc4Luq0gVEPeZYJYSkc9GaZHPZgqXXLmgBE-HbIJQlIJXZYrBK2LgccLpSiCL47MbhFwzxBej"
              />
              <div className="flex flex-col">
                <span className="font-label-md text-label-md text-primary font-bold">
                  Đặt lịch giải đáp 1-1
                </span>
                <span className="font-label-sm text-label-sm text-secondary">
                  Cần làm rõ điểm số hoặc lời phê?
                </span>
              </div>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant text-[13px] leading-relaxed">
              Học viên được quyền đăng ký 15 phút tư vấn trực tiếp cùng giáo viên bộ môn trước mỗi đợt thi giữa kỳ.
            </p>
            <button
              type="button"
              onClick={() => setShowCounselingModal(true)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-surface-container text-primary hover:bg-surface-container-high font-label-md text-label-md font-semibold transition-all border border-surface-container-high/60"
            >
              <span className="material-symbols-outlined text-[18px]">calendar_add_on</span>
              <span>Đăng ký khung giờ tư vấn</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
