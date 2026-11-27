import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import type {
  LessonSession,
  UserAccount,
  HomeworkAssignment,
  AssignmentType,
  SessionMaterialFile,
} from '../../types';

import {  formatVietnameseDate,
  getFileFormatMeta,
  getMaterialStatus,
} from '../../utils/scheduleHelper';



type AttendanceStatus =
  | 'PRESENT'
  | 'LATE'
  | 'EXCUSED'
  | 'UNEXCUSED';
interface SessionDetailModalProps {
  session: LessonSession | null;
  assignments: HomeworkAssignment[];
  onAddAssignment: (assignment: HomeworkAssignment) => Promise<void>;
  onDeleteAssignment: (assignment: HomeworkAssignment) => Promise<void>;
  isOpen: boolean;
  onClose: () => void;
  isTeacher: boolean;
  onEdit?: (session: LessonSession) => void;
  accounts: UserAccount[];
  attendanceRecords: Record<
    string,
    Record<string, AttendanceStatus>
  >;
  onUpdateAttendance: (
    studentId: string,
    sessionId: string,
    status: AttendanceStatus
  ) => void;
  onDeleteAttendance: (
    studentId: string,
    sessionId: string
  ) => void;
}

export const SessionDetailModal: React.FC<SessionDetailModalProps> = ({
  session,
  assignments,
  onAddAssignment,
  onDeleteAssignment,
  isOpen,
  onClose,
  isTeacher,
  onEdit,
  accounts,
  attendanceRecords,
  onUpdateAttendance,
  onDeleteAttendance,

}) => {
const [showVideoModal, setShowVideoModal] = useState(false);
const [showAttendance, setShowAttendance] = useState(false);
const [showAssignmentForm, setShowAssignmentForm] = useState(false);
const [dueDates, setDueDates] = useState<Record<AssignmentType, string>>({ SBT: '', SGK: '', HOI_THOAI: '', BO_SUNG: '' });
const [selectedTypes, setSelectedTypes] = useState<AssignmentType[]>([]);
const [includeExtra, setIncludeExtra] = useState(false);
const [extraQuestion, setExtraQuestion] = useState('');
const [isSavingAssignment, setIsSavingAssignment] = useState(false);
const [deletingAssignmentId, setDeletingAssignmentId] = useState<string | null>(null);
const handleDeleteAssignment = async (assignment: HomeworkAssignment) => {
  if (isSavingAssignment || deletingAssignmentId) return;
  if (!window.confirm(`Xóa bài “${assignment.title}”? Chỉ có thể xóa nếu chưa có học viên nộp bài.`)) return;
  setDeletingAssignmentId(assignment.id);
  try {
    await onDeleteAssignment(assignment);
    alert('Đã xóa bài tập.');
  } catch (error) {
    alert(error instanceof Error ? error.message : 'Không thể xóa bài tập.');
  } finally {
    setDeletingAssignmentId(null);
  }
};
const openMaterial = async (file: SessionMaterialFile) => {
  if (!file.storagePath) { alert('Tệp này chưa được lưu lên hệ thống. Hãy tải lại tệp trong phần sửa buổi học.'); return; }
  const { data, error } = await supabase.storage.from('lesson-materials').createSignedUrl(file.storagePath, 60);
  if (error || !data?.signedUrl) { alert(`Không thể mở tài liệu: ${error?.message || 'Không có quyền truy cập.'}`); return; }
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
};

const handleSubmitAssignment = async () => {
  if (!session || isSavingAssignment) return;
  if (includeExtra && !extraQuestion.trim()) {
    alert('Vui lòng nhập câu hỏi cho bài bổ sung.');
    return;
  }

  const lessonNumber = Number(session.chapterLesson.match(/Bài\s*(\d+)/i)?.[1] || session.sessionNumber || 0);
  const taskTypes: AssignmentType[] = [...selectedTypes, ...(includeExtra ? ['BO_SUNG' as const] : [])];
  const existingTypes = new Set(assignments.filter((a) => a.sessionId === session.id).map((a) => a.type));
  const missing = taskTypes.filter((type) => !existingTypes.has(type));
  if (!missing.length) {
    alert('Buổi học đã có đủ các phần bài tập được chọn.');
    return;
  }
  if (missing.some((type) => !dueDates[type])) {
    alert('Vui lòng chọn hạn nộp riêng cho từng phần bài tập chưa giao.');
    return;
  }

  setIsSavingAssignment(true);
  let saved = 0;
  try {
    for (const type of missing) {
      const label = type === 'SBT' ? 'SBT (300 điểm)' : type === 'SGK' ? 'SGK & vở chữ Mễ' : type === 'HOI_THOAI' ? 'Video bài khóa (3 đoạn)' : 'Bài bổ sung';
      const item: HomeworkAssignment = {
        id: `pending-${Date.now()}-${type}`,
        code: `HSK3-${session.id}-${type}`,
        type,
        chapter: 'Chương trình HSK3',
        lesson: session.chapterLesson,
        lessonNumber,
        title: `${session.chapterLesson} – ${label}`,
        hanziTitle: '',
        dueDate: dueDates[type],
        dueTimeText: '23:59',
        session: session.chapterLesson,
        sessionId: session.id,
        status: 'NOT_SUBMITTED',
        requirements: type === 'SBT' ? ['27 câu trắc nghiệm và 3 câu tự luận; tổng 300 điểm.']
          : type === 'SGK' ? ['Nộp ảnh bài SGK và vở chữ Mễ.']
          : type === 'HOI_THOAI' ? ['Nộp đủ video của 3 đoạn.']
          : [extraQuestion.trim()],
        teacherNote: type === 'BO_SUNG' ? extraQuestion.trim() : '',
      };
      await onAddAssignment(item);
      saved++;
    }
    setShowAssignmentForm(false);
    setIncludeExtra(false);
    setSelectedTypes([]);
    setExtraQuestion('');
    alert(`Đã giao ${saved} phần bài tập cho buổi học.`);
  } catch (error) {
    console.error('Lỗi giao bài tập:', error);
    alert(`Đã lưu ${saved}/${missing.length} phần. Kiểm tra danh sách rồi giao tiếp phần còn thiếu; hệ thống sẽ không tạo trùng phần đã có.`);
  } finally {
    setIsSavingAssignment(false);
  }
};

console.log('Danh sách accounts:', accounts);
console.log(
  'Học viên:',
  accounts.filter((account) => account.role === 'STUDENT')
);

if (!isOpen || !session) return null;

const status = getMaterialStatus(session);
const formattedDate = formatVietnameseDate(session.date);

const sessionAssignments = session
  ? assignments.filter((assignment) => assignment.sessionId === session.id)
  : [];
return (
  <>
      <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto">
        <div className="bg-surface-container-lowest rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col border border-surface-container-high my-auto max-h-[92vh]">
          {/* Header */}
          <div className="p-space-lg bg-surface-container-low border-b border-surface-container-high flex items-start justify-between shrink-0">
            <div className="flex items-start gap-space-sm">
              <span className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <span className="material-symbols-outlined text-[22px]">menu_book</span>
              </span>
              <div>
                <div className="flex items-center gap-space-xs flex-wrap mb-1">
                  {/* Session Type Badge */}
                  {session.type === 'MAKEUP' ? (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-label-sm text-[11px] font-bold">
                      Học bù
                    </span>
                  ) : session.type === 'CANCELLED' ? (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300 font-label-sm text-[11px] font-bold">
                      Đã nghỉ / Đã hủy
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary font-label-sm text-[11px] font-bold">
                      Buổi học chuẩn
                    </span>
                  )}

                  {/* Material Status Badge */}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] ${status.badgeClass}`}
                  >
                    <span className="material-symbols-outlined text-[15px]">{status.icon}</span>
                    <span>{status.label}</span>
                  </span>

                  {session.isConducted && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold border border-emerald-200">
                      ✓ Đã hoàn thành ca học
                    </span>
                  )}
                </div>

                <h2 className="font-headline-md text-headline-md text-primary font-bold">
                  {session.chapterLesson || 'Buổi học HSK3'}
                </h2>
                <div className="flex items-center gap-2 text-secondary text-xs mt-0.5">
                  <span className="font-semibold text-primary">{formattedDate}</span>
                  <span>•</span>
                  <span>
                    {session.startTime}
                    {session.endTime ? ` — ${session.endTime}` : ' (Giờ Việt Nam)'}
                  </span>
                </div>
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

          {/* Body Content */}
          <div className="p-space-lg overflow-y-auto flex flex-col gap-space-lg">
            {/* Quick Live Access Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm p-space-md rounded-xl bg-surface-container-low border border-surface-container-high">
              {/* Google Meet Button */}
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-secondary uppercase tracking-wider">Lớp trực tiếp</span>
                {session.googleMeetUrl ? (
                  <a
                    href={session.googleMeetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">video_camera_front</span>
                    <span>Vào học (Google Meet)</span>
                  </a>
                ) : (
                  <div className="w-full py-2.5 px-3 rounded-lg bg-surface-container text-secondary text-xs font-medium flex items-center justify-center gap-1.5 border border-surface-container-high">
                    <span className="material-symbols-outlined text-[16px]">videocam_off</span>
                    <span>Chưa có link Google Meet</span>
                  </div>
                )}
              </div>

              {/* Google Drive Video Button */}
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-secondary uppercase tracking-wider">Video xem lại</span>
                {session.googleDriveVideoUrl ? (
                  <button
                    type="button"
                    onClick={() => setShowVideoModal(true)}
                    className="w-full py-2.5 px-3 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">play_circle</span>
                    <span>Xem lại (Google Drive)</span>
                  </button>
                ) : (
                  <div className="w-full py-2.5 px-3 rounded-lg bg-surface-container text-secondary text-xs font-medium flex items-center justify-center gap-1.5 border border-surface-container-high">
                    <span className="material-symbols-outlined text-[16px]">no_meeting_room</span>
                    <span>Chưa có video xem lại</span>
                  </div>
                )}
              </div>
            </div>

            {/* Lesson Content Section */}
            <div>
              <span className="font-label-md text-label-md text-primary font-bold block mb-1.5">
                Nội dung chi tiết bài giảng:
              </span>
              {session.content && session.content.trim() ? (
                <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high text-xs text-on-surface leading-relaxed whitespace-pre-line font-body-md">
                  {session.content}
                </div>
              ) : (
                <div className="p-space-md rounded-xl bg-surface-container-low border border-dashed border-surface-container-high text-xs text-secondary italic">
                  Chưa có tóm tắt nội dung bài học. Giáo viên sẽ cập nhật trước giờ học.
                </div>
              )}
            </div>

            {/* Lecture Slide Section */}
            <div>
              <span className="font-label-md text-label-md text-primary font-bold block mb-1.5">
                Slide bài giảng chính:
              </span>
              {session.slideFile ? (
                (() => {
                  const meta = getFileFormatMeta(session.slideFile.name, session.slideFile.type);
                  return (
                    <div className="flex items-center justify-between p-space-sm px-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high shadow-xs">
                      <div className="flex items-center gap-2 truncate">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold border ${meta.color}`}>
                          {meta.shortLabel}
                        </span>
                        <div className="truncate">
                          <span className="font-bold text-xs text-primary truncate block">
                            {session.slideFile.name}
                          </span>
                          <span className="text-[10px] text-secondary">
                            Định dạng {meta.label} • Dung lượng: {session.slideFile.size || 'Tệp đính kèm'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => session.slideFile && void openMaterial(session.slideFile)}
                        className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-95 flex items-center gap-1 shrink-0"
                      >
                        <span className="material-symbols-outlined text-[15px]">download</span>
                        <span>Tải slide</span>
                      </button>
                    </div>
                  );
                })()
              ) : (
                <div className="p-space-md rounded-xl bg-surface-container-low border border-dashed border-surface-container-high text-xs text-secondary italic">
                  Chưa tải slide bài giảng.
                </div>
              )}
            </div>

            
{/* Supplementary Materials Section */}
<div>
  <div className="flex items-center justify-between mb-1.5">
    <span className="font-label-md text-label-md text-primary font-bold">
      Tài liệu bổ trợ & Bài tập (
      {(session.supplementaryFiles?.length || 0) + sessionAssignments.length}
      ):
    </span>
  </div>

  {/* Tài liệu bổ trợ */}
  {session.supplementaryFiles && session.supplementaryFiles.length > 0 && (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm mb-space-sm">
      {session.supplementaryFiles.map((file) => {
        const meta = getFileFormatMeta(file.name, file.type);
        return (
          <div
            key={file.id}
            className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-lowest border border-surface-container-high shadow-xs"
          >
            <div className="flex items-center gap-2 truncate">
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${meta.color}`}>
                {meta.shortLabel}
              </span>
              <div className="truncate">
                <span className="font-semibold text-xs text-primary truncate block" title={file.name}>
                  {file.name}
                </span>
                <span className="text-[10px] text-secondary">
                  {file.size || 'Tài liệu'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void openMaterial(file)}
              className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-container transition-colors shrink-0"
              title="Tải về máy"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
            </button>
          </div>
        );
      })}
    </div>
  )}

  {/* Bài tập được giao */}
  {sessionAssignments.length > 0 && (
    <div className="flex flex-col gap-space-sm">
      {sessionAssignments.map((assignment) => (
        <div
          key={assignment.id}
          className="p-3 rounded-xl bg-surface-container-lowest border border-surface-container-high"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-sm text-primary">
              {assignment.title}
            </span>
            <span className="text-[10px] font-bold text-primary bg-surface-container px-2 py-1 rounded-lg shrink-0">
              {assignment.type}
            </span>
          </div>

          <div className="mt-1 text-xs text-secondary">
            Hạn nộp: {assignment.dueDate || 'Chưa đặt hạn'}
          </div>

          {assignment.requirements?.length > 0 && (
            <ul className="mt-2 text-xs text-secondary list-disc pl-4">
              {assignment.requirements.map((requirement, index) => (
                <li key={index}>{requirement}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  )}

  {/* Không có tài liệu hoặc bài tập */}
  {(!session.supplementaryFiles || session.supplementaryFiles.length === 0) &&
    sessionAssignments.length === 0 && (
      <div className="p-space-md rounded-xl bg-surface-container-low border border-dashed border-surface-container-high text-xs text-secondary italic">
        Không có tài liệu bổ sung hoặc bài tập cho buổi học này.
      </div>
    )}
</div>
</div>
{/* Giao bài tập */}
{isTeacher && (
  <div className="border-t border-surface-container-high p-space-lg">
    <div className="flex items-center justify-between mb-3">
      <div>
        <h3 className="text-sm font-bold text-primary">Bài tập buổi học</h3>
        <p className="text-xs text-secondary mt-1">
          Giao bài tập cho học viên sau buổi học
        </p>
      </div>

      <button
        type="button"
        onClick={() => setShowAssignmentForm((prev) => !prev)}
        className="px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
      >
        {showAssignmentForm ? 'Đóng' : '+ Giao bài tập'}
      </button>
    </div>

    {showAssignmentForm && (
      <div className="flex flex-col gap-3 p-3 rounded-xl bg-surface-container-low">
        <p className="text-sm font-semibold">Chọn phần bài tập muốn giao cho buổi học</p>
        {(['SBT', 'SGK', 'HOI_THOAI'] as AssignmentType[]).map((type) => {
          const existing = sessionAssignments.find((item) => item.type === type);
          return (
            <div key={type} className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex flex-1 items-center gap-2 min-w-[220px]">
                <input type="checkbox" disabled={!!existing || isSavingAssignment}
                  checked={!!existing || selectedTypes.includes(type)}
                  onChange={(e) => setSelectedTypes((prev) => e.target.checked
                    ? [...prev, type] : prev.filter((item) => item !== type))} />
                <span>{type === 'SBT' ? 'SBT: 27 trắc nghiệm + 3 tự luận (300 điểm)' : type === 'SGK' ? 'SGK và vở chữ Mễ' : 'Video bài khóa: 3 đoạn'}
                  {existing && <span className="text-emerald-700"> · Đã giao</span>}</span>
              </label>
              {existing ? (
                <button type="button" disabled={!!deletingAssignmentId || isSavingAssignment}
                  onClick={() => void handleDeleteAssignment(existing)}
                  className="px-3 py-2 rounded-lg border border-red-300 text-red-700 disabled:opacity-50">
                  {deletingAssignmentId === existing.id ? 'Đang xóa...' : 'Xóa bài đã giao'}
                </button>
              ) : (
                <input type="date" aria-label={`Hạn nộp ${type}`} disabled={!selectedTypes.includes(type)} value={dueDates[type]}
                  onChange={(e) => setDueDates((prev) => ({ ...prev, [type]: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-surface-container-high bg-surface-container-lowest disabled:opacity-50" />
              )}
            </div>
          );
        })}
        {sessionAssignments.some((item) => item.type === 'BO_SUNG') ? <div className="flex items-center justify-between gap-3 text-sm text-emerald-700"><span>Bài bổ sung đã được giao cho buổi học này.</span><button type="button" disabled={!!deletingAssignmentId || isSavingAssignment} onClick={() => void handleDeleteAssignment(sessionAssignments.find((item) => item.type === 'BO_SUNG')!)} className="px-3 py-2 rounded-lg border border-red-300 text-red-700 disabled:opacity-50">Xóa bài đã giao</button></div> : <label className="text-sm flex items-center gap-2">
          <input type="checkbox" checked={includeExtra} onChange={(e) => setIncludeExtra(e.target.checked)} />
          Giao thêm bài bổ sung (học viên trả lời bằng chữ)
        </label>}
        {includeExtra && !sessionAssignments.some((item) => item.type === 'BO_SUNG') && (
          <div className="flex flex-col gap-2">
            <textarea value={extraQuestion} onChange={(e) => setExtraQuestion(e.target.value)}
              placeholder="Câu hỏi bổ sung để học viên trả lời bằng văn bản" rows={2}
              className="w-full px-3 py-2 rounded-lg border border-surface-container-high bg-surface-container-lowest text-sm" />
            <label className="text-sm">Hạn nộp bài bổ sung
              <input type="date" value={dueDates.BO_SUNG}
                onChange={(e) => setDueDates((prev) => ({ ...prev, BO_SUNG: e.target.value }))}
                className="ml-2 px-3 py-2 rounded-lg border border-surface-container-high bg-surface-container-lowest" />
            </label>
          </div>
        )}
        <p className="text-xs text-secondary">Chỉ những phần đã chọn và chưa giao mới được tạo. Bài có lượt nộp sẽ không thể xóa.</p>
        <button type="button" disabled={isSavingAssignment} onClick={handleSubmitAssignment}
          className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold disabled:opacity-50">
          {isSavingAssignment ? 'Đang lưu...' : 'Lưu và giao các phần bài tập'}
        </button>
      </div>
    )}
  </div>
)}
{/* Attendance - Chỉ giáo viên được điểm danh */}
{isTeacher && (
  <div className="border-t border-surface-container-high shrink-0">
    <button
      type="button"
      onClick={() => setShowAttendance((prev) => !prev)}
      className="w-full px-space-lg py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors"
    >
      <div className="text-left">
        <h3 className="text-sm font-bold text-primary">
          Điểm danh học viên
        </h3>
        <p className="text-xs text-secondary mt-0.5">
          {accounts.filter(
            (account) =>
              account.role === 'STUDENT' &&
              account.status === 'ACTIVE'
          ).length} học viên
          {' • '}
          {showAttendance ? 'Nhấn để thu gọn' : 'Nhấn để mở danh sách điểm danh'}
        </p>
      </div>

      <span className="material-symbols-outlined text-secondary">
        {showAttendance ? 'expand_less' : 'expand_more'}
      </span>
    </button>

    {showAttendance && (
      <div className="px-space-lg pb-space-md max-h-64 overflow-y-auto">
        <div className="space-y-2">
          {accounts
            .filter(
              (account) =>
                account.role === 'STUDENT' &&
                account.status === 'ACTIVE'
            )
            .map((student) => {
              const attendanceStatus =
                attendanceRecords[student.id]?.[session.id];

              const attendanceOptions: {
                value: AttendanceStatus;
                label: string;
              }[] = [
                { value: 'PRESENT', label: 'Có mặt' },
                { value: 'LATE', label: 'Đi muộn' },
                { value: 'EXCUSED', label: 'Có phép' },
                { value: 'UNEXCUSED', label: 'Không phép' },
              ];

              return (
                <div
  key={student.id}
  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-surface-container-high last:border-0"
>
  <span className="text-sm font-medium text-primary">
    {student.name}
  </span>

  <div className="flex flex-wrap gap-1.5">
    {attendanceOptions.map((option) => (
      <button
        key={option.value}
        type="button"
        onClick={() =>
          onUpdateAttendance(
            student.id,
            session.id,
            option.value
          )
        }
        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
          attendanceStatus === option.value
            ? 'bg-primary text-on-primary border-primary'
            : 'bg-surface-container-low text-secondary border-surface-container-high hover:bg-surface-container-high'
        }`}
      >
        {option.label}
      </button>
    ))}

    {attendanceStatus && (
      <button
        type="button"
        onClick={() => {
          if (
            window.confirm(
              `Bạn có chắc muốn bỏ điểm danh của ${student.name}?`
            )
          ) {
            onDeleteAttendance(student.id, session.id);
          }
        }}
        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
      >
        Bỏ điểm danh
      </button>
    )}
  </div>
</div>
              );
            })}
        </div>
      </div>
    )}
  </div>
)}

          {/* Footer Actions */}
          <div className="p-space-md bg-surface-container-low border-t border-surface-container-high flex items-center justify-between shrink-0">
            <span className="text-secondary text-xs">
              {isTeacher ? 'Quyền giảng viên: Được tạo, chỉnh sửa và gán link' : 'Học viên: Được xem và tải tài liệu'}
            </span>
            <div className="flex items-center gap-space-sm">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-secondary hover:bg-surface-container-high transition-colors"
              >
                Đóng
              </button>
              {isTeacher && onEdit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(session);
                  }}
                  className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-opacity flex items-center gap-1.5 shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">edit</span>
                  <span>Chỉnh sửa buổi học</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Google Drive Replay Video Modal (Requirement 6) */}
      {showVideoModal && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-2xl border border-surface-container flex flex-col gap-space-md">
            <div className="flex items-center justify-between pb-space-xs border-b border-surface-container">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-[22px]">play_circle</span>
                <span className="font-headline-sm text-headline-sm text-primary font-bold">
                  Video xem lại bài giảng
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                className="p-1 rounded-lg text-secondary hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-2">
              <span className="font-label-md text-label-md text-primary font-bold">
                {session.chapterLesson}
              </span>
              <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed text-xs">
                Video được lưu trữ an toàn trên Google Drive của Quỳnh Anh Chinese. Bạn có thể mở video trong tab mới để xem lại bài giảng.
              </p>
              <div className="p-2 rounded bg-surface-container-lowest border border-surface-container text-xs font-mono text-secondary truncate">
                {session.googleDriveVideoUrl}
              </div>
            </div>

            <div className="flex items-center justify-end gap-space-sm pt-space-xs">
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                className="px-space-md py-2 rounded-lg bg-surface-container text-secondary text-xs font-semibold"
              >
                Đóng
              </button>
              <a
                href={session.googleDriveVideoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-space-md py-2 rounded-lg bg-primary text-on-primary text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95"
              >
                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                <span>Mở video trên Google Drive</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
