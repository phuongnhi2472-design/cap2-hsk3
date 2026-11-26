import {
  UserAccount,
  HomeworkAssignment,
  StudentSupportPlan,
  StudentInquiry,
  LessonSession,
  StudentGoals,
  VocabDeck,
  VocabWord,
} from '../types';
import { generateDefaultSbtQuestions } from '../utils/assignmentHelpers';

export const INITIAL_ACCOUNTS: UserAccount[] = [
  {
    id: 'QL_ADMIN',
    name: 'Quản trị viên Hệ thống',
    role: 'ADMIN',
    roleTitle: 'Quản Lý Trung Tâm',
    email: 'admin@quynhanhchinese.edu.vn',
    avatarText: 'QL',
    status: 'ACTIVE',
    className: 'Toàn bộ hệ thống',
  },
];

export const INITIAL_ASSIGNMENTS: HomeworkAssignment[] = [];


export const INITIAL_SUPPORT_PLAN: StudentSupportPlan = {
  id: '',
  code: '',
  status: 'IN_PROGRESS',
  title: '',
  hanziTitle: '',
  description: '',
  reviewDeadline: '',
  progressPercent: 0,
  submittedTasksCount: 0,
  totalTasksCount: 0,
  teacherName: 'Cô Quỳnh Anh',
  teacherTitle: 'Giảng viên HSK3 Chuyên sâu',
  teacherQuote: '',
  stats: {
    pronunciationAccuracy: 'Chưa có',
    plansPassed: '0',
    midtermScore: 'Chưa có',
  },
  tasks: [],
  attachments: [],
  history: [],
};

export const INITIAL_INQUIRIES: StudentInquiry[] = [];

export const INITIAL_LESSONS: LessonSession[] = [];

export const INITIAL_ATTENDANCE_RECORDS: Record<string, Record<string | number, boolean | string>> = {};


export const INITIAL_GOALS: StudentGoals = {
  targetScore: 270,
  examDate: '2026-12',
  appliedSkills: {
    travelConversation: true,
    dailyWork: true,
    fastPinyin: true,
    watchVideos: false,
  },
  dailyStudyMinutes: 90,
  studyTimeframe: 'evening',
  studyDays: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  lastUpdated: 'Hôm qua, lúc 21:15',
};

export const MOCK_REPOSITORIES = [
  {
    id: 'repo-1',
    title: '600 Từ Vựng HSK3 & Audio Pinyin',
    subtitle: 'Kèm file phát âm giọng chuẩn Bắc Kinh',
    size: 'ZIP • 45MB',
    downloadName: '600_Tu_Vung_HSK3_Pinyin_Audio.zip',
  },
  {
    id: 'repo-2',
    title: 'Tập Viết Chữ Hán Điền Tự Cách',
    subtitle: 'Khổ in A4 • Lưới Mễ chữ & Thứ tự nét',
    size: 'PDF • 12MB',
    downloadName: 'Tap_Viet_Chu_Han_Dien_Tu_Cach.pdf',
  },
  {
    id: 'repo-3',
    title: 'Sổ Tay 30 Điểm Ngữ Pháp Thực Chiến',
    subtitle: 'Sơ đồ tư duy Mindmap & Ví dụ đối chiếu',
    size: 'PDF • 18MB',
    downloadName: 'So_Tay_30_Diem_Ngu_Phap_HSK3.pdf',
  },
];

export const INITIAL_VOCAB_DECKS: VocabDeck[] = [];
// Initial default mastered words map per student ID for demo seeding
// Matching user prompt: "Bài 8 có 20 từ, học viên đã thuộc 12 từ thì hiển thị '12/20 từ — 60%'"
export const DEFAULT_STUDENT_MASTERED_MAP: Record<string, string[]> = {};
