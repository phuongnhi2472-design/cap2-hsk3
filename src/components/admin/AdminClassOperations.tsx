import React, { useState } from 'react';
import {
  UserAccount,
  LessonSession,
  HomeworkAssignment,
} from '../../types';
import { LessonRoadmapManager } from '../sessions/LessonRoadmapManager';

interface AdminClassOperationsProps {
  role?: 'ADMIN' | 'TEACHER';
  accounts: UserAccount[];
  sessions: LessonSession[];
  assignments: HomeworkAssignment[];
  attendanceRecords: Record<
  string,
  Record<string, 'PRESENT' | 'LATE' | 'EXCUSED' | 'UNEXCUSED'>
  >;
  onSaveSession: (session: LessonSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onAddAssignment: (assignment: HomeworkAssignment) => Promise<void>;  
  onUpdateAttendance: (
  studentId: string,
  sessionId: string,
  status: 'PRESENT' | 'LATE' | 'EXCUSED' | 'UNEXCUSED'
) => void;
}

interface ClassInfo {
  id: string;
  name: string;
  teacherName: string;
  schedule: string;
  roomOrLink: string;
  maxStudents: number;
}

export const AdminClassOperations: React.FC<AdminClassOperationsProps> = ({
  role = 'ADMIN',
  accounts,
  sessions,
  assignments,
  attendanceRecords,
  onSaveSession,
  onDeleteSession,
  onAddAssignment,
  onUpdateAttendance,
}) => {
  const teachers = accounts.filter((a) => a.role === 'TEACHER');
  const students = accounts.filter((a) => a.role === 'STUDENT');

  const [classInfo, setClassInfo] = useState<ClassInfo>({
    id: 'HSK3-K01',
    name: 'Lớp HSK3 Cấp tốc K01',
    teacherName: teachers[0]?.name || 'Chưa phân công',
    schedule: 'Thứ Hai & Thứ Sáu • 21:00 – 22:30',
    roomOrLink: 'https://zoom.us/j/9823412091',
    maxStudents: 8,
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  // Modal: Edit Class
  const [isEditClassOpen, setIsEditClassOpen] = useState(false);
  const [editClassForm, setEditClassForm] = useState<ClassInfo>(classInfo);

  // Modal: Add Session
  const [isAddSessionOpen, setIsAddSessionOpen] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionDate, setSessionDate] = useState('2026-11-06');
  const [sessionStart, setSessionStart] = useState('21:00');
  const [sessionEnd, setSessionEnd] = useState('22:30');
  const [sessionChapter, setSessionChapter] = useState('Chương 1: Khởi động & Củng cố nền tảng');
  const [sessionMaterialName, setSessionMaterialName] = useState('');

  // Modal: Add Assignment
  const [isAddAssignmentOpen, setIsAddAssignmentOpen] = useState(false);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignLesson, setAssignLesson] = useState('Bài 1: Khởi động HSK3');
  const [assignType, setAssignType] = useState<'SBT' | 'SGK' | 'HOI_THOAI' | 'BO_SUNG'>('SBT');
  const [assignDueDate, setAssignDueDate] = useState('2026-11-10');
  const [assignNote, setAssignNote] = useState('');

  // Buổi gốc đã chuyển lịch không được điểm danh; chọn buổi học ở ngày mới.
  const attendanceSessions = sessions.filter((session) =>
    session.type !== 'CANCELLED' && session.type !== 'RESCHEDULED'
  );

  // Selected session for attendance
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    attendanceSessions[0]?.id || ''
  );

  React.useEffect(() => {
    if (!attendanceSessions.some((session) => session.id === selectedSessionId)) {
      setSelectedSessionId(attendanceSessions[0]?.id || '');
    }
  }, [sessions, selectedSessionId]);

  const handleSaveClassInfo = (e: React.FormEvent) => {
    e.preventDefault();
    setClassInfo(editClassForm);
    setIsEditClassOpen(false);
    showToast(`Đã cập nhật thông tin lớp ${editClassForm.id}`);
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionTitle.trim()) return;
    const nextNum = sessions.length + 1;
    const supplementaryFiles = sessionMaterialName.trim()
      ? [
          {
            id: `mat-${Date.now()}`,
            name: sessionMaterialName.trim(),
            type: 'SLIDE_PDF' as const,
            size: '2.4 MB',
          },
        ]
      : [];

    const newSession: LessonSession = {
      id: `lesson-${Date.now()}`,
      date: sessionDate,
      startTime: sessionStart,
      endTime: sessionEnd,
      type: 'REGULAR',
      status: 'UPCOMING',
      sessionNumber: nextNum,
      title: sessionTitle.trim(),
      chapterLesson: sessionChapter,
      content: '',
      supplementaryFiles,
      googleMeetUrl: classInfo.roomOrLink,
      hasCustomContent: true,
    };

    onSaveSession(newSession);
    setSelectedSessionId(newSession.id);
    setSessionTitle('');
    setSessionMaterialName('');
    setIsAddSessionOpen(false);
    showToast(`Đã thêm buổi học mới: ${newSession.title}`);
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTitle.trim()) return;
    const nextNum = assignments.length + 1;
    const newAssignment: HomeworkAssignment = {
      id: `bt-${Date.now()}`,
      code: `${classInfo.id}-BT${nextNum < 10 ? `0${nextNum}` : nextNum}`,
      type: assignType,
      chapter: 'Chương trình HSK3 Chuẩn',
      lesson: assignLesson,
      lessonNumber: nextNum,
      title: assignTitle.trim(),
      hanziTitle: `第${nextNum}课 作业`,
      dueDate: assignDueDate,
      dueTimeText: `Hạn nộp: ${assignDueDate} (Chưa có ai nộp)`,
      session: `Buổi ${nextNum < 10 ? `0${nextNum}` : nextNum}`,
      status: 'NOT_SUBMITTED',
      requirements: [assignNote.trim() || 'Hoàn thành bài tập đúng hạn.'],
      teacherNote: assignNote.trim() || undefined,
    };

    onAddAssignment(newAssignment);
    setAssignTitle('');
    setAssignNote('');
    setIsAddAssignmentOpen(false);
    showToast(`Đã đăng bài tập "${newAssignment.title}" (Trạng thái: Chưa có ai nộp)`);
  };

  const handleAttachMaterialToSession = (session: LessonSession) => {
    const fileName = `Tai_lieu_Buoi_${session.sessionNumber || 1}.pdf`;
    const newMat = {
      id: `mat-${Date.now()}`,
      name: fileName,
      type: 'SLIDE_PDF' as const,
      size: '1.8 MB',
    };
    onSaveSession({
      ...session,
      supplementaryFiles: [...(session.supplementaryFiles || []), newMat],
    });
    showToast(`Đã đính kèm tài liệu "${fileName}" vào ${session.title}`);
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Header Banner */}
      <div className="w-full bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-space-md border border-surface-container-high/60">
        <div>
          <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider font-semibold">
            Vận Hành Lớp Học (Class Operations)
          </span>
          <h1 className="font-headline-lg text-headline-lg text-primary mt-1 font-bold">
            Quản Lý Lớp & Lộ Trình Giảng Dạy
          </h1>
          <p className="font-body-md text-body-md text-secondary">
            Điều phối thông tin lớp học, lịch trình buổi học, tài liệu, bài tập và điểm danh học viên
          </p>
        </div>

        {role === 'TEACHER' && (
          <div className="flex flex-wrap items-center gap-space-sm">
            <button
              type="button"
              onClick={() => setIsAddSessionOpen(true)}
              className="px-space-md py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-space-xs shadow-sm transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Thêm buổi học</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAddAssignmentOpen(true)}
              className="px-space-md py-2.5 rounded-xl bg-secondary-container hover:bg-secondary-container/80 text-on-secondary-container font-label-md text-label-md font-semibold flex items-center gap-space-xs shadow-xs transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">assignment_add</span>
              <span>Đăng bài tập</span>
            </button>
          </div>
        )}
      </div>

      {/* KHỐI 1: Card thông tin lớp học */}
      <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md">
        <div className="flex flex-wrap items-center justify-between gap-space-sm border-b border-surface-container-high/60 pb-space-md">
          <div className="flex items-center gap-space-sm">
            <div className="w-11 h-11 rounded-xl bg-primary-container text-on-primary flex items-center justify-center font-headline-sm font-bold">
              {classInfo.id.slice(0, 4)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-headline-md text-headline-md text-primary font-bold">
                  {classInfo.id} — {classInfo.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-label-sm text-label-sm font-semibold">
                  Đang vận hành
                </span>
              </div>
              <p className="font-label-sm text-label-sm text-secondary mt-0.5">
                Sĩ số hiện tại: {students.length} / {classInfo.maxStudents} học viên
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditClassForm(classInfo);
              setIsEditClassOpen(true);
            }}
            className="px-space-md py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary font-label-md text-label-md font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">edit</span>
            <span>Chỉnh sửa lớp</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
          <div className="p-space-md rounded-xl bg-surface-container-low border border-surface-container-high/50">
            <span className="font-label-sm text-label-sm text-secondary font-semibold flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">co_present</span>
              Giảng viên phụ trách
            </span>
            <p className="font-headline-sm text-headline-sm text-primary font-bold mt-1">
              {teachers[0]?.name || classInfo.teacherName}
            </p>
          </div>

          <div className="p-space-md rounded-xl bg-surface-container-low border border-surface-container-high/50">
            <span className="font-label-sm text-label-sm text-secondary font-semibold flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
              Lịch học cố định
            </span>
            <p className="font-headline-sm text-headline-sm text-primary font-bold mt-1">
              {classInfo.schedule}
            </p>
          </div>
        </div>
      </section>

      {/* KHỐI 2: Lộ trình & Buổi học (Dynamic State Management) */}
      <LessonRoadmapManager
        role={role}
        sessions={sessions}
        assignments={assignments}
        onSaveSession={onSaveSession}
        onDeleteSession={onDeleteSession}
        onAddAssignment={onAddAssignment}
      />
      {/* KHỐI 3: Bảng danh sách học viên lớp kèm Điểm danh theo từng buổi học */}
      <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md">
        <div className="flex flex-wrap items-center justify-between gap-space-sm">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
              Danh Sách Học Viên & Điểm Danh Theo Buổi ({students.length} học viên)
            </h2>
            <p className="font-label-sm text-label-sm text-secondary">
              Chọn buổi học để cập nhật trạng thái chuyên cần của từng học viên
            </p>
          </div>

          {attendanceSessions.length > 0 && (
            <div className="flex items-center gap-2">
              <label className="font-label-sm text-label-sm text-secondary font-semibold">
                Buổi điểm danh:
              </label>
              <select
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-surface-container-high font-label-md text-label-md text-primary font-semibold"
              >
                {attendanceSessions.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    Buổi {idx + 1}: {s.title} ({s.date})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {students.length === 0 ? (
          <div className="p-space-lg rounded-xl bg-surface-container-low text-center font-body-md text-body-md text-secondary">
            Chưa có học viên nào trong lớp. Vui lòng cấp tài khoản Học viên ở mục <strong>Quản lý tài khoản</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container-low text-secondary font-label-sm text-label-sm uppercase tracking-wider border-b border-surface-container-high">
                  <th className="py-3 px-4">Mã HV</th>
                  <th className="py-3 px-4">Họ và tên</th>
                  <th className="py-3 px-4">Email / Liên hệ</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Điểm danh buổi học</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-high/50 font-body-md text-body-md">
                {students.map((st) => {
                  const attVal = selectedSessionId
                    ? attendanceRecords[st.id]?.[selectedSessionId]
                    : undefined;
                  return (
                    <tr key={st.id} className="hover:bg-surface-container-low/60">
                      <td className="py-3 px-4 font-mono font-bold text-primary">{st.id}</td>
                      <td className="py-3 px-4 font-semibold text-primary">{st.name}</td>
                      <td className="py-3 px-4 text-secondary font-mono text-label-md">
                        {st.email}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${
                            st.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-600'
                          }`}
                        >
                          {st.status === 'ACTIVE' ? 'Đang học' : 'Tạm khóa'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!selectedSessionId ? (
                          <span className="font-label-sm text-label-sm text-outline-variant">
                            Chưa có buổi học
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {([
                            { value: 'PRESENT', label: 'Có mặt', active: 'bg-emerald-600 text-white' },
                            { value: 'LATE', label: 'Đi muộn', active: 'bg-amber-500 text-white' },
                            { value: 'EXCUSED', label: 'Có phép', active: 'bg-blue-600 text-white' },
                            { value: 'UNEXCUSED', label: 'Không phép', active: 'bg-red-600 text-white' },
                          ] as const).map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                onUpdateAttendance(
                                  st.id,
                                  selectedSessionId!,
                                  option.value as 'PRESENT' | 'LATE' | 'EXCUSED' | 'UNEXCUSED'
                                );
                                showToast(`Đã điểm danh ${option.label} cho ${st.name}`);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                attVal === option.value
                                  ? option.active
                                  : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal: Chỉnh sửa lớp */}
      {isEditClassOpen && (
        <div className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-xs flex items-center justify-center p-space-md">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-xl border border-surface-container-high">
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold mb-space-md">
              Chỉnh sửa thông tin lớp học
            </h3>
            <form onSubmit={handleSaveClassInfo} className="flex flex-col gap-space-sm">
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tên lớp học
                </label>
                <input
                  type="text"
                  value={editClassForm.name}
                  onChange={(e) =>
                    setEditClassForm({ ...editClassForm, name: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                  required
                />
              </div>
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Giảng viên phụ trách
                </label>
                <input
                  type="text"
                  value={editClassForm.teacherName}
                  onChange={(e) =>
                    setEditClassForm({ ...editClassForm, teacherName: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                  required
                />
              </div>
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Lịch học cố định
                </label>
                <input
                  type="text"
                  value={editClassForm.schedule}
                  onChange={(e) =>
                    setEditClassForm({ ...editClassForm, schedule: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 mt-space-md">
                <button
                  type="button"
                  onClick={() => setIsEditClassOpen(false)}
                  className="px-4 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md font-semibold"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Thêm buổi học */}
      {isAddSessionOpen && (
        <div className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-xs flex items-center justify-center p-space-md">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-xl border border-surface-container-high">
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold mb-space-md">
              Thêm buổi học mới
            </h3>
            <form onSubmit={handleCreateSession} className="flex flex-col gap-space-sm">
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tên buổi học
                </label>
                <input
                  type="text"
                  placeholder="VD: Buổi 01: Khởi động ngữ âm & Từ vựng HSK3"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Ngày học
                  </label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                    required
                  />
                </div>
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Bắt đầu
                  </label>
                  <input
                    type="time"
                    value={sessionStart}
                    onChange={(e) => setSessionStart(e.target.value)}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                    required
                  />
                </div>
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Kết thúc
                  </label>
                  <input
                    type="time"
                    value={sessionEnd}
                    onChange={(e) => setSessionEnd(e.target.value)}
                    className="w-full mt-1 px-2 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Đính kèm tài liệu (tùy chọn)
                </label>
                <input
                  type="text"
                  placeholder="VD: Slide_Buoi_01.pdf"
                  value={sessionMaterialName}
                  onChange={(e) => setSessionMaterialName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                />
              </div>
              <div className="flex justify-end gap-2 mt-space-md">
                <button
                  type="button"
                  onClick={() => setIsAddSessionOpen(false)}
                  className="px-4 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md font-semibold"
                >
                  Lưu buổi học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Đăng bài tập */}
      {isAddAssignmentOpen && (
        <div className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-xs flex items-center justify-center p-space-md">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-xl border border-surface-container-high">
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold mb-space-md">
              Đăng bài tập mới
            </h3>
            <form onSubmit={handleCreateAssignment} className="flex flex-col gap-space-sm">
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Tiêu đề bài tập
                </label>
                <input
                  type="text"
                  placeholder="VD: Bài tập SBT Bài 1 (Thang 300)"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Loại bài tập
                  </label>
                  <select
                    value={assignType}
                    onChange={(e) =>
                      setAssignType(
                        e.target.value as 'SBT' | 'SGK' | 'HOI_THOAI' | 'BO_SUNG'
                      )
                    }
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                  >
                    <option value="SBT">SBT (Thang 300)</option>
                    <option value="SGK">Sách giáo khoa</option>
                    <option value="HOI_THOAI">Ghi âm hội thoại</option>
                    <option value="BO_SUNG">Bài tập bổ sung</option>
                  </select>
                </div>
                <div>
                  <label className="font-label-sm text-label-sm text-secondary font-semibold">
                    Hạn nộp
                  </label>
                  <input
                    type="date"
                    value={assignDueDate}
                    onChange={(e) => setAssignDueDate(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="font-label-sm text-label-sm text-secondary font-semibold">
                  Ghi chú hướng dẫn
                </label>
                <textarea
                  rows={2}
                  placeholder="Nhập hướng dẫn làm bài cho học viên..."
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high"
                />
              </div>
              <div className="flex justify-end gap-2 mt-space-md">
                <button
                  type="button"
                  onClick={() => setIsAddAssignmentOpen(false)}
                  className="px-4 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md font-semibold"
                >
                  Đăng bài tập
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-primary text-on-primary px-space-md py-space-sm rounded-xl shadow-lg border border-primary-container flex items-center gap-space-sm">
          <span className="material-symbols-outlined text-tertiary-fixed text-[22px] shrink-0">
            check_circle
          </span>
          <p className="font-label-md text-label-md leading-snug flex-1">{toastMessage}</p>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-on-primary/70 hover:text-on-primary p-1 rounded-lg"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
};
