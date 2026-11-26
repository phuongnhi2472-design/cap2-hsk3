import { LessonSession, SessionMaterialFile, SessionType } from '../types';

export interface MonthStats {
  totalScheduled: number;
  totalConducted: number;
  totalMakeup: number;
  totalCancelled: number;
}

export interface MaterialStatus {
  statusType: 'GREEN' | 'RED' | 'UPCOMING' | 'CANCELLED';
  color: string;
  label: string;
  icon: string;
  badgeClass: string;
  cardBorderClass: string;
}

/**
 * Check if the session has uploaded materials and content
 */
export function hasUploadedMaterials(session: LessonSession): boolean {
  const hasContent = Boolean(session.content && session.content.trim().length > 0);
  const hasSlide = Boolean(session.slideFile);
  const hasSupp = Boolean(session.supplementaryFiles && session.supplementaryFiles.length > 0);
  return hasContent && (hasSlide || hasSupp);
}

/**
 * Check if a date + time has already passed according to reference date or real time
 * Default reference is 2024-10-24 21:00 or current system time
 */
export function isPastSessionTime(dateStr: string, startTimeStr: string): boolean {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hours, minutes] = (startTimeStr || '21:00').split(':').map(Number);
    const sessionDate = new Date(year, month - 1, day, hours, minutes);

    // We compare with the application's timeline
    // If today is after 2024, compare with real Date.now(), otherwise realistic baseline
    const now = new Date();
    return sessionDate.getTime() <= now.getTime();
  } catch {
    return false;
  }
}

/**
 * Calculate automated status and color marking rules
 * 1. Cancelled/Rescheduled -> Grey
 * 2. Has content & materials -> Green checkmark ("Đã cập nhật tài liệu")
 * 3. Past scheduled time without materials -> Red ("Chưa cập nhật tài liệu")
 * 4. Not yet time without materials -> Blue/Neutral ("Sắp diễn ra", no red)
 */
export function getMaterialStatus(session: LessonSession): MaterialStatus {
  if (session.type === 'CANCELLED') {
    return {
      statusType: 'CANCELLED',
      color: 'grey',
      label: 'Đã nghỉ / Đã hủy',
      icon: 'event_busy',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
      cardBorderClass: 'border-slate-300 bg-slate-50/50',
    };
  }

  if (session.type === 'RESCHEDULED') {
    return {
      statusType: 'CANCELLED',
      color: 'grey',
      label: session.rescheduledToDate ? `Chuyển sang ${session.rescheduledToDate}` : 'Đã chuyển lịch',
      icon: 'update',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
      cardBorderClass: 'border-slate-300 bg-slate-50/50',
    };
  }

  const hasMaterials = hasUploadedMaterials(session);
  const isPast = isPastSessionTime(session.date, session.startTime);

  // If materials are uploaded, it's always green checkmark
  if (hasMaterials) {
    return {
      statusType: 'GREEN',
      color: 'green',
      label: 'Đã cập nhật tài liệu',
      icon: 'check_circle',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold',
      cardBorderClass: 'border-emerald-300 bg-emerald-50/20',
    };
  }

  // If time has arrived/passed and no materials -> RED ALERT
  if (isPast) {
    return {
      statusType: 'RED',
      color: 'red',
      label: 'Chưa cập nhật tài liệu',
      icon: 'error',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-300 font-semibold',
      cardBorderClass: 'border-rose-300 bg-rose-50/30',
    };
  }

  // Not yet time and no materials -> UPCOMING (neutral, NOT red)
  return {
    statusType: 'UPCOMING',
    color: 'blue',
    label: 'Sắp diễn ra',
    icon: 'schedule',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300 font-semibold',
    cardBorderClass: 'border-surface-container bg-surface-container-low/40',
  };
}

/**
 * Filter sessions by year-month (e.g. "2024-10")
 * and sort chronologically by date and startTime
 */
export function getSessionsForMonth(sessions: LessonSession[], yearMonth: string): LessonSession[] {
  return sessions
    .filter((s) => s.date.startsWith(yearMonth))
    .sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      return (a.startTime || '21:00').localeCompare(b.startTime || '21:00');
    });
}

/**
 * Compute monthly statistics:
 * - totalScheduled: all sessions scheduled in month (excluding double counted makeup replacements)
 * - totalConducted: sessions marked as conducted (Đã học)
 * - totalMakeup: makeup sessions
 * - totalCancelled: cancelled sessions
 */
export function calculateMonthStats(sessions: LessonSession[], yearMonth: string): MonthStats {
  const monthSessions = getSessionsForMonth(sessions, yearMonth);

  const totalCancelled = monthSessions.filter((s) => s.type === 'CANCELLED').length;
  const totalMakeup = monthSessions.filter((s) => s.type === 'MAKEUP').length;
  const totalConducted = monthSessions.filter((s) => s.isConducted === true).length;
  
  // Total scheduled: regular + makeup (do not double count replaced sessions)
  const scheduledSessions = monthSessions.filter((s) => s.type === 'REGULAR' || s.type === 'MAKEUP');
  const totalScheduled = scheduledSessions.length;

  return {
    totalScheduled,
    totalConducted,
    totalMakeup,
    totalCancelled,
  };
}

/**
 * Helper to determine file icon and badge from file name or format
 */
export function getFileFormatMeta(fileName: string, type?: SessionMaterialFile['type']) {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';

  if (ext === 'ppt' || ext === 'pptx' || type === 'SLIDE_PPT') {
    return {
      label: 'PowerPoint',
      shortLabel: ext.toUpperCase() || 'PPT',
      color: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: 'slideshow',
      isSlide: true,
    };
  }

  if (ext === 'pdf' || type === 'SLIDE_PDF' || type === 'PDF') {
    return {
      label: 'PDF',
      shortLabel: 'PDF',
      color: 'bg-rose-100 text-rose-800 border-rose-300',
      icon: 'picture_as_pdf',
      isSlide: type === 'SLIDE_PDF',
    };
  }

  if (ext === 'doc' || ext === 'docx' || type === 'DOC') {
    return {
      label: 'Word',
      shortLabel: ext.toUpperCase() || 'DOC',
      color: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: 'description',
      isSlide: false,
    };
  }

  if (ext === 'mp3' || ext === 'wav' || ext === 'm4a' || type === 'AUDIO') {
    return {
      label: 'Audio Pinyin',
      shortLabel: 'MP3',
      color: 'bg-purple-100 text-purple-800 border-purple-300',
      icon: 'headphones',
      isSlide: false,
    };
  }

  if (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || type === 'IMAGE') {
    return {
      label: 'Hình ảnh',
      shortLabel: 'IMG',
      color: 'bg-teal-100 text-teal-800 border-teal-300',
      icon: 'image',
      isSlide: false,
    };
  }

  return {
    label: ext.toUpperCase() || 'Tài liệu',
    shortLabel: ext.toUpperCase() || 'FILE',
    color: 'bg-slate-100 text-slate-800 border-slate-300',
    icon: 'attach_file',
    isSlide: false,
  };
}

/**
 * Format date YYYY-MM-DD into Vietnamese friendly string
 * e.g. "Thứ Hai, 21/10/2024"
 */
export function formatVietnameseDate(dateStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay(); // 0 is Sunday, 1 is Monday...
    const daysMap = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    return `${daysMap[dayOfWeek]}, ${pad(day)}/${pad(month)}/${year}`;
  } catch {
    return dateStr;
  }
}
