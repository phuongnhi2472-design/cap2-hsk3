import React, { useState } from 'react';
import { StudentSupportPlan as SupportPlanType } from '../../types';

interface StudentSupportPlanProps {
  plan: SupportPlanType;
  onPlanReported: () => void;
}

export const StudentSupportPlan: React.FC<StudentSupportPlanProps> = ({
  plan,
  onPlanReported,
}) => {
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(plan.status === 'PENDING_REVIEW');

  const handleSubmitPlanReport = () => {
    setIsSubmittingReport(true);
    setTimeout(() => {
      setIsSubmittingReport(false);
      setReportSubmitted(true);
      onPlanReported();
    }, 700);
  };

  if (!plan || !plan.id || !plan.title || plan.code === 'HT-HV0001-K01') {
    return (
      <div className="flex flex-col w-full pb-space-xl">
        <div className="bg-surface-container-lowest rounded-2xl p-space-xl shadow-sm border border-surface-container-high/60 flex flex-col items-center justify-center text-center gap-space-md py-16">
          <div className="w-16 h-16 rounded-2xl bg-surface-container-low text-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-[36px]">record_voice_over</span>
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h2 className="font-headline-md text-headline-md text-primary font-bold">
              Chưa có kế hoạch hỗ trợ 1-1
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Bạn hiện chưa có lộ trình kèm cặp 1-1 nào. Khi giảng viên phát hiện điểm cần cải thiện qua bài tập hoặc buổi học và tạo kế hoạch hỗ trợ, nội dung chi tiết sẽ hiển thị tại đây.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {/* Top Banner */}
      <div className="relative w-full overflow-hidden rounded-2xl bg-surface-container-low p-space-lg mb-space-lg shadow-sm border border-surface-container-high/60">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-secondary-container/20 blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-space-md">
          <div className="flex flex-col">
            <div className="flex items-center gap-space-xs mb-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-high text-on-surface font-label-sm text-label-sm font-semibold tracking-wide uppercase border border-surface-container-highest">
                Cổng Kèm Cặp 1:1
              </span>
              <span className="text-secondary font-label-sm text-label-sm">• Mã hồ sơ: {plan.code}</span>
            </div>
            <div className="flex items-baseline gap-space-sm">
              <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
                Kế hoạch hỗ trợ cá nhân hóa
              </h1>
              <span className="font-hanzi-body text-headline-sm text-secondary-fixed-dim select-none hidden lg:inline font-semibold">
                专项辅导方案
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              Lộ trình bổ trợ phát âm chuyên biệt được thiết lập bởi Giáo viên phụ trách nhằm khắc phục triệt để lỗi ngữ âm và phản xạ nói HSK3.
            </p>
          </div>

          <div className="flex items-center gap-space-md bg-surface-container-lowest p-space-sm rounded-xl shadow-sm self-start md:self-auto border border-surface-container-high/60">
            <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary font-headline-md text-headline-md">
              <span className="material-symbols-outlined text-[26px] text-tertiary-container">
                record_voice_over
              </span>
            </div>
            <div className="flex flex-col pr-space-sm">
              <span className="font-label-sm text-label-sm text-secondary font-medium">
                Giảng viên hướng dẫn trực tiếp
              </span>
              <span className="font-label-md text-label-md text-primary font-bold">
                {plan.teacherName}
              </span>
              <span className="font-pinyin-caption text-pinyin-caption text-on-secondary-container">
                HSK3 K01 Cấp tốc
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: 8 cols Left / 4 cols Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg mb-space-xl items-start">
        {/* Left Column: Active Plan Tasks & Submission */}
        <div className="lg:col-span-8 flex flex-col gap-space-md">
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm relative overflow-hidden border border-surface-container-high/60">
            {/* Status bar */}
            <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-sm mb-space-md border-b border-surface-container-high/60">
              <div className="flex items-center gap-space-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-on-tertiary-container animate-pulse"></span>
                <span className="font-label-md text-label-md text-on-tertiary-container uppercase tracking-wider font-bold">
                  {reportSubmitted ? 'Chờ giáo viên đánh giá lại' : 'Kế hoạch đang thực hiện'}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-surface-container text-primary font-label-sm text-label-sm font-semibold">
                  Đã phê duyệt
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-secondary font-label-md text-label-md">
                <span className="material-symbols-outlined text-[18px]">calendar_clock</span>
                <span>
                  Hạn đánh giá lại: <strong className="text-primary font-bold">{plan.reviewDeadline}</strong>
                </span>
              </div>
            </div>

            {/* Plan Objective */}
            <div className="mb-space-md">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-hanzi-body text-hanzi-body text-primary font-bold">
                  {plan.hanziTitle}
                </span>
                <span className="text-secondary font-label-sm text-label-sm font-medium">| Mục tiêu kỹ năng</span>
              </div>
              <h2 className="font-headline-md text-headline-md text-primary tracking-tight font-bold">
                {plan.title}
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
                {plan.description}
              </p>
            </div>

            {/* Progress bar */}
            <div className="bg-surface-container-low p-space-md rounded-xl mb-space-lg border border-surface-container-high/50">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-label-md text-label-md text-primary font-semibold">
                    Tiến độ nhiệm vụ bổ trợ
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary">
                    ({plan.submittedTasksCount} / {plan.totalTasksCount} nhiệm vụ đã gửi bài)
                  </span>
                </div>
                <span className="font-label-md text-label-md text-on-tertiary-container font-bold">
                  {reportSubmitted ? '100% Đã gửi báo cáo' : `${Math.round(plan.progressPercent)}% Hoàn tất bước nộp`}
                </span>
              </div>
              <div className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-on-tertiary-container h-full rounded-full transition-all duration-500"
                  style={{ width: reportSubmitted ? '100%' : `${plan.progressPercent}%` }}
                ></div>
              </div>
            </div>

            {/* Mandatory Tasks List */}
            <div className="flex flex-col gap-space-sm mb-space-lg">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-secondary uppercase tracking-wider font-semibold">
                  Danh mục nhiệm vụ bắt buộc
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">
                  Lưu ý: Học viên nộp bài & chờ cô duyệt
                </span>
              </div>

              {plan.tasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-space-md rounded-xl transition-colors duration-150 flex flex-col md:flex-row md:items-center justify-between gap-space-md border ${
                    task.isMandatory
                      ? 'bg-surface-container-high/50 border-primary/20'
                      : 'bg-surface-container-low border-surface-container-high/60'
                  }`}
                >
                  <div className="flex items-start gap-space-md">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        task.status === 'SUBMITTED'
                          ? 'bg-surface-container text-on-tertiary-container'
                          : 'bg-secondary-container/60 text-primary'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        style={{ fontVariationSettings: task.status === 'SUBMITTED' ? "'FILL' 1" : undefined }}
                      >
                        {task.status === 'SUBMITTED' ? 'check_circle' : 'videocam'}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-label-md text-label-md text-primary font-bold">
                          {task.title}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-label-sm text-label-sm font-semibold ${
                            task.isMandatory
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-container-high text-primary'
                          }`}
                        >
                          {task.subtitle}
                        </span>
                      </div>
                      <p className="font-body-md text-body-md text-on-surface-variant mt-0.5 leading-relaxed">
                        {task.description}
                      </p>

                      {task.status === 'SUBMITTED' && (
                        <div className="flex items-center gap-space-sm mt-2 font-label-sm text-label-sm text-secondary">
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px]">mic</span> File: {task.submittedFile}
                          </span>
                          <span>•</span>
                          <span>Nộp lúc: {task.submittedAt}</span>
                        </div>
                      )}

                      {task.scheduleTime && (
                        <div className="flex flex-wrap items-center gap-space-md mt-2 font-label-sm text-label-sm text-on-surface-variant">
                          <span className="flex items-center gap-1 font-semibold text-primary">
                            <span className="material-symbols-outlined text-[16px] text-primary">schedule</span>
                            {task.scheduleTime}
                          </span>
                          <span>{task.zoomDetails}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="self-end md:self-center shrink-0">
                    {task.status === 'SUBMITTED' ? (
                      <span className="inline-flex items-center gap-1 px-space-sm py-1 rounded-lg bg-surface-container text-on-tertiary-container font-label-sm text-label-sm font-semibold border border-tertiary-fixed/40">
                        <span className="material-symbols-outlined text-[16px]">cloud_done</span>
                        Đã nộp ghi âm
                      </span>
                    ) : (
                      <a
                        href="https://zoom.us"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-space-md py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md font-semibold hover:bg-primary-container transition-colors inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                        Vào phòng Zoom
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Assessment Process & Submit Action */}
            <div className="p-space-md rounded-xl bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-space-md border border-surface-container-high/60">
              <div className="flex items-center gap-space-sm">
                <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined text-[22px]">policy</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label-md text-label-md text-primary font-semibold">
                    Quy trình thẩm định kết quả
                  </span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    Khi gửi báo cáo, hồ sơ chuyển sang trạng thái <strong>"Chờ đánh giá lại"</strong> và chỉ cô Quỳnh Anh có quyền duyệt đạt chuẩn.
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmitPlanReport}
                disabled={isSubmittingReport || reportSubmitted}
                className={`px-space-lg py-2.5 rounded-lg font-label-md text-label-md font-semibold transition-all shadow-md flex items-center justify-center gap-2 shrink-0 ${
                  reportSubmitted
                    ? 'bg-surface-container-high text-secondary cursor-not-allowed border border-surface-container-highest'
                    : 'bg-on-tertiary-container hover:bg-tertiary-container text-on-primary'
                }`}
              >
                {isSubmittingReport ? (
                  <>
                    <span className="material-symbols-outlined text-[20px] animate-spin">
                      progress_activity
                    </span>
                    <span>Đang gửi thẩm định...</span>
                  </>
                ) : reportSubmitted ? (
                  <>
                    <span className="material-symbols-outlined text-[20px]">hourglass_top</span>
                    <span>Chờ giáo viên đánh giá lại</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">assignment_turned_in</span>
                    <span>Báo cáo hoàn thành & Nộp bài bổ trợ</span>
                  </>
                )}
              </button>
            </div>

            {/* Report alert box */}
            {reportSubmitted && (
              <div className="mt-space-md p-space-md rounded-xl bg-surface-container-high transition-all border border-surface-container-highest animate-fade-in">
                <div className="flex items-start gap-space-sm">
                  <span className="material-symbols-outlined text-primary text-[24px]">verified</span>
                  <div className="flex flex-col">
                    <span className="font-headline-sm text-headline-sm text-primary font-bold">
                      Đã gửi báo cáo kế hoạch thành công!
                    </span>
                    <p className="font-body-md text-body-md text-on-surface-variant mt-1 leading-relaxed">
                      Kế hoạch mã <strong>{plan.code}</strong> đã chuyển sang trạng thái{' '}
                      <span className="font-semibold text-primary">"Chờ giáo viên đánh giá lại"</span>. Cô Quỳnh Anh sẽ nghe lại 2 file âm thanh và hoàn thiện nhận xét sau buổi Zoom tối 28/10.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Instructor Profile & Stats */}
        <div className="lg:col-span-4 flex flex-col gap-space-md">
          {/* Mentor Profile */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/60">
            <div className="flex items-center justify-between mb-space-sm pb-space-xs border-b border-surface-container-high/60">
              <span className="font-label-md text-label-md text-primary font-bold uppercase tracking-wider">
                Hồ sơ hỗ trợ viên
              </span>
              <span className="material-symbols-outlined text-secondary text-[20px]">school</span>
            </div>

            <div className="flex items-center gap-space-md pb-space-sm">
              <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 bg-surface-container border border-primary/20">
                <img
                  className="w-full h-full object-cover"
                  alt="ThS. Quỳnh Anh"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBNX207k_VahCc2nzkPYyv0oI4K3IlVUUEq6OZ6d194opZYgEqkiKpDSIEobW6H0uHYovlNWVQiViqxWrW-0bc7l84IL2ljGPx1N5QbJ8axeLpC7imHVclSovoeRm6_1B60lZBz1CXfDXhG8jJsD3XvB1RL5xKrlJdcNRn46OSQ8zKUEgK5Rmuc2rK0Li8bBwCAoRyOzbA9ZQ-QSKqVZYOJLOXFAfJ_lQ9goihAnefpD3Gl0zd2IOqE"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-label-md text-label-md text-primary font-bold">ThS. Quỳnh Anh</span>
                <span className="font-pinyin-caption text-pinyin-caption text-secondary">
                  Giảng viên HSK3 Chuyên sâu
                </span>
                <span className="font-label-sm text-label-sm text-on-tertiary-container font-semibold mt-1">
                  Phản hồi trung bình: &lt; 4 giờ
                </span>
              </div>
            </div>

            <div className="p-space-sm rounded-lg bg-surface-container-low text-on-surface-variant font-body-md text-body-md italic leading-relaxed border border-surface-container-high/50">
              “{plan.teacherQuote}”
            </div>
          </div>

          {/* Supplementary Materials */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/60">
            <div className="flex items-center justify-between mb-space-sm pb-space-xs border-b border-surface-container-high/60">
              <span className="font-label-md text-label-md text-primary font-bold uppercase tracking-wider">
                Tài liệu bổ trợ đính kèm
              </span>
              <span className="material-symbols-outlined text-secondary text-[20px]">folder_special</span>
            </div>

            <div className="flex flex-col gap-2">
              {plan.attachments.map((att, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors flex items-center justify-between group border border-surface-container-high/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">
                      {att.name.endsWith('.mp3') ? 'graphic_eq' : 'description'}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-primary font-semibold group-hover:underline">
                        {att.name}
                      </span>
                      <span className="font-label-sm text-label-sm text-secondary">
                        {att.size} • {att.type}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => alert(`Bắt đầu tải tệp bổ trợ: ${att.name}`)}
                    className="p-1 rounded text-secondary hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">download</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Personal Improvement Metrics */}
          <div className="bg-surface-container-low rounded-xl p-space-md shadow-sm border border-surface-container-high/60">
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-on-tertiary-container text-[20px]">info</span>
              <span className="font-label-md text-label-md text-primary font-bold">
                Chỉ số tiến bộ cá nhân
              </span>
            </div>
            <div className="flex items-baseline justify-between py-1 border-b border-surface-container-high/40">
              <span className="font-body-md text-body-md text-on-surface-variant">Tỷ lệ phát âm chuẩn:</span>
              <span className="font-label-md text-label-md text-primary font-bold">
                {plan.stats.pronunciationAccuracy}
              </span>
            </div>
            <div className="flex items-baseline justify-between py-1 border-b border-surface-container-high/40">
              <span className="font-body-md text-body-md text-on-surface-variant">Số bài bổ trợ đã đạt:</span>
              <span className="font-label-md text-label-md text-primary font-bold">
                {plan.stats.plansPassed}
              </span>
            </div>
            <div className="flex items-baseline justify-between py-1">
              <span className="font-body-md text-body-md text-on-surface-variant">Điểm kiểm tra giữa kỳ:</span>
              <span className="font-label-md text-label-md text-primary font-bold">
                {plan.stats.midtermScore}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Completed Support Plans */}
      <div className="flex flex-col gap-space-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <span className="material-symbols-outlined text-secondary text-[24px]">history_edu</span>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-primary tracking-tight font-bold">
                Lịch sử các kế hoạch hỗ trợ trước đây
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Các chương trình kèm cặp riêng đã được nghiệm thu và đánh giá đạt chuẩn bởi giảng viên phụ trách.
              </p>
            </div>
          </div>
          <span className="px-space-sm py-1 rounded-lg bg-surface-container-high text-primary font-label-md text-label-md font-semibold border border-surface-container-highest">
            {plan.history.length} Kế hoạch đã hoàn thành
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
          {plan.history.map((hist) => (
            <div
              key={hist.id}
              className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between border border-surface-container-high/60"
            >
              <div>
                <div className="flex items-center justify-between mb-space-sm pb-space-xs border-b border-surface-container-high/50">
                  <span className="px-2 py-0.5 rounded bg-surface-container text-on-tertiary-container font-label-sm text-label-sm font-semibold flex items-center gap-1 border border-tertiary-fixed/40">
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    Đã nghiệm thu Đạt chuẩn
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-medium">
                    Hoàn thành: {hist.completedDate}
                  </span>
                </div>

                <div className="mb-space-sm">
                  <span className="font-hanzi-body text-hanzi-body text-primary font-bold">
                    {hist.hanziTitle}
                  </span>
                  <h4 className="font-headline-sm text-headline-sm text-primary mt-1 font-bold">
                    {hist.title}
                  </h4>
                </div>

                <p className="font-body-md text-body-md text-on-surface-variant mb-space-md leading-relaxed">
                  {hist.description}
                </p>

                <div className="p-space-sm rounded-lg bg-surface-container-low mb-space-md border border-surface-container-high/50">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="material-symbols-outlined text-[16px] text-primary">verified</span>
                    <span className="font-label-md text-label-md text-primary font-semibold">
                      Đánh giá của Cô Quỳnh Anh:
                    </span>
                  </div>
                  <p className="font-body-md text-body-md text-on-surface-variant italic leading-relaxed">
                    “{hist.teacherComment}”
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-space-sm font-label-sm text-label-sm text-secondary border-t border-surface-container-high/60">
                <span>Thời lượng: {hist.duration}</span>
                <span className="font-bold text-primary">Kết quả: {hist.score}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
