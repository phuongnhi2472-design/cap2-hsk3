export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';
export interface UserAccount {
  id: string; // e.g., 'QL_ADMIN', 'GV0001', 'HV0001'
  supabaseId?: string;
  name: string;
  role: UserRole;
  roleTitle: string;
  email: string;
  phone?: string;
  avatarText?: string;
  avatarUrl?: string;
  classId?: string;
  className?: string;
  status: 'ACTIVE' | 'LOCKED' | 'PENDING';
  assignedTeacher?: string;
  initialPassword?: string;
}

export type AssignmentType = 'SBT' | 'SGK' | 'HOI_THOAI' | 'BO_SUNG';

export type AssignmentStatus =
  | 'NOT_SUBMITTED'
  | 'PENDING_REVIEW'
  | 'GRADED'
  | 'COMPLETED'
  | 'NEEDS_REVISION';

export interface SbtQuestion {
  number: number;
  type: 'MCQ' | 'ESSAY';
  stem: string;
  hanziStem?: string;
  options?: { key: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctAnswer?: 'A' | 'B' | 'C' | 'D';
  prompt?: string;
}

export interface SbtGradeResult {
  mcqScore: number;
  mcqCorrectCount: number;
  essayScores: Record<number, number>;
  essayComments?: Record<number, string>;
  totalScore: number;
  teacherComment?: string;
  gradedDate: string;
  teacherName?: string;
  isFullyGraded: boolean;
}

export interface DialogueItem {
  id: number;
  title: string;
  submitted: boolean;
  audioName?: string;
  audioSize?: string;
  status: 'CHUA_NOP' | 'DA_NOP' | 'CAN_SUA' | 'HOAN_THANH';
  teacherNote?: string;
}

export interface HomeworkAssignment {
  id: string;
  code: string;
  type: AssignmentType;
  chapter: string;
  lesson: string;
  lessonNumber: number;
  title: string;
  hanziTitle: string;
  dueDate: string;
  dueTimeText: string;
  urgentText?: string;
  session: string;
  sessionId?: string;
  status: AssignmentStatus;
  
  // SBT Specific
  sbtQuestions?: SbtQuestion[];
  sbtStudentAnswers?: Record<number, string>;
  sbtGradeResult?: SbtGradeResult;
  isLegacyUnmigrated?: boolean;
  
  // Dialogue Specific
  dialogues?: DialogueItem[];
  submittedDialoguesCount?: number;
  totalDialoguesCount?: number;
  dialogueRevisionNote?: string;

  requirements: string[];
  teacherNote?: string;
  referenceSentence?: string;
  submittedAt?: string;
  studentNote?: string;
  audioFileName?: string;
  audioFileSize?: string;
  imageFileName?: string;
  imageFileSize?: string;
  feedback?: {
    teacherName: string;
    teacherAvatar?: string;
    gradedDate: string;
    comment: string;
    pronunciationScore?: number;
    grammarScore?: number;
    audioLength?: string;
    revisionRequested?: boolean;
    revisionDetails?: string;
  };
}

export interface SupportPlanTask {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  status: 'SUBMITTED' | 'PENDING' | 'SCHEDULED';
  submittedFile?: string;
  submittedAt?: string;
  scheduleTime?: string;
  zoomDetails?: string;
  isMandatory?: boolean;
}

export interface StudentSupportPlan {
  id: string;
  code: string;
  status: 'IN_PROGRESS' | 'PENDING_REVIEW' | 'APPROVED';
  title: string;
  hanziTitle: string;
  description: string;
  reviewDeadline: string;
  progressPercent: number;
  submittedTasksCount: number;
  totalTasksCount: number;
  tasks: SupportPlanTask[];
  teacherName: string;
  teacherTitle: string;
  teacherQuote: string;
  stats: {
    pronunciationAccuracy: string;
    plansPassed: string;
    midtermScore: string;
  };
  attachments: {
    name: string;
    size: string;
    type: string;
  }[];
  history: {
    id: string;
    code: string;
    title: string;
    hanziTitle: string;
    description: string;
    completedDate: string;
    score: string;
    duration: string;
    teacherComment: string;
  }[];
}

export interface StudentInquiry {
  id: string;
  topicContext: string;
  categoryBadge: string;
  title: string;
  studentQuestion: string;
  studentAskedAt: string;
  attachmentName?: string;
  attachmentDuration?: string;
  status: 'RESOLVED' | 'WAITING_TEACHER';
  teacherResponse?: {
    teacherName: string;
    respondedAt: string;
    content: string;
    audioFile?: {
      title: string;
      desc: string;
      size: string;
      duration: string;
    };
    actionPlan?: {
      title: string;
      desc: string;
      planId: string;
    };
  };
  studentRating?: string;
}

export type SessionType = 'REGULAR' | 'MAKEUP' | 'CANCELLED' | 'RESCHEDULED';

export interface SessionMaterialFile {
  id: string;
  name: string;
  size?: string;
  type: 'SLIDE_PPT' | 'SLIDE_PDF' | 'PDF' | 'DOC' | 'AUDIO' | 'IMAGE' | 'OTHER';
  fileUrl?: string;
  storagePath?: string;
  pendingFile?: File;
}

export interface LessonSession {
  id: string;
  sessionNumber?: number; // legacy optional
  title?: string; // legacy optional
  hanziTitle?: string;
  date: string; // YYYY-MM-DD
  time?: string; // e.g. "21:00"
  startTime: string; // e.g. "21:00"
  endTime?: string; // e.g. "22:30" or blank
  type: SessionType;
  replacedSessionId?: string; // if MAKEUP replacing a CANCELLED session
  rescheduledToDate?: string; // if RESCHEDULED
  chapterLesson: string; // e.g. "Chương 7 - Bài 1: Bạn đã chuẩn bị hành lý chưa?"
  content: string; // multi-line rich notes
  slideFile?: SessionMaterialFile; // PPT, PPTX, PDF
  supplementaryFiles: SessionMaterialFile[]; // multiple files: PDF, Word, Images, Audio
  googleMeetUrl?: string; // individual Meet link
  googleDriveVideoUrl?: string; // individual Drive replay link
  isConducted?: boolean; // whether class actually took place ("Đã học")
  hasCustomContent?: boolean; // whether teacher has explicitly filled this slot
  status?: 'COMPLETED' | 'UPCOMING' | 'FUTURE'; // legacy optional
  attendanceStatus?: 'PRESENT' | 'LATE' | 'EXCUSED';
  attendanceNote?: string;
  focusPoints?: string;
  pdfMaterial?: {
    name: string;
    size: string;
  };
  audioMaterial?: {
    name: string;
    size: string;
  };
  hasRecording?: boolean;
}

export interface StudentGoals {
  targetScore: number;
  examDate: string;
  appliedSkills: {
    travelConversation: boolean;
    dailyWork: boolean;
    fastPinyin: boolean;
    watchVideos: boolean;
  };
  dailyStudyMinutes: number;
  studyTimeframe: string;
  studyDays: string[];
  lastUpdated: string;
}

export interface VocabWord {
  id: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  exampleSentence?: string;
  examplePinyin?: string;
  exampleTranslation?: string;
  partOfSpeech?: string;
}

export interface VocabDeck {
  id: string;
  title: string; // e.g., 'Từ vựng Bài 8'
  chapter: string; // e.g., 'Chương 7'
  lessonTitle: string; // e.g., 'Bài 8: Động từ năng nguyện & Mua sắm'
  sessionId?: string; // liên kết với buổi học
  assignmentId?: string; // liên kết với bài tập
  isPublished: boolean;
  words: VocabWord[];
  createdAt: string;
}

// ==================== NEW GRADING WORKFLOW TYPES ====================
export type LessonTaskType = 'SBT' | 'SGK' | 'VIDEO_KHOA' | 'BO_SUNG';

export interface LessonTaskConfig {
  id: string;
  type: LessonTaskType;
  title: string;
  hanziTitle?: string;
  description: string;
  dueDate: string;
  isMandatory: boolean;
  // SBT config
  totalScore?: number; // default 300
  mcqCount?: number; // default 27
  essayCount?: number; // default 3
  sbtAnswerKeys?: Record<number, 'A' | 'B' | 'C' | 'D'>;
  essayPrompts?: Record<number, { stem: string; prompt: string }>;
  // SGK config
  allowedFormats?: ('IMAGE' | 'TEXT')[];
  textbookPages?: string;
  // Video config
  videoSegments?: { id: number; title: string; criteria?: string }[];
  // Bo sung config
  customRequirements?: string;
}

export interface StudentSbtGrading {
  submitted: boolean;
  submittedAt?: string;
  answers: Record<number, string>;
  mcqCorrectCount: number;
  mcqScore: number; // max 270
  essayScores: Record<number, number>; // 28, 29, 30: 0-10 each
  essayComments: Record<number, string>;
  totalScore: number; // max 300
  comment: string;
  isGraded: boolean;
}

export interface StudentSgkGrading {
  submitted: boolean;
  submittedAt?: string;
  fileName?: string;
  fileSize?: string;
  imageUrl?: string;
  textContent?: string;
  status: 'CHUA_NOP' | 'CHO_DUYET' | 'HOAN_THANH' | 'CAN_SUA';
  comment: string;
}

export interface StudentVideoGrading {
  submitted: boolean;
  submittedAt?: string;
  dialogues: {
    id: number;
    title: string;
    submitted: boolean;
    videoName?: string;
    videoSize?: string;
    duration?: string;
    status: 'CHUA_NOP' | 'DA_NOP' | 'DAT' | 'CAN_SUA';
    teacherNote?: string;
  }[];
  overallStatus: 'CHUA_NOP' | 'CHO_DUYET' | 'HOAN_THANH' | 'CAN_SUA';
  comment: string;
}

export interface StudentBoSungGrading {
  submitted: boolean;
  submittedAt?: string;
  content?: string;
  fileName?: string;
  status: 'CHUA_NOP' | 'CHO_DUYET' | 'HOAN_THANH' | 'CAN_SUA';
  comment: string;
}

export type SubmissionOverallStatus = 'CHUA_HOAN_THANH' | 'THIEU_BAI' | 'DA_HOAN_THANH';
export type TeacherGradingStatus = 'CHUA_CHAM' | 'DANG_CHAM' | 'DA_CHAM';

export interface StudentLessonGradingRecord {
  studentId: string;
  studentName: string;
  avatarText?: string;
  className?: string;
  sbt: StudentSbtGrading;
  sgk: StudentSgkGrading;
  video: StudentVideoGrading;
  boSung?: StudentBoSungGrading;
  overallStatus: SubmissionOverallStatus;
  gradingStatus: TeacherGradingStatus;
  teacherGeneralComment?: string;
  lastGradedAt?: string;
}

export interface LessonGradingItem {
  lessonNumber: number;
  lessonCode: string;
  title: string;
  hanziTitle: string;
  chapter: string;
  session: string;
  tasks: LessonTaskConfig[];
  students: StudentLessonGradingRecord[];
}

