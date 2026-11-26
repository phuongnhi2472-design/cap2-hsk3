import React, { useState } from 'react';
import { LessonSession, SessionMaterialFile, SessionType } from '../../types';
import { getFileFormatMeta } from '../../utils/scheduleHelper';

interface SessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (session: LessonSession) => Promise<void> | void;
  editingSession?: LessonSession | null;
  initialDate?: string;
  initialTime?: string;
  allSessions?: LessonSession[];
}

export const SessionModal: React.FC<SessionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingSession,
  initialDate,
  initialTime,
  allSessions = [],
}) => {
  const isEditing = Boolean(editingSession);

  // Form State
  const [date, setDate] = useState<string>(editingSession?.date || initialDate || new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState<string>(editingSession?.startTime || initialTime || '21:00');
  const [endTime, setEndTime] = useState<string>(editingSession?.endTime || '');
  // Kind: Buổi thường / Học bù (Rule 3)
  const initialKind: 'REGULAR' | 'MAKEUP' = editingSession?.type === 'MAKEUP' ? 'MAKEUP' : 'REGULAR';
  const [sessionKind, setSessionKind] = useState<'REGULAR' | 'MAKEUP'>(initialKind);

  // Status: Đã lên lịch / Đã học / Nghỉ hoặc hủy / Đã chuyển lịch (Rule 3)
  const initialStatus: 'SCHEDULED' | 'CONDUCTED' | 'CANCELLED' | 'RESCHEDULED' =
    editingSession?.type === 'CANCELLED'
      ? 'CANCELLED'
      : editingSession?.type === 'RESCHEDULED'
      ? 'RESCHEDULED'
      : editingSession?.isConducted
      ? 'CONDUCTED'
      : 'SCHEDULED';
  const [sessionStatus, setSessionStatus] = useState<'SCHEDULED' | 'CONDUCTED' | 'CANCELLED' | 'RESCHEDULED'>(initialStatus);

  const [replacedSessionId, setReplacedSessionId] = useState<string>(editingSession?.replacedSessionId || '');
  const [chapterLesson, setChapterLesson] = useState<string>(editingSession?.chapterLesson || '');
  const [content, setContent] = useState<string>(editingSession?.content || '');
  const [slideFile, setSlideFile] = useState<SessionMaterialFile | undefined>(editingSession?.slideFile);
  const [supplementaryFiles, setSupplementaryFiles] = useState<SessionMaterialFile[]>(
    editingSession?.supplementaryFiles || []
  );
  const [googleMeetUrl, setGoogleMeetUrl] = useState<string>(editingSession?.googleMeetUrl || '');
  const [googleDriveVideoUrl, setGoogleDriveVideoUrl] = useState<string>(
    editingSession?.googleDriveVideoUrl || ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  // Filter sessions that could be linked as original session for makeup/rescheduled
  const potentialOriginalSessions = allSessions.filter(
    (s) => s.id !== editingSession?.id && (s.type === 'CANCELLED' || s.type === 'RESCHEDULED' || s.type === 'REGULAR')
  );

  const handleSlideUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    let fileType: SessionMaterialFile['type'] = 'OTHER';
    if (ext === 'ppt' || ext === 'pptx') fileType = 'SLIDE_PPT';
    else if (ext === 'pdf') fileType = 'SLIDE_PDF';

    const fileSizeStr = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(file.size / 1024)} KB`;

    setSlideFile({
      id: `slide-${Date.now()}`,
      name: file.name,
      size: fileSizeStr,
      type: fileType,
      fileUrl: URL.createObjectURL(file),
      pendingFile: file,
    });
  };

  const handleSupplementaryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newFiles: SessionMaterialFile[] = Array.from(files).map((file, idx) => {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let fileType: SessionMaterialFile['type'] = 'OTHER';
      if (ext === 'pdf') fileType = 'PDF';
      else if (ext === 'doc' || ext === 'docx') fileType = 'DOC';
      else if (ext === 'mp3' || ext === 'wav' || ext === 'm4a') fileType = 'AUDIO';
      else if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') fileType = 'IMAGE';

      const fileSizeStr = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

      return {
        id: `supp-${Date.now()}-${idx}`,
        name: file.name,
        size: fileSizeStr,
        type: fileType,
        fileUrl: URL.createObjectURL(file),
        pendingFile: file,
      };
    });

    setSupplementaryFiles((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveSupplementaryFile = (id: string) => {
    setSupplementaryFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!date) {
      setErrorMsg('Vui lòng chọn ngày học.');
      return;
    }
    if (!startTime) {
      setErrorMsg('Vui lòng nhập giờ bắt đầu.');
      return;
    }
    if (!chapterLesson.trim()) {
      setErrorMsg('Vui lòng nhập tên chương/bài học.');
      return;
    }

    // Validate URL formats if entered
    if (googleMeetUrl.trim() && !googleMeetUrl.trim().startsWith('http')) {
      setErrorMsg('Link Google Meet phải bắt đầu bằng http:// hoặc https:// (Ví dụ: https://meet.google.com/...)');
      return;
    }
    if (googleDriveVideoUrl.trim() && !googleDriveVideoUrl.trim().startsWith('http')) {
      setErrorMsg('Link Google Drive phải bắt đầu bằng http:// hoặc https:// (Ví dụ: https://drive.google.com/...)');
      return;
    }

    const sessionId = editingSession?.id || `lesson-${date}-${startTime.replace(':', '')}-${Date.now().toString().slice(-4)}`;

    let finalType: SessionType = sessionKind;
    let finalIsConducted = false;

    if (sessionStatus === 'CANCELLED') {
      finalType = 'CANCELLED';
      finalIsConducted = false;
    } else if (sessionStatus === 'RESCHEDULED') {
      finalType = 'RESCHEDULED';
      finalIsConducted = false;
    } else if (sessionStatus === 'CONDUCTED') {
      finalType = sessionKind;
      finalIsConducted = true;
    } else {
      finalType = sessionKind;
      finalIsConducted = false;
    }

    const savedSession: LessonSession = {
      id: sessionId,
      date,
      startTime,
      endTime: endTime.trim() || undefined,
      type: finalType,
      replacedSessionId:
        sessionKind === 'MAKEUP' || sessionStatus === 'RESCHEDULED'
          ? replacedSessionId || undefined
          : undefined,
      chapterLesson: chapterLesson.trim(),
      content: content.trim(),
      slideFile: sessionStatus === 'CANCELLED' ? undefined : slideFile,
      supplementaryFiles: sessionStatus === 'CANCELLED' ? [] : supplementaryFiles,
      googleMeetUrl: sessionStatus === 'CANCELLED' ? undefined : (googleMeetUrl.trim() || undefined),
      googleDriveVideoUrl: googleDriveVideoUrl.trim() || undefined,
      isConducted: finalIsConducted,
      hasCustomContent: true,
    };

    setSaving(true);
    try {
      await onSave(savedSession);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Không thể lưu buổi học và tài liệu.');
      setSaving(false);
      return;
    }
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="bg-surface-container-lowest rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col border border-surface-container-high my-auto max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-space-lg bg-surface-container-low border-b border-surface-container-high flex items-center justify-between shrink-0">
          <div className="flex items-center gap-space-sm">
            <span className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-[22px]">
                {isEditing ? 'edit_calendar' : 'add_circle'}
              </span>
            </span>
            <div>
              <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                {isEditing ? 'Chỉnh sửa buổi học' : 'Tạo buổi học mới'}
              </h2>
              <p className="font-label-sm text-label-sm text-secondary">
                Lớp HSK3 Cấp tốc K01 • Lịch học Thứ Hai & Thứ Sáu (21:00)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-space-lg overflow-y-auto flex flex-col gap-space-md">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. THỜI GIAN & PHÂN LOẠI */}
          <div className="bg-surface-container-low/70 p-space-md rounded-xl border border-surface-container-high flex flex-col gap-space-sm">
            <span className="font-label-md text-label-md text-primary font-bold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[18px]">schedule</span>
              Thời gian & Phân loại buổi học
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm">
              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Ngày học <span className="text-error">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs font-semibold text-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Giờ bắt đầu <span className="text-error">*</span>
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs font-semibold text-primary focus:outline-none focus:border-primary"
                />
                <span className="text-[10px] text-secondary mt-0.5 block">Lịch chuẩn: 21:00</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Giờ kết thúc (Không bắt buộc)
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder="22:30"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs text-primary focus:outline-none focus:border-primary"
                />
                <span className="text-[10px] text-secondary mt-0.5 block">Tự thiết lập riêng</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm pt-2 border-t border-surface-container-high/60">
              {/* 1. Loại buổi (Rule 3) */}
              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Loại buổi học <span className="text-error">*</span>
                </label>
                <select
                  value={sessionKind}
                  onChange={(e) => setSessionKind(e.target.value as 'REGULAR' | 'MAKEUP')}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs font-bold text-primary focus:outline-none focus:border-primary"
                >
                  <option value="REGULAR">Buổi thường (Lịch cố định T2 - T6)</option>
                  <option value="MAKEUP">Học bù (Ngoài lịch cố định)</option>
                </select>
                <span className="text-[10px] text-secondary mt-0.5 block">
                  {sessionKind === 'REGULAR' ? 'Căn cứ tính số buổi dự kiến' : 'Theo dõi riêng, không tăng số dự kiến'}
                </span>
              </div>

              {/* 2. Trạng thái buổi học (Rule 3) */}
              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Trạng thái buổi học <span className="text-error">*</span>
                </label>
                <select
                  value={sessionStatus}
                  onChange={(e) => setSessionStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs font-bold text-primary focus:outline-none focus:border-primary"
                >
                  <option value="SCHEDULED">Đã lên lịch (Sắp diễn ra)</option>
                  <option value="CONDUCTED">Đã học (Đã diễn ra thực tế)</option>
                  <option value="CANCELLED">Nghỉ hoặc hủy (Không báo đỏ)</option>
                  <option value="RESCHEDULED">Đã chuyển lịch</option>
                </select>
                <span className="text-[10px] text-secondary mt-0.5 block">
                  {sessionStatus === 'CONDUCTED'
                    ? 'Được tính vào chỉ số "Số buổi đã học"'
                    : sessionStatus === 'CANCELLED'
                    ? 'Hiển thị nhãn xám, không bắt buộc tài liệu'
                    : 'Theo dõi theo tiến trình lớp'}
                </span>
              </div>

              {/* 3. Buổi gốc được học bù hoặc chuyển lịch, nếu có (Rule 3) */}
              {(sessionKind === 'MAKEUP' || sessionStatus === 'RESCHEDULED') && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Buổi gốc được học bù hoặc chuyển lịch (Tránh đếm trùng)
                  </label>
                  <select
                    value={replacedSessionId}
                    onChange={(e) => setReplacedSessionId(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs text-primary focus:outline-none focus:border-primary"
                  >
                    <option value="">-- Không liên kết buổi cụ thể --</option>
                    {potentialOriginalSessions.map((ps) => (
                      <option key={ps.id} value={ps.id}>
                        {ps.date} ({ps.chapterLesson || 'Buổi học'}) - {ps.type === 'CANCELLED' ? 'Đã hủy' : 'Đã lên lịch'}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Note when Cancelled */}
            {sessionStatus === 'CANCELLED' && (
              <div className="p-2.5 rounded-lg bg-slate-100 border border-slate-300 text-slate-700 text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-slate-500">info</span>
                <span>
                  <strong>Quy tắc nghỉ/hủy:</strong> Khi đánh dấu Nghỉ hoặc Hủy, không bắt buộc tải tài liệu hoặc nhập link học. Buổi học này sẽ hiển thị nhãn xám và không báo đỏ quá hạn.
                </span>
              </div>
            )}
          </div>

          {/* 2. CHƯƠNG/BÀI VÀ NỘI DUNG BUỔI HỌC */}
          <div className="flex flex-col gap-space-sm">
            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                Chương / Bài học <span className="text-error">*</span>
              </label>
              <input
                type="text"
                required
                value={chapterLesson}
                onChange={(e) => setChapterLesson(e.target.value)}
                placeholder="Ví dụ: Chương 7 - Bài 1: Bạn đã chuẩn bị hành lý chưa?"
                className="w-full px-3 py-2 bg-surface-container-low border border-surface-container-high rounded-lg text-xs font-bold text-primary focus:outline-none focus:border-primary"
              />
              <span className="text-[11px] text-secondary mt-1 block">
                Cho phép nhập chương/bài thực tế bất kỳ, kể cả bắt đầu thử nghiệm từ Chương 7. Không cần nhập số buổi.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                Tóm tắt nội dung bài giảng & Trọng tâm học vụ:
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="1. Từ vựng trọng điểm...&#10;2. Mẫu câu ngữ pháp câu chữ 把...&#10;3. Luyện phản xạ đàm thoại..."
                className="w-full p-3 bg-surface-container-low border border-surface-container-high rounded-lg text-xs font-body-md text-on-surface focus:outline-none focus:border-primary resize-y leading-relaxed"
              />
            </div>
          </div>

          {/* 3. TẢI TÀI LIỆU (SLIDE PPT/PDF & TÀI LIỆU BỔ SUNG) */}
          <div className="bg-surface-container-low/60 p-space-md rounded-xl border border-surface-container-high flex flex-col gap-space-sm">
            <span className="font-label-md text-label-md text-primary font-bold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[18px]">upload_file</span>
              Tải tài liệu bài giảng & Học liệu bổ sung
            </span>

            {/* Slide Bài giảng */}
            <div className="p-3 bg-surface-container-lowest rounded-lg border border-surface-container-high">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber-600 text-[18px]">slideshow</span>
                  Slide bài giảng chính (Hỗ trợ PPT, PPTX, PDF):
                </span>
                <label className="px-2.5 py-1 bg-surface-container-high hover:bg-surface-container-highest rounded text-xs font-bold text-primary cursor-pointer transition-colors flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">add</span>
                  <span>{slideFile ? 'Thay slide khác' : 'Chọn tệp slide'}</span>
                  <input
                    type="file"
                    accept=".ppt,.pptx,.pdf"
                    onChange={handleSlideUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {slideFile ? (
                <div className="flex items-center justify-between p-2 rounded bg-surface-container-low text-xs border border-surface-container-high">
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        getFileFormatMeta(slideFile.name, slideFile.type).color
                      }`}
                    >
                      {getFileFormatMeta(slideFile.name, slideFile.type).shortLabel}
                    </span>
                    <span className="font-semibold text-primary truncate">{slideFile.name}</span>
                    <span className="text-secondary text-[10px]">({slideFile.size})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlideFile(undefined)}
                    className="text-secondary hover:text-error p-1 rounded"
                    title="Xóa tệp slide"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-secondary italic">
                  Chưa tải slide bài giảng. Bạn có thể lưu trước và bổ sung sau.
                </p>
              )}
            </div>

            {/* Tài liệu bổ sung nhiều file */}
            <div className="p-3 bg-surface-container-lowest rounded-lg border border-surface-container-high">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-secondary text-[18px]">attachment</span>
                  Tài liệu bổ sung (PDF, Word, Ảnh, File nghe MP3...):
                </span>
                <label className="px-2.5 py-1 bg-surface-container-high hover:bg-surface-container-highest rounded text-xs font-bold text-primary cursor-pointer transition-colors flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">file_upload</span>
                  <span>+ Thêm tệp</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.mp3,.wav,.m4a,.png,.jpg,.jpeg,.zip"
                    onChange={handleSupplementaryUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {supplementaryFiles.length > 0 ? (
                <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {supplementaryFiles.map((file) => {
                    const meta = getFileFormatMeta(file.name, file.type);
                    return (
                      <div
                        key={file.id}
                        className="flex items-center justify-between p-2 rounded bg-surface-container-low text-xs border border-surface-container-high"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${meta.color}`}>
                            {meta.shortLabel}
                          </span>
                          <span className="font-semibold text-primary truncate">{file.name}</span>
                          <span className="text-secondary text-[10px]">({file.size})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSupplementaryFile(file.id)}
                          className="text-secondary hover:text-error p-1 rounded"
                          title="Gỡ tệp"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-secondary italic">
                  Chưa có tài liệu bổ sung (có thể thêm nhiều tài liệu bài tập, flashcard, audio).
                </p>
              )}
            </div>
          </div>

          {/* 4. LINK GOOGLE MEET & GOOGLE DRIVE */}
          <div className="bg-surface-container-low/60 p-space-md rounded-xl border border-surface-container-high flex flex-col gap-space-sm">
            <span className="font-label-md text-label-md text-primary font-bold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[18px]">link</span>
              Đường link học trực tuyến & Video xem lại
            </span>

            {/* Google Meet Link */}
            <div>
              <label className="block text-xs font-bold text-primary mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-teal-600 text-[18px]">video_camera_front</span>
                  Link Google Meet học trực tiếp:
                </span>
                <span className="text-[10px] text-secondary font-normal">Mỗi buổi lưu một link riêng</span>
              </label>
              <input
                type="url"
                value={googleMeetUrl}
                onChange={(e) => setGoogleMeetUrl(e.target.value)}
                placeholder="https://meet.google.com/qac-hsk3-xxxx"
                className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs text-primary focus:outline-none focus:border-primary font-mono"
              />
              <span className="text-[10px] text-secondary mt-0.5 block">
                Học viên sẽ bấm nút "Vào học" để mở trực tiếp đường link này. Không dùng Zoom/mật khẩu.
              </span>
            </div>

            {/* Google Drive Link */}
            <div className="pt-2 border-t border-surface-container-high/60">
              <label className="block text-xs font-bold text-primary mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-blue-600 text-[18px]">play_circle</span>
                  Link Google Drive video bài giảng (Xem lại):
                </span>
                <span className="text-[10px] text-secondary font-normal">Có thể bổ sung sau khi học</span>
              </label>
              <input
                type="url"
                value={googleDriveVideoUrl}
                onChange={(e) => setGoogleDriveVideoUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/.../view"
                className="w-full px-3 py-2 bg-surface-container-lowest border border-surface-container-high rounded-lg text-xs text-primary focus:outline-none focus:border-primary font-mono"
              />
              <div className="p-2 mt-1.5 rounded-lg bg-amber-50/70 border border-amber-200 text-amber-800 text-[11px] flex items-start gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-amber-600 shrink-0 mt-0.5">info</span>
                <span>
                  <strong>Lưu ý:</strong> Cấp quyền xem video trên Google Drive cho học viên trước khi chia sẻ link. Hệ thống chỉ lưu link, không tải video dung lượng lớn trực tiếp lên website.
                </span>
              </div>
            </div>

          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-space-sm pt-space-xs border-t border-surface-container-high shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-secondary hover:bg-surface-container-high transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-opacity shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">save</span>
              <span>{saving ? 'Đang lưu tài liệu...' : isEditing ? 'Lưu thay đổi' : 'Tạo buổi học'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
