import React, { useState } from 'react';
import { UserAccount, StudentGoals, VocabDeck } from '../../types';
import { supabase } from '../../lib/supabase';

interface StudentProfileGoalsProps {
  currentUser: UserAccount;
  goals: StudentGoals;
  onUpdateGoals: (updated: StudentGoals) => void;
  vocabDecks?: VocabDeck[];
  masteredWordIds?: Set<string>;
  onNavigateTab?: (tabId: string) => void;
}

export const StudentProfileGoals: React.FC<StudentProfileGoalsProps> = ({
  currentUser,
  goals,
  onUpdateGoals,
  vocabDecks = [],
  masteredWordIds = new Set<string>(),
  onNavigateTab,
}) => {
  const [targetScore, setTargetScore] = useState(goals.targetScore);
  const [examDate, setExamDate] = useState(goals.examDate);
  const [dailyMinutes, setDailyMinutes] = useState(goals.dailyStudyMinutes);
  const [timeframe, setTimeframe] = useState(goals.studyTimeframe);
  const [skills, setSkills] = useState(goals.appliedSkills);

  const [showEmail, setShowEmail] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Password fields
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: StudentGoals = {
      ...goals,
      targetScore,
      examDate,
      dailyStudyMinutes: dailyMinutes,
      studyTimeframe: timeframe,
      appliedSkills: skills,
      lastUpdated: 'Vừa xong',
    };
    onUpdateGoals(updated);
    showToast(`Đã lưu thành công: Mục tiêu ≥ ${targetScore} điểm và quỹ học ${dailyMinutes} phút/ngày.`);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isChangingPassword) return;
    if (newPwd.length < 8) {
      alert('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPwd !== confirmPwd) {
      alert('Mật khẩu mới và xác nhận mật khẩu không trùng khớp!');
      return;
    }
    setIsChangingPassword(true);
    try {
      // Reauthenticate so a wrong current password cannot change the account.
      const { data: verified, error: verifyError } = await supabase.auth.signInWithPassword({
        email: currentUser.email,
        password: currentPwd,
      });
      if (verifyError || !verified.user || verified.user.id !== currentUser.supabaseId) {
        throw new Error('Mật khẩu hiện tại không đúng.');
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: newPwd });
      if (updateError) throw new Error(updateError.message);

      // The old admin-issued password must no longer be shown as current on this browser.
      try {
        const key = 'qa_admin_issued_passwords_v1';
        const passwords = JSON.parse(localStorage.getItem(key) || '{}');
        if (passwords && typeof passwords === 'object') {
          delete passwords[currentUser.id];
          localStorage.setItem(key, JSON.stringify(passwords));
        }
        const changedKey = 'qa_admin_self_changed_v1';
        const changed = JSON.parse(localStorage.getItem(changedKey) || '{}');
        localStorage.setItem(changedKey, JSON.stringify({ ...changed, [currentUser.id]: true }));
      } catch (storageError) {
        console.warn('Không thể cập nhật trạng thái mật khẩu trên trình duyệt:', storageError);
      }

      showToast('Đã đổi mật khẩu đăng nhập thành công!');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Không thể đổi mật khẩu. Vui lòng thử lại.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-space-sm bg-primary-container text-on-primary px-space-md py-space-sm rounded-xl shadow-2xl border border-tertiary-fixed/30 animate-fade-in">
          <span
            className="material-symbols-outlined text-tertiary-fixed text-[22px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            check_circle
          </span>
          <span className="font-body-md text-body-md font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header & Context Banner */}
      <div className="relative overflow-hidden bg-surface-container-lowest rounded-2xl shadow-sm mb-space-lg p-space-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-lg border border-surface-container-high/60">
        <div className="flex items-center gap-space-md">
          {/* Avatar with Hanzi and Level Pill */}
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-hanzi-display text-[32px] shadow-md font-bold">
              安
            </div>
            <span className="absolute -bottom-2 -right-2 px-2 py-0.5 bg-tertiary-container text-tertiary-fixed font-label-sm text-label-sm rounded-lg shadow-sm font-bold tracking-wider">
              HSK 3
            </span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-space-xs flex-wrap">
              <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
                {currentUser.name}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-surface-container-high text-on-secondary-container font-label-sm text-label-sm font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-on-tertiary-container"></span>
                Đang học chính thức
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 mt-1 text-on-surface-variant font-body-md text-body-md">
              <span className="flex items-center gap-1 font-mono">
                <span className="material-symbols-outlined text-[16px] text-secondary">badge</span>
                Mã HV: <strong className="text-on-surface font-semibold">{currentUser.id}</strong>
              </span>
              <span className="text-outline-variant">•</span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-secondary">school</span>
                Lớp: {currentUser.className}
              </span>
              <span className="text-outline-variant">•</span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-secondary">person_pin</span>
                GV: {currentUser.assignedTeacher || 'Cô Quỳnh Anh'}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Milestone Progress Snapshot */}
        <div className="flex items-center gap-space-md bg-surface-container-low p-space-md rounded-2xl w-full md:w-auto justify-around md:justify-end border border-surface-container-high/60">
          <div className="flex flex-col items-center md:items-end text-center md:text-right">
            <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider font-semibold">
              Thời hạn kỳ thi mục tiêu
            </span>
            <span className="font-headline-sm text-headline-sm text-primary font-bold">
              {goals.examDate
                ? goals.examDate.includes('-')
                  ? `Tháng ${goals.examDate.split('-')[1]}/${goals.examDate.split('-')[0]}`
                  : goals.examDate
                : 'Chưa đặt'}
            </span>
            <span className="font-label-sm text-label-sm text-on-tertiary-container flex items-center gap-1 font-semibold">
              <span className="material-symbols-outlined text-[14px]">event_available</span> Mục tiêu: ≥ {goals.targetScore} điểm
            </span>
          </div>

          <div className="w-12 h-12 relative flex items-center justify-center">
            {/* SVG Donut for overall readiness */}
            <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-surface-variant"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
              ></path>
              <path
                className="text-on-tertiary-container"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeDasharray={`${
                  vocabDecks.reduce((sum, d) => sum + d.words.length, 0) > 0
                    ? Math.round(
                        (vocabDecks.reduce(
                          (sum, d) =>
                            sum + d.words.filter((w) => masteredWordIds.has(w.id)).length,
                          0
                        ) /
                          vocabDecks.reduce((sum, d) => sum + d.words.length, 0)) *
                          100
                      )
                    : 0
                }, 100`}
                strokeLinecap="round"
                strokeWidth="3.5"
              ></path>
            </svg>
            <span className="absolute font-label-md text-label-md font-bold text-primary">
              {vocabDecks.reduce((sum, d) => sum + d.words.length, 0) > 0
                ? `${Math.round(
                    (vocabDecks.reduce(
                      (sum, d) => sum + d.words.filter((w) => masteredWordIds.has(w.id)).length,
                      0
                    ) /
                      vocabDecks.reduce((sum, d) => sum + d.words.length, 0)) *
                      100
                  )}%`
                : '0%'}
            </span>
          </div>
        </div>
      </div>

      {/* Bento Grid Main Content: 12 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column: Profile & Academic Mastery (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col gap-space-lg">
          {/* Card 1: Thông tin định danh */}
          <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col border border-surface-container-high/60">
            <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-surface-container-high/60">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[20px]">account_box</span>
                <h2 className="font-headline-sm text-headline-sm text-primary font-bold">Thông tin định danh</h2>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-surface-container-low text-secondary font-label-sm text-label-sm font-semibold">
                Chính thức
              </span>
            </div>

            <div className="flex flex-col gap-space-sm text-body-md font-body-md">
              <div className="flex justify-between items-center py-2 bg-surface-container-low px-space-md rounded-lg">
                <span className="text-on-surface-variant font-medium">Mã học viên</span>
                <span className="font-semibold text-primary font-mono tracking-wider">{currentUser.id}</span>
              </div>
              <div className="flex justify-between items-center py-2 px-space-md">
                <span className="text-on-surface-variant font-medium">Họ và tên</span>
                <span className="font-semibold text-primary">{currentUser.name}</span>
              </div>
              <div className="flex justify-between items-center py-2 bg-surface-container-low px-space-md rounded-lg">
                <span className="text-on-surface-variant font-medium">Email học tập</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-on-surface font-medium">
                    {showEmail
                      ? (currentUser.email || 'hocvien@quynhanhchinese.edu.vn')
                      : (currentUser.email ? currentUser.email.replace(/(.{2})(.*)(@.*)/, '$1••••$3') : 'h••••n@quynhanhchinese.edu.vn')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowEmail(!showEmail)}
                    className="text-secondary hover:text-primary transition-colors flex items-center"
                    title={showEmail ? 'Ẩn email' : 'Hiện email'}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showEmail ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 px-space-md">
                <span className="text-on-surface-variant font-medium">Lớp học hiện tại</span>
                <span className="font-semibold text-primary text-right">{currentUser.className || 'HSK3 Cấp tốc K01'}</span>
              </div>
              <div className="flex justify-between items-center py-2 bg-surface-container-low px-space-md rounded-lg">
                <span className="text-on-surface-variant font-medium">Giáo viên phụ trách</span>
                <span className="font-semibold text-primary">{currentUser.assignedTeacher || 'Cô Quỳnh Anh (HSK Master)'}</span>
              </div>
              <div className="flex justify-between items-center py-2 px-space-md">
                <span className="text-on-surface-variant font-medium">Ngày kích hoạt lộ trình</span>
                <span className="text-on-surface font-label-md text-label-md font-semibold">01/11/2026</span>
              </div>
            </div>

            {/* Callout Banner */}
            <div className="mt-space-md p-space-md rounded-xl bg-surface-container-high/60 flex items-start gap-space-sm border border-surface-container-high">
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">
                verified
              </span>
              <p className="font-label-sm text-label-sm text-on-secondary-container leading-relaxed">
                Học viên được cam kết chuẩn đầu ra HSK3 khi hoàn thành đủ tối thiểu 85% các buổi học và duy trì quỹ tự học hàng ngày.
              </p>
            </div>
          </section>

          {/* Card 2: Tóm tắt tiến trình học thuật HSK3 */}
          <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col border border-surface-container-high/60">
            <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-surface-container-high/60">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-on-tertiary-container text-[20px]">
                  analytics
                </span>
                <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Tích lũy học thuật HSK3
                </h2>
              </div>
              <span className="font-label-sm text-label-sm text-secondary font-medium">Đồng bộ hôm nay</span>
            </div>

            {/* Metric 1: Từ vựng đã thuộc (Dynamic from Flashcard progress) */}
            {(() => {
              const publishedDecks = vocabDecks.filter((d) => d.isPublished);
              const totalPublishedWords = publishedDecks.reduce((sum, d) => sum + d.words.length, 0);
              const masteredWordsCount = publishedDecks.reduce(
                (sum, d) => sum + d.words.filter((w) => masteredWordIds.has(w.id)).length,
                0
              );
              const remainingWordsCount = totalPublishedWords - masteredWordsCount;
              const vocabPercent =
                totalPublishedWords > 0
                  ? Math.round((masteredWordsCount / totalPublishedWords) * 100)
                  : 0;

              return (
                <div className="mb-space-md p-space-md rounded-xl bg-surface-container-low flex flex-col gap-2 border border-surface-container-high/50">
                  <div className="flex justify-between items-baseline flex-wrap gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-primary text-[18px]">
                        style
                      </span>
                      <span className="font-label-md text-label-md text-primary font-bold">
                        Từ vựng đã thuộc
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-headline-md text-headline-md text-primary font-bold">
                        {masteredWordsCount}
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        / {totalPublishedWords} từ được giao
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-surface-variant h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-700 ease-out"
                      style={{ width: `${vocabPercent}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between text-secondary font-label-sm text-label-sm mt-0.5 flex-wrap gap-1">
                    <span>
                      Tiến độ tổng: <strong className="text-primary">{vocabPercent}%</strong>
                    </span>
                    <span className="text-on-tertiary-container font-semibold">
                      Còn {remainingWordsCount} từ cần luyện
                    </span>
                  </div>

                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('hoc_vien_tu_vung')}
                      className="mt-1 w-full py-2 px-space-md rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm font-bold flex items-center justify-center gap-1.5 transition-colors border border-surface-container-high/60"
                    >
                      <span className="material-symbols-outlined text-[16px]">touch_app</span>
                      <span>Mở bộ Flashcard Quizlet để ôn luyện</span>
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Thông báo Ngữ pháp trọng tâm được luyện qua bài tập */}
            <div className="mb-space-md p-space-md rounded-xl bg-surface-container-low/60 flex items-start gap-space-sm border border-surface-container-high/50">
              <span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">
                task
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-label-sm text-label-sm text-primary font-bold">
                  Luyện tập Ngữ pháp HSK3
                </span>
                <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                  Nội dung luyện ngữ pháp trọng tâm được thực hiện thông qua hệ thống bài tập thực hành do giáo viên giao và chấm bài trực tiếp.
                </p>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('hoc_vien_bai_tap')}
                    className="self-start text-secondary hover:text-primary font-label-sm text-label-sm font-semibold flex items-center gap-1 mt-0.5"
                  >
                    <span>Xem danh sách bài tập ngữ pháp</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </button>
                )}
              </div>
            </div>

            {/* Visual breakdown chartlet: Cấu trúc kỹ năng */}
            <div className="pt-space-xs">
              <span className="font-label-sm text-label-sm text-secondary mb-space-sm block font-semibold uppercase tracking-wider">
                Độ đồng đều kỹ năng mô phỏng
              </span>
              <div className="grid grid-cols-3 gap-space-sm text-center">
                <div className="p-2.5 bg-surface-container-low rounded-xl border border-surface-container-high/50">
                  <span className="font-pinyin-caption text-pinyin-caption text-secondary block font-semibold">
                    Nghe (听力)
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-medium">Chưa đánh giá</span>
                  <div className="w-full bg-surface-variant h-1 rounded-full mt-1.5 overflow-hidden">
                    <div className="bg-primary h-full" style={{ width: '0%' }}></div>
                  </div>
                </div>
                <div className="p-2.5 bg-surface-container-low rounded-xl border border-surface-container-high/50">
                  <span className="font-pinyin-caption text-pinyin-caption text-secondary block font-semibold">
                    Đọc hiểu (阅读)
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-medium">Chưa đánh giá</span>
                  <div className="w-full bg-surface-variant h-1 rounded-full mt-1.5 overflow-hidden">
                    <div className="bg-primary h-full" style={{ width: '0%' }}></div>
                  </div>
                </div>
                <div className="p-2.5 bg-surface-container-low rounded-xl border border-surface-container-high/50">
                  <span className="font-pinyin-caption text-pinyin-caption text-secondary block font-semibold">
                    Viết (书写)
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-medium">Chưa đánh giá</span>
                  <div className="w-full bg-surface-variant h-1 rounded-full mt-1.5 overflow-hidden">
                    <div className="bg-on-tertiary-container h-full" style={{ width: '0%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Card 3: Đổi mật khẩu cá nhân */}
          <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col border border-surface-container-high/60">
            <div className="flex items-center gap-space-sm pb-space-sm mb-space-md border-b border-surface-container-high/60">
              <span className="material-symbols-outlined text-primary text-[20px]">lock_reset</span>
              <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                Đổi mật khẩu cá nhân
              </h2>
            </div>
            <form className="flex flex-col gap-space-md" onSubmit={handlePasswordSubmit}>
              <div className="flex flex-col gap-1">
                <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="current-pwd">
                  Mật khẩu hiện tại
                </label>
                <div className="relative">
                  <input
                    id="current-pwd"
                    type={showCurrentPwd ? 'text' : 'password'}
                    required
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    placeholder="Nhập mật khẩu đang dùng"
                    className="w-full h-10 px-space-md rounded-lg bg-surface-container-low text-primary text-body-md font-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                    className="absolute right-3 top-2.5 text-secondary hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showCurrentPwd ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="new-pwd">
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <input
                    id="new-pwd"
                    type={showNewPwd ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự"
                    className="w-full h-10 px-space-md rounded-lg bg-surface-container-low text-primary text-body-md font-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd(!showNewPwd)}
                    className="absolute right-3 top-2.5 text-secondary hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showNewPwd ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="confirm-pwd">
                  Xác nhận mật khẩu mới
                </label>
                <div className="relative">
                  <input
                    id="confirm-pwd"
                    type={showConfirmPwd ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full h-10 px-space-md rounded-lg bg-surface-container-low text-primary text-body-md font-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                    className="absolute right-3 top-2.5 text-secondary hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showConfirmPwd ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="pt-space-xs">
              <button
                  type="submit"
                disabled={isChangingPassword}
                  className="w-full h-10 bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold rounded-lg transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">key</span>
                  <span>Cập nhật mật khẩu</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: Goal Management & Mentor Notes (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-space-lg">
          {/* Primary Interactive Form Card */}
          <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col border border-surface-container-high/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-space-sm mb-space-lg gap-space-sm border-b border-surface-container-high/60">
              <div className="flex items-center gap-space-sm">
                <div className="w-9 h-9 rounded-xl bg-primary-container text-tertiary-fixed flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">flag</span>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                    Mục tiêu học tập & Quỹ thời gian
                  </h2>
                  <p className="font-label-sm text-label-sm text-secondary">
                    Học viên chủ động cam kết và điều chỉnh theo lịch cá nhân
                  </p>
                </div>
              </div>
              <span className="self-start sm:self-auto px-2.5 py-1 bg-tertiary-fixed/40 text-on-tertiary-fixed font-label-sm text-label-sm rounded-lg font-semibold flex items-center gap-1 border border-tertiary-fixed/30">
                <span className="material-symbols-outlined text-[16px]">verified</span>
                HSK 3 Chuẩn
              </span>
            </div>

            <form className="flex flex-col gap-space-lg" onSubmit={handleSaveGoals}>
              {/* Field Group 1: Mục tiêu điểm số & Kỳ hạn */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                {/* Score Target */}
                <div className="flex flex-col gap-1.5 p-space-md rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <div className="flex items-center justify-between">
                    <label className="font-label-md text-label-md text-primary font-semibold" htmlFor="score-goal">
                      Điểm mục tiêu HSK3
                    </label>
                    <span className="font-label-sm text-label-sm text-secondary">Tối đa 300</span>
                  </div>
                  <div className="flex items-center gap-space-sm">
                    <input
                      id="score-goal"
                      type="number"
                      min={180}
                      max={300}
                      required
                      value={targetScore}
                      onChange={(e) => setTargetScore(Number(e.target.value))}
                      className="w-24 h-11 px-3 bg-surface-container-lowest rounded-lg font-headline-sm text-headline-sm text-primary font-bold text-center border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <div className="flex flex-col">
                      <span className="font-label-sm text-label-sm text-primary font-semibold">
                        ≥ {targetScore} / 300 điểm
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Mức điểm giỏi (Chuẩn học bổng)
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 text-on-tertiary-container font-label-sm text-label-sm font-semibold">
                    <span className="material-symbols-outlined text-[16px]">military_tech</span>
                    <span>Vượt mốc đỗ chuẩn (180 điểm)</span>
                  </div>
                </div>

                {/* Target Exam Date */}
                <div className="flex flex-col gap-1.5 p-space-md rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <label className="font-label-md text-label-md text-primary font-semibold" htmlFor="exam-date">
                    Thời gian thi dự kiến
                  </label>
                  <div className="relative">
                    <select
                      id="exam-date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="w-full h-11 px-space-md bg-surface-container-lowest rounded-lg font-body-md text-body-md text-primary font-medium border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 appearance-none"
                    >
                      <option value="2024-12">Tháng 12 / 2024 (Khuyến nghị lớp K01)</option>
                      <option value="2025-01">Tháng 01 / 2025 (Kỳ tiếp theo)</option>
                      <option value="2025-03">Tháng 03 / 2025 (Kỳ mùa xuân)</option>
                    </select>
                    <span className="material-symbols-outlined absolute right-3 top-3 pointer-events-none text-secondary text-[20px]">
                      expand_more
                    </span>
                  </div>
                  <span className="font-label-sm text-label-sm text-secondary pt-1">
                    Đợt thi chính thức của Viện Khổng Tử
                  </span>
                </div>
              </div>

              {/* Field Group 2: Mục tiêu năng lực ứng dụng thực tế */}
              <div className="flex flex-col gap-2">
                <label className="font-label-md text-label-md text-primary font-semibold">
                  Mục tiêu năng lực ứng dụng thực tế
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm">
                  <label className="p-space-md rounded-xl bg-surface-container-low flex items-start gap-space-sm cursor-pointer hover:bg-surface-container transition-colors border border-surface-container-high/60">
                    <input
                      type="checkbox"
                      checked={skills.travelConversation}
                      onChange={(e) => setSkills({ ...skills, travelConversation: e.target.checked })}
                      className="mt-1 w-4 h-4 rounded text-primary accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-primary font-semibold">
                        Phản xạ giao tiếp du lịch
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Tự tin gọi món, hỏi đường, trả giá, đặt phòng khách sạn và check-in sân bay
                      </span>
                    </div>
                  </label>

                  <label className="p-space-md rounded-xl bg-surface-container-low flex items-start gap-space-sm cursor-pointer hover:bg-surface-container transition-colors border border-surface-container-high/60">
                    <input
                      type="checkbox"
                      checked={skills.dailyWork}
                      onChange={(e) => setSkills({ ...skills, dailyWork: e.target.checked })}
                      className="mt-1 w-4 h-4 rounded text-primary accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-primary font-semibold">
                        Giao tiếp công việc thường nhật
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Trao đổi công việc cơ bản qua tin nhắn WeChat, viết email ngắn gọn, sắp xếp lịch hẹn
                      </span>
                    </div>
                  </label>

                  <label className="p-space-md rounded-xl bg-surface-container-low flex items-start gap-space-sm cursor-pointer hover:bg-surface-container transition-colors border border-surface-container-high/60">
                    <input
                      type="checkbox"
                      checked={skills.fastPinyin}
                      onChange={(e) => setSkills({ ...skills, fastPinyin: e.target.checked })}
                      className="mt-1 w-4 h-4 rounded text-primary accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-primary font-semibold">
                        Gõ pinyin tốc độ chuẩn
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Nhận diện mặt chữ Hán không nhầm lẫn khi gõ trên bàn phím điện thoại và máy tính
                      </span>
                    </div>
                  </label>

                  <label className="p-space-md rounded-xl bg-surface-container-low flex items-start gap-space-sm cursor-pointer hover:bg-surface-container transition-colors border border-surface-container-high/60">
                    <input
                      type="checkbox"
                      checked={skills.watchVideos}
                      onChange={(e) => setSkills({ ...skills, watchVideos: e.target.checked })}
                      className="mt-1 w-4 h-4 rounded text-primary accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-primary font-semibold">
                        Xem video ngắn tiếng Trung
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        Hiểu 60-70% các đoạn hội thoại thực tế trên Douyin/Bilibili có phụ đề giản thể
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Field Group 3: Quỹ thời gian tự học & Lịch cam kết */}
              <div className="flex flex-col gap-space-sm p-space-md rounded-xl bg-surface-container-low border border-surface-container-high/60">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[20px]">timelapse</span>
                    <span className="font-label-md text-label-md text-primary font-semibold">
                      Cam kết quỹ thời gian tự học cá nhân
                    </span>
                  </div>
                  <span className="font-label-md text-label-md text-on-tertiary-container font-bold bg-surface-container-lowest px-2.5 py-0.5 rounded-lg border border-surface-container-high">
                    {dailyMinutes} phút / ngày
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md pt-space-xs">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-secondary font-medium" htmlFor="study-min">
                      Thời lượng mỗi ngày
                    </label>
                    <div className="relative">
                      <select
                        id="study-min"
                        value={dailyMinutes}
                        onChange={(e) => setDailyMinutes(Number(e.target.value))}
                        className="w-full h-10 px-space-md bg-surface-container-lowest rounded-lg font-body-md text-body-md text-primary border border-surface-container-high outline-none appearance-none"
                      >
                        <option value={60}>60 phút / ngày</option>
                        <option value={90}>90 phút / ngày (Khuyến nghị chuẩn HSK3)</option>
                        <option value={120}>120 phút / ngày (Tăng tốc tối đa)</option>
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-secondary text-[18px]">
                        expand_more
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm text-secondary font-medium" htmlFor="study-time">
                      Khung giờ vàng tự học
                    </label>
                    <div className="relative">
                      <select
                        id="study-time"
                        value={timeframe}
                        onChange={(e) => setTimeframe(e.target.value)}
                        className="w-full h-10 px-space-md bg-surface-container-lowest rounded-lg font-body-md text-body-md text-primary border border-surface-container-high outline-none appearance-none"
                      >
                        <option value="morning">05:30 - 07:00 (Sáng sớm)</option>
                        <option value="evening">19:00 - 20:30 (Thứ 2 đến Thứ 7)</option>
                        <option value="night">21:00 - 22:30 (Đêm khuya)</option>
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-secondary text-[18px]">
                        expand_more
                      </span>
                    </div>
                  </div>
                </div>

                {/* Weekly Days Selector */}
                <div className="pt-space-xs flex flex-col gap-1.5">
                  <span className="font-label-sm text-label-sm text-secondary font-semibold">
                    Các ngày áp dụng trong tuần:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {['T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((d) => (
                      <span
                        key={d}
                        className="px-2.5 py-1 bg-primary text-on-primary rounded-lg font-label-sm text-label-sm font-semibold cursor-default"
                      >
                        {d}
                      </span>
                    ))}
                    <span className="px-2.5 py-1 bg-surface-container-high text-secondary rounded-lg font-label-sm text-label-sm font-medium">
                      CN (Nghỉ ngơi/Ôn tập nhẹ)
                    </span>
                  </div>
                </div>

                <div className="mt-space-xs flex items-center gap-1.5 text-secondary font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
                    notifications_active
                  </span>
                  <span>Hệ thống sẽ gửi nhắc nhở học qua thông báo trình duyệt vào lúc 18:45 hàng ngày.</span>
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="pt-space-xs flex flex-col sm:flex-row items-center justify-between gap-space-md">
                <span className="font-label-sm text-label-sm text-secondary">
                  Lần cập nhật gần nhất: {goals.lastUpdated} bởi Học viên.
                </span>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-space-lg h-11 bg-primary text-on-primary hover:bg-primary-container rounded-lg font-label-md text-label-md font-semibold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  <span>Lưu thay đổi mục tiêu</span>
                </button>
              </div>
            </form>
          </section>

          {/* Teacher Recommendation Note */}
          <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md border border-surface-container-high/60">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-secondary text-[20px]">lightbulb</span>
              <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                Lời khuyên điều chỉnh từ Cô Quỳnh Anh
              </h3>
            </div>
            <div className="p-space-md rounded-xl bg-surface-container-high/40 flex flex-col gap-space-xs border border-surface-container-high/60">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-primary font-semibold">
                  Chiến thuật cán mốc 270+
                </span>
                <span className="font-label-sm text-label-sm text-secondary">Tuần học thứ 8</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                "Minh An có nền tảng phản xạ nghe rất tốt (đạt 92/100). Trong 90 phút tự học mỗi tối từ 19:00 - 20:30,
                em nên phân bổ cụ thể: <strong>30 phút đầu</strong> viết chữ Hán và ôn từ vựng trên flashcard;{' '}
                <strong>40 phút giữa</strong> giải 1 bài đọc hiểu HSK3; và <strong>20 phút cuối</strong> luyện đặt
                câu với các hư từ hay nhầm lẫn như <em>把 (bǎ)</em>, <em>被 (bèi)</em>. Tiến độ hiện tại đang rất đúng
                hướng thi vào tháng 12!"
              </p>
            </div>

            {/* Visual Study Distribution Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md pt-space-xs">
              <div className="p-space-md bg-surface-container-low rounded-xl flex items-center gap-space-sm border border-surface-container-high/60">
                <div className="w-10 h-10 rounded-lg bg-surface-container-highest text-primary flex items-center justify-center font-bold">
                  <span className="material-symbols-outlined text-[20px]">edit_note</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-secondary">30 phút</span>
                  <span className="font-label-md text-label-md text-primary font-semibold">Viết & Từ vựng</span>
                </div>
              </div>
              <div className="p-space-md bg-surface-container-low rounded-xl flex items-center gap-space-sm border border-surface-container-high/60">
                <div className="w-10 h-10 rounded-lg bg-surface-container-highest text-primary flex items-center justify-center font-bold">
                  <span className="material-symbols-outlined text-[20px]">auto_stories</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-secondary">40 phút</span>
                  <span className="font-label-md text-label-md text-primary font-semibold">Đọc hiểu & Đề</span>
                </div>
              </div>
              <div className="p-space-md bg-surface-container-low rounded-xl flex items-center gap-space-sm border border-surface-container-high/60">
                <div className="w-10 h-10 rounded-lg bg-surface-container-highest text-primary flex items-center justify-center font-bold">
                  <span className="material-symbols-outlined text-[20px]">record_voice_over</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-secondary">20 phút</span>
                  <span className="font-label-md text-label-md text-primary font-semibold">Ngữ pháp & Nói</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
