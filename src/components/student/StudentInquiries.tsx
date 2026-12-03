import React, { useState } from 'react';
import { LessonSession, StudentInquiry, UserAccount } from '../../types';

interface StudentInquiriesProps {
  inquiries: StudentInquiry[];
  currentUser: UserAccount;
  sessions: LessonSession[];
  onAddInquiry: (inquiry: StudentInquiry) => void | Promise<void>;
  onEditInquiry?: (id: string, updated: Partial<StudentInquiry>) => void | Promise<void>;
  onDeleteInquiry?: (id: string) => void | Promise<void>;
  onNavigatePlan: () => void;
}

export const StudentInquiries: React.FC<StudentInquiriesProps> = ({
  inquiries,
  currentUser,
  sessions,
  onAddInquiry,
  onEditInquiry,
  onDeleteInquiry,
  onNavigatePlan,
}) => {
  const [topicContext, setTopicContext] = useState('');
  const contextOptions = sessions.filter((session) => session.type !== 'CANCELLED' && session.type !== 'RESCHEDULED')
    .map((session) => ({ id: `session-${session.id}`, label: `Buổi học ${session.date.split('-').reverse().join('/')}: ${session.chapterLesson}` }));
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');

  const [filterMode, setFilterMode] = useState<'ALL' | 'RESOLVED' | 'WAITING'>('ALL');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);

  // Audio recording simulation state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedAudioFile, setRecordedAudioFile] = useState<string | null>(null);
  const [attachedImageName, setAttachedImageName] = useState<string | null>(null);

  // Edit Inquiry Modal State
  const [editingInquiry, setEditingInquiry] = useState<StudentInquiry | null>(null);
  const [editTopicContext, setEditTopicContext] = useState('');
  const [editTicketTitle, setEditTicketTitle] = useState('');
  const [editTicketDesc, setEditTicketDesc] = useState('');

  // Delete Confirmation Modal State
  const [deletingInquiry, setDeletingInquiry] = useState<StudentInquiry | null>(null);

  // Success alert/toast message
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const insertPinyin = (char: string) => {
    setTicketDesc((prev) => prev + char);
  };

  const insertEditPinyin = (char: string) => {
    setEditTicketDesc((prev) => prev + char);
  };

  const handleToggleRecord = () => {
    if (!isRecording) {
      setIsRecording(true);
      setRecordingSeconds(0);
      const timer = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 120) {
            clearInterval(timer);
            setIsRecording(false);
            setRecordedAudioFile('cau_hoi_minhan_1024.mp3');
            return 120;
          }
          return prev + 1;
        });
      }, 1000);
      (window as unknown as { _recordTimer?: NodeJS.Timeout })._recordTimer = timer;
    } else {
      setIsRecording(false);
      const timer = (window as unknown as { _recordTimer?: NodeJS.Timeout })._recordTimer;
      if (timer) clearInterval(timer);
      setRecordedAudioFile(`cau_hoi_minhan_${recordingSeconds}s.mp3`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicContext || !ticketTitle.trim() || !ticketDesc.trim()) return;

    const newInquiry: StudentInquiry = {
      id: `inq-${Date.now()}`,
      topicContext,
      categoryBadge: 'Mới gửi',
      title: ticketTitle.trim(),
      studentQuestion: ticketDesc.trim(),
      studentAskedAt: 'Vừa xong',
      attachmentName: recordedAudioFile || attachedImageName || undefined,
      attachmentDuration: recordedAudioFile ? `00:${recordingSeconds < 10 ? '0' : ''}${recordingSeconds}` : undefined,
      status: 'WAITING_TEACHER',
    };

    try { await onAddInquiry(newInquiry); }
    catch (error) { alert(`Không gửi được phản hồi: ${error instanceof Error ? error.message : 'Lỗi lưu dữ liệu'}`); return; }
    setTicketTitle('');
    setTicketDesc('');
    setRecordedAudioFile(null);
    setAttachedImageName(null);
    setRecordingSeconds(0);
    showToast('Đã gửi phản hồi khó khăn tới Cô Quỳnh Anh! Câu hỏi đang ở hàng chờ xử lý.');
  };

  // Open Edit Modal
  const handleStartEdit = (inquiry: StudentInquiry) => {
    if (inquiry.teacherResponse || inquiry.status === 'RESOLVED') {
      alert('Phản hồi này đã có câu trả lời của giáo viên, không thể chỉnh sửa.');
      return;
    }
    setEditingInquiry(inquiry);
    setEditTopicContext(inquiry.topicContext || 'Chung về kiến thức HSK3');
    setEditTicketTitle(inquiry.title);
    setEditTicketDesc(inquiry.studentQuestion);
  };

  // Save Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInquiry) return;
    if (!editTicketTitle.trim() || !editTicketDesc.trim()) {
      alert('Vui lòng nhập đầy đủ tiêu đề và nội dung thắc mắc.');
      return;
    }

    if (onEditInquiry) {
      try { await onEditInquiry(editingInquiry.id, {
        topicContext: editTopicContext.trim(),
        title: editTicketTitle.trim(),
        studentQuestion: editTicketDesc.trim(),
        studentAskedAt: `${editingInquiry.studentAskedAt} (Đã sửa)`,
      }); } catch (error) { alert(`Không sửa được phản hồi: ${error instanceof Error ? error.message : 'Lỗi lưu dữ liệu'}`); return; }
    }

    setEditingInquiry(null);
    showToast('Đã cập nhật câu hỏi phản hồi thành công!');
  };

  // Prompt Delete
  const handlePromptDelete = (inquiry: StudentInquiry) => {
    if (inquiry.teacherResponse || inquiry.status === 'RESOLVED') {
      alert('Phản hồi này đã được giáo viên trả lời, không thể xóa để lưu trữ lịch sử học vụ.');
      return;
    }
    setDeletingInquiry(inquiry);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deletingInquiry) return;
    if (onDeleteInquiry) {
      try { await onDeleteInquiry(deletingInquiry.id); }
      catch (error) { alert(`Không xóa được phản hồi: ${error instanceof Error ? error.message : 'Lỗi lưu dữ liệu'}`); return; }
    }
    const deletedTitle = deletingInquiry.title;
    setDeletingInquiry(null);
    showToast(`Đã xóa phản hồi "${deletedTitle}" thành công.`);
  };

  const filteredInquiries = inquiries.filter((inq) => {
    if (filterMode === 'RESOLVED') return inq.status === 'RESOLVED';
    if (filterMode === 'WAITING') return inq.status === 'WAITING_TEACHER';
    return true;
  });

  const resolvedCount = inquiries.filter((i) => i.status === 'RESOLVED').length;
  const waitingCount = inquiries.filter((i) => i.status === 'WAITING_TEACHER').length;
  const resolvedPercent = inquiries.length > 0 ? Math.round((resolvedCount / inquiries.length) * 100) : 0;

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary/20 animate-bounce">
          <span className="material-symbols-outlined text-[20px] text-on-tertiary-container">
            check_circle
          </span>
          <span className="font-label-md text-label-md font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-space-sm text-secondary">
            <span className="material-symbols-outlined text-[18px]">support_agent</span>
            <span className="font-label-sm text-label-sm uppercase tracking-wider font-semibold">
              Kênh Hỗ Trợ Học Vụ 1-1 Chuyên Sâu
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
            Tháo Gỡ Khó Khăn Học Tập
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Gửi băn khoăn trực tiếp tới Cô Quỳnh Anh và Đội ngũ Trợ giảng. Khi giáo viên chưa phản hồi, bạn hoàn toàn có thể chủ động sửa nội dung hoặc xóa câu hỏi đã gửi.
          </p>
        </div>

        <div className="flex items-center gap-space-md">
          <div className="bg-surface-container-lowest px-space-md py-space-sm rounded-xl shadow-sm flex items-center gap-space-md border border-surface-container-high/60">
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">forum</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-secondary font-semibold">
                Giáo viên đã phản hồi
              </span>
              <span className="font-headline-sm text-headline-sm text-primary font-bold">
                {resolvedCount} / {inquiries.length}{' '}
                <span className="font-body-md text-body-md text-on-tertiary-container font-medium">
                  ({resolvedPercent}%)
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Educational Philosophy Ribbon */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-container via-inverse-surface to-primary p-space-lg text-on-primary shadow-md border border-surface-container-high/30">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-space-lg">
          <div className="flex items-start gap-space-md max-w-3xl">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tertiary-container text-tertiary-fixed shadow-sm">
              <span className="material-symbols-outlined text-[24px]">psychology_alt</span>
            </div>
            <div className="flex flex-col gap-space-xs">
              <div className="flex items-center gap-space-sm">
                <span className="font-label-md text-label-md uppercase tracking-wider text-tertiary-fixed font-bold">
                  Triết lý học tập Quỳnh Anh Chinese
                </span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-secondary-fixed"></span>
                <span className="font-label-sm text-label-sm text-surface-container-high">
                  Không ngại sai - Không giấu dốt
                </span>
              </div>
              <p className="font-body-lg text-body-lg text-inverse-on-surface leading-relaxed">
                "Số lượng câu hỏi phản ánh mức độ tư duy phản biện và khao khát chuẩn hoá ngữ điệu HSK3. Bạn có thể sửa hoặc xóa câu hỏi bất cứ lúc nào trước khi cô phản hồi."
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-space-sm bg-surface-container-lowest/10 backdrop-blur-md px-space-md py-space-sm rounded-xl border border-surface-container-lowest/15">
            <span className="material-symbols-outlined text-tertiary-fixed text-[20px]">timer</span>
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-surface-container-high font-medium">
                Thời gian phản hồi
              </span>
              <span className="font-label-md text-label-md text-on-primary font-bold">
                ≤ 4 giờ làm việc
              </span>
            </div>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-tertiary-container/40 blur-2xl pointer-events-none"></div>
      </div>

      {/* Main Grid: Form Left (5 cols) & Feed Right (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column: Form & Teacher Presence */}
        <section className="lg:col-span-5 flex flex-col gap-space-md">
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md border border-surface-container-high/60">
            <div className="flex items-center justify-between pb-space-xs border-b border-surface-container-high/60">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[22px]">add_notes</span>
                <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Tạo Yêu Cầu Hỗ Trợ 1-1
                </h2>
              </div>
              <span className="font-label-sm text-label-sm text-secondary bg-surface-container-low px-space-sm py-1 rounded-md font-mono font-medium">
                Mã HV: {currentUser.id}
              </span>
            </div>

            <form className="flex flex-col gap-space-md" onSubmit={handleSubmit}>
              {/* Context Selector */}
              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-primary font-semibold flex items-center justify-between" htmlFor="topic-context">
                  <span>
                    Ngữ cảnh gắn liền <span className="text-error">*</span>
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-normal">
                    Buổi học
                  </span>
                </label>
                <div className="relative">
                  <select
                    id="topic-context"
                    required
                    value={topicContext}
                    onChange={(e) => setTopicContext(e.target.value)}
                    className="w-full h-10 px-space-md pr-10 bg-surface-container-low text-on-surface rounded-lg font-body-md text-body-md border border-surface-container-high outline-none appearance-none"
                  >
                    <option value="" disabled>Chọn buổi học đã được tạo</option>
                    {contextOptions.map((option) => <option key={option.id} value={option.label}>{option.label}</option>)}
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-secondary text-[20px]">
                    expand_more
                  </span>
                </div>
              </div>

              {/* Title */}
              <div className="flex flex-col gap-space-xs">
                <label className="font-label-md text-label-md text-primary font-semibold" htmlFor="ticket-title">
                  Tiêu đề khó khăn <span className="text-error">*</span>
                </label>
                <input
                  id="ticket-title"
                  type="text"
                  required
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  placeholder="Ví dụ: Vị trí phó từ hoặc phân biệt trợ từ..."
                  className="w-full h-10 px-space-md bg-surface-container-low text-on-surface rounded-lg font-body-md text-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest transition-all"
                />
              </div>

              {/* Description & Pinyin Bar */}
              <div className="flex flex-col gap-space-xs">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-primary font-semibold" htmlFor="ticket-desc">
                    Mô tả chi tiết câu hỏi & vướng mắc <span className="text-error">*</span>
                  </label>
                  <div className="flex items-center gap-1">
                    {['ā', 'á', 'ǎ', 'à', 'ō', 'ó', 'ǒ', 'ò', 'ē', 'é', 'ě', 'è', 'ī', 'í', 'ǐ', 'ì', 'ū', 'ú', 'ǔ', 'ù', 'ǖ', 'ǘ', 'ǚ', 'ǜ'].slice(0, 8).map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => insertPinyin(tone)}
                        className="px-1.5 py-0.5 text-xs bg-surface-container-high rounded text-primary hover:bg-surface-variant font-label-sm text-label-sm font-semibold"
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  id="ticket-desc"
                  rows={4}
                  required
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Mô tả câu hỏi hoặc phần bài học em cần giáo viên giải thích thêm..."
                  className="w-full p-space-md bg-surface-container-low text-on-surface rounded-lg font-body-md text-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest transition-all resize-none leading-relaxed"
                ></textarea>
              </div>

              {/* File Attachment & Microphone Audio Recording */}
              <div className="flex flex-col gap-space-xs">
                <span className="font-label-md text-label-md text-primary font-semibold">
                  Tệp đính kèm (Ảnh bài tập / Ghi âm ngữ âm)
                </span>
                <div className="grid grid-cols-2 gap-space-sm">
                  {/* Photo attachment */}
                  <label className="flex flex-col items-center justify-center p-space-md bg-surface-container-low hover:bg-surface-container transition-colors rounded-xl cursor-pointer text-center group border border-surface-container-high/60">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setAttachedImageName(e.target.files[0].name);
                        }
                      }}
                      className="hidden"
                    />
                    <span className="material-symbols-outlined text-secondary group-hover:text-primary text-[24px]">
                      add_photo_alternate
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface mt-1 truncate max-w-full font-medium">
                      {attachedImageName || 'Ảnh chụp sách/vở'}
                    </span>
                    <span className="font-label-sm text-label-sm text-secondary text-[10px]">
                      PNG, JPG tối đa 5MB
                    </span>
                  </label>

                  {/* Audio recorder button */}
                  <button
                    type="button"
                    onClick={handleToggleRecord}
                    className={`flex flex-col items-center justify-center p-space-md rounded-xl text-center group transition-colors border ${
                      isRecording
                        ? 'bg-error-container text-on-error-container border-error/40'
                        : recordedAudioFile
                        ? 'bg-surface-container text-primary border-primary/30'
                        : 'bg-surface-container-low hover:bg-surface-container border-surface-container-high/60'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[24px] ${
                        isRecording ? 'text-error animate-pulse' : 'text-secondary group-hover:text-primary'
                      }`}
                    >
                      mic
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface mt-1 font-semibold">
                      {isRecording
                        ? `Đang ghi âm (00:${recordingSeconds < 10 ? '0' : ''}${recordingSeconds})`
                        : recordedAudioFile
                        ? `Đã ghi âm (${recordedAudioFile})`
                        : 'Ghi âm câu đọc'}
                    </span>
                    <span className="font-label-sm text-label-sm text-secondary text-[10px]">
                      {isRecording ? 'Nhấn để kết thúc' : 'Nhấn để ghi âm (max 2m)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Sub-note */}
              <div className="bg-surface-container-high/60 p-space-sm rounded-lg flex items-center gap-space-sm text-secondary border border-surface-container-high">
                <span className="material-symbols-outlined text-[18px] text-primary shrink-0">
                  info
                </span>
                <p className="font-label-sm text-label-sm text-on-surface-variant">
                  Ghi chú: Nếu giáo viên chưa trả lời, bạn có quyền bấm nút <b>Sửa</b> hoặc <b>Xóa</b> trực tiếp trên thẻ câu hỏi.
                </p>
              </div>

              <button
                type="submit"
                className="w-full h-11 bg-primary text-on-primary rounded-lg font-label-md text-label-md font-semibold hover:bg-secondary transition-all flex items-center justify-center gap-space-sm shadow-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">send</span>
                <span>Gửi Khó Khăn Tới Cô Quỳnh Anh</span>
              </button>
            </form>
          </div>

          {/* Teacher Presence Card */}
          <div className="bg-surface-container-low rounded-xl p-space-md flex items-center gap-space-md border border-surface-container-high/60">
            <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-surface-container-highest border border-primary/20">
              <img
                className="w-full h-full object-cover"
                alt="Cô giáo Quỳnh Anh"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDlC_15OkBcBDr-C9WqphTnaZp2mVFvOzGQdJ57ZwbBflzkcnGbs5LduycupgXt8ECG0UPZFNj0IcKYa4xyMfZytNVM1PIQnXGGJVGnR18xMeIIB8S1Z_OHCIMXVLhhj7pcaR41wK-2uF8Gid3TKm2tME6eTL9i74wlFaJwqmWOwUycXgWYZAUHhzUHDix8hXC-6esrJ0z-hA8QOp-xx8DNeAhkZXaLPHB2rh8eml7bt3Rd3ISdZa-N"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-label-md text-label-md text-primary font-bold">
                Cô Quỳnh Anh (ThS. Ngôn ngữ Hán)
              </span>
              <span className="font-label-sm text-label-sm text-secondary">
                Giảng viên trực tiếp phụ trách lớp HSK3 K01
              </span>
              <span className="font-label-sm text-label-sm text-on-tertiary-container mt-1 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-on-tertiary-container animate-pulse"></span>
                Đang trực tuyến giải đáp
              </span>
            </div>
          </div>
        </section>

        {/* Right Column: Inquiries Feed & Knowledge Base */}
        <section className="lg:col-span-7 flex flex-col gap-space-md">
          {/* Section Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-primary text-[22px]">history_edu</span>
              <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                Tiến Trình Xử Lý Các Phản Hồi
              </h2>
            </div>
            <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg border border-surface-container-high/60">
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`px-space-md py-1 rounded-md font-label-sm text-label-sm transition-colors ${
                  filterMode === 'ALL'
                    ? 'text-primary bg-surface-container-lowest font-bold shadow-xs'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Tất cả ({inquiries.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('RESOLVED')}
                className={`px-space-md py-1 rounded-md font-label-sm text-label-sm transition-colors ${
                  filterMode === 'RESOLVED'
                    ? 'text-primary bg-surface-container-lowest font-bold shadow-xs'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Giáo viên đã phản hồi ({resolvedCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('WAITING')}
                className={`px-space-md py-1 rounded-md font-label-sm text-label-sm transition-colors ${
                  filterMode === 'WAITING'
                    ? 'text-primary bg-surface-container-lowest font-bold shadow-xs'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Chờ giáo viên ({waitingCount})
              </button>
            </div>
          </div>

          {/* Cards List */}
          <div className="flex flex-col gap-space-md">
            {filteredInquiries.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-xl p-space-xl shadow-sm border border-surface-container-high/60 flex flex-col items-center justify-center text-center gap-space-sm py-16">
                <div className="w-14 h-14 rounded-2xl bg-surface-container-low text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[32px]">forum</span>
                </div>
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Chưa có phản hồi nào
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                  Bạn chưa gửi câu hỏi hay phản hồi khó khăn nào cho giảng viên. Nếu gặp vướng mắc về ngữ pháp, phát âm hoặc bài tập, hãy gửi câu hỏi ở khung bên trái.
                </p>
              </div>
            ) : (
              filteredInquiries.map((inquiry) => {
                const canModify = !inquiry.teacherResponse && inquiry.status !== 'RESOLVED';
                return (
                  <article
                    key={inquiry.id}
                    className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md transition-all hover:shadow-md border border-surface-container-high/60"
                  >
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-space-sm pb-space-xs">
                      <div className="flex flex-col gap-1 max-w-md">
                        <div className="flex flex-wrap items-center gap-space-xs">
                          <span className="px-2 py-0.5 bg-surface-container-high text-primary font-label-sm text-label-sm rounded font-medium">
                            {inquiry.topicContext}
                          </span>
                          <span className="px-2 py-0.5 bg-secondary-container text-on-secondary-container font-label-sm text-label-sm rounded font-bold">
                            {inquiry.categoryBadge}
                          </span>
                        </div>
                        <h3 className="font-headline-sm text-headline-sm text-primary mt-1 font-bold">
                          {inquiry.title}
                        </h3>
                      </div>

                      {/* Status & Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        {inquiry.status === 'RESOLVED' ? (
                          <div className="flex items-center gap-1.5 px-space-sm py-1 rounded-full bg-surface-container-high text-primary">
                            <span
                              className="material-symbols-outlined text-[16px] text-on-tertiary-container"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              check_circle
                            </span>
                            <span className="font-label-sm text-label-sm font-semibold text-primary">
                              Giáo viên đã phản hồi
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 px-space-sm py-1 rounded-full bg-secondary-container text-on-secondary-container">
                            <span className="material-symbols-outlined text-[16px]">schedule</span>
                            <span className="font-label-sm text-label-sm font-semibold">Đang chờ giáo viên</span>
                          </div>
                        )}

                        {/* SỬA / XÓA NẾU GIÁO VIÊN CHƯA TRẢ LỜI */}
                        {canModify ? (
                          <div className="flex items-center gap-1.5 pl-1 border-l border-surface-container-high">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(inquiry)}
                              title="Chỉnh sửa câu hỏi khó khăn này"
                              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg text-primary bg-surface-container-low hover:bg-surface-container transition-colors border border-surface-container-high/60 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">edit</span>
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePromptDelete(inquiry)}
                              title="Xóa câu hỏi phản hồi này"
                              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg text-error bg-error-container/30 hover:bg-error-container/60 transition-colors border border-error/20 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">delete</span>
                              <span>Xóa</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-secondary text-xs px-2 py-1 rounded bg-surface-container-low" title="Đã có phản hồi từ giáo viên, nội dung được lưu trữ học vụ">
                            <span className="material-symbols-outlined text-[14px]">lock</span>
                            <span className="font-label-sm text-[11px]">Đã khóa</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Student Question Box */}
                    <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col gap-space-xs border border-surface-container-high/50">
                      <div className="flex items-center justify-between text-secondary">
                        <span className="font-label-sm text-label-sm font-semibold text-primary">
                          Câu hỏi của bạn:
                        </span>
                        <span className="font-label-sm text-label-sm font-medium">{inquiry.studentAskedAt}</span>
                      </div>
                      <p className="font-body-md text-body-md text-on-surface leading-relaxed whitespace-pre-line">
                        "{inquiry.studentQuestion}"
                      </p>
                      {inquiry.attachmentName && (
                        <div className="mt-space-xs flex items-center gap-space-sm bg-surface-container-lowest p-space-xs px-space-sm rounded-lg w-fit border border-surface-container-high/60">
                          <span className="material-symbols-outlined text-[18px] text-secondary">audio_file</span>
                          <span className="font-label-sm text-label-sm text-primary font-medium">
                            {inquiry.attachmentName} {inquiry.attachmentDuration && `(${inquiry.attachmentDuration})`}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Teacher Response Box */}
                    {inquiry.teacherResponse ? (
                      <div className="bg-surface-container-high/40 rounded-xl p-space-md flex flex-col gap-space-sm border border-surface-container-high/60">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-space-sm">
                            <div className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs">
                              QA
                            </div>
                            <div className="flex flex-col">
                              <span className="font-label-md text-label-md text-primary font-semibold">
                                {inquiry.teacherResponse.teacherName} phản hồi trực tiếp
                              </span>
                              <span className="font-label-sm text-label-sm text-secondary">
                                {inquiry.teacherResponse.respondedAt}
                              </span>
                            </div>
                          </div>
                          <span className="font-label-sm text-label-sm text-on-tertiary-container font-semibold flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px]">verified</span> Giáo viên đã phản hồi
                          </span>
                        </div>

                        <p className="font-body-md text-body-md text-on-surface leading-relaxed whitespace-pre-line">
                          {inquiry.teacherResponse.content}
                        </p>

                        {/* Audio Attachment if any */}
                        {inquiry.teacherResponse.audioFile && (
                          <div className="bg-surface-container-lowest p-space-sm rounded-lg flex items-center justify-between gap-space-md shadow-xs border border-surface-container-high/60">
                            <div className="flex items-center gap-space-sm">
                              <button
                                type="button"
                                onClick={() =>
                                  setPlayingAudioId(playingAudioId === inquiry.id ? null : inquiry.id)
                                }
                                className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-secondary transition-all shadow-xs shrink-0 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  {playingAudioId === inquiry.id ? 'pause' : 'play_arrow'}
                                </span>
                              </button>
                              <div className="flex flex-col">
                                <span className="font-label-md text-label-md text-primary font-semibold">
                                  {inquiry.teacherResponse.audioFile.title}
                                </span>
                                <span className="font-label-sm text-label-sm text-secondary">
                                  {inquiry.teacherResponse.audioFile.desc}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-space-xs text-secondary shrink-0">
                              <span className="material-symbols-outlined text-[18px]">graphic_eq</span>
                              <span className="font-label-sm text-label-sm font-medium">
                                {inquiry.teacherResponse.audioFile.size}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Action plan assignment banner if any */}
                        {inquiry.teacherResponse.actionPlan && (
                          <div className="bg-surface-container-lowest p-space-md rounded-lg flex items-center justify-between border-l-4 border-on-tertiary-container shadow-xs">
                            <div className="flex items-center gap-space-sm">
                              <span className="material-symbols-outlined text-primary text-[24px]">
                                assignment_turned_in
                              </span>
                              <div className="flex flex-col">
                                <span className="font-label-md text-label-md text-primary font-semibold">
                                  {inquiry.teacherResponse.actionPlan.title}
                                </span>
                                <span className="font-label-sm text-label-sm text-secondary">
                                  {inquiry.teacherResponse.actionPlan.desc}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={onNavigatePlan}
                              className="px-space-md py-1.5 bg-primary text-on-primary font-label-sm text-label-sm rounded-lg hover:bg-secondary transition-all font-semibold shrink-0 cursor-pointer"
                            >
                              Xem kế hoạch
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-surface-container-high/30 rounded-xl p-space-md flex items-center justify-between border border-surface-container-high/40">
                        <div className="flex items-center gap-space-sm">
                          <span className="material-symbols-outlined text-primary text-[20px]">notifications_active</span>
                          <span className="font-body-md text-body-md text-on-surface-variant">
                            Yêu cầu đã được chuyển tới ca trực thông báo riêng của Cô Quỳnh Anh.
                          </span>
                        </div>
                        <span className="font-label-sm text-label-sm text-secondary font-medium">
                          ≤ 4 giờ làm việc
                        </span>
                      </div>
                    )}

                    {/* Card Footer Rating */}
                    {inquiry.studentRating && (
                      <div className="flex items-center justify-between pt-space-xs text-secondary font-label-sm text-label-sm border-t border-surface-container-high/50">
                        <span className="flex items-center gap-1 text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px] text-tertiary-container">
                            thumb_up
                          </span>
                          Học viên đã đánh giá: {inquiry.studentRating}
                        </span>
                        <button
                          type="button"
                          onClick={() => alert('Đang mở tài liệu ngữ pháp liên quan...')}
                          className="text-primary hover:underline font-semibold flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Xem lại tài liệu liên quan</span>
                          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>

          {/* Advice Box */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col md:flex-row items-center justify-between gap-space-md border border-surface-container-high/60">
            <div className="flex items-center gap-space-md">
              <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-primary shrink-0 border border-surface-container-high/60">
                <span className="material-symbols-outlined text-[26px]">lightbulb</span>
              </div>
              <div className="flex flex-col">
                <h4 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Mẹo đặt câu hỏi hiệu quả
                </h4>
                <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                  Hãy nêu rõ buổi học hoặc bài tập, câu em chưa hiểu và điều em đã thử làm. Nếu cần, hãy gửi thêm ảnh trang sách hoặc bản ghi âm để giáo viên dễ hỗ trợ.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-space-sm shrink-0">
              <span className="font-label-sm text-label-sm text-secondary font-semibold bg-surface-container-low px-3 py-1.5 rounded-lg border border-surface-container-high/60">
                Lớp HSK3 K01
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* ================= EDIT MODAL ================= */}
      {editingInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-surface-container-lowest rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-surface-container-high flex flex-col gap-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">edit</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                    Chỉnh Sửa Phản Hồi Khó Khăn
                  </h3>
                  <p className="font-label-sm text-label-sm text-secondary">
                    Cập nhật câu hỏi trước khi giáo viên bắt đầu phản hồi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingInquiry(null)}
                className="w-8 h-8 rounded-full hover:bg-surface-container text-secondary hover:text-primary flex items-center justify-center transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
              {/* Context Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-primary font-semibold" htmlFor="edit-context">
                  Ngữ cảnh gắn liền
                </label>
                <input
                  id="edit-context"
                  type="text"
                  required
                  value={editTopicContext}
                  onChange={(e) => setEditTopicContext(e.target.value)}
                  className="w-full h-10 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md text-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest"
                />
              </div>

              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-primary font-semibold" htmlFor="edit-title">
                  Tiêu đề khó khăn
                </label>
                <input
                  id="edit-title"
                  type="text"
                  required
                  value={editTicketTitle}
                  onChange={(e) => setEditTicketTitle(e.target.value)}
                  className="w-full h-10 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md text-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest"
                />
              </div>

              {/* Description & Pinyin */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-label-md text-label-md text-primary font-semibold" htmlFor="edit-desc">
                    Nội dung thắc mắc chi tiết
                  </label>
                  <div className="flex items-center gap-1">
                    {['ā', 'á', 'ǎ', 'à', 'ō', 'ó', 'ǒ', 'ò'].map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => insertEditPinyin(tone)}
                        className="px-1.5 py-0.5 text-xs bg-surface-container-high rounded text-primary hover:bg-surface-variant font-label-sm font-semibold"
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  id="edit-desc"
                  rows={4}
                  required
                  value={editTicketDesc}
                  onChange={(e) => setEditTicketDesc(e.target.value)}
                  className="w-full p-3 bg-surface-container-low text-on-surface rounded-lg font-body-md text-body-md border border-surface-container-high outline-none focus:bg-surface-container-lowest resize-none leading-relaxed"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-container-high/60">
                <button
                  type="button"
                  onClick={() => setEditingInquiry(null)}
                  className="px-4 py-2 text-sm font-semibold text-secondary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold bg-primary text-on-primary rounded-lg hover:bg-secondary transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {deletingInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-2xl border border-surface-container-high flex flex-col gap-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-error-container text-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">delete_forever</span>
              </div>
              <div className="flex flex-col">
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Xác nhận xóa phản hồi?
                </h3>
                <span className="font-label-sm text-label-sm text-secondary">
                  Thao tác này không thể hoàn tác
                </span>
              </div>
            </div>

            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Bạn có chắc chắn muốn xóa câu hỏi <b>"{deletingInquiry.title}"</b> không? Câu hỏi sẽ được rút khỏi hàng đợi của Cô Quỳnh Anh và không còn xuất hiện trong hệ thống.
            </p>

            <div className="bg-surface-container-low p-3 rounded-lg border border-surface-container-high/60 text-xs text-secondary flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] text-primary">info</span>
              <span>Lưu ý: Bạn chỉ có thể xóa câu hỏi khi giáo viên chưa phản hồi.</span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingInquiry(null)}
                className="px-4 py-2 text-sm font-semibold text-secondary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 text-sm font-semibold bg-error text-white rounded-lg hover:bg-error/90 transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
                <span>Xác nhận xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
