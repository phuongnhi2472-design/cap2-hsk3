import React, { useState } from 'react';
import type {
  LessonSession,
  UserAccount,
  HomeworkAssignment,
} from '../../types';
import {
  calculateMonthStats,
  formatVietnameseDate,
  getFileFormatMeta,
  getMaterialStatus,
  getSessionsForMonth,
} from '../../utils/scheduleHelper';
import {
  calculateMonthlySessionStats,
  getMonthDateRange,
  getVietnamCurrentYearMonth,
} from '../../utils/monthStatsHelper';
import { MonthSelectorBanner } from '../common/MonthSelectorBanner';
import { SessionModal } from './SessionModal';
import { SessionDetailModal } from './SessionDetailModal';

type AttendanceStatus =
  | 'PRESENT'
  | 'LATE'
  | 'EXCUSED'
  | 'UNEXCUSED';

interface SessionScheduleCalendarProps {
  sessions: LessonSession[];
  assignments: HomeworkAssignment[];
  onAddAssignment: (assignment: HomeworkAssignment) => Promise<void>;
  onDeleteAssignment: (assignment: HomeworkAssignment) => Promise<void>;
  onSaveSession: (session: LessonSession) => void;
  isTeacher: boolean;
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
export const SessionScheduleCalendar: React.FC<SessionScheduleCalendarProps> = ({
  sessions,
  assignments,
  onAddAssignment,
  onDeleteAssignment,
  onSaveSession,
  isTeacher,
  accounts,
  attendanceRecords,
  onUpdateAttendance,
  onDeleteAttendance,

}) => {
  
  // Selected Month State: YYYY-MM (default to 2026-11 per requirement)
  const [selectedYearMonth, setSelectedYearMonth] = useState<string>('2026-11');
  const [calendarViewMode, setCalendarViewMode] = useState<'both' | 'calendar' | 'list'>('both');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<LessonSession | null>(null);
  const [initialSlotDate, setInitialSlotDate] = useState<string | undefined>();
  const [initialSlotTime, setInitialSlotTime] = useState<string | undefined>();
  const [viewingDetailSession, setViewingDetailSession] = useState<LessonSession | null>(null);

  // Month Statistics based on official calculation helper (Rule 2 & 3)
  const monthStats = calculateMonthlySessionStats(sessions, selectedYearMonth);
  const monthSessions = getSessionsForMonth(sessions, selectedYearMonth);
  const activeSessionCount = monthSessions.filter(
    (session) => session.type !== 'CANCELLED' && session.type !== 'RESCHEDULED'
  ).length;

  // Dynamic range & display title
  const { displayMonthTitle, formattedRange } = getMonthDateRange(selectedYearMonth);

  // Calendar Days calculation for the selected month
  const [yearStr, monthStr] = selectedYearMonth.split('-');
  const yearNum = parseInt(yearStr, 10);
  const monthNum = parseInt(monthStr, 10);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const firstDayOfWeek = new Date(yearNum, monthNum - 1, 1).getDay(); // 0 is Sunday, 1 is Monday...
  // Adjust so Monday is 0, Sunday is 6
  const adjustedFirstDay = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

  // Calendar cells
  const calendarDays = [];
  // Empty padding cells before first day
  for (let i = 0; i < adjustedFirstDay; i++) {
    calendarDays.push({ isEmpty: true, day: 0 });
  }
  // Days of month
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${yearStr}-${monthStr}-${d < 10 ? `0${d}` : d}`;
    const dateObj = new Date(yearNum, monthNum - 1, d);
    const dayOfWeek = dateObj.getDay();

    // Find any existing session on this date
    const daySessions = sessions.filter((s) => s.date === dateStr);

    calendarDays.push({
      isEmpty: false,
      day: d,
      dateStr,
      dayOfWeek,
      daySessions,
    });
  }

  const handleDaySlotClick = (dateStr: string, session?: LessonSession) => {
    if (session) {
      setViewingDetailSession(session);
    } else if (isTeacher) {
      // Create new session pre-filled with this date and default 21:00
      setEditingSession(null);
      setInitialSlotDate(dateStr);
      setInitialSlotTime('21:00');
      setIsCreateModalOpen(true);
    } else {
      alert(`Ngày ${formatVietnameseDate(dateStr)} chưa có buổi học nào được xếp lịch.`);
    }
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* 1. Header Banner */}
      <section className="relative w-full rounded-2xl bg-surface-container-lowest p-space-lg md:p-space-xl shadow-sm border border-surface-container-high/60 overflow-hidden">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-secondary-container/20 blur-3xl pointer-events-none"></div>
        <div className="absolute right-32 bottom-0 w-64 h-64 rounded-full bg-tertiary-fixed/30 blur-2xl pointer-events-none"></div>

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-space-lg">
          <div className="flex flex-col gap-1 max-w-2xl">
            <div className="flex items-center flex-wrap gap-space-xs mb-1">
              <span className="px-2.5 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-sm text-label-sm font-semibold tracking-wide">
                LỚP HSK3 THỬ NGHIỆM K01
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
                Lịch cố định: T2 & T6 • 21:00 (GMT+7)
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold">
                Bắt đầu từ Chương 7
              </span>
            </div>

            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
              Buổi học và tài liệu
            </h1>
            <p className="font-body-md text-body-md text-secondary leading-relaxed">
              Theo dõi lịch học cố định, trạng thái cập nhật tài liệu tự động và truy cập trực tiếp Google Meet & video bài giảng.
            </p>
          </div>

          {/* Teacher Create Action */}
          <div className="flex flex-wrap items-center gap-space-sm self-start lg:self-center">
            {isTeacher && (
              <button
                type="button"
                onClick={() => {
                  setEditingSession(null);
                  setInitialSlotDate(undefined);
                  setInitialSlotTime('21:00');
                  setIsCreateModalOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add_circle</span>
                <span>Tạo buổi học</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Month Selector & Range Banner (Rule 1: Dynamic month selection & Vietnam timezone) */}
      <MonthSelectorBanner
        selectedYearMonth={selectedYearMonth}
        onChangeYearMonth={(ym) => setSelectedYearMonth(ym)}
        title={displayMonthTitle}
        badgeText="LỚP HSK3 K01"
      />

      {/* 2. Monthly Automated Statistics (Rule 2 & 3) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-space-md">
        {/* Card 1: Số buổi dự kiến */}
        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
              Số buổi dự kiến
            </span>
            <span className="material-symbols-outlined text-primary text-[20px]">calendar_month</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-display-lg text-2xl md:text-3xl font-bold text-primary">
              {monthStats.expectedSessions}
            </span>
            <span className="text-xs text-secondary font-medium">buổi cố định</span>
          </div>
          <p className="text-[11px] text-secondary mt-1">Thứ Hai & Thứ Sáu hàng tuần</p>
        </div>

        {/* Card 2: Số buổi đã học */}
        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm text-emerald-800 uppercase font-semibold">
              Số buổi đã học
            </span>
            <span className="material-symbols-outlined text-emerald-700 text-[20px]">task_alt</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-display-lg text-2xl md:text-3xl font-bold text-emerald-700">
              {monthStats.conductedSessions}
            </span>
            <span className="text-xs text-secondary font-medium">buổi thực tế</span>
          </div>
          <p className="text-[11px] text-secondary mt-1">Buổi thường & học bù đã diễn ra</p>
        </div>

        {/* Card 3: Buổi học bù */}
        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm text-amber-800 uppercase font-semibold">
              Buổi học bù
            </span>
            <span className="material-symbols-outlined text-amber-600 text-[20px]">published_with_changes</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-display-lg text-2xl md:text-3xl font-bold text-amber-700">
              {monthStats.makeupStats.totalValid}
            </span>
            <span className="text-xs text-secondary font-medium">buổi bù</span>
          </div>
          <p className="text-[11px] text-secondary mt-1">
            {monthStats.makeupStats.conducted} buổi đã học • Tránh đếm trùng
          </p>
        </div>

        {/* Card 4: Buổi đã nghỉ / hủy */}
        <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="font-label-sm text-label-sm text-slate-700 uppercase font-semibold">
              Buổi đã nghỉ / hủy
            </span>
            <span className="material-symbols-outlined text-slate-600 text-[20px]">event_busy</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-display-lg text-2xl md:text-3xl font-bold text-slate-700">
              {monthStats.cancelledSessions}
            </span>
            <span className="text-xs text-secondary font-medium">buổi hoãn</span>
          </div>
          <p className="text-[11px] text-secondary mt-1">Đã hoãn • Hiển thị nhãn xám</p>
        </div>
      </section>

      {/* 3. Color Rules Legend Bar */}
      <section className="bg-surface-container-low/70 p-space-md rounded-xl border border-surface-container-high flex flex-wrap items-center justify-between gap-space-sm text-xs">
        <div className="flex items-center gap-space-md flex-wrap">
          <span className="font-bold text-primary">Quy tắc đánh dấu màu:</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-700"></span>
            <span className="text-secondary font-medium">Tích xanh: Đã cập nhật tài liệu</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span>
            <span className="text-secondary font-medium">Đỏ: Đã đến giờ nhưng chưa có tài liệu</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600"></span>
            <span className="text-secondary font-medium">Xanh dương: Sắp diễn ra (chưa đến giờ)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
            <span className="text-secondary font-medium">Xám: Buổi nghỉ / Đã chuyển lịch</span>
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-surface-container p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setCalendarViewMode('both')}
            className={`px-2.5 py-1 rounded text-xs font-semibold ${
              calendarViewMode === 'both' ? 'bg-primary text-on-primary' : 'text-secondary hover:text-primary'
            }`}
          >
            Lịch & Danh sách
          </button>
          <button
            type="button"
            onClick={() => setCalendarViewMode('calendar')}
            className={`px-2.5 py-1 rounded text-xs font-semibold ${
              calendarViewMode === 'calendar' ? 'bg-primary text-on-primary' : 'text-secondary hover:text-primary'
            }`}
          >
            Lịch tháng
          </button>
          <button
            type="button"
            onClick={() => setCalendarViewMode('list')}
            className={`px-2.5 py-1 rounded text-xs font-semibold ${
              calendarViewMode === 'list' ? 'bg-primary text-on-primary' : 'text-secondary hover:text-primary'
            }`}
          >
            Danh sách buổi
          </button>
        </div>
      </section>

      {/* 4. Monthly Calendar View (Requirement 3) */}
      {(calendarViewMode === 'both' || calendarViewMode === 'calendar') && (
        <section className="bg-surface-container-lowest rounded-2xl p-space-md md:p-space-lg shadow-sm border border-surface-container-high/60 flex flex-col gap-space-sm">
          <div className="flex items-center justify-between pb-space-xs border-b border-surface-container-high/60">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">calendar_month</span>
              <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                Lịch tổng quan tháng {monthStr}/{yearStr}
              </h3>
            </div>
            <span className="text-xs text-secondary">
              Khung giờ cố định Thứ 2 & Thứ 6 (21:00) được tô sáng tự động
            </span>
          </div>

          {/* Calendar Grid: Mon to Sun */}
          <div className="grid grid-cols-7 gap-1 md:gap-2 text-center">
            {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'].map((dayName, idx) => (
              <div
                key={dayName}
                className={`py-2 text-xs font-bold uppercase tracking-wider rounded-lg ${
                  idx === 0 || idx === 4 ? 'bg-primary/10 text-primary font-bold' : 'text-secondary'
                }`}
              >
                {dayName}
              </div>
            ))}

            {calendarDays.map((cell, idx) => {
              if (cell.isEmpty) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[90px] md:min-h-[110px] p-1.5 rounded-xl bg-surface-container-low/20 border border-transparent"
                  ></div>
                );
              }

              const hasSession = cell.daySessions && cell.daySessions.length > 0;
              const primarySession = hasSession ? cell.daySessions[0] : null;

              let slotStatusClass = 'bg-surface-container-low/20 border-surface-container hover:bg-surface-container-low/50';
              let slotIcon = '';
              let slotBadge = '';

              if (primarySession) {
                const s = getMaterialStatus(primarySession);
                if (s.statusType === 'GREEN') {
                  slotStatusClass = 'bg-emerald-50/70 border-emerald-300 hover:bg-emerald-100/70';
                  slotIcon = 'check_circle';
                  slotBadge = 'text-emerald-700';
                } else if (s.statusType === 'RED') {
                  slotStatusClass = 'bg-rose-50/80 border-rose-300 hover:bg-rose-100/80';
                  slotIcon = 'error';
                  slotBadge = 'text-rose-700';
                } else if (s.statusType === 'CANCELLED') {
                  slotStatusClass = 'bg-slate-100/80 border-slate-300 text-slate-500';
                  slotIcon = 'event_busy';
                  slotBadge = 'text-slate-500';
                } else {
                  slotStatusClass = 'bg-sky-50/70 border-sky-300 hover:bg-sky-100/70';
                  slotIcon = 'schedule';
                  slotBadge = 'text-sky-700';
                }
              }

              return (
                <div
                  key={`day-${cell.day}`}
                  onClick={() => handleDaySlotClick(cell.dateStr || '', primarySession || undefined)}
                  className={`min-h-[90px] md:min-h-[110px] p-2 rounded-xl border flex flex-col justify-between text-left transition-all cursor-pointer ${slotStatusClass}`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center text-primary">
                      {cell.day}
                    </span>

                    {/* Status Icon */}
                    {slotIcon && (
                      <span className={`material-symbols-outlined text-[16px] ${slotBadge}`}>
                        {slotIcon}
                      </span>
                    )}
                  </div>

                  {/* Slot Details: Only Real Session OR Empty 'Trống' */}
                  <div className="mt-1 flex flex-col gap-0.5">
                    {primarySession ? (
                      <>
                        <span className="text-[10px] font-bold text-primary truncate" title={primarySession.chapterLesson}>
                          {primarySession.type === 'MAKEUP' ? '[Học bù] ' : ''}
                          {primarySession.chapterLesson || 'Buổi học'}
                        </span>
                        <div className="flex items-center gap-1 text-[9px] text-secondary">
                          <span>{primarySession.startTime}</span>
                          {primarySession.googleMeetUrl && (
                            <span className="text-teal-700 font-bold">• Meet</span>
                          )}
                          {primarySession.googleDriveVideoUrl && (
                            <span className="text-blue-700 font-bold">• Video</span>
                          )}
                        </div>
                      </>
                    ) : (
                      <span className="text-[10px] text-secondary/40 select-none">Trống</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Chronological Monthly Sessions Cards List (Requirement 2 & 5 & 6) */}
      {(calendarViewMode === 'both' || calendarViewMode === 'list') && (
        <section className="flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">view_agenda</span>
              Danh sách buổi học Tháng {monthStr}/{yearStr} ({activeSessionCount} buổi)
            </h3>
            <span className="text-xs text-secondary">
              Sắp xếp tuần tự theo ngày và giờ bắt đầu
            </span>
          </div>

          {monthSessions.length === 0 ? (
            <div className="p-space-xl rounded-2xl bg-surface-container-lowest border border-dashed border-surface-container-high text-center flex flex-col items-center justify-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[36px]">event_note</span>
              <p className="text-xs font-semibold text-primary">
                Chưa có buổi học nào được tạo trong tháng {monthStr}/{yearStr}.
              </p>
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSession(null);
                    setInitialSlotDate(`${yearStr}-${monthStr}-01`);
                    setInitialSlotTime('21:00');
                    setIsCreateModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95"
                >
                  + Thêm buổi học đầu tiên
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-space-md">
              {monthSessions.map((session) => {
                const status = getMaterialStatus(session);
                const formattedDate = formatVietnameseDate(session.date);

                return (
                  <div
                    key={session.id}
                    className={`p-space-md md:p-space-lg rounded-2xl bg-surface-container-lowest border shadow-xs transition-all hover:shadow-md flex flex-col gap-space-md ${status.cardBorderClass}`}
                  >
                    {/* Top Row: Date, Time, Badges, Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-xs border-b border-surface-container-high/60">
                      <div className="flex items-center gap-space-sm flex-wrap">
                        {/* Day indicator */}
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center font-bold text-xs shrink-0">
                            {session.date.split('-')[2]}
                          </span>
                          <div>
                            <span className="font-bold text-xs text-primary block leading-tight">
                              {formattedDate}
                            </span>
                            <span className="text-[11px] text-secondary">
                              {session.startTime}
                              {session.endTime ? ` — ${session.endTime}` : ''}
                            </span>
                          </div>
                        </div>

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
                            Buổi thường
                          </span>
                        )}

                        {/* Material Update Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] ${status.badgeClass}`}
                        >
                          <span className="material-symbols-outlined text-[14px]">{status.icon}</span>
                          <span>{status.label}</span>
                        </span>

                        {session.isConducted && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold border border-emerald-200">
                            ✓ Đã học
                          </span>
                        )}
                      </div>

                      {/* Header Actions: Edit (Teacher) & View Details */}
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {isTeacher && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSession(session);
                              setIsCreateModalOpen(true);
                            }}
                            className="p-1.5 px-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary text-xs font-semibold flex items-center gap-1 transition-colors"
                            title="Chỉnh sửa buổi học"
                          >
                            <span className="material-symbols-outlined text-[15px]">edit</span>
                            <span>Sửa</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewingDetailSession(session)}
                          className="p-1.5 px-3 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-opacity shadow-xs flex items-center gap-1"
                        >
                          <span>Xem chi tiết</span>
                          <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                        </button>
                      </div>
                    </div>

                    {/* Middle Row: Chapter/Lesson & Content Summary */}
                    <div className="flex flex-col gap-1">
                      <h4 className="font-headline-sm text-headline-sm text-primary font-bold">
                        {session.chapterLesson}
                      </h4>
                      {session.content ? (
                        <p className="font-body-md text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                          {session.content}
                        </p>
                      ) : (
                        <p className="text-xs text-secondary italic">
                          Chưa cập nhật nội dung bài giảng.
                        </p>
                      )}
                    </div>

                    {/* Bottom Row: Materials previews and Meet/Video buttons */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm pt-space-xs border-t border-surface-container-high/40">
                      {/* Attached files summary */}
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        {session.slideFile ? (
                          (() => {
                            const meta = getFileFormatMeta(session.slideFile.name, session.slideFile.type);
                            return (
                              <div
                                onClick={() => setViewingDetailSession(session)}
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-low border border-surface-container-high text-primary font-semibold cursor-pointer hover:bg-surface-container transition-colors"
                              >
                                <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${meta.color}`}>
                                  {meta.shortLabel}
                                </span>
                                <span className="truncate max-w-[160px]">{session.slideFile.name}</span>
                              </div>
                            );
                          })()
                        ) : (
                          <span className="text-[11px] text-secondary italic">Chưa có slide</span>
                        )}

                        {session.supplementaryFiles && session.supplementaryFiles.length > 0 && (
                          <span className="px-2 py-0.5 rounded-lg bg-surface-container text-secondary text-[11px]">
                            +{session.supplementaryFiles.length} tài liệu bổ trợ
                          </span>
                        )}
                      </div>

                      {/* Direct Meet & Video buttons */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {session.googleMeetUrl ? (
                          <button
                            type="button"
                            onClick={() => window.open(session.googleMeetUrl, '_blank', 'noopener,noreferrer')}
                            className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">video_camera_front</span>
                            <span>Vào học (Meet)</span>
                          </button>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-surface-container text-secondary text-[11px]">
                            Chưa có link Google Meet
                          </span>
                        )}

                        {session.googleDriveVideoUrl ? (
                          <button
                            type="button"
                            onClick={() => setViewingDetailSession(session)}
                            className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary hover:opacity-90 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">play_circle</span>
                            <span>Xem lại video</span>
                          </button>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-surface-container text-secondary text-[11px]">
                            Chưa có video xem lại
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 6. Modals */}
      {isCreateModalOpen && (
        <SessionModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSave={onSaveSession}
          editingSession={editingSession}
          initialDate={initialSlotDate}
          initialTime={initialSlotTime}
          allSessions={sessions}
        />
      )}

      {viewingDetailSession && (
        <SessionDetailModal
          isOpen={Boolean(viewingDetailSession)}
          session={viewingDetailSession}
          assignments={assignments}
          onAddAssignment={onAddAssignment}
          onDeleteAssignment={onDeleteAssignment}
          onClose={() => setViewingDetailSession(null)}
          isTeacher={isTeacher}
          onEdit={(s) => {
            setViewingDetailSession(null);
            setEditingSession(s);
            setIsCreateModalOpen(true);
          }}
          accounts={accounts}
          attendanceRecords={attendanceRecords}
          onUpdateAttendance={onUpdateAttendance}
          onDeleteAttendance={onDeleteAttendance}

        />
      )}
      </div>
  );
};
