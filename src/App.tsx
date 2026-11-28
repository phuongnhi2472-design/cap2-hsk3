import React, { useEffect, useState } from 'react';
import TeacherAttendance from './components/TeacherAttendance';
import {
  UserAccount,
  UserRole,
  HomeworkAssignment,
  AssignmentType,
  StudentSupportPlan,
  StudentInquiry,
  StudentGoals,
  LessonSession,
  SessionMaterialFile,
  VocabDeck,
  LessonGradingItem,
  StudentLessonGradingRecord,
} from '@/src/types';
import {
  INITIAL_ACCOUNTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_SUPPORT_PLAN,
  INITIAL_INQUIRIES,
  INITIAL_LESSONS,
  INITIAL_GOALS,
  INITIAL_VOCAB_DECKS,
} from './data/mockData';
import { INITIAL_LESSON_GRADING_DATA } from './data/lessonGradingData';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { LoginView } from './components/auth/LoginView';
import { supabase } from './lib/supabase';

// Student screens
import { StudentOverview } from './components/student/StudentOverview';
import { StudentProfileGoals } from './components/student/StudentProfileGoals';
import { StudentScheduleMaterials } from './components/student/StudentScheduleMaterials';
import { StudentAssignments } from './components/student/StudentAssignments';
import { StudentHomework } from './components/student/StudentHomework';
import { StudentResultsFeedback } from './components/student/StudentResultsFeedback';
import { StudentInquiries } from './components/student/StudentInquiries';
import { StudentSupportPlan as StudentSupportPlanView } from './components/student/StudentSupportPlan';
import { SupportWorkflow } from './components/support/SupportWorkflow';
import { VocabFlashcards } from './components/vocab/VocabFlashcards';

// Admin screens
import { AdminOverview } from './components/admin/AdminOverview';
import { AdminAccounts } from './components/admin/AdminAccounts';
import { AdminClassOperations } from './components/admin/AdminClassOperations';
import { AdminReports } from './components/admin/AdminReports';

// Teacher screens
import { TeacherOverview } from './components/teacher/TeacherOverview';
import { TeacherManagement } from './components/teacher/TeacherManagement';
import { SessionScheduleCalendar } from './components/sessions/SessionScheduleCalendar';
import { TeacherVocabManager } from './components/teacher/TeacherVocabManager';
import { TeacherHomeworkReview } from './components/teacher/TeacherHomeworkReview';


function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      return JSON.parse(raw) as T;
    }
  } catch (e) {
    console.warn(`Failed to read ${key} from localStorage:`, e);
  }
  return fallback;
}
const mapProfileToAccount = (profile: {
  id: string;
  account_code: string;
  full_name: string;
  role: UserRole;
  email: string;
  phone: string | null;
  is_active: boolean;
}): UserAccount => {
  const roleTitles: Record<UserRole, string> = {
    ADMIN: 'Quản lý',
    TEACHER: 'Giáo viên',
    STUDENT: 'Học viên',
  };

  return {
    id: profile.account_code,
    supabaseId: profile.id,
    name: profile.full_name,
    role: profile.role,
    roleTitle: roleTitles[profile.role],
    email: profile.email,
    phone: profile.phone || undefined,
    status: profile.is_active ? 'ACTIVE' : 'LOCKED',
  };
};
export default function App() {
  // Accounts state - dữ liệu sẽ được tải từ Supabase
const [accounts, setAccounts] = useState<UserAccount[]>([]);
const [currentTab, setCurrentTab] = useState<string>('quan_ly_tong_quan');

  // Current logged in user (defaults to Admin for Day 0 setup)
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  useEffect(() => {
  let isMounted = true;

  const restoreSession = async () => {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error || !session || !isMounted) {
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, account_code, full_name, role, email, phone, is_active')
      .eq('id', session.user.id)
      .single();

    if (profileError || !profile || !isMounted) {
      await supabase.auth.signOut();
      return;
    }

    if (!profile.is_active || !profile.account_code) {
      await supabase.auth.signOut();
      return;
    }

    const user: UserAccount = {
      id: profile.account_code,
      supabaseId: profile.id,
      name: profile.full_name,
      role: profile.role,
      roleTitle:
        profile.role === 'ADMIN'
          ? 'Quản lý'
          : profile.role === 'TEACHER'
            ? 'Giáo viên'
            : 'Học viên',
      email: profile.email || session.user.email || '',
      phone: profile.phone || '',
      status: 'ACTIVE',
    };

    setCurrentUser(user);
  };

  restoreSession();

  return () => {
    isMounted = false;
  };
}, []);
// Load account list from Supabase
useEffect(() => {
  let isMounted = true;

  const loadAccounts = async () => {
    if (!currentUser?.supabaseId) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, account_code, full_name, role, email, phone, is_active')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Không thể tải danh sách tài khoản:', error.message);
      return;
    }
    console.log('Số tài khoản tải được:', data?.length);
    console.log('Mã tài khoản tải được:', data?.map((p) => p.account_code));
    console.log('UUID tài khoản tải được:', data?.map((p) => ({
      account_code: p.account_code,
      id: p.id,
    })));

    if (!isMounted || !data) return;

    const mappedAccounts: UserAccount[] = data.map((profile) =>
      mapProfileToAccount({
        ...profile,
        role: profile.role as UserRole,
      })
    );

    setAccounts(mappedAccounts);
  };

  loadAccounts();

  return () => {
    isMounted = false;
  };
}, [currentUser?.supabaseId, currentTab]);
  // Tab navigation state
  useEffect(() => {
  if (!currentUser) return;

  if (currentUser.role === 'ADMIN') {
    setCurrentTab('quan_ly_tong_quan');
  } else if (currentUser.role === 'TEACHER') {
    setCurrentTab('giao_vien_tong_quan');
  } else if (currentUser.role === 'STUDENT') {
    setCurrentTab('hoc_vien_tong_quan');
  }
}, [currentUser?.id]);

  // Homework data state (lms_assignments)
  const [assignments, setAssignments] = useState<HomeworkAssignment[]>([]);

  // Inquiries data state (lms_inquiries)
  const [inquiries, setInquiries] = useState<StudentInquiry[]>(() =>
    readStorage<StudentInquiry[]>('lms_inquiries', INITIAL_INQUIRIES)
  );

  // Support plan state
  const [supportPlan, setSupportPlan] = useState<StudentSupportPlan>(INITIAL_SUPPORT_PLAN);

  // Student goals state
  const [goals, setGoals] = useState<StudentGoals>(INITIAL_GOALS);

  // Lesson sessions shared state (lms_sessions)
  const [sessions, setSessions] = useState<LessonSession[]>(() =>
    readStorage<LessonSession[]>('lms_sessions', INITIAL_LESSONS)
  );
// Load lesson sessions from Supabase
useEffect(() => {
  let isMounted = true;

  const loadSessions = async () => {
    if (!currentUser?.supabaseId) return;
    const { data, error } = await supabase
      .from('lessons')
      .select('id, lesson_name, lesson_date, start_time, end_time, content, status, is_rescheduled')
      .eq('class_id', 'daca9d89-66d0-4ae9-8da7-a5187207184e')
      .order('lesson_date', { ascending: true });

    if (error) {
      console.error('Không thể tải danh sách buổi học:', error.message);
      return;
    }

    if (!isMounted || !data) return;

    const { data: materials, error: materialsError } = data.length
      ? await supabase.from('lesson_materials')
          .select('id, lesson_id, storage_path, file_name, file_size, file_type, is_slide')
          .in('lesson_id', data.map((lesson) => lesson.id))
      : { data: [], error: null };
    if (materialsError) console.error('Không thể tải tài liệu buổi học:', materialsError.message);
    const filesByLesson = new Map<string, { slide?: SessionMaterialFile; extra: SessionMaterialFile[] }>();
    for (const material of materials || []) {
      const entry = filesByLesson.get(material.lesson_id) || { extra: [] };
      const file: SessionMaterialFile = {
        id: material.id,
        name: material.file_name,
        size: material.file_size || undefined,
        type: material.file_type as SessionMaterialFile['type'],
        storagePath: material.storage_path,
      };
      if (material.is_slide) entry.slide = file;
      else entry.extra.push(file);
      filesByLesson.set(material.lesson_id, entry);
    }

    const mappedSessions: LessonSession[] = data.map((lesson) => {
      const isCancelled = lesson.status === 'CANCELLED';
      const isConducted = lesson.status === 'COMPLETED';

      return {
        id: lesson.id,
        date: lesson.lesson_date,
        time: lesson.start_time || '',
        startTime: lesson.start_time || '',
        endTime: lesson.end_time || '',
        type: lesson.is_rescheduled ? 'RESCHEDULED' : isCancelled ? 'CANCELLED' : 'REGULAR',
        chapterLesson: lesson.lesson_name,
        content: lesson.content || '',
        slideFile: filesByLesson.get(lesson.id)?.slide,
        supplementaryFiles: filesByLesson.get(lesson.id)?.extra || [],
        isConducted,
        status: isConducted
          ? 'COMPLETED'
          : 'UPCOMING',
      };
    });

    setSessions(mappedSessions);
    console.log('Số buổi học tải từ Supabase:', mappedSessions.length);
  };

  loadSessions();

  return () => {
    isMounted = false;
  };
}, [currentUser?.supabaseId]);

// Load assignments from Supabase
useEffect(() => {
  let isMounted = true;

  const loadAssignments = async () => {
    if (!currentUser?.supabaseId) return;
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('class_id', 'daca9d89-66d0-4ae9-8da7-a5187207184e')
      .eq('status', 'PUBLISHED')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Không thể tải bài tập:', error.message);
      return;
    }

    if (!isMounted || !data) return;

    const mappedAssignments: HomeworkAssignment[] = data.map((row) => {
      const questions = (row.questions || {}) as Record<string, any>;

      const savedType = questions.type as AssignmentType | undefined;

      const type: AssignmentType =
        savedType ||
        ({
          WORKBOOK: 'SBT',
          TEXTBOOK: 'SGK',
          VIDEO: 'HOI_THOAI',
          EXTRA: 'BO_SUNG',
        } as Record<string, AssignmentType>)[row.assignment_type] ||
        'SBT';

      const dueDate = row.due_date
        ? new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Ho_Chi_Minh',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
          }).format(new Date(row.due_date))
        : '';

      return {
        id: row.id,
        code: questions.code || '',
        type,
        chapter: row.chapter || '',
        lesson: questions.lesson || '',
        lessonNumber: Number(questions.lessonNumber || 0),
        title: row.title || '',
        hanziTitle: questions.hanziTitle || '',
        dueDate,
        dueTimeText: '23:59',
        session: questions.session || '',
        sessionId: questions.sessionId || '',
        status: 'NOT_SUBMITTED',
        requirements: Array.isArray(questions.requirements)
          ? questions.requirements
          : [],
        teacherNote: questions.teacherNote || row.description || '',
        sbtQuestions: questions.sbtQuestions || [],
        dialogues: questions.dialogues || [],
      };
    });

    if (currentUser?.role === 'STUDENT' && currentUser.supabaseId) {
      const { data: submitted, error: submissionError } = await supabase.from('submissions')
        .select('assignment_id, status')
        .eq('student_id', currentUser.supabaseId);
      if (submissionError) console.error('Không thể tải trạng thái bài nộp:', submissionError);
      if (submitted) {
        const statuses = new Map(submitted.map((item) => [item.assignment_id, item.status]));
        mappedAssignments.forEach((item) => {
          const status = statuses.get(item.id);
          if (status === 'SUBMITTED' || status === 'PENDING_REVIEW') item.status = 'PENDING_REVIEW';
          else if (status === 'GRADED' || status === 'COMPLETED' || status === 'NEEDS_REVISION') item.status = status;
        });
      }
    }
    if (!isMounted) return;
    setAssignments(mappedAssignments);
    console.log('Số bài tập tải từ Supabase:', mappedAssignments.length);
  };

  loadAssignments();

  return () => {
    isMounted = false;
  };
}, [currentUser?.supabaseId]);

  // Attendance records shared state (lms_attendance)
  type AttendanceStatus =
    | 'PRESENT'
    | 'LATE'
    | 'EXCUSED'
    | 'UNEXCUSED';

  const [attendanceRecords, setAttendanceRecords] = useState<
    Record<string, Record<string, AttendanceStatus>>
  >({});

  // Supabase is the source of truth. Keep the old lms_attendance key untouched
  // so attendance recorded only on localhost can be recovered separately.
  useEffect(() => {
    if (!currentUser?.supabaseId || !accounts.length || !sessions.length) return;
    let active = true;
    const loadAttendance = async () => {
      const lessonIds = sessions.map((session) => session.id)
        .filter((id) => /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(id));
      if (!lessonIds.length) return;
      const { data, error } = await supabase.from('attendance')
        .select('lesson_id, student_id, status')
        .in('lesson_id', lessonIds);
      if (error) {
        console.error('Không thể tải điểm danh:', error);
        return;
      }
      if (!active) return;
      const accountByUuid = new Map(accounts.filter((account) => account.supabaseId)
        .map((account) => [account.supabaseId, account.id]));
      const next: Record<string, Record<string, AttendanceStatus>> = {};
      for (const row of data || []) {
        const studentId = accountByUuid.get(row.student_id);
        if (!studentId || !['PRESENT', 'LATE', 'EXCUSED', 'UNEXCUSED'].includes(row.status)) continue;
        (next[studentId] ??= {})[row.lesson_id] = row.status as AttendanceStatus;
      }
      setAttendanceRecords(next);
    };
    void loadAttendance();
    return () => { active = false; };
  }, [currentUser?.supabaseId, accounts, sessions]);

  // Lesson grading & submissions shared state (lms_submissions)
  const [lessonsData, setLessonsData] = useState<LessonGradingItem[]>(() =>
    readStorage<LessonGradingItem[]>('lms_submissions', INITIAL_LESSON_GRADING_DATA)
  );

  // Selected lesson for Student Assignments screen (null = Screen 1: Lesson list; number = Screen 2: Lesson detail)
  const [studentSelectedLesson, setStudentSelectedLesson] = useState<number | null>(null);

  // Update a student's submission / grading record inside lessonsData
  const handleUpdateStudentRecord = (
    lessonNumber: number,
    studentId: string,
    updater: (prev: StudentLessonGradingRecord) => StudentLessonGradingRecord
  ) => {
    setLessonsData((prev) =>
      prev.map((les) => {
        if (les.lessonNumber !== lessonNumber) return les;
        return {
          ...les,
          students: les.students.map((st) => {
            if (st.studentId !== studentId) return st;
            return updater(st);
          }),
        };
      })
    );
  };

  // Tab change handler ensuring clicking "Bài tập của tôi" always opens Screen 1 (Lesson list)
  const handleTabChange = (tabId: string) => {
    if (tabId === 'hoc_vien_bai_tap') {
      setStudentSelectedLesson(null);
    }
    setCurrentTab(tabId);
  };

  const handleSaveSession = async (savedSession: LessonSession) => {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    savedSession.id
  );

  const lessonData = {
    class_id: 'daca9d89-66d0-4ae9-8da7-a5187207184e',
    lesson_name: savedSession.chapterLesson,
    lesson_date: savedSession.date,
    start_time: savedSession.startTime || null,
    end_time: savedSession.endTime || null,
    content: savedSession.content || null,
    is_rescheduled: savedSession.type === 'RESCHEDULED',
    status:
      savedSession.type === 'CANCELLED'
        ? 'CANCELLED'
        : savedSession.isConducted
          ? 'COMPLETED'
          : 'SCHEDULED',
  };

  let result;

  if (isUuid) {
    const { data: existingLesson, error: checkError } = await supabase
      .from('lessons')
      .select('id')
      .eq('id', savedSession.id)
      .maybeSingle();

    if (checkError) {
      alert(`Không thể kiểm tra buổi học: ${checkError.message}`);
      return;
    }

    result = existingLesson
      ? await supabase
          .from('lessons')
          .update(lessonData)
          .eq('id', savedSession.id)
          .select('id')
          .single()
      : await supabase
          .from('lessons')
          .insert(lessonData)
          .select('id')
          .single();
  } else {
    result = await supabase
      .from('lessons')
      .insert(lessonData)
      .select('id')
      .single();
  }

  const { data, error } = result;
  if (error || !data) throw new Error(`Không thể lưu buổi học: ${error?.message || 'Không có dữ liệu trả về.'}`);

  const selectedFiles = [savedSession.slideFile, ...savedSession.supplementaryFiles].filter(
    (file): file is SessionMaterialFile => Boolean(file)
  );
  const { data: oldMaterials, error: oldError } = await supabase.from('lesson_materials')
    .select('id, storage_path').eq('lesson_id', data.id);
  if (oldError) throw new Error(`Không thể kiểm tra tài liệu đã lưu: ${oldError.message}. Hãy chạy migration lesson_materials.`);

  const createdPaths: string[] = [];
  const createdIds: string[] = [];
  const persistedFiles: SessionMaterialFile[] = [];
  try {
    for (const file of selectedFiles) {
      if (file.storagePath && !file.pendingFile) {
        persistedFiles.push(file);
        continue;
      }
      if (!file.pendingFile) throw new Error(`Tệp ${file.name} chỉ tồn tại tạm trong trình duyệt. Hãy chọn lại tệp trước khi lưu.`);
      if (file.pendingFile.size > 50 * 1024 * 1024) throw new Error(`${file.name} vượt quá 50 MB.`);
      const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
      const path = `${data.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from('lesson-materials').upload(path, file.pendingFile);
      if (uploadError) throw new Error(`Không thể tải ${file.name}: ${uploadError.message}`);
      createdPaths.push(path);
      const { data: savedFile, error: metadataError } = await supabase.from('lesson_materials').insert({
        lesson_id: data.id,
        storage_path: path,
        file_name: file.name,
        file_size: file.size || null,
        file_type: file.type,
        is_slide: file === savedSession.slideFile,
      }).select('id').single();
      if (metadataError || !savedFile) throw new Error(`Không thể lưu thông tin ${file.name}: ${metadataError?.message || 'Không có dữ liệu trả về.'}`);
      createdIds.push(savedFile.id);
      persistedFiles.push({ id: savedFile.id, name: file.name, size: file.size, type: file.type, storagePath: path });
    }
    const keptIds = new Set(persistedFiles.map((file) => file.id));
    const removed = (oldMaterials || []).filter((file) => !keptIds.has(file.id));
    if (removed.length) {
      const { error: removeError } = await supabase.from('lesson_materials').delete().in('id', removed.map((file) => file.id));
      if (removeError) throw new Error(`Không thể cập nhật danh sách tài liệu: ${removeError.message}`);
      await supabase.storage.from('lesson-materials').remove(removed.map((file) => file.storage_path));
    }
  } catch (saveError) {
    if (createdIds.length) await supabase.from('lesson_materials').delete().in('id', createdIds);
    if (createdPaths.length) await supabase.storage.from('lesson-materials').remove(createdPaths);
    throw saveError;
  }

  const sessionWithDbId: LessonSession = {
    ...savedSession,
    id: data.id,
    slideFile: savedSession.slideFile ? persistedFiles[0] : undefined,
    supplementaryFiles: persistedFiles.slice(savedSession.slideFile ? 1 : 0),
  };

  setSessions((prev) => {
    const idx = prev.findIndex(
      (s) => s.id === savedSession.id || s.id === data.id
    );

    if (idx >= 0) {
      const next = [...prev];
      next[idx] = sessionWithDbId;
      return next;
    }

    return [...prev, sessionWithDbId];
  });
};
const handleUpdateAttendance = async (
  studentId: string,
  sessionId: string,
  status: AttendanceStatus
) => {
  const student = accounts.find((account) => account.id === studentId);

  if (!student?.supabaseId) {
    alert(`Không tìm thấy UUID Supabase của học viên ${studentId}`);
    return;
  }

  const { error } = await supabase
    .from('attendance')
    .upsert(
      {
        lesson_id: sessionId,
        student_id: student.supabaseId,
        status,
      },
      { onConflict: 'lesson_id,student_id' }
    );

  if (error) {
    console.error('Lỗi lưu điểm danh:', error);
    alert(`Không thể lưu điểm danh: ${error.message}`);
    return;
  }

  setAttendanceRecords((prev) => ({
    ...prev,
    [studentId]: {
      ...(prev[studentId] || {}),
      [sessionId]: status,
    },
  }));
};
const handleDeleteAttendance = async (
  studentId: string,
  sessionId: string
) => {
  const student = accounts.find((account) => account.id === studentId);

  if (!student?.supabaseId) {
    alert(`Không tìm thấy UUID Supabase của học viên ${studentId}`);
    return;
  }

  const { error } = await supabase
    .from('attendance')
    .delete()
    .eq('lesson_id', sessionId)
    .eq('student_id', student.supabaseId);

  if (error) {
    console.error('Lỗi xóa điểm danh:', error);
    alert(`Không thể xóa điểm danh: ${error.message}`);
    return;
  }

  setAttendanceRecords((prev) => {
    const updatedStudentRecords = { ...(prev[studentId] || {}) };
    delete updatedStudentRecords[sessionId];

    return {
      ...prev,
      [studentId]: updatedStudentRecords,
    };
  });
};
  // Vocabulary Decks shared state (lms_flashcards)
  const [vocabDecks, setVocabDecks] = useState<VocabDeck[]>(INITIAL_VOCAB_DECKS);

  React.useEffect(() => {
    if (!currentUser?.supabaseId) return;
    let active = true;
    supabase.from('vocab_decks').select('id, title, chapter, lesson_title, session_id, assignment_id, is_published, words, created_at')
      .order('created_at', { ascending: true }).then(({ data, error }) => {
        if (error) { console.error('Không thể tải bộ từ:', error.message); return; }
        if (active) setVocabDecks((data || []).map((row) => ({
          id: row.id, title: row.title, chapter: row.chapter, lessonTitle: row.lesson_title,
          sessionId: row.session_id || undefined, assignmentId: row.assignment_id || undefined,
          isPublished: row.is_published, words: row.words as VocabDeck['words'], createdAt: row.created_at,
        })));
      });
    return () => { active = false; };
  }, [currentUser?.supabaseId]);

  // Account profiles come from Supabase; do not cache temporary passwords.
  React.useEffect(() => {
    localStorage.removeItem('lms_users');
  }, []);

  // Persist the remaining domains to their separate central localStorage keys
  React.useEffect(() => {
    try {
      localStorage.setItem('lms_sessions', JSON.stringify(sessions));
    } catch (e) {
      console.warn(e);
    }
  }, [sessions]);

  React.useEffect(() => {
    localStorage.removeItem('lms_assignments');
  }, []);

  React.useEffect(() => {
    try {
      localStorage.setItem('lms_submissions', JSON.stringify(lessonsData));
    } catch (e) {
      console.warn(e);
    }
  }, [lessonsData]);


  React.useEffect(() => {
    try {
      localStorage.setItem('lms_inquiries', JSON.stringify(inquiries));
    } catch (e) {
      console.warn(e);
    }
  }, [inquiries]);

  // Mastered words per current student (Persistent via localStorage per student ID)
  const [masteredWordIds, setMasteredWordIds] = useState<Set<string>>(new Set());

  // Sync mastered words whenever currentUser changes (e.g. switching student accounts)
  React.useEffect(() => {
    if (!currentUser?.supabaseId || currentUser.role !== 'STUDENT') { setMasteredWordIds(new Set()); return; }
    let active = true;
    setMasteredWordIds(new Set());
    supabase.from('vocab_progress').select('word_id').eq('student_id', currentUser.supabaseId)
      .then(({ data, error }) => {
        if (error) console.error('Không thể tải tiến độ từ vựng:', error.message);
        else if (active) setMasteredWordIds(new Set((data || []).map((row) => row.word_id)));
      });
    return () => { active = false; };
  }, [currentUser?.supabaseId, currentUser?.role]);

  // Handle student marking word as mastered
  const handleMarkWordMastered = async (wordId: string) => {
    if (!currentUser?.supabaseId || currentUser.role !== 'STUDENT' || masteredWordIds.has(wordId)) return;
    const deck = vocabDecks.find((item) => item.words.some((word) => word.id === wordId));
    if (!deck) return;
    const { error } = await supabase.from('vocab_progress').insert({
      student_id: currentUser.supabaseId, deck_id: deck.id, word_id: wordId,
    });
    if (error) throw new Error(`Không thể lưu tiến độ: ${error.message}`);
    setMasteredWordIds((prev) => new Set([...prev, wordId]));
  };

  // Handle teacher saving deck
  const handleSaveDeck = async (deck: VocabDeck) => {
    const { error } = await supabase.from('vocab_decks').upsert({
      id: deck.id, title: deck.title, chapter: deck.chapter, lesson_title: deck.lessonTitle,
      session_id: deck.sessionId || null, assignment_id: deck.assignmentId || null,
      is_published: deck.isPublished, words: deck.words, created_at: deck.createdAt,
    });
    if (error) throw new Error(`Không thể lưu bộ từ: ${error.message}`);
    setVocabDecks((prev) => {
      const idx = prev.findIndex((d) => d.id === deck.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = deck;
        return next;
      }
      return [...prev, deck];
    });
  };

  // Handle teacher deleting deck
  const handleDeleteDeck = async (deckId: string) => {
    const { error } = await supabase.from('vocab_decks').delete().eq('id', deckId);
    if (error) throw new Error(`Không thể xóa bộ từ: ${error.message}`);
    setVocabDecks((prev) => prev.filter((d) => d.id !== deckId));
  };

  // Reset password modal state
  const [showResetPasswordModal, setShowResetPasswordModal] = useState<boolean>(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState<string>('');
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>('');
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  

  const handleLogout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert('Đăng xuất thất bại: ' + error.message);
    return;
  }

  setCurrentUser(null);
};

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    if (user.role === 'STUDENT') {
      setCurrentTab('hoc_vien_tong_quan');
    } else if (user.role === 'TEACHER') {
      setCurrentTab('giao_vien_tong_quan');
    } else {
      setCurrentTab('quan_ly_tong_quan');
    }
  };
// Create assignment in Supabase
const handleCreateAssignment = async (
  newAssign: HomeworkAssignment
): Promise<void> => {
  if (!currentUser?.supabaseId) {
    throw new Error('Không xác định được tài khoản đang đăng nhập.');
  }

  const { data, error } = await supabase
    .from('assignments')
    .insert({
      class_id: 'daca9d89-66d0-4ae9-8da7-a5187207184e',
      created_by: currentUser.supabaseId,
      title: newAssign.title,
      description: newAssign.teacherNote || newAssign.requirements.join('\n'),
      chapter: newAssign.chapter,
assignment_type: ({
  SBT: 'WORKBOOK',
  SGK: 'TEXTBOOK',
  HOI_THOAI: 'VIDEO',
  BO_SUNG: 'EXTRA',
} as const)[newAssign.type],
      questions: {
        type: newAssign.type,
        code: newAssign.code,
        lesson: newAssign.lesson,
        lessonNumber: newAssign.lessonNumber,
        hanziTitle: newAssign.hanziTitle,
        session: newAssign.session,
        sessionId: newAssign.sessionId,
        requirements: newAssign.requirements,
        teacherNote: newAssign.teacherNote,
        sbtQuestions: newAssign.sbtQuestions,
        dialogues: newAssign.dialogues,
      },
      total_points: newAssign.type === 'SBT' ? 300 : 0,
      due_date: newAssign.dueDate
        ? new Date(`${newAssign.dueDate}T23:59:00+07:00`).toISOString()
        : null,
      status: 'PUBLISHED',
    })
    .select('id')
    .single();

  if (error) {
  console.error('Lỗi lưu bài tập:', JSON.stringify(error, null, 2));    throw error;
  }

  setAssignments((prev) => [
    { ...newAssign, id: data.id },
    ...prev,
  ]);
};

const handleDeleteAssignment = async (assignment: HomeworkAssignment): Promise<void> => {
  if (!currentUser?.supabaseId || !['TEACHER', 'ADMIN'].includes(currentUser.role)) {
    throw new Error('Tài khoản này không có quyền xóa bài tập.');
  }

  const { count, error: checkError } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('assignment_id', assignment.id);
  if (checkError) throw new Error(`Không kiểm tra được bài nộp: ${checkError.message}`);
  if (count === null) throw new Error('Không xác định được số bài nộp, chưa thể xóa.');
  if (count > 0) throw new Error(`Bài này đã có ${count} lượt nộp. Hãy giữ bài và kết quả của học viên.`);

  const { data, error } = await supabase
    .from('assignments')
    .delete()
    .eq('id', assignment.id)
    .eq('class_id', 'daca9d89-66d0-4ae9-8da7-a5187207184e')
    .select('id');
  if (error) throw new Error(`Không thể xóa bài tập: ${error.message}`);
  if (!data?.length) throw new Error('Không xóa được bài tập. Hãy kiểm tra quyền xóa trong Supabase.');
  setAssignments((prev) => prev.filter((item) => item.id !== assignment.id));
};
  // Student assignment submission handler
  const handleAssignmentSubmitted = (
    id: string,
    submission: {
      audioName?: string;
      imageName?: string;
      note?: string;
      sbtAnswers?: Record<number, string>;
      submittedDialoguesCount?: number;
    }
  ) => {
    setAssignments((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          return {
            ...a,
            status: 'PENDING_REVIEW',
            submittedAt: 'Hôm nay lúc 21:15',
            audioFileName: submission.audioName || a.audioFileName,
            imageFileName: submission.imageName || a.imageFileName,
            studentNote: submission.note || a.studentNote,
            sbtStudentAnswers: submission.sbtAnswers || a.sbtStudentAnswers,
            submittedDialoguesCount: submission.submittedDialoguesCount ?? a.submittedDialoguesCount,
          };
        }
        return a;
      })
    );
  };

  // Teacher grade assignment (supports 300 scale SBT and non-numeric types)
  const handleGradeAssignment = (
    assignmentId: string,
    scoreOrUpdated: number | Partial<HomeworkAssignment>,
    comment?: string
  ) => {
    setAssignments((prev) =>
      prev.map((a) => {
        if (a.id === assignmentId) {
          if (typeof scoreOrUpdated === 'object') {
            return {
              ...a,
              ...scoreOrUpdated,
            };
          }
          return {
            ...a,
            status: 'GRADED',
            feedback: {
              teacherName: 'Cô Quỳnh Anh',
              gradedDate: 'Hôm nay',
              comment: comment || '',
            },
          };
        }
        return a;
      })
    );
  };

  // Student support plan report
  const handlePlanReported = () => {
    setSupportPlan((prev) => ({
      ...prev,
      status: 'PENDING_REVIEW',
      progressPercent: 90,
      tasks: prev.tasks.map((t) => ({ ...t, status: 'SUBMITTED' })),
    }));
  };

  // Student post inquiry
  const handleAddInquiry = (newInquiry: StudentInquiry) => {
    setInquiries((prev) => [newInquiry, ...prev]);
  };

  // Student delete inquiry (only allowed when unanswered by teacher)
  const handleDeleteInquiry = (inquiryId: string) => {
    setInquiries((prev) => prev.filter((inq) => inq.id !== inquiryId));
  };

  // Student edit inquiry (only allowed when unanswered by teacher)
  const handleEditInquiry = (inquiryId: string, updated: Partial<StudentInquiry>) => {
    setInquiries((prev) =>
      prev.map((inq) => (inq.id === inquiryId ? { ...inq, ...updated } : inq))
    );
  };

  // Teacher reply inquiry
  const handleReplyInquiry = (inquiryId: string, reply: string) => {
    setInquiries((prev) =>
      prev.map((inq) => {
        if (inq.id === inquiryId) {
          return {
            ...inq,
            status: 'RESOLVED',
            teacherResponse: {
              teacherName: 'Cô Quỳnh Anh',
              respondedAt: 'Hôm nay lúc 16:30',
              content: reply,
            },
          };
        }
        return inq;
      })
    );
  };

  // Admin add account
  const handleAddAccount = (newAccount: UserAccount) => {
  setAccounts((prev) => [newAccount, ...prev]);
};

const handleDeleteAccount = async (accountId: string): Promise<void> => {
  const { data, error } = await supabase.functions.invoke('admin-delete-account', {
    body: { account_code: accountId },
  });
  if (error || !data?.success) {
    throw new Error(data?.error || error?.message || 'Không thể xóa tài khoản.');
  }
  setAccounts((prev) => prev.filter((account) => account.id !== accountId));
};

const handleToggleLock = async (user: UserAccount) => {
  const newIsActive = user.status !== 'ACTIVE';

  const { data, error } = await supabase
  .from('profiles')
  .update({ is_active: newIsActive })
  .eq('account_code', user.id)
  .select('account_code, is_active');
console.log('Kết quả cập nhật:', data);

  if (error) {
    console.error('Lỗi cập nhật trạng thái tài khoản:', error.message);
    alert('Không thể cập nhật trạng thái tài khoản: ' + error.message);
    return;
  }

  setAccounts((prev) =>
    prev.map((acc) =>
      acc.id === user.id
        ? { ...acc, status: newIsActive ? 'ACTIVE' : 'LOCKED' }
        : acc
    )
  );

  alert(newIsActive ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.');
};

  // Admin reset account password
 // Admin reset account password
const handleAdminResetPassword = async (
  user: UserAccount
): Promise<string> => {
  const tempPass = 'QA#' + Math.floor(100000 + Math.random() * 900000);

  const { data, error } = await supabase.functions.invoke(
    'admin-reset-password',
    {
      body: {
        account_code: user.id,
        password: tempPass,
      },
    }
  );

  if (error) {
    console.error('Lỗi cấp lại mật khẩu:', error);
    throw new Error(error.message || 'Không thể cấp lại mật khẩu.');
  }

  if (!data?.success) {
    throw new Error(data?.error || 'Không thể cấp lại mật khẩu.');
  }

  return tempPass;
};
  
// User self-service reset password submit
const handleSelfPasswordSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!currentPasswordInput) {
    alert('Vui lòng nhập mật khẩu hiện tại!');
    return;
  }

  if (!newPasswordInput || newPasswordInput.length < 6) {
    alert('Mật khẩu mới phải có ít nhất 6 ký tự!');
    return;
  }

  if (newPasswordInput !== confirmPasswordInput) {
    alert('Mật khẩu xác nhận không khớp!');
    return;
  }

  try {
    // Lấy email của tài khoản đang đăng nhập
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user?.email) {
      throw new Error('Không tìm thấy thông tin tài khoản!');
    }

    // Xác thực mật khẩu hiện tại
    const { error: verifyError } =
      await supabase.auth.signInWithPassword({
        email: userData.user.email,
        password: currentPasswordInput,
      });

    if (verifyError) {
      alert('Mật khẩu hiện tại không chính xác!');
      return;
    }

    // Cập nhật mật khẩu mới trên Supabase
    const { error: updateError } =
      await supabase.auth.updateUser({
        password: newPasswordInput,
      });

    if (updateError) {
      throw updateError;
    }

    setResetSuccessMessage(
      'Đổi mật khẩu thành công! Bạn có thể sử dụng mật khẩu mới cho các lần đăng nhập tiếp theo.'
    );

    setTimeout(() => {
      setResetSuccessMessage(null);
      setShowResetPasswordModal(false);
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
    }, 2000);

  } catch (error) {
    console.error('Password update error:', error);

    alert(
      error instanceof Error
        ? 'Đổi mật khẩu thất bại: ' + error.message
        : 'Đã xảy ra lỗi khi đổi mật khẩu!'
    );
  }
};


  // If user is not logged in, render the login view
  if (!currentUser) {
  return <LoginView onLoginSuccess={handleLoginSuccess} />;
}

  const normalizedTab = currentTab.replace(/-/g, '_');
  const gradedAssignments = assignments.filter((a) => a.status === 'GRADED');

  return (
    <div className="bg-background font-body-md text-body-md text-on-surface antialiased min-h-screen">
      {/* Header */}
      <Header
      currentUser={currentUser}
      onLogout={handleLogout}
      onOpenResetPassword={() => setShowResetPasswordModal(true)}
      />

      {/* Adaptive Sidebar */}
      <Sidebar
        role={currentUser.role}
        currentTab={currentTab}
        onTabChange={handleTabChange}
      />

      {/* Main Content Area */}
      <div className="pl-64">
        <main className="relative w-full pt-16 bg-surface min-h-screen px-margin py-space-lg">
          {/* ==================== STUDENT VIEWS ==================== */}
          {currentUser.role === 'STUDENT' && (
            <>
              {normalizedTab === 'hoc_vien_tong_quan' && (
                <StudentOverview
                  onNavigateTab={(tab) => handleTabChange(tab)}
                  currentUser={currentUser}
                  supportPlan={supportPlan}
                  sessions={sessions}
                  assignments={assignments}
                  vocabDecks={vocabDecks}
                  masteredWordIds={masteredWordIds}
                />
              )}

              {normalizedTab === 'hoc_vien_ho_so' && (
                <StudentProfileGoals
                  currentUser={currentUser}
                  goals={goals}
                  onUpdateGoals={(updated) => setGoals(updated)}
                  vocabDecks={vocabDecks}
                  masteredWordIds={masteredWordIds}
                  onNavigateTab={(tab) => handleTabChange(tab)}
                />
              )}

              {normalizedTab === 'hoc_vien_tu_vung' && (
                <VocabFlashcards
                  decks={vocabDecks}
                  currentUser={currentUser}
                  masteredWordIds={masteredWordIds}
                  onMarkWordMastered={handleMarkWordMastered}
                  onNavigateTab={(tab) => handleTabChange(tab)}
                />
              )}

              {normalizedTab === 'hoc_vien_lich_hoc' && (
                <StudentScheduleMaterials lessons={sessions} assignments={assignments} />
              )}

              {normalizedTab === 'hoc_vien_bai_tap' && (
                <StudentHomework currentUser={currentUser} assignments={assignments}
                  onSubmitted={(id) => setAssignments((previous) => previous.map((item) =>
                    item.id === id ? { ...item, status: 'PENDING_REVIEW' } : item
                  ))} />
              )}

              {normalizedTab === 'hoc_vien_ket_qua' && (
                <StudentResultsFeedback
                  gradedAssignments={gradedAssignments}
                  currentUser={currentUser}
                  lessonsData={lessonsData}
                  attendanceRecords={attendanceRecords}
                  sessions={sessions}
                  masteredWordIds={masteredWordIds}
                  vocabDecks={vocabDecks}
                />
              )}

              {normalizedTab === 'hoc_vien_phan_hoi' && (
                <SupportWorkflow user={currentUser} accounts={accounts} sessions={sessions} onNavigatePlan={() => setCurrentTab('hoc_vien_ke_hoach')} view="inquiries" />
              )}

              {normalizedTab === 'hoc_vien_ke_hoach' && (
                <SupportWorkflow user={currentUser} accounts={accounts} view="plans" />
              )}
            </>
          )}

          {/* ==================== TEACHER VIEWS ==================== */}
          {currentUser.role === 'TEACHER' && (
            <>
              {normalizedTab === 'giao_vien_tong_quan' && (
                <TeacherOverview
                  onNavigateTab={(tab) => setCurrentTab(tab)}
                  assignments={assignments}
                  inquiries={inquiries}
                  supportPlan={supportPlan}
                  students={accounts}
                  sessions={sessions}
                />
              )}

              {(normalizedTab === 'giao_vien_buoi_hoc_tai_lieu' ||
                normalizedTab === 'giao_vien_lop_hoc') && (
                <>
                  <SessionScheduleCalendar
                    sessions={sessions}
                    assignments={assignments}
                    onAddAssignment={handleCreateAssignment}
                    onDeleteAssignment={handleDeleteAssignment}
                    onSaveSession={handleSaveSession}
                    isTeacher={true}
                    accounts={accounts}
                    attendanceRecords={attendanceRecords}
                    onUpdateAttendance={handleUpdateAttendance}
                    onDeleteAttendance={handleDeleteAttendance}

                  />

                  {normalizedTab === 'giao_vien_lop_hoc' && (
                    <TeacherAttendance
                      accounts={accounts}
                      sessions={sessions}
                      attendanceRecords={attendanceRecords}
                      onUpdateAttendance={handleUpdateAttendance}

                    />
                  )}
                </>
              )}

              {normalizedTab === 'giao_vien_tu_vung' && (
                <TeacherVocabManager
                  decks={vocabDecks}
                  sessions={sessions}
                  assignments={assignments}
                  onSaveDeck={handleSaveDeck}
                  onDeleteDeck={handleDeleteDeck}
                  onPreviewDeck={(deckId) => {
                    setCurrentTab('hoc_vien_tu_vung');
                  }}
                />
              )}

              {normalizedTab === 'giao_vien_cham_bai' && (
                <TeacherHomeworkReview assignments={assignments} students={accounts} />
              )}

              {normalizedTab !== 'giao_vien_tong_quan' &&
                normalizedTab !== 'giao_vien_buoi_hoc_tai_lieu' &&
                normalizedTab !== 'giao_vien_lop_hoc' &&
                normalizedTab !== 'giao_vien_tu_vung' &&
                normalizedTab !== 'giao_vien_cham_bai' &&
                normalizedTab !== 'giao_vien_phan_hoi' &&
                normalizedTab !== 'giao_vien_ke_hoach_bo_tro' &&
                normalizedTab !== 'giao_vien_theo_doi_canh_bao' && (
                  <TeacherManagement
                    currentTab={currentTab}
                    assignments={assignments}
                    onGradeAssignment={handleGradeAssignment}
                    supportPlan={supportPlan}
                    onUpdateSupportPlan={(newPlan) => setSupportPlan(newPlan)}
                    inquiries={inquiries}
                    onReplyInquiry={handleReplyInquiry}
                    students={accounts}
                    lessonsData={lessonsData}
                    onUpdateLessonsData={setLessonsData}
                  />
                )}
              {normalizedTab === 'giao_vien_phan_hoi' && <SupportWorkflow user={currentUser} accounts={accounts} view="inquiries" />}
              {(normalizedTab === 'giao_vien_ke_hoach_bo_tro' || normalizedTab === 'giao_vien_theo_doi_canh_bao') && <SupportWorkflow user={currentUser} accounts={accounts} view="plans" />}
            </>
          )}

          {/* ==================== ADMIN VIEWS ==================== */}
          {currentUser.role === 'ADMIN' && (
            <>
              {normalizedTab === 'quan_ly_tong_quan' && (
                <AdminOverview
                  accounts={accounts}
                  sessions={sessions}
                  assignments={assignments}
                  onOpenCreateAccount={(role) => {
                    setCurrentTab('quan_ly_tai_khoan');
                  }}
                  onResetPassword={handleAdminResetPassword}
                  onNavigateTab={(tab) => setCurrentTab(tab)}
                />
              )}

              {normalizedTab === 'quan_ly_tai_khoan' && (
                <AdminAccounts
                  accounts={accounts}
                  onAddAccount={handleAddAccount}
                  onDeleteAccount={handleDeleteAccount}
                  onToggleLock={handleToggleLock}
                  onResetPassword={handleAdminResetPassword}
                />
              )}

              {(normalizedTab === 'quan_ly_lop' ||
                normalizedTab === 'quan_ly_lop_hoc') && (
                <AdminClassOperations
                  accounts={accounts}
                  sessions={sessions}
                  assignments={assignments}
                  attendanceRecords={attendanceRecords}
                  onSaveSession={handleSaveSession}
                  onDeleteSession={(sessionId) =>
                    setSessions((prev) => prev.filter((s) => s.id !== sessionId))
                  }
                  onAddAssignment={handleCreateAssignment}
                  onUpdateAttendance={handleUpdateAttendance}
                />
              )}

              {normalizedTab === 'quan_ly_bao_cao' && (
                <AdminReports
                  accounts={accounts}
                  assignments={assignments}
                  sessions={sessions}
                  attendanceRecords={attendanceRecords}
                />
              )}
              {normalizedTab === 'quan_ly_duyet_ho_tro' && <SupportWorkflow user={currentUser} accounts={accounts} view="plans" />}
            </>
          )}
        </main>
      </div>

      {/* Password Reset Modal (accessible from header) */}
      {showResetPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-md w-full p-space-lg shadow-2xl border border-surface-container">
            <div className="flex items-start justify-between mb-space-md">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">lock_reset</span>
                </span>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-primary">Đổi mật khẩu tài khoản</h3>
                  <p className="font-pinyin-caption text-pinyin-caption text-secondary">
                    Tài khoản: {currentUser.name} ({currentUser.id})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetPasswordModal(false)}
                className="text-secondary hover:text-primary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {resetSuccessMessage ? (
              <div className="p-4 bg-tertiary-fixed/40 text-on-tertiary-fixed-variant rounded-xl text-center text-xs font-semibold flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
                {resetSuccessMessage}
              </div>
            ) : (
              <form onSubmit={handleSelfPasswordSubmit} className="flex flex-col gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Mật khẩu hiện tại
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    placeholder="Nhập mật khẩu hiện tại"
                    className="w-full p-2.5 rounded-lg border border-surface-container text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Mật khẩu mới (Tối thiểu 6 ký tự)
                  </label>
                  <input
                    type="password"
                    required
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Nhập mật khẩu mới"
                    className="w-full p-2.5 rounded-lg border border-surface-container text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Xác nhận mật khẩu mới
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full p-2.5 rounded-lg border border-surface-container text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowResetPasswordModal(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-secondary hover:bg-surface-container transition-colors"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-bold bg-primary text-on-primary hover:opacity-95 transition-opacity"
                  >
                    Xác nhận đổi
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
