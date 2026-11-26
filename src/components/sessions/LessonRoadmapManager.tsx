import React, { useState } from 'react';
import {
  LessonSession,
  HomeworkAssignment,
  UserRole,
  SessionMaterialFile,
} from '../../types';

interface LessonRoadmapManagerProps {
  role: UserRole;
  sessions: LessonSession[];
  assignments: HomeworkAssignment[];
  onSaveSession: (session: LessonSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onAddAssignment?: (assignment: HomeworkAssignment) => Promise<void>;
  onStudentSubmitHomework?: (lessonNumber?: number) => void;
}

export const LessonRoadmapManager: React.FC<LessonRoadmapManagerProps> = ({
  role,
  sessions,
  assignments,
  onSaveSession,
  onDeleteSession,
  onAddAssignment,
  onStudentSubmitHomework,
}) => {
  const canEditSessions = role === 'TEACHER';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<LessonSession | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-11-06');
  const [startTime, setStartTime] = useState('21:00');
  const [endTime, setEndTime] = useState('22:30');
  const [status, setStatus] = useState<'UPCOMING' | 'COMPLETED' | 'FUTURE'>('UPCOMING');
  const [uploadedFiles, setUploadedFiles] = useState<SessionMaterialFile[]>([]);

  // Optional attached homework
  const [attachHomework, setAttachHomework] = useState(false);
  const [hwTitle, setHwTitle] = useState('');
  const [hwType, setHwType] = useState<'SBT' | 'SGK' | 'HOI_THOAI' | 'BO_SUNG'>('SBT');
  const [hwDueDate, setHwDueDate] = useState('2026-11-10');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const openCreateModal = () => {
    setEditingSession(null);
    const nextNum = sessions.length + 1;
    setTitle(`Buổi ${nextNum}: `);
    setDate('2026-11-06');
    setStartTime('21:00');
    setEndTime('22:30');
    setStatus('UPCOMING');
    setUploadedFiles([]);
    setAttachHomework(false);
    setHwTitle('');
    setHwType('SBT');
    setHwDueDate('2026-11-10');
    setIsModalOpen(true);
  };

  const openEditModal = (ses: LessonSession) => {
    setEditingSession(ses);
    setTitle(ses.title || '');
    setDate(ses.date || '2026-11-06');
    setStartTime(ses.startTime || '21:00');
    setEndTime(ses.endTime || '22:30');
    setStatus(ses.status || 'UPCOMING');
    setUploadedFiles(ses.supplementaryFiles || []);
    setAttachHomework(false);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newFiles: SessionMaterialFile[] = Array.from(files).map((f) => {
      const ext = f.name.split('.').pop()?.toLowerCase() || '';
      let fileType: SessionMaterialFile['type'] = 'OTHER';
      if (ext === 'pdf') fileType = 'PDF';
      else if (['doc', 'docx'].includes(ext)) fileType = 'DOC';
      else if (['mp3', 'wav', 'm4a', 'ogg'].includes(ext)) fileType = 'AUDIO';
      else if (['png', 'jpg', 'jpeg'].includes(ext)) fileType = 'IMAGE';

      const sizeMB = (f.size / (1024 * 1024)).toFixed(2);
      return {
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: f.name,
        type: fileType,
        size: `${sizeMB} MB`,
        url: URL.createObjectURL(f),
      };
    });

    setUploadedFiles((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveFile = (fileId: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const sessionNum = editingSession?.sessionNumber || sessions.length + 1;

    const savedSession: LessonSession = {
      id: editingSession ? editingSession.id : `lesson-${Date.now()}`,
      sessionNumber: sessionNum,
      title: title.trim(),
      date,
      startTime,
      endTime,
      type: editingSession?.type || 'REGULAR',
      status,
      chapterLesson: `Buổi ${sessionNum}`,
      content: editingSession?.content || '',
      supplementaryFiles: uploadedFiles,
      hasCustomContent: true,
    };

    onSaveSession(savedSession);

    if (!editingSession && attachHomework && hwTitle.trim() && onAddAssignment) {
      const newAssignment: HomeworkAssignment = {
        id: `bt-${Date.now()}`,
        code: `HSK3-B${sessionNum < 10 ? `0${sessionNum}` : sessionNum}-${hwType}`,
        type: hwType,
        chapter: 'Chương trình HSK3 Chuẩn',
        lesson: title.trim(),
        lessonNumber: sessionNum,
        title: hwTitle.trim(),
        hanziTitle: `第${sessionNum}课 作业`,
        dueDate: hwDueDate,
        dueTimeText: `Hạn nộp: ${hwDueDate} (Chưa có ai nộp)`,
        session: `Buổi ${sessionNum < 10 ? `0${sessionNum}` : sessionNum}`,
        status: 'NOT_SUBMITTED',
        requirements: ['Hoàn thành bài tập đính kèm buổi học.'],
      };
      onAddAssignment(newAssignment);
    }

    setIsModalOpen(false);
    showToast(
      editingSession
        ? `Đã cập nhật buổi học "${savedSession.title}"`
        : `Đã thêm buổi học mới "${savedSession.title}"`
    );
  };

  
const handleDownloadFile = (file: SessionMaterialFile) => {
  console.log('THÔNG TIN FILE TẢI:', file);
  if (!file.fileUrl) {
    showToast(`Không tìm thấy đường dẫn file "${file.name}"`);
    return;
  }

  const a = document.createElement('a');
  a.href = file.fileUrl;
  a.download = file.name;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  showToast(`Đang tải xuống tài liệu "${file.name}"`);
};

  const getStatusBadge = (st?: string) => {
    if (st === 'COMPLETED') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-label-sm text-label-sm font-semibold">
          Đã hoàn tất
        </span>
      );
    }
    if (st === 'FUTURE') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-label-sm text-label-sm font-semibold">
          Đang học
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-semibold">
        Sắp diễn ra
      </span>
    );
  };

  return (
    <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div>
          <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
            Lộ Trình &amp; Danh Sách Buổi Học ({sessions.length} buổi)
          </h2>
          <p className="font-label-sm text-label-sm text-secondary">
            {canEditSessions
              ? 'Quản lý danh sách buổi học, đính kèm tài liệu (PDF, Audio, Word) và giao bài tập'
              : role === 'ADMIN'
              ? 'Chế độ xem (Read-Only): Theo dõi tiến độ lộ trình và danh sách buổi học do Giảng viên khởi tạo'
              : 'Theo dõi lịch trình buổi học, tải tài liệu và nộp bài tập về nhà'}
          </p>
        </div>

        {canEditSessions && (
          <button
            type="button"
            onClick={openCreateModal}
            className="px-space-md py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>+ Thêm buổi học mới</span>
          </button>
        )}
      </div>

      {/* Empty State vs Dynamic List */}
      {sessions.length === 0 ? (
        <div className="p-space-xl rounded-xl bg-surface-container-low border border-dashed border-outline-variant text-center flex flex-col items-center gap-space-sm">
          <span className="material-symbols-outlined text-[42px] text-secondary">
            event_note
          </span>
          <p className="font-headline-sm text-headline-sm text-primary font-semibold max-w-xl">
            {role === 'ADMIN'
              ? 'Chưa có buổi học nào được tạo. Giáo viên phụ trách lớp sẽ khởi tạo danh sách buổi học và đính kèm tài liệu.'
              : 'Chưa có buổi học nào được tạo. Hãy bắt đầu thiết lập buổi học đầu tiên cho lớp!'}
          </p>
          {canEditSessions && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-1 px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              + Thêm buổi học mới
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-space-sm">
          {sessions.map((ses, idx) => {
            const sesNum = ses.sessionNumber || idx + 1;
            const hasHomework = assignments.some(
              (a) => a.lessonNumber === sesNum || a.lesson === ses.title
            );

            return (
              <div
                key={ses.id}
                className="p-space-md rounded-xl bg-surface-container-low border border-surface-container-high/60 flex flex-col md:flex-row md:items-center justify-between gap-space-md"
              >
                <div className="flex items-start gap-space-sm">
                  <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center font-label-md font-bold shrink-0">
                    B{sesNum}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                        {ses.title}
                      </h3>
                      {getStatusBadge(ses.status)}
                    </div>
                    <p className="font-label-sm text-label-sm text-secondary mt-0.5">
                      Ngày: {ses.date} • Giờ học: {ses.startTime} – {ses.endTime}
                    </p>

                    {/* Attached Materials */}
                    {ses.supplementaryFiles && ses.supplementaryFiles.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {ses.supplementaryFiles.map((file) => (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => {
                              console.log('ĐÃ BẤM NÚT TẢI:', file);
                              handleDownloadFile(file);
                            }}
                            title="Bấm để tải tài liệu về máy"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-lowest hover:bg-surface-container-high border border-surface-container-high font-label-sm text-label-sm text-primary font-medium transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px] text-secondary">
                              download
                            </span>
                            <span>{file.name}</span>
                            {file.size && (
                              <span className="text-outline-variant">({file.size})</span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Role-based Actions */}
                <div className="flex items-center gap-space-xs shrink-0">
                  {canEditSessions ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(ses)}
                        className="px-3 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container-high text-primary border border-surface-container-high font-label-sm text-label-sm font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                        <span>Sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSession(ses.id);
                          showToast(`Đã xóa buổi học "${ses.title}"`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-error/10 hover:bg-error/20 text-error font-label-sm text-label-sm font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                        <span>Xóa buổi học</span>
                      </button>
                    </>
                  ) : (
                    hasHomework &&
                    onStudentSubmitHomework && (
                      <button
                        type="button"
                        onClick={() => onStudentSubmitHomework(sesNum)}
                        className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-sm text-label-sm font-semibold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          upload_file
                        </span>
                        <span>Nộp bài tập</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Session Modal (ADMIN / TEACHER) */}
      {isModalOpen && canEditSessions && (
        <div className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-xs flex items-center justify-center p-space-md">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-xl border border-surface-container-high max-h-[90vh] overflow-y-auto">
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold mb-space-md">
              {editingSession ? 'Chỉnh sửa buổi học' : 'Thêm buổi học mới'}
            </h3>

            <form onSubmit={handleSubmit} className="flex flex-col gap-space-sm">
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tên buổi học *
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Buổi 1: Nhập môn HSK3"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high font-body-md"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Ngày học *
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-surface-container-low border border-surface-container-high font-body-md"
                    required
                  />
                </div>
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Giờ bắt đầu *
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-surface-container-low border border-surface-container-high font-body-md"
                    required
                  />
                </div>
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Giờ kết thúc *
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-surface-container-low border border-surface-container-high font-body-md"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Trạng thái buổi học
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'UPCOMING' | 'COMPLETED' | 'FUTURE')
                  }
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high font-body-md"
                >
                  <option value="UPCOMING">Sắp diễn ra</option>
                  <option value="FUTURE">Đang học</option>
                  <option value="COMPLETED">Đã hoàn tất</option>
                </select>
              </div>

              {/* Upload Materials */}
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tải lên / Đính kèm tài liệu (PDF, Audio, Word)
                </label>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.mp3,.wav,.m4a,.ogg"
                  onChange={handleFileChange}
                  className="w-full mt-1 text-label-sm text-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-semibold file:bg-secondary-container file:text-on-secondary-container hover:file:bg-secondary-container/80 cursor-pointer"
                />
                {uploadedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {uploadedFiles.map((f) => (
                      <span
                        key={f.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-low border border-surface-container-high font-label-sm text-primary"
                      >
                        <span>{f.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(f.id)}
                          className="text-error hover:underline ml-1"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Optional Homework */}
              {!editingSession && onAddAssignment && (
                <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container-high/60 mt-1">
                  <label className="flex items-center gap-2 cursor-pointer font-label-md text-primary font-semibold">
                    <input
                      type="checkbox"
                      checked={attachHomework}
                      onChange={(e) => setAttachHomework(e.target.checked)}
                      className="rounded"
                    />
                    <span>Đăng bài tập tự luận / trắc nghiệm đính kèm</span>
                  </label>

                  {attachHomework && (
                    <div className="flex flex-col gap-2 mt-2">
                      <input
                        type="text"
                        placeholder="Tiêu đề bài tập (VD: Bài tập SBT Bài 1)"
                        value={hwTitle}
                        onChange={(e) => setHwTitle(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-surface-container-high font-body-md"
                        required={attachHomework}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={hwType}
                          onChange={(e) =>
                            setHwType(
                              e.target.value as 'SBT' | 'SGK' | 'HOI_THOAI' | 'BO_SUNG'
                            )
                          }
                          className="px-2 py-1.5 rounded-lg bg-surface-container-lowest border border-surface-container-high font-label-md"
                        >
                          <option value="SBT">Trắc nghiệm &amp; Tự luận (SBT)</option>
                          <option value="SGK">Tự luận SGK</option>
                          <option value="HOI_THOAI">Ghi âm hội thoại</option>
                          <option value="BO_SUNG">Bài tập bổ sung</option>
                        </select>
                        <input
                          type="date"
                          value={hwDueDate}
                          onChange={(e) => setHwDueDate(e.target.value)}
                          className="px-2 py-1.5 rounded-lg bg-surface-container-lowest border border-surface-container-high font-label-md"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 mt-space-md">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md font-medium"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md font-semibold cursor-pointer"
                >
                  {editingSession ? 'Lưu thay đổi' : 'Lưu buổi học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-primary text-on-primary px-space-md py-space-sm rounded-xl shadow-lg border border-primary-container flex items-center gap-space-sm">
          <span className="material-symbols-outlined text-tertiary-fixed text-[20px] shrink-0">
            check_circle
          </span>
          <p className="font-label-md text-label-md flex-1">{toastMsg}</p>
        </div>
      )}
    </section>
  );
};
