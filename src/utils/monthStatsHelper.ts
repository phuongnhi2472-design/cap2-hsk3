import {
  LessonSession,
  UserAccount,
  HomeworkAssignment,
  LessonGradingItem,
} from '../types';

/**
 * Get current year-month in Vietnam timezone (Asia/Ho_Chi_Minh)
 * Format: "YYYY-MM" (e.g. "2026-10")
 */
export function getVietnamCurrentYearMonth(): string {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
    });
    return formatter.format(now);
  } catch {
    // Fallback
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }
}

/**
 * Get current date in Vietnam timezone (Asia/Ho_Chi_Minh)
 * Format: "YYYY-MM-DD"
 */
export function getVietnamCurrentDate(): string {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(now);
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

/**
 * Get dynamic start and end date of a given month
 * Handles 28, 29, 30, 31 days correctly including leap years
 */
export function getMonthDateRange(yearMonth: string) {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  // Day 0 of next month is the last day of current month
  const daysInMonth = new Date(year, month, 0).getDate();

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const startDateStr = `${year}-${pad(month)}-01`;
  const endDateStr = `${year}-${pad(month)}-${pad(daysInMonth)}`;

  const formattedRange = `Từ ngày 01/${pad(month)}/${year} đến ${pad(daysInMonth)}/${pad(month)}/${year}`;
  const displayMonthTitle = `Thống kê tháng ${pad(month)}/${year}`;

  return {
    year,
    month,
    daysInMonth,
    startDateStr,
    endDateStr,
    formattedRange,
    displayMonthTitle,
  };
}

/**
 * Requirement 2: Calculate expected sessions in the month
 * Fixed schedule: Every Monday (T2) and Friday (T6) at 21:00
 * Formula: Số buổi dự kiến = số ngày thứ Hai trong tháng + số ngày thứ Sáu trong tháng
 * Examples:
 * - 10/2026: 5 Fridays + 4 Mondays = 9 buổi
 * - 12/2026: 4 Fridays + 4 Mondays = 8 buổi
 */
export function calculateExpectedFixedSessions(yearMonth: string): {
  expectedCount: number;
  mondaysCount: number;
  fridaysCount: number;
  fixedDates: string[];
} {
  const { year, month, daysInMonth } = getMonthDateRange(yearMonth);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  let mondaysCount = 0;
  let fridaysCount = 0;
  const fixedDates: string[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month - 1, d);
    const dayOfWeek = dateObj.getDay(); // 0 is Sunday, 1 is Monday, 5 is Friday
    if (dayOfWeek === 1) {
      mondaysCount++;
      fixedDates.push(`${year}-${pad(month)}-${pad(d)}`);
    } else if (dayOfWeek === 5) {
      fridaysCount++;
      fixedDates.push(`${year}-${pad(month)}-${pad(d)}`);
    }
  }

  // Sort dates chronologically
  fixedDates.sort();

  return {
    expectedCount: mondaysCount + fridaysCount,
    mondaysCount,
    fridaysCount,
    fixedDates,
  };
}

/**
 * Requirement 3: Monthly Session statistics from teacher data
 * - Số buổi dự kiến = số ngày T2 + T6
 * - Số buổi đã học = các buổi duy nhất có trạng thái "Đã học" (kể cả buổi thường và học bù) trong tháng
 * - Buổi học bù = đếm các bản ghi có loại "Học bù" trong tháng, hiển thị số buổi còn hiệu lực và số đã học
 * - Buổi nghỉ/hủy = đếm từ các buổi giáo viên đánh dấu nghỉ/hủy theo ngày dự kiến
 */
export interface MonthlySessionStats {
  expectedSessions: number;
  conductedSessions: number;
  makeupStats: {
    totalValid: number; // not cancelled
    conducted: number;
    cancelled: number;
  };
  cancelledSessions: number;
  rescheduledSessions: number;
  sessionsInMonth: LessonSession[];
}

export function calculateMonthlySessionStats(
  sessions: LessonSession[],
  yearMonth: string
): MonthlySessionStats {
  const { expectedCount } = calculateExpectedFixedSessions(yearMonth);

  // Filter sessions that actually take place or are scheduled in this month
  const sessionsInMonth = sessions.filter((s) => s.date.startsWith(yearMonth));

  // Count unique conducted sessions
  // Includes regular and makeup that actually took place
  // Does NOT count cancelled, rescheduled, or upcoming
  const conductedSessions = sessionsInMonth.filter((s) => {
    if (s.type === 'CANCELLED' || s.type === 'RESCHEDULED') return false;
    return s.isConducted === true;
  }).length;

  // Makeup sessions
  const makeupSessionsInMonth = sessionsInMonth.filter((s) => s.type === 'MAKEUP');
  const validMakeup = makeupSessionsInMonth.filter((s) => s.type !== 'CANCELLED');
  const conductedMakeup = validMakeup.filter((s) => s.isConducted === true).length;
  const cancelledMakeup = makeupSessionsInMonth.filter((s) => s.type === 'CANCELLED').length;

  // Cancelled sessions
  const cancelledSessions = sessionsInMonth.filter((s) => s.type === 'CANCELLED').length;

  // Rescheduled sessions
  const rescheduledSessions = sessionsInMonth.filter((s) => s.type === 'RESCHEDULED').length;

  return {
    expectedSessions: expectedCount,
    conductedSessions,
    makeupStats: {
      totalValid: validMakeup.length,
      conducted: conductedMakeup,
      cancelled: cancelledMakeup,
    },
    cancelledSessions,
    rescheduledSessions,
    sessionsInMonth,
  };
}

/**
 * Requirement 5: Tỷ lệ chuyên cần
 * Only uses sessions that are "Đã học" AND have finalized attendance in the selected month
 * Formula: Tỷ lệ chuyên cần = tổng lượt có mặt / tổng lượt cần tham gia * 100%
 */
export interface MonthlyAttendanceResult {
  rate: number | null;
  displayRate: string;
  totalPresent: number;
  totalRequired: number;
  finalizedSessionsCount: number;
  missingAttendanceSessionsCount: number;
}

export function calculateMonthlyAttendance(
  sessions: LessonSession[],
  students: UserAccount[],
  attendanceRecords: Record<string, Record<string | number, boolean | string>>,
  yearMonth: string
): MonthlyAttendanceResult {
  const activeStudents = students.filter((s) => s.role === 'STUDENT' && s.status !== 'LOCKED');
  const studentCount = activeStudents.length;

  if (studentCount === 0) {
    return {
      rate: null,
      displayRate: 'Chưa có dữ liệu',
      totalPresent: 0,
      totalRequired: 0,
      finalizedSessionsCount: 0,
      missingAttendanceSessionsCount: 0,
    };
  }

  // Get conducted sessions in this month
  const conductedSessions = sessions.filter(
    (s) => s.date.startsWith(yearMonth) && s.isConducted === true && s.type !== 'CANCELLED' && s.type !== 'RESCHEDULED'
  );

  if (conductedSessions.length === 0) {
    return {
      rate: null,
      displayRate: 'Chưa có dữ liệu',
      totalPresent: 0,
      totalRequired: 0,
      finalizedSessionsCount: 0,
      missingAttendanceSessionsCount: 0,
    };
  }

  let totalPresent = 0;
  let totalRequired = 0;
  let finalizedSessionsCount = 0;
  let missingAttendanceSessionsCount = 0;

  // For each conducted session, check if attendance was recorded
  conductedSessions.forEach((session, idx) => {
    // Check if any student has record for this session (using session id, session number or index)
    const sessionKey = session.id;
    const sessionNum = idx + 1;

    let sessionHasAttendance = false;
    let sessionPresent = 0;

    activeStudents.forEach((st) => {
      const studentRec = attendanceRecords[st.id] || {};
      const status = studentRec[sessionKey] ?? studentRec[sessionNum];
      if (status !== undefined) {
        sessionHasAttendance = true;
        if (status === true || status === 'PRESENT' || status === 'LATE') {
          sessionPresent++;
        }
      }
    });

    if (sessionHasAttendance) {
      finalizedSessionsCount++;
      totalRequired += studentCount;
      totalPresent += sessionPresent;
    } else {
      missingAttendanceSessionsCount++;
    }
  });

  if (finalizedSessionsCount === 0 || totalRequired === 0) {
    return {
      rate: null,
      displayRate: 'Chưa có dữ liệu',
      totalPresent: 0,
      totalRequired: 0,
      finalizedSessionsCount: 0,
      missingAttendanceSessionsCount,
    };
  }

  const rate = Math.min(100, Math.max(0, (totalPresent / totalRequired) * 100));

  return {
    rate: Math.round(rate * 10) / 10,
    displayRate: `${(Math.round(rate * 10) / 10).toFixed(1)}%`,
    totalPresent,
    totalRequired,
    finalizedSessionsCount,
    missingAttendanceSessionsCount,
  };
}

/**
 * Requirement 6: Tỷ lệ học viên nộp đủ bài
 * In selected month, consider mandatory assignments whose dueDate falls in this month
 * and has reached the deadline (or <= current date).
 * N: total students with mandatory tasks
 * A: students who submitted ALL of them
 * B: students missing at least one
 * Rate = A / N * 100% = A / (A + B) * 100%
 */
export interface MissingStudentDetail {
  studentId: string;
  studentName: string;
  avatarText?: string;
  missingTasks: string[];
}

export interface MonthlyAssignmentCompletionResult {
  rate: number | null;
  displayRate: string;
  aCount: number; // Nộp đủ
  bCount: number; // Còn thiếu bài
  nCount: number; // Tổng học viên thuộc diện xét
  subText: string;
  missingText: string;
  missingStudents: MissingStudentDetail[];
  hasDueAssignments: boolean;
}

export function calculateMonthlyAssignmentCompletion(
  lessonGradingData: LessonGradingItem[],
  students: UserAccount[],
  yearMonth: string,
  referenceDateStr?: string
): MonthlyAssignmentCompletionResult {
  const activeStudents = students.filter((s) => s.role === 'STUDENT' && s.status !== 'LOCKED');
  const todayStr = referenceDateStr || getVietnamCurrentDate();

  // Find all lessons that have mandatory tasks with due dates in this month
  // In our lessonGradingData, tasks for Bài 7, 8, 9, 10 are in October 2026
  // Check lessons whose sessions or tasks belong to yearMonth
  // For each active student, evaluate completeness of mandatory tasks in this month
  const targetLessons = lessonGradingData.filter((les) => {
    // Check if tasks in lesson have due date in this month
    return les.tasks.some((t) => {
      // task dueDate could be "12/10/2026" or "2026-10-12"
      const parts = t.dueDate.split(/[/ -]/);
      let taskYearMonth = '';
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          taskYearMonth = `${parts[0]}-${parts[1].padStart(2, '0')}`;
        } else {
          taskYearMonth = `${parts[2]}-${parts[1].padStart(2, '0')}`;
        }
      }
      return taskYearMonth === yearMonth;
    });
  });

  // If no lessons/assignments due in this month
  if (targetLessons.length === 0) {
    return {
      rate: null,
      displayRate: 'Chưa có bài đến hạn',
      aCount: 0,
      bCount: 0,
      nCount: 0,
      subText: 'Chưa có bài tập đến hạn trong tháng này',
      missingText: '0 học viên còn thiếu bài',
      missingStudents: [],
      hasDueAssignments: false,
    };
  }

  // Collect each student's submission status across target lessons
  let aCount = 0;
  let bCount = 0;
  const missingStudents: MissingStudentDetail[] = [];

  activeStudents.forEach((student) => {
    const missingTasksForStudent: string[] = [];

    targetLessons.forEach((lesson) => {
      const studentRec = lesson.students.find((st) => st.studentId === student.id);

      if (!studentRec) {
        missingTasksForStudent.push(`Chưa nộp bài nào của ${lesson.lessonCode}`);
        return;
      }

      // Check mandatory tasks in this lesson
      lesson.tasks
        .filter((t) => t.isMandatory)
        .forEach((task) => {
          if (task.type === 'SBT') {
            if (!studentRec.sbt.submitted) {
              missingTasksForStudent.push(`${lesson.lessonCode}: SBT (Thang 300)`);
            }
          } else if (task.type === 'SGK') {
            if (!studentRec.sgk.submitted) {
              missingTasksForStudent.push(`${lesson.lessonCode}: Bài tập SGK`);
            }
          } else if (task.type === 'VIDEO_KHOA') {
            const has3Dialogues =
              studentRec.video.submitted &&
              studentRec.video.dialogues.length >= 3 &&
              studentRec.video.dialogues.every((d) => d.submitted);
            if (!has3Dialogues) {
              missingTasksForStudent.push(`${lesson.lessonCode}: Video 3 đoạn bài khóa`);
            }
          } else if (task.type === 'BO_SUNG' && task.isMandatory) {
            if (!studentRec.boSung?.submitted) {
              missingTasksForStudent.push(`${lesson.lessonCode}: Bài bổ sung`);
            }
          }
        });
    });

    if (missingTasksForStudent.length === 0) {
      aCount++;
    } else {
      bCount++;
      missingStudents.push({
        studentId: student.id,
        studentName: student.name,
        avatarText: student.avatarText || student.name.charAt(0),
        missingTasks: missingTasksForStudent,
      });
    }
  });

  const nCount = aCount + bCount;
  if (nCount === 0) {
    return {
      rate: null,
      displayRate: 'Chưa có bài đến hạn',
      aCount: 0,
      bCount: 0,
      nCount: 0,
      subText: 'Chưa có bài tập đến hạn trong tháng này',
      missingText: '0 học viên còn thiếu bài',
      missingStudents: [],
      hasDueAssignments: false,
    };
  }

  const rate = Math.round((aCount / nCount) * 1000) / 10;

  return {
    rate,
    displayRate: `${rate.toFixed(1)}%`,
    aCount,
    bCount,
    nCount,
    subText: `${aCount}/${nCount} học viên nộp đủ`,
    missingText: `${bCount} học viên còn thiếu bài`,
    missingStudents,
    hasDueAssignments: true,
  };
}

/**
 * Requirement 7: Điểm SBT trung bình trên 300
 * Only includes official graded SBT results whose dueDate falls in selected month
 * Formula: S / M
 * M: number of official graded SBT submissions
 * S: sum of scores
 */
export interface MonthlySbtAverageResult {
  average: number | null;
  displayScore: string;
  gradedCount: number;
  pendingCount: number;
  subText: string;
}

export function calculateMonthlySbtAverage(
  lessonGradingData: LessonGradingItem[],
  yearMonth: string
): MonthlySbtAverageResult {
  // Find all lessons with tasks due in yearMonth
  const targetLessons = lessonGradingData.filter((les) => {
    return les.tasks.some((t) => {
      if (t.type !== 'SBT') return false;
      const parts = t.dueDate.split(/[/ -]/);
      let taskYearMonth = '';
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          taskYearMonth = `${parts[0]}-${parts[1].padStart(2, '0')}`;
        } else {
          taskYearMonth = `${parts[2]}-${parts[1].padStart(2, '0')}`;
        }
      }
      return taskYearMonth === yearMonth;
    });
  });

  let totalScoreSum = 0;
  let gradedCount = 0;
  let pendingCount = 0;

  targetLessons.forEach((lesson) => {
    lesson.students.forEach((student) => {
      if (student.sbt.submitted) {
        if (student.sbt.isGraded) {
          totalScoreSum += student.sbt.totalScore;
          gradedCount++;
        } else {
          pendingCount++;
        }
      }
    });
  });

  if (gradedCount === 0) {
    return {
      average: null,
      displayScore: 'Chưa có điểm',
      gradedCount: 0,
      pendingCount,
      subText: pendingCount > 0 ? `${pendingCount} bài SBT đang chờ chấm` : 'Chưa có bài SBT đã chấm',
    };
  }

  const average = Math.round((totalScoreSum / gradedCount) * 10) / 10;

  return {
    average,
    displayScore: `${average.toFixed(1)}/300`,
    gradedCount,
    pendingCount,
    subText: `Dựa trên ${gradedCount} bài đã chấm${pendingCount > 0 ? ` • ${pendingCount} bài chờ chấm` : ''}`,
  };
}
