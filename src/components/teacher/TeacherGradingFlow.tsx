import React, { useState, useMemo } from 'react';
import {
  LessonGradingItem,
  LessonTaskConfig,
  StudentLessonGradingRecord,
  LessonTaskType,
  SubmissionOverallStatus,
  TeacherGradingStatus,
} from '../../types';
import {
  INITIAL_LESSON_GRADING_DATA,
  DEFAULT_B7_ANSWER_KEYS,
  DEFAULT_B7_ESSAY_PROMPTS,
} from '../../data/lessonGradingData';

interface TeacherGradingFlowProps {
  onSyncWithAssignments?: (studentId: string, lessonNumber: number, sbtScore: number, teacherComment: string) => void;
  lessonsData?: LessonGradingItem[];
  onUpdateLessonsData?: React.Dispatch<React.SetStateAction<LessonGradingItem[]>>;
}

export const TeacherGradingFlow: React.FC<TeacherGradingFlowProps> = ({
  onSyncWithAssignments,
  lessonsData: externalLessonsData,
  onUpdateLessonsData: externalSetLessonsData,
}) => {
  // Lessons state (supports lifted state from App.tsx or local fallback)
  const [localLessonsData, setLocalLessonsData] = useState<LessonGradingItem[]>(INITIAL_LESSON_GRADING_DATA);
  const lessonsData = externalLessonsData ?? localLessonsData;
  const setLessonsData = externalSetLessonsData ?? setLocalLessonsData;

  // Navigation flow state
  // null = Screen 1: Lesson list
  // number = Screen 2: Lesson detail (e.g. 7 for Bài 7)
  const [selectedLessonNumber, setSelectedLessonNumber] = useState<number | null>(null);

  // null = Screen 2: Lesson management page (Upper tasks + Lower students)
  // string = Screen 3: Single student submission & grading view (HV0001...)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Search & Filter state for Screen 2 (Student list)
  const [searchStudentQuery, setSearchStudentQuery] = useState('');
  const [filterOverallStatus, setFilterOverallStatus] = useState<string>('ALL');
  const [filterGradingStatus, setFilterGradingStatus] = useState<string>('ALL');

  // Modal: Add Assignment (Thêm bài tập)
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState<LessonTaskType>('SBT');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('28/10/2024');
  const [newTaskIsMandatory, setNewTaskIsMandatory] = useState(true);
  const [newTaskSgkFormat, setNewTaskSgkFormat] = useState<'IMAGE' | 'TEXT' | 'BOTH'>('BOTH');
  const [newTaskVideoPrompt, setNewTaskVideoPrompt] = useState('Quay video 3 đoạn bài khóa, phát âm rõ ràng.');
  const [newTaskCustomReq, setNewTaskCustomReq] = useState('');

  // Modal: Edit SBT Config & Answer Keys
  const [showSbtConfigModal, setShowSbtConfigModal] = useState(false);
  const [editingAnswerKeys, setEditingAnswerKeys] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [editingEssayPrompts, setEditingEssayPrompts] = useState<Record<number, { stem: string; prompt: string }>>({});

  // Modal: Edit Task Config (Generic)
  const [editingTask, setEditingTask] = useState<LessonTaskConfig | null>(null);

  // Modal: Image Preview
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // Audio/Video mock player state for grading
  const [playingVideoId, setPlayingVideoId] = useState<number | null>(null);

  // ==================== CURRENT SELECTIONS ====================
  const currentLesson = useMemo(() => {
    if (selectedLessonNumber === null) return null;
    return lessonsData.find((l) => l.lessonNumber === selectedLessonNumber) || null;
  }, [lessonsData, selectedLessonNumber]);

  const currentStudentRecord = useMemo(() => {
    if (!currentLesson || !selectedStudentId) return null;
    return currentLesson.students.find((s) => s.studentId === selectedStudentId) || null;
  }, [currentLesson, selectedStudentId]);

  // Screen 3 Local Grading State (Initialized when opening a student)
  const [localSbtEssayScores, setLocalSbtEssayScores] = useState<Record<number, number>>({ 28: 0, 29: 0, 30: 0 });
  const [localSbtEssayComments, setLocalSbtEssayComments] = useState<Record<number, string>>({});
  const [localSbtComment, setLocalSbtComment] = useState('');

  const [localSgkStatus, setLocalSgkStatus] = useState<'HOAN_THANH' | 'CAN_SUA'>('HOAN_THANH');
  const [localSgkComment, setLocalSgkComment] = useState('');

  const [localVideoStatus, setLocalVideoStatus] = useState<'HOAN_THANH' | 'CAN_SUA'>('HOAN_THANH');
  const [localVideoComment, setLocalVideoComment] = useState('');
  const [localVideoDialogueNotes, setLocalVideoDialogueNotes] = useState<Record<number, string>>({});
  const [localVideoDialogueStatus, setLocalVideoDialogueStatus] = useState<Record<number, 'DAT' | 'CAN_SUA'>>({});

  const [localBoSungComment, setLocalBoSungComment] = useState('');
  const [localBoSungStatus, setLocalBoSungStatus] = useState<'HOAN_THANH' | 'CAN_SUA'>('HOAN_THANH');

  const [localGeneralComment, setLocalGeneralComment] = useState('');

  // Open a student to grade
  const handleOpenStudent = (record: StudentLessonGradingRecord) => {
    setSelectedStudentId(record.studentId);

    // Populate local states
    setLocalSbtEssayScores(record.sbt.essayScores || { 28: 0, 29: 0, 30: 0 });
    setLocalSbtEssayComments(record.sbt.essayComments || {});
    setLocalSbtComment(record.sbt.comment || '');

    setLocalSgkStatus(record.sgk.status === 'CAN_SUA' ? 'CAN_SUA' : 'HOAN_THANH');
    setLocalSgkComment(record.sgk.comment || '');

    setLocalVideoStatus(record.video.overallStatus === 'CAN_SUA' ? 'CAN_SUA' : 'HOAN_THANH');
    setLocalVideoComment(record.video.comment || '');

    const diaNotes: Record<number, string> = {};
    const diaStats: Record<number, 'DAT' | 'CAN_SUA'> = {};
    record.video.dialogues.forEach((d) => {
      diaNotes[d.id] = d.teacherNote || '';
      diaStats[d.id] = d.status === 'CAN_SUA' ? 'CAN_SUA' : 'DAT';
    });
    setLocalVideoDialogueNotes(diaNotes);
    setLocalVideoDialogueStatus(diaStats);

    if (record.boSung) {
      setLocalBoSungStatus(record.boSung.status === 'CAN_SUA' ? 'CAN_SUA' : 'HOAN_THANH');
      setLocalBoSungComment(record.boSung.comment || '');
    }

    setLocalGeneralComment(record.teacherGeneralComment || '');
  };

  // Switch to next/prev student in current lesson
  const handleNavigateSiblingStudent = (direction: 'prev' | 'next') => {
    if (!currentLesson || !selectedStudentId) return;
    const currentIndex = currentLesson.students.findIndex((s) => s.studentId === selectedStudentId);
    if (currentIndex < 0) return;
    const newIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (newIndex >= 0 && newIndex < currentLesson.students.length) {
      handleOpenStudent(currentLesson.students[newIndex]);
    }
  };

  // Helper to calculate lesson stats
  const getLessonStats = (lesson: LessonGradingItem) => {
    const totalStudents = lesson.students.length;
    // Each student is counted exactly once!
    const gradedCount = lesson.students.filter((s) => s.gradingStatus === 'DA_CHAM').length;
    const pendingGradingCount = totalStudents - gradedCount; // waiting teacher review / in progress
    const completedSubmissions = lesson.students.filter((s) => s.overallStatus === 'DA_HOAN_THANH').length;

    return { totalStudents, gradedCount, pendingGradingCount, completedSubmissions };
  };

  // Save Results on Screen 3
  const handleSaveStudentGrading = () => {
    if (!currentLesson || !currentStudentRecord) return;

    // Calculate updated SBT total score (MCQ + Essays)
    const mcqScore = currentStudentRecord.sbt.mcqScore || 0;
    const s28 = Math.min(10, Math.max(0, Number(localSbtEssayScores[28] ?? 0)));
    const s29 = Math.min(10, Math.max(0, Number(localSbtEssayScores[29] ?? 0)));
    const s30 = Math.min(10, Math.max(0, Number(localSbtEssayScores[30] ?? 0)));
    const essayTotal = s28 + s29 + s30;
    const updatedSbtTotal = currentStudentRecord.sbt.submitted ? mcqScore + essayTotal : 0;

    // Check completion criteria according to user prompt:
    // "Nếu còn thiếu bài viết hoặc chưa xử lý đủ, hãy lưu các phần đã làm và chứa trạng thái phù hợp, không có dấu chấm đầy đủ (ví dụ Đang chấm)."
    // "Sau khi ghi đầy đủ xử lý và lưu trữ: Công bố điểm SBT, nhận xét và trạng thái học viên. Cập nhật Đã chấm tại dòng học viên trong danh sách Bài 7."
    const isMissingMandatorySubmissions =
      !currentStudentRecord.sbt.submitted ||
      !currentStudentRecord.sgk.submitted ||
      !currentStudentRecord.video.submitted ||
      currentStudentRecord.overallStatus === 'THIEU_BAI' ||
      currentStudentRecord.overallStatus === 'CHUA_HOAN_THANH';

    const isMissingGradingActions =
      currentStudentRecord.sbt.submitted && (s28 === 0 && s29 === 0 && s30 === 0 && !localSbtComment);

    const willBeFullyGraded = !isMissingMandatorySubmissions && !isMissingGradingActions;

    const newGradingStatus: TeacherGradingStatus = willBeFullyGraded ? 'DA_CHAM' : 'DANG_CHAM';

    const updatedRecord: StudentLessonGradingRecord = {
      ...currentStudentRecord,
      sbt: {
        ...currentStudentRecord.sbt,
        essayScores: { 28: s28, 29: s29, 30: s30 },
        essayComments: localSbtEssayComments,
        totalScore: updatedSbtTotal,
        comment: localSbtComment,
        isGraded: currentStudentRecord.sbt.submitted,
      },
      sgk: {
        ...currentStudentRecord.sgk,
        status: currentStudentRecord.sgk.submitted ? localSgkStatus : 'CHUA_NOP',
        comment: localSgkComment,
      },
      video: {
        ...currentStudentRecord.video,
        overallStatus: currentStudentRecord.video.submitted ? localVideoStatus : 'CHUA_NOP',
        comment: localVideoComment,
        dialogues: currentStudentRecord.video.dialogues.map((d) => ({
          ...d,
          status: localVideoDialogueStatus[d.id] || d.status,
          teacherNote: localVideoDialogueNotes[d.id] || d.teacherNote,
        })),
      },
      boSung: currentStudentRecord.boSung
        ? {
            ...currentStudentRecord.boSung,
            status: currentStudentRecord.boSung.submitted ? localBoSungStatus : 'CHUA_NOP',
            comment: localBoSungComment,
          }
        : undefined,
      gradingStatus: newGradingStatus,
      teacherGeneralComment:
        localGeneralComment ||
        (willBeFullyGraded
          ? 'Đã hoàn thành chấm toàn bộ các bài tập trong bài học.'
          : 'Đã lưu kết quả từng phần; học viên cần nộp bổ sung các nhiệm vụ còn thiếu.'),
      lastGradedAt: 'Hôm nay lúc ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    // Update state
    setLessonsData((prev) =>
      prev.map((les) => {
        if (les.lessonNumber === currentLesson.lessonNumber) {
          return {
            ...les,
            students: les.students.map((st) => (st.studentId === updatedRecord.studentId ? updatedRecord : st)),
          };
        }
        return les;
      })
    );

    // Sync with external assignments state if available
    if (onSyncWithAssignments) {
      onSyncWithAssignments(
        updatedRecord.studentId,
        currentLesson.lessonNumber,
        updatedSbtTotal,
        updatedRecord.teacherGeneralComment || ''
      );
    }

    if (willBeFullyGraded) {
      showToast(`Đã lưu kết quả hoàn tất cho ${updatedRecord.studentName}: Trạng thái ĐÃ CHẤM!`);
    } else {
      showToast(`Đã lưu các phần đã chấm cho ${updatedRecord.studentName} (Trạng thái: Đang chấm)!`);
    }
  };

  // Add new task to lesson
  const handleCreateNewTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLesson || !newTaskTitle.trim()) return;

    const newTask: LessonTaskConfig = {
      id: `task-${Date.now()}`,
      type: newTaskType,
      title: newTaskTitle.trim(),
      description: newTaskDesc.trim() || 'Nhiệm vụ học tập được giao cho học viên.',
      dueDate: newTaskDueDate,
      isMandatory: newTaskIsMandatory,
      totalScore: newTaskType === 'SBT' ? 300 : undefined,
      mcqCount: newTaskType === 'SBT' ? 27 : undefined,
      essayCount: newTaskType === 'SBT' ? 3 : undefined,
      allowedFormats: newTaskType === 'SGK' ? (newTaskSgkFormat === 'BOTH' ? ['IMAGE', 'TEXT'] : [newTaskSgkFormat]) : undefined,
      videoSegments:
        newTaskType === 'VIDEO_KHOA'
          ? [
              { id: 1, title: 'Đoạn 1: Đọc bài khóa chuẩn âm' },
              { id: 2, title: 'Đoạn 2: Ngữ điệu đối thoại' },
              { id: 3, title: 'Đoạn 3: Độc thoại tự nhiên' },
            ]
          : undefined,
      customRequirements: newTaskType === 'BO_SUNG' ? newTaskCustomReq : undefined,
    };

    setLessonsData((prev) =>
      prev.map((les) => {
        if (les.lessonNumber === currentLesson.lessonNumber) {
          return {
            ...les,
            tasks: [...les.tasks, newTask],
          };
        }
        return les;
      })
    );

    setShowAddTaskModal(false);
    setNewTaskTitle('');
    setNewTaskDesc('');
    showToast(`Đã thêm nhiệm vụ "${newTask.title}" vào ${currentLesson.title}!`);
  };

  // Filtered students for Screen 2
  const filteredStudents = useMemo(() => {
    if (!currentLesson) return [];
    return currentLesson.students.filter((st) => {
      const matchSearch =
        st.studentName.toLowerCase().includes(searchStudentQuery.toLowerCase()) ||
        st.studentId.toLowerCase().includes(searchStudentQuery.toLowerCase());

      const matchOverall =
        filterOverallStatus === 'ALL' || st.overallStatus === filterOverallStatus;

      const matchGrading =
        filterGradingStatus === 'ALL' || st.gradingStatus === filterGradingStatus;

      return matchSearch && matchOverall && matchGrading;
    });
  }, [currentLesson, searchStudentQuery, filterOverallStatus, filterGradingStatus]);

  // =========================================================================
  // RENDER SCREEN 3: BẤM VÀO HỌC VIÊN - XỬ LÝ TOÀN BỘ BÀI NỘP TRONG BÀI
  // =========================================================================
  if (selectedLessonNumber !== null && selectedStudentId !== null && currentLesson && currentStudentRecord) {
    const sbt = currentStudentRecord.sbt;
    const sgk = currentStudentRecord.sgk;
    const video = currentStudentRecord.video;
    const boSung = currentStudentRecord.boSung;

    const studentIdx = currentLesson.students.findIndex((s) => s.studentId === selectedStudentId);
    const hasPrevStudent = studentIdx > 0;
    const hasNextStudent = studentIdx >= 0 && studentIdx < currentLesson.students.length - 1;

    // Calculate live total score for SBT
    const liveS28 = Math.min(10, Math.max(0, Number(localSbtEssayScores[28] ?? 0)));
    const liveS29 = Math.min(10, Math.max(0, Number(localSbtEssayScores[29] ?? 0)));
    const liveS30 = Math.min(10, Math.max(0, Number(localSbtEssayScores[30] ?? 0)));
    const liveEssaySum = liveS28 + liveS29 + liveS30;
    const liveTotalScore = sbt.submitted ? (sbt.mcqScore || 0) + liveEssaySum : 0;

    return (
      <div className="flex flex-col w-full gap-space-lg pb-16">
        {/* Toast notification */}
        {toastMsg && (
          <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary-container flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">check_circle</span>
            <span className="font-label-md text-label-md">{toastMsg}</span>
          </div>
        )}

        {/* Top Breadcrumb & Navigation */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-container-lowest p-space-md rounded-xl border border-surface-container shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedStudentId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              Quay lại danh sách học viên {currentLesson.lessonCode}
            </button>
            <span className="text-secondary text-xs">/</span>
            <span className="font-semibold text-xs text-secondary">{currentLesson.title}</span>
            <span className="text-secondary text-xs">/</span>
            <span className="font-bold text-xs text-primary">
              {currentStudentRecord.studentName} ({currentStudentRecord.studentId})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrevStudent}
              onClick={() => handleNavigateSiblingStudent('prev')}
              className="px-3 py-1.5 rounded-lg border border-surface-container text-xs font-semibold hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              Học viên trước
            </button>
            <button
              type="button"
              disabled={!hasNextStudent}
              onClick={() => handleNavigateSiblingStudent('next')}
              className="px-3 py-1.5 rounded-lg border border-surface-container text-xs font-semibold hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
            >
              Học viên tiếp theo
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          </div>
        </div>

        {/* Student Profile Header Bar */}
        <div className="bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-xl p-space-lg shadow-sm border border-primary-container">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-surface-container-lowest text-primary font-bold text-xl flex items-center justify-center shadow-md border-2 border-white/20">
                {currentStudentRecord.avatarText || currentStudentRecord.studentName.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-surface-container-lowest/20 text-xs font-mono font-bold tracking-wider">
                    {currentStudentRecord.studentId}
                  </span>
                  <span className="text-xs text-primary-fixed-dim">{currentStudentRecord.className}</span>
                  <span className="text-xs text-primary-fixed-dim">• Lộ trình HSK3</span>
                </div>
                <h1 className="font-headline-lg text-headline-lg font-bold mt-0.5">
                  {currentStudentRecord.studentName}
                </h1>
                <p className="text-xs text-tertiary-fixed font-medium mt-1">
                  Đang xem toàn bộ bài nộp trong: <strong>{currentLesson.title}</strong>
                </p>
              </div>
            </div>

            {/* Status indicators */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white/10 p-3 rounded-xl backdrop-blur-xs self-start md:self-auto">
              <div className="text-left sm:text-right">
                <span className="text-[10px] text-primary-fixed-dim uppercase tracking-wider block">
                  Tình trạng nộp chung
                </span>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold mt-0.5 ${
                    currentStudentRecord.overallStatus === 'DA_HOAN_THANH'
                      ? 'bg-emerald-500 text-white'
                      : currentStudentRecord.overallStatus === 'THIEU_BAI'
                      ? 'bg-amber-400 text-amber-950'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {currentStudentRecord.overallStatus === 'DA_HOAN_THANH'
                    ? 'Đã hoàn thành'
                    : currentStudentRecord.overallStatus === 'THIEU_BAI'
                    ? 'Thiếu bài'
                    : 'Chưa hoàn thành'}
                </span>
              </div>

              <div className="h-8 w-px bg-white/20 hidden sm:block"></div>

              <div className="text-left sm:text-right">
                <span className="text-[10px] text-primary-fixed-dim uppercase tracking-wider block">
                  Trạng thái chấm
                </span>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold mt-0.5 ${
                    currentStudentRecord.gradingStatus === 'DA_CHAM'
                      ? 'bg-teal-400 text-teal-950'
                      : currentStudentRecord.gradingStatus === 'DANG_CHAM'
                      ? 'bg-blue-300 text-blue-950'
                      : 'bg-slate-300 text-slate-800'
                  }`}
                >
                  {currentStudentRecord.gradingStatus === 'DA_CHAM'
                    ? 'Đã chấm'
                    : currentStudentRecord.gradingStatus === 'DANG_CHAM'
                    ? 'Đang chấm'
                    : 'Chưa chấm'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION 1: BÀI TẬP VỞ BÀI TẬP SBT (THANG 300 ĐIỂM)
            ========================================================================= */}
        <section className="bg-surface-container-lowest rounded-xl border border-surface-container shadow-xs overflow-hidden">
          <div className="p-space-md bg-surface-container-low/70 border-b border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center font-bold text-sm">
                1
              </span>
              <div>
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Bài tập SBT (Sách bài tập) • Thang 300 điểm
                </h3>
                <p className="text-xs text-secondary">
                  27 câu trắc nghiệm đối soát tự động (10đ/câu = 270đ) + 3 câu tự luận giáo viên chấm (10đ/câu = 30đ)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {sbt.submitted ? (
                <div className="flex items-center gap-2 bg-surface-container-lowest px-3 py-1.5 rounded-lg border border-surface-container">
                  <span className="text-xs text-secondary">Tổng điểm SBT:</span>
                  <span className="font-headline-sm font-bold text-primary">
                    {liveTotalScore} <span className="text-xs font-normal text-secondary">/ 300</span>
                  </span>
                </div>
              ) : (
                <span className="px-3 py-1 rounded-lg bg-error-container text-on-error-container text-xs font-bold">
                  Chưa nộp bài
                </span>
              )}
            </div>
          </div>

          <div className="p-space-lg flex flex-col gap-space-md">
            {!sbt.submitted ? (
              <div className="p-6 rounded-xl bg-surface-container-low text-center flex flex-col items-center justify-center text-secondary border border-dashed border-surface-container-high">
                <span className="material-symbols-outlined text-[36px] text-secondary/60 mb-2">assignment_late</span>
                <p className="font-semibold text-primary">Học viên chưa nộp bài tập SBT</p>
                <p className="text-xs text-secondary mt-1 max-w-md">
                  Chưa có dữ liệu bài làm của học viên cho 27 câu trắc nghiệm và 3 câu tự luận.
                </p>
              </div>
            ) : (
              <>
                {/* Part 1: MCQ Auto verification grid */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md text-primary font-bold flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-secondary text-[18px]">fact_check</span>
                      Đối soát kết quả 27 câu trắc nghiệm:
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface-container text-primary">
                      Đúng {sbt.mcqCorrectCount}/27 câu • <strong>{sbt.mcqScore}/270 điểm</strong>
                    </span>
                  </div>

                  {/* 27 Questions Grid */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-9 gap-1.5 p-3 rounded-xl bg-surface-container-low border border-surface-container">
                    {Array.from({ length: 27 }, (_, i) => i + 1).map((qNum) => {
                      const studentAnswer = (sbt.answers[qNum] || '').toUpperCase();
                      const correctAnswer = DEFAULT_B7_ANSWER_KEYS[qNum] || 'A';
                      const isCorrect = studentAnswer === correctAnswer;

                      return (
                        <div
                          key={qNum}
                          className={`p-1.5 rounded-lg border text-center flex flex-col items-center justify-center transition-colors ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-rose-50 border-rose-300 text-rose-900'
                          }`}
                        >
                          <span className="text-[10px] text-secondary font-mono">Câu {qNum}</span>
                          <span className="font-bold text-xs mt-0.5">
                            {studentAnswer || '—'}
                          </span>
                          <span className="text-[9px] font-semibold mt-0.5">
                            {isCorrect ? '+10đ' : `Đ/A: ${correctAnswer}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Part 2: Teacher Essay Grading (28, 29, 30) */}
                <div className="flex flex-col gap-3 pt-2 border-t border-surface-container">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md text-primary font-bold flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-secondary text-[18px]">edit_note</span>
                      Chấm 3 câu tự luận (Câu 28, 29, 30 • Tối đa 10đ/câu = 30đ):
                    </span>
                    <span className="text-xs text-primary font-bold">
                      Tổng điểm tự luận: <strong className="text-emerald-700">{liveEssaySum}/30 điểm</strong>
                    </span>
                  </div>

                  {[28, 29, 30].map((num) => {
                    const promptObj = DEFAULT_B7_ESSAY_PROMPTS[num];
                    const studentAns = sbt.answers[num] || 'Học viên chưa nhập câu trả lời cho câu này.';
                    const score = localSbtEssayScores[num] ?? 0;
                    const comment = localSbtEssayComments[num] || '';

                    return (
                      <div
                        key={num}
                        className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex flex-col gap-2.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div>
                            <span className="font-bold text-xs text-primary block">
                              {promptObj?.stem || `Câu ${num} (Tự luận)`}
                            </span>
                            <span className="text-[11px] text-secondary">
                              {promptObj?.prompt || 'Nội dung câu hỏi yêu cầu:'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 bg-surface-container-lowest px-2.5 py-1 rounded-lg border border-surface-container">
                            <label className="text-xs font-bold text-primary">Điểm câu {num}:</label>
                            <input
                              type="number"
                              min="0"
                              max="10"
                              step="1"
                              value={score}
                              onChange={(e) =>
                                setLocalSbtEssayScores((prev) => ({
                                  ...prev,
                                  [num]: Math.min(10, Math.max(0, Number(e.target.value))),
                                }))
                              }
                              className="w-14 p-1 text-center font-bold text-xs rounded border border-surface-container bg-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <span className="text-xs text-secondary">/10đ</span>
                          </div>
                        </div>

                        {/* Student Answer Box */}
                        <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-surface-container-high/60 text-xs">
                          <span className="text-[10px] uppercase font-bold text-secondary block">
                            Bài làm của học viên:
                          </span>
                          <p className="font-hanzi-body text-xs font-semibold text-primary mt-1 select-all">
                            {studentAns}
                          </p>
                        </div>

                        {/* Essay Comment Input */}
                        <input
                          type="text"
                          placeholder={`Nhận xét riêng câu ${num} (góp ý chữ Hán, ngữ pháp so sánh)...`}
                          value={comment}
                          onChange={(e) =>
                            setLocalSbtEssayComments((prev) => ({
                              ...prev,
                              [num]: e.target.value,
                            }))
                          }
                          className="w-full p-2 text-xs rounded-lg border border-surface-container bg-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* SBT General Comment */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-surface-container">
                  <label className="text-xs font-bold text-primary">
                    Nhận xét của giáo viên cho toàn bài SBT:
                  </label>
                  <textarea
                    rows={2}
                    value={localSbtComment}
                    onChange={(e) => setLocalSbtComment(e.target.value)}
                    placeholder="Nhận xét tổng thể bài tập SBT, đánh giá mức độ nắm câu so sánh 比 và 没有..."
                    className="w-full p-2.5 text-xs rounded-lg border border-surface-container bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </>
            )}
          </div>
        </section>

        {/* =========================================================================
            SECTION 2: BÀI TẬP SÁCH GIÁO KHOA SGK
            ========================================================================= */}
        <section className="bg-surface-container-lowest rounded-xl border border-surface-container shadow-xs overflow-hidden">
          <div className="p-space-md bg-surface-container-low/70 border-b border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                2
              </span>
              <div>
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Bài tập SGK (Sách giáo khoa)
                </h3>
                <p className="text-xs text-secondary">
                  Kiểm tra bài tập trang 65-68 SGK và vở ô chữ Mễ (Hình ảnh / Văn bản)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {sgk.submitted ? (
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    localSgkStatus === 'HOAN_THANH'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {localSgkStatus === 'HOAN_THANH' ? 'Đã duyệt: Đạt' : 'Cần sửa lại'}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-lg bg-error-container text-on-error-container text-xs font-bold">
                  Chưa nộp bài
                </span>
              )}
            </div>
          </div>

          <div className="p-space-lg flex flex-col gap-space-md">
            {!sgk.submitted ? (
              <div className="p-6 rounded-xl bg-surface-container-low text-center flex flex-col items-center justify-center text-secondary border border-dashed border-surface-container-high">
                <span className="material-symbols-outlined text-[36px] text-secondary/60 mb-2">image_not_supported</span>
                <p className="font-semibold text-primary">Học viên chưa nộp bài tập SGK</p>
                <p className="text-xs text-secondary mt-1">
                  Chưa có ảnh chụp bài làm hoặc văn bản nộp từ học viên.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* Submission file preview */}
                <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {sgk.imageUrl ? (
                      <img
                        src={sgk.imageUrl}
                        alt="Ảnh vở bài tập"
                        onClick={() => setPreviewImageUrl(sgk.imageUrl || null)}
                        className="w-16 h-16 rounded-lg object-cover cursor-pointer border border-surface-container shadow-xs hover:opacity-90"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center text-secondary">
                        <span className="material-symbols-outlined text-[24px]">description</span>
                      </div>
                    )}
                    <div>
                      <span className="font-semibold text-xs text-primary block">
                        {sgk.fileName || 'vo_bai_tap_sgk.jpg'}
                      </span>
                      <span className="text-[11px] text-secondary">
                        Kích thước: {sgk.fileSize || '2.8 MB'} • Nộp lúc: {sgk.submittedAt || '12/10/2024'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {sgk.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewImageUrl(sgk.imageUrl || null)}
                        className="px-3 py-1.5 rounded-lg bg-surface-container text-primary text-xs font-semibold hover:bg-surface-container-high flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]">visibility</span>
                        Xem phóng to ảnh
                      </button>
                    )}
                  </div>
                </div>

                {/* Status radio */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-primary">Đánh giá kết quả bài SGK:</label>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="sgk_eval_status"
                        checked={localSgkStatus === 'HOAN_THANH'}
                        onChange={() => setLocalSgkStatus('HOAN_THANH')}
                        className="accent-primary"
                      />
                      <span className="font-semibold text-emerald-800">Hoàn thành / Đạt chuẩn</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="sgk_eval_status"
                        checked={localSgkStatus === 'CAN_SUA'}
                        onChange={() => setLocalSgkStatus('CAN_SUA')}
                        className="accent-error"
                      />
                      <span className="font-semibold text-rose-700">Cần làm lại / Sửa chữ Hán</span>
                    </label>
                  </div>
                </div>

                {/* SGK Comment */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-primary">
                    Lời phê của giáo viên (về nét chữ, căn tâm ô vuông, độ chính xác):
                  </label>
                  <textarea
                    rows={2}
                    value={localSgkComment}
                    onChange={(e) => setLocalSgkComment(e.target.value)}
                    placeholder="Nhận xét nét chữ, nét bút thuận, độ đều tay..."
                    className="w-full p-2.5 text-xs rounded-lg border border-surface-container bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =========================================================================
            SECTION 3: VIDEO BA ĐOẠN BÀI KHÓA
            ========================================================================= */}
        <section className="bg-surface-container-lowest rounded-xl border border-surface-container shadow-xs overflow-hidden">
          <div className="p-space-md bg-surface-container-low/70 border-b border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-purple-700 text-white flex items-center justify-center font-bold text-sm">
                3
              </span>
              <div>
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Video ba đoạn bài khóa
                </h3>
                <p className="text-xs text-secondary">
                  Duyệt phát âm, ngữ điệu câu so sánh 比 và thanh 3 trong 3 đoạn hội thoại
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {video.submitted ? (
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    localVideoStatus === 'HOAN_THANH'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {localVideoStatus === 'HOAN_THANH' ? 'Đã duyệt: Đạt phát âm' : 'Cần sửa phát âm'}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-lg bg-error-container text-on-error-container text-xs font-bold">
                  Chưa nộp video
                </span>
              )}
            </div>
          </div>

          <div className="p-space-lg flex flex-col gap-space-md">
            {!video.submitted ? (
              <div className="p-6 rounded-xl bg-surface-container-low text-center flex flex-col items-center justify-center text-secondary border border-dashed border-surface-container-high">
                <span className="material-symbols-outlined text-[36px] text-secondary/60 mb-2">videocam_off</span>
                <p className="font-semibold text-primary">Học viên chưa nộp video bài khóa</p>
                <p className="text-xs text-secondary mt-1">
                  Chưa có clip ghi hình 3 đoạn bài khóa từ học viên.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* 3 Video segments list */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {video.dialogues.map((d) => {
                    const isPlaying = playingVideoId === d.id;
                    const dStatus = localVideoDialogueStatus[d.id] || 'DAT';
                    const dNote = localVideoDialogueNotes[d.id] || '';

                    return (
                      <div
                        key={d.id}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2 transition-all ${
                          d.submitted
                            ? 'bg-surface-container-low border-surface-container'
                            : 'bg-rose-50/50 border-rose-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-primary">{d.title}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                d.submitted
                                  ? 'bg-purple-100 text-purple-900'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {d.submitted ? 'Đã nộp' : 'Chưa nộp'}
                            </span>
                          </div>

                          {d.submitted ? (
                            <div className="mt-2 p-2 bg-surface-container-lowest rounded-lg border border-surface-container flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPlayingVideoId(isPlaying ? null : d.id)}
                                className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 hover:opacity-90"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  {isPlaying ? 'pause' : 'play_arrow'}
                                </span>
                              </button>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-medium text-primary truncate block">
                                  {d.videoName || `clip_doan_${d.id}.mp4`}
                                </span>
                                <span className="text-[10px] text-secondary">
                                  {d.duration || '01:15'} • {d.videoSize || '18 MB'}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-rose-600 mt-2 italic">Học viên chưa gửi đoạn này</p>
                          )}
                        </div>

                        {d.submitted && (
                          <div className="flex flex-col gap-1.5 pt-2 border-t border-surface-container">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-secondary font-medium">Đánh giá đoạn {d.id}:</span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLocalVideoDialogueStatus((prev) => ({ ...prev, [d.id]: 'DAT' }))
                                  }
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    dStatus === 'DAT'
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-surface-container text-secondary'
                                  }`}
                                >
                                  Đạt
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLocalVideoDialogueStatus((prev) => ({ ...prev, [d.id]: 'CAN_SUA' }))
                                  }
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    dStatus === 'CAN_SUA'
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-surface-container text-secondary'
                                  }`}
                                >
                                  Cần sửa
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              placeholder={`Lưu ý phát âm đoạn ${d.id}...`}
                              value={dNote}
                              onChange={(e) =>
                                setLocalVideoDialogueNotes((prev) => ({
                                  ...prev,
                                  [d.id]: e.target.value,
                                }))
                              }
                              className="w-full p-1.5 text-xs rounded border border-surface-container bg-surface-container-lowest"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Overall Video Evaluation */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-surface-container">
                  <label className="text-xs font-bold text-primary">Đánh giá chung video 3 đoạn:</label>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="video_overall_eval"
                        checked={localVideoStatus === 'HOAN_THANH'}
                        onChange={() => setLocalVideoStatus('HOAN_THANH')}
                        className="accent-primary"
                      />
                      <span className="font-semibold text-emerald-800">Hoàn thành / Đạt chuẩn phát âm</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="video_overall_eval"
                        checked={localVideoStatus === 'CAN_SUA'}
                        onChange={() => setLocalVideoStatus('CAN_SUA')}
                        className="accent-error"
                      />
                      <span className="font-semibold text-rose-700">Cần sửa lại / Bổ sung đoạn</span>
                    </label>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-primary">
                    Nhận xét ngữ âm, ngữ điệu câu so sánh:
                  </label>
                  <textarea
                    rows={2}
                    value={localVideoComment}
                    onChange={(e) => setLocalVideoComment(e.target.value)}
                    placeholder="Góp ý ngữ điệu, thanh điệu câu so sánh, cách ngắt nhịp..."
                    className="w-full p-2.5 text-xs rounded-lg border border-surface-container bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =========================================================================
            SECTION 4: BÀI TẬP BỔ SUNG (NẾU CÓ)
            ========================================================================= */}
        {boSung && (
          <section className="bg-surface-container-lowest rounded-xl border border-surface-container shadow-xs overflow-hidden">
            <div className="p-space-md bg-surface-container-low/70 border-b border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-sm">
                  4
                </span>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                    Bài bổ sung: Luyện dịch 10 câu so sánh
                  </h3>
                  <p className="text-xs text-secondary">Nhiệm vụ tự thiết lập nâng cao năng lực dịch thuật HSK3</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {boSung.submitted ? (
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      localBoSungStatus === 'HOAN_THANH'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {localBoSungStatus === 'HOAN_THANH' ? 'Đạt' : 'Cần sửa'}
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-lg bg-error-container text-on-error-container text-xs font-bold">
                    Chưa nộp
                  </span>
                )}
              </div>
            </div>

            <div className="p-space-lg flex flex-col gap-space-md">
              {!boSung.submitted ? (
                <div className="p-6 rounded-xl bg-surface-container-low text-center flex flex-col items-center justify-center text-secondary border border-dashed border-surface-container-high">
                  <p className="font-semibold text-primary">Học viên chưa nộp bài bổ sung</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container text-xs leading-relaxed">
                    <span className="text-[10px] font-bold text-secondary uppercase block mb-1">
                      Nội dung bài làm học viên:
                    </span>
                    <pre className="font-hanzi-body whitespace-pre-wrap text-xs text-primary font-medium">
                      {boSung.content || 'Đã nộp bài tập theo file đính kèm.'}
                    </pre>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-primary">Nhận xét bài bổ sung:</label>
                    <input
                      type="text"
                      value={localBoSungComment}
                      onChange={(e) => setLocalBoSungComment(e.target.value)}
                      placeholder="Nhận xét bản dịch, cấu trúc từ vựng..."
                      className="w-full p-2.5 text-xs rounded-lg border border-surface-container bg-surface-container-lowest"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* =========================================================================
            BOTTOM ACTION BAR: LƯU KẾT QUẢ CHUNG
            ========================================================================= */}
        <div className="sticky bottom-4 z-40 bg-surface-container-lowest p-space-md rounded-2xl border-2 border-primary/20 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-primary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-secondary text-[18px]">verified</span>
              Xác nhận chấm toàn bộ bài nộp trong {currentLesson.title}
            </span>
            <span className="text-[11px] text-secondary">
              Lưu điểm SBT (Thang 300), nhận xét SGK, Video bài khóa và cập nhật trạng thái học viên.
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedStudentId(null)}
              className="px-4 py-2.5 rounded-xl border border-surface-container text-xs font-semibold text-secondary hover:text-primary hover:bg-surface-container-low"
            >
              Đóng & Quay lại
            </button>

            <button
              type="button"
              onClick={handleSaveStudentGrading}
              className="px-6 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 shadow-md flex items-center gap-2 transition-all hover:scale-[1.01]"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              Lưu kết quả
            </button>
          </div>
        </div>

        {/* Image Preview Modal */}
        {previewImageUrl && (
          <div
            onClick={() => setPreviewImageUrl(null)}
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs cursor-pointer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-surface-container-lowest rounded-2xl max-w-3xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="p-3 border-b border-surface-container flex items-center justify-between">
                <span className="font-bold text-xs text-primary">Xem chi tiết ảnh bài tập SGK</span>
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl(null)}
                  className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <div className="p-2 overflow-auto max-h-[80vh]">
                <img src={previewImageUrl} alt="Chi tiết bài làm" className="w-full h-auto rounded-lg" />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER SCREEN 2: TRANG QUẢN LÝ BÀI HỌC (VÍ DỤ: BÀI 7)
  // GỒM HAI PHẦN TRÊN CÙNG MỘT TRANG:
  // PHẦN TRÊN: DANH SÁCH BÀI TẬP CẦN QUẢN LÝ + NÚT THÊM BÀI TẬP
  // PHẦN DƯỚI: DANH SÁCH TOÀN BỘ HỌC VIÊN CỦA LỚP
  // =========================================================================
  if (selectedLessonNumber !== null && currentLesson) {
    const { totalStudents, gradedCount, pendingGradingCount } = getLessonStats(currentLesson);

    return (
      <div className="flex flex-col w-full gap-space-lg pb-16">
        {/* Toast notification */}
        {toastMsg && (
          <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary-container flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">check_circle</span>
            <span className="font-label-md text-label-md">{toastMsg}</span>
          </div>
        )}

        {/* Top Header & Breadcrumb */}
        <div className="bg-surface-container-lowest rounded-xl p-space-lg border border-surface-container shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <button
                  type="button"
                  onClick={() => setSelectedLessonNumber(null)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-primary hover:underline"
                >
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                  Danh sách bài học
                </button>
                <span className="text-secondary text-xs">/</span>
                <span className="px-2 py-0.5 rounded-md bg-primary-container text-on-primary text-[11px] font-bold">
                  {currentLesson.lessonCode}
                </span>
                <span className="text-xs text-secondary font-medium">{currentLesson.chapter}</span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-primary font-bold">
                {currentLesson.title}
              </h1>
              <p className="font-body-md text-body-md text-secondary mt-1">
                Quản lý các bài tập được giao và theo dõi, chấm bài cho toàn bộ học viên trong lớp.
              </p>
            </div>

            {/* Lesson Quick Switcher Dropdown */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-secondary font-medium">Chuyển bài:</span>
              <select
                value={currentLesson.lessonNumber}
                onChange={(e) => setSelectedLessonNumber(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg border border-surface-container bg-surface-container-low text-xs font-bold text-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {lessonsData.map((l) => (
                  <option key={l.lessonNumber} value={l.lessonNumber}>
                    {l.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Statistics Banner - Each student counted exactly once! */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-space-md pt-space-md border-t border-surface-container">
            <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex items-center justify-between">
              <div>
                <span className="text-[11px] text-secondary uppercase font-semibold">Tổng số học viên lớp</span>
                <div className="font-headline-md font-bold text-primary mt-0.5">{totalStudents} học viên</div>
              </div>
              <span className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[20px]">groups</span>
              </span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-emerald-800 uppercase font-semibold">Đã chấm xong</span>
                <div className="font-headline-md font-bold text-emerald-950 mt-0.5">{gradedCount} học viên</div>
              </div>
              <span className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                <span className="material-symbols-outlined text-[20px]">task_alt</span>
              </span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-amber-800 uppercase font-semibold">Chờ chấm / Nhận xét</span>
                <div className="font-headline-md font-bold text-amber-950 mt-0.5">{pendingGradingCount} học viên</div>
              </div>
              <span className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                <span className="material-symbols-outlined text-[20px]">pending_actions</span>
              </span>
            </div>
          </div>
          <p className="text-[11px] text-secondary mt-2 italic">
            * Lưu ý: Mỗi học viên chỉ được đếm một lần trong bài học đang xem.
          </p>
        </div>

        {/* =========================================================================
            PHẦN TRÊN: DANH SÁCH BÀI TẬP CẦN QUẢN LÝ
            Hiển thị các nhiệm vụ: SBT (300đ), SGK, Video 3 đoạn, Bài bổ sung
            Nút “Thêm bài tập” để tạo nhiệm vụ, nhập nội dung, barem chấm
            (Dùng để cấu hình nội dung, KHÔNG PHẢI bước trung gian mở học sinh)
            ========================================================================= */}
        <section className="bg-surface-container-lowest rounded-xl p-space-lg border border-surface-container shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm mb-space-md">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-primary text-on-primary font-bold text-xs font-mono">
                  PHẦN 1
                </span>
                <h2 className="font-headline-md text-headline-md text-primary font-bold">
                  Danh sách bài tập cần quản lý ({currentLesson.tasks.length} bài)
                </h2>
              </div>
              <p className="font-body-md text-body-md text-secondary mt-0.5">
                Quản lý và chỉnh sửa nội dung bài tập được giao cho học viên. Các mục tại đây dùng để cấu hình nội dung và barem, không phải bước trung gian để mở học sinh.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddTaskModal(true)}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 shadow-sm flex items-center gap-1.5 self-start shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              Thêm bài tập
            </button>
          </div>

          {/* Grid of Managed Tasks */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {currentLesson.tasks.map((task) => {
              const isSbt = task.type === 'SBT';
              const isSgk = task.type === 'SGK';
              const isVideo = task.type === 'VIDEO_KHOA';
              const isBoSung = task.type === 'BO_SUNG';

              return (
                <div
                  key={task.id}
                  className="p-3.5 rounded-xl border border-surface-container bg-surface-container-low flex flex-col justify-between gap-3 shadow-2xs hover:border-primary/40 transition-colors"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isSbt
                            ? 'bg-primary text-on-primary'
                            : isSgk
                            ? 'bg-blue-100 text-blue-900'
                            : isVideo
                            ? 'bg-purple-100 text-purple-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isSbt ? 'SBT (Thang 300)' : isSgk ? 'SGK' : isVideo ? 'Video bài khóa' : 'Bài bổ sung'}
                      </span>
                      {task.isMandatory && (
                        <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                          Bắt buộc
                        </span>
                      )}
                    </div>

                    <h3 className="font-label-md text-label-md text-primary font-bold line-clamp-1">
                      {task.title}
                    </h3>
                    <p className="text-xs text-secondary line-clamp-2 leading-relaxed">
                      {task.description}
                    </p>

                    <div className="mt-1 text-[11px] text-secondary space-y-0.5">
                      {isSbt && (
                        <p className="text-primary font-medium">
                          • 27 câu trắc nghiệm + 3 câu tự luận (300đ)
                        </p>
                      )}
                      {isSgk && (
                        <p className="text-primary font-medium">
                          • Dạng nộp: Hình ảnh hoặc Văn bản định dạng
                        </p>
                      )}
                      {isVideo && (
                        <p className="text-primary font-medium">
                          • Clip 3 đoạn: Thời tiết, Giá cả, Thành tích
                        </p>
                      )}
                      {isBoSung && (
                        <p className="text-primary font-medium">
                          • Tự thiết lập nội dung dịch thuật
                        </p>
                      )}
                      <p>• Hạn nộp: {task.dueDate}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-surface-container flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        if (isSbt) {
                          setEditingAnswerKeys(task.sbtAnswerKeys || DEFAULT_B7_ANSWER_KEYS);
                          setEditingEssayPrompts(task.essayPrompts || DEFAULT_B7_ESSAY_PROMPTS);
                          setShowSbtConfigModal(true);
                        } else {
                          setEditingTask(task);
                        }
                      }}
                      className="text-xs font-bold text-primary hover:text-secondary flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[16px]">tune</span>
                      {isSbt ? 'Sửa đáp án & Cấu hình' : 'Chỉnh sửa nội dung'}
                    </button>
                    <span className="text-[10px] text-secondary">Cấu hình</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* =========================================================================
            PHẦN DƯỚI: DANH SÁCH HỌC VIÊN CỦA TOÀN BỘ LỚP
            Bảng gồm: Mã học viên, Họ tên, Tình trạng SBT, Tình trạng SGK,
            Khóa video trạng thái, Bài bổ sung nếu có, Tình trạng chung,
            Trạng thái/nhận xét, Cột Xem bài nộp
            (Không cần chọn một bài tập nào ở trên mới hiện)
            ========================================================================= */}
        <section className="bg-surface-container-lowest rounded-xl p-space-lg border border-surface-container shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm mb-space-md">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-primary text-on-primary font-bold text-xs font-mono">
                  PHẦN 2
                </span>
                <h2 className="font-headline-md text-headline-md text-primary font-bold">
                  Danh sách học viên ({currentLesson.students.length} học viên)
                </h2>
              </div>
              <p className="font-body-md text-body-md text-secondary mt-0.5">
                Hiển thị toàn bộ học viên của lớp. Bấm vào học viên hoặc nút “Xem bài nộp” để chấm toàn bộ bài tập.
              </p>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="text"
                placeholder="Tìm tên, mã học viên..."
                value={searchStudentQuery}
                onChange={(e) => setSearchStudentQuery(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-surface-container bg-surface-container-low text-xs w-48 focus:outline-none focus:ring-1 focus:ring-primary"
              />

              <select
                value={filterOverallStatus}
                onChange={(e) => setFilterOverallStatus(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-surface-container bg-surface-container-low text-xs text-primary font-medium"
              >
                <option value="ALL">Tất cả tình trạng chung</option>
                <option value="DA_HOAN_THANH">Đã hoàn thành</option>
                <option value="THIEU_BAI">Thiếu bài</option>
                <option value="CHUA_HOAN_THANH">Chưa hoàn thành</option>
              </select>

              <select
                value={filterGradingStatus}
                onChange={(e) => setFilterGradingStatus(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-surface-container bg-surface-container-low text-xs text-primary font-medium"
              >
                <option value="ALL">Tất cả trạng thái chấm</option>
                <option value="CHUA_CHAM">Chưa chấm</option>
                <option value="DANG_CHAM">Đang chấm</option>
                <option value="DA_CHAM">Đã chấm</option>
              </select>
            </div>
          </div>

          {/* Student Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-secondary border-b border-surface-container font-semibold">
                  <th className="py-3 px-3">Mã học viên</th>
                  <th className="py-3 px-3">Họ tên</th>
                  <th className="py-3 px-3">Tình trạng SBT</th>
                  <th className="py-3 px-3">Tình trạng SGK</th>
                  <th className="py-3 px-3">Khóa video trạng thái</th>
                  <th className="py-3 px-3">Bài bổ sung</th>
                  <th className="py-3 px-3">Tình trạng chung</th>
                  <th className="py-3 px-3">Trạng thái/nhận xét</th>
                  <th className="py-3 px-3 text-right">Xem bài nộp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-secondary">
                      Không tìm thấy học viên nào phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st) => {
                    const sbt = st.sbt;
                    const sgk = st.sgk;
                    const video = st.video;
                    const boSung = st.boSung;

                    return (
                      <tr
                        key={st.studentId}
                        onClick={() => handleOpenStudent(st)}
                        className="hover:bg-surface-container-low/60 transition-colors cursor-pointer"
                      >
                        {/* 1. Mã học viên */}
                        <td className="py-3 px-3 font-mono font-bold text-primary">
                          {st.studentId}
                        </td>

                        {/* 2. Họ tên */}
                        <td className="py-3 px-3 font-bold text-primary flex items-center gap-2">
                          <span className="w-7 h-7 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-[10px] font-bold">
                            {st.avatarText || st.studentName.charAt(0)}
                          </span>
                          <span>{st.studentName}</span>
                        </td>

                        {/* 3. Tình trạng SBT */}
                        <td className="py-3 px-3">
                          {sbt.submitted ? (
                            <div className="flex flex-col">
                              <span className="font-semibold text-primary">
                                {sbt.isGraded ? `${sbt.totalScore}/300đ` : 'Chờ chấm tự luận'}
                              </span>
                              <span className="text-[10px] text-secondary">
                                Đã nộp 30/30 câu
                              </span>
                            </div>
                          ) : (
                            <span className="text-secondary italic">Chưa nộp</span>
                          )}
                        </td>

                        {/* 4. Tình trạng SGK */}
                        <td className="py-3 px-3">
                          {sgk.submitted ? (
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                sgk.status === 'HOAN_THANH'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : sgk.status === 'CAN_SUA'
                                  ? 'bg-rose-50 text-rose-800'
                                  : 'bg-blue-50 text-blue-800'
                              }`}
                            >
                              {sgk.status === 'HOAN_THANH'
                                ? 'Đạt'
                                : sgk.status === 'CAN_SUA'
                                ? 'Cần sửa'
                                : 'Đã nộp (Ảnh)'}
                            </span>
                          ) : (
                            <span className="text-secondary italic">Chưa nộp</span>
                          )}
                        </td>

                        {/* 5. Khóa video trạng thái */}
                        <td className="py-3 px-3">
                          {video.submitted ? (
                            <div className="flex flex-col">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-block w-fit ${
                                  video.overallStatus === 'HOAN_THANH'
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : video.overallStatus === 'CAN_SUA'
                                    ? 'bg-amber-50 text-amber-900'
                                    : 'bg-purple-50 text-purple-900'
                                }`}
                              >
                                {video.overallStatus === 'HOAN_THANH'
                                  ? '3/3 video • Đạt'
                                  : video.overallStatus === 'CAN_SUA'
                                  ? 'Cần sửa âm vị'
                                  : '3/3 video • Chờ duyệt'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-secondary italic">Chưa nộp</span>
                          )}
                        </td>

                        {/* 6. Bài bổ sung nếu có */}
                        <td className="py-3 px-3">
                          {boSung ? (
                            boSung.submitted ? (
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                  boSung.status === 'HOAN_THANH'
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'bg-blue-50 text-blue-800'
                                }`}
                              >
                                {boSung.status === 'HOAN_THANH' ? 'Đã duyệt' : 'Đã nộp'}
                              </span>
                            ) : (
                              <span className="text-secondary italic">Chưa nộp</span>
                            )
                          ) : (
                            <span className="text-secondary">—</span>
                          )}
                        </td>

                        {/* 7. Tình trạng chung */}
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-block ${
                              st.overallStatus === 'DA_HOAN_THANH'
                                ? 'bg-emerald-100 text-emerald-900'
                                : st.overallStatus === 'THIEU_BAI'
                                ? 'bg-amber-100 text-amber-950 border border-amber-300'
                                : 'bg-rose-100 text-rose-900'
                            }`}
                          >
                            {st.overallStatus === 'DA_HOAN_THANH'
                              ? 'Đã hoàn thành'
                              : st.overallStatus === 'THIEU_BAI'
                              ? 'Thiếu bài'
                              : 'Chưa hoàn thành'}
                          </span>
                        </td>

                        {/* 8. Trạng thái/nhận xét */}
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-block ${
                              st.gradingStatus === 'DA_CHAM'
                                ? 'bg-teal-600 text-white'
                                : st.gradingStatus === 'DANG_CHAM'
                                ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                : 'bg-surface-container-high text-secondary'
                            }`}
                          >
                            {st.gradingStatus === 'DA_CHAM'
                              ? 'Đã chấm'
                              : st.gradingStatus === 'DANG_CHAM'
                              ? 'Đang chấm'
                              : 'Chưa chấm'}
                          </span>
                        </td>

                        {/* 9. Nút Xem bài nộp */}
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenStudent(st);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-90 inline-flex items-center gap-1 shadow-2xs"
                          >
                            <span className="material-symbols-outlined text-[15px]">rate_review</span>
                            Xem bài nộp
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Modal: Thêm bài tập (Add Task Modal) */}
        {showAddTaskModal && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-xl border border-surface-container flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-surface-container pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[22px]">add_task</span>
                  <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                    Thêm bài tập mới vào {currentLesson.lessonCode}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-secondary"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <form onSubmit={handleCreateNewTask} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-primary">Tên nhiệm vụ / bài tập:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Bài tập SBT Bài 7, Viết đoạn văn so sánh..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="p-2 text-xs rounded-lg border border-surface-container bg-surface-container-lowest focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-primary">Chọn loại bài tập & dạng nộp:</label>
                  <select
                    value={newTaskType}
                    onChange={(e) => setNewTaskType(e.target.value as LessonTaskType)}
                    className="p-2 text-xs rounded-lg border border-surface-container bg-surface-container-low font-semibold text-primary"
                  >
                    <option value="SBT">Bài tập SBT (27 trắc nghiệm + 3 tự luận • Thang 300)</option>
                    <option value="SGK">Bài tập SGK (Hình ảnh hoặc văn bản định dạng)</option>
                    <option value="VIDEO_KHOA">Video bài khóa (3 đoạn clip bài khóa)</option>
                    <option value="BO_SUNG">Bài bổ sung (Tự thiết lập nội dung)</option>
                  </select>
                </div>

                {newTaskType === 'SBT' && (
                  <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container text-xs text-secondary space-y-1">
                    <p className="font-bold text-primary">• Thiết lập cấu trúc SBT chuẩn:</p>
                    <p>- 27 câu trắc nghiệm (10đ/câu) chọn A/B/C/D.</p>
                    <p>- 3 câu cuối cùng dành riêng cho học sinh tự luận (tối đa 10đ/câu).</p>
                    <p>- Tổng điểm: 300 điểm.</p>
                  </div>
                )}

                {newTaskType === 'SGK' && (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-primary">Dạng nộp cho phép:</label>
                    <select
                      value={newTaskSgkFormat}
                      onChange={(e) => setNewTaskSgkFormat(e.target.value as any)}
                      className="p-2 text-xs rounded border border-surface-container bg-surface-container-low"
                    >
                      <option value="BOTH">Cho phép cả Hình ảnh và Văn bản định dạng</option>
                      <option value="IMAGE">Chỉ chấp nhận Hình ảnh chụp bài làm</option>
                      <option value="TEXT">Chỉ chấp nhận Văn bản nhập trực tiếp</option>
                    </select>
                  </div>
                )}

                {newTaskType === 'VIDEO_KHOA' && (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-primary">Yêu cầu video bài khóa:</label>
                    <input
                      type="text"
                      value={newTaskVideoPrompt}
                      onChange={(e) => setNewTaskVideoPrompt(e.target.value)}
                      className="p-2 text-xs rounded border border-surface-container bg-surface-container-lowest"
                    />
                  </div>
                )}

                {newTaskType === 'BO_SUNG' && (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-primary">Nội dung tự thiết lập:</label>
                    <textarea
                      rows={2}
                      value={newTaskCustomReq}
                      onChange={(e) => setNewTaskCustomReq(e.target.value)}
                      placeholder="Mô tả yêu cầu dịch thuật hoặc mở rộng..."
                      className="p-2 text-xs rounded border border-surface-container bg-surface-container-lowest"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-primary">Hạn nộp:</label>
                    <input
                      type="text"
                      value={newTaskDueDate}
                      onChange={(e) => setNewTaskDueDate(e.target.value)}
                      className="p-2 text-xs rounded border border-surface-container bg-surface-container-lowest"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newTaskIsMandatory}
                        onChange={(e) => setNewTaskIsMandatory(e.target.checked)}
                        className="accent-primary"
                      />
                      <span className="font-semibold text-primary">Bắt buộc hoàn thành</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-container">
                  <button
                    type="button"
                    onClick={() => setShowAddTaskModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-secondary hover:bg-surface-container rounded-lg"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold rounded-lg bg-primary text-on-primary hover:opacity-95 shadow-sm"
                  >
                    Tạo nhiệm vụ
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Quản lý đáp án & Thang 300đ (SBT Config Modal) */}
        {showSbtConfigModal && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-surface-container-lowest rounded-2xl max-w-2xl w-full p-space-lg shadow-xl border border-surface-container flex flex-col gap-4 max-h-[90vh]">
              <div className="flex items-center justify-between border-b border-surface-container pb-3">
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                    Cấu hình đáp án 27 câu trắc nghiệm & 3 câu tự luận (Thang 300)
                  </h3>
                  <p className="text-xs text-secondary">
                    Hệ thống sẽ đối soát tự động câu 1-27 (10đ/câu = 270đ). Giáo viên chấm câu 28, 29, 30 (30đ).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSbtConfigModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="overflow-y-auto pr-1 flex flex-col gap-4">
                <div>
                  <span className="text-xs font-bold text-primary block mb-2">
                    Đáp án đúng 27 câu trắc nghiệm (Chọn A/B/C/D):
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-9 gap-2">
                    {Array.from({ length: 27 }, (_, i) => i + 1).map((qNum) => (
                      <div
                        key={qNum}
                        className="p-1.5 rounded-lg bg-surface-container-low border border-surface-container text-center"
                      >
                        <span className="text-[10px] text-secondary font-mono block">C{qNum}</span>
                        <select
                          value={editingAnswerKeys[qNum] || 'A'}
                          onChange={(e) =>
                            setEditingAnswerKeys((prev) => ({
                              ...prev,
                              [qNum]: e.target.value as 'A' | 'B' | 'C' | 'D',
                            }))
                          }
                          className="font-bold text-xs p-1 rounded bg-surface-container-lowest border border-surface-container mt-1 w-full text-center"
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-surface-container pt-3">
                  <span className="text-xs font-bold text-primary block mb-2">
                    Đề bài 3 câu tự luận (Câu 28, 29, 30):
                  </span>
                  <div className="space-y-2">
                    {[28, 29, 30].map((num) => (
                      <div key={num} className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container">
                        <span className="text-xs font-bold text-primary block">Câu {num}:</span>
                        <input
                          type="text"
                          value={editingEssayPrompts[num]?.stem || ''}
                          onChange={(e) =>
                            setEditingEssayPrompts((prev) => ({
                              ...prev,
                              [num]: { ...prev[num], stem: e.target.value },
                            }))
                          }
                          className="w-full mt-1 p-1.5 text-xs rounded border border-surface-container bg-surface-container-lowest"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-container">
                <button
                  type="button"
                  onClick={() => setShowSbtConfigModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-secondary hover:bg-surface-container rounded-lg"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSbtConfigModal(false);
                    showToast('Đã lưu cấu hình đáp án và đề tự luận SBT!');
                  }}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-primary text-on-primary hover:opacity-95"
                >
                  Lưu cấu hình
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Edit Task Config */}
        {editingTask && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-xl border border-surface-container flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-surface-container pb-2">
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Chỉnh sửa: {editingTask.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="flex flex-col gap-2 text-xs">
                <div>
                  <label className="font-bold text-primary block mb-1">Mô tả & Hướng dẫn:</label>
                  <textarea
                    rows={3}
                    defaultValue={editingTask.description}
                    className="w-full p-2 rounded border border-surface-container bg-surface-container-lowest"
                  />
                </div>
                <div>
                  <label className="font-bold text-primary block mb-1">Hạn nộp bài:</label>
                  <input
                    type="text"
                    defaultValue={editingTask.dueDate}
                    className="w-full p-2 rounded border border-surface-container bg-surface-container-lowest"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-xs font-semibold text-secondary hover:bg-surface-container rounded-lg"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    showToast('Đã cập nhật cấu hình bài tập!');
                  }}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-primary text-on-primary hover:opacity-95"
                >
                  Lưu thay đổi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER SCREEN 1: MÀN HÌNH ĐẦU TIÊN
  // HIỂN THỊ DANH SÁCH BÀI HỌC: BÀI 7, BÀI 8, BÀI 9... THEO DỮ LIỆU THỰC TẾ
  // BẤM VÀO MỘT BÀI HỌC SẼ MỞ TRANG QUẢN LÝ CHÍNH CỦA BÀI ĐÓ
  // =========================================================================
  return (
    <div className="flex flex-col w-full gap-space-lg pb-16">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary-container flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">check_circle</span>
          <span className="font-label-md text-label-md">{toastMsg}</span>
        </div>
      )}

      {/* Hero Welcome Banner */}
      <section className="bg-surface-container-lowest rounded-xl p-space-lg border border-surface-container shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
          <div>
            <span className="px-2.5 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md uppercase tracking-wider">
              CỔNG CHẤM BÀI & TRẢ KẾT QUẢ HSK3
            </span>
            <h1 className="font-headline-lg text-headline-lg text-primary font-bold mt-1.5">
              Chấm bài và trả kết quả theo bài học
            </h1>
            <p className="font-body-md text-body-md text-secondary mt-1 max-w-2xl">
              Chọn bài học để vào trang quản lý nhiệm vụ (SBT thang 300, SGK, Video 3 đoạn bài khóa, Bài bổ sung) và chấm toàn bộ bài nộp của từng học viên trong lớp.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-surface-container-low p-space-sm rounded-xl self-start md:self-center">
            <div className="text-right">
              <span className="text-[11px] text-secondary uppercase font-semibold block">Lớp phụ trách</span>
              <span className="font-bold text-xs text-primary">HSK3 Cấp tốc K01</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs">
              QA
            </div>
          </div>
        </div>
      </section>

      {/* Lesson List Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-headline-md text-headline-md text-primary font-bold">
            Danh sách bài học giảng dạy ({lessonsData.length} bài)
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Bấm vào bài học để mở trang quản lý và chấm bài học viên
          </p>
        </div>
      </div>

      {/* Lesson Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md">
        {lessonsData.map((lesson) => {
          const { totalStudents, gradedCount, pendingGradingCount } = getLessonStats(lesson);
          const percentGraded = Math.round((gradedCount / totalStudents) * 100);

          return (
            <div
              key={lesson.lessonNumber}
              onClick={() => setSelectedLessonNumber(lesson.lessonNumber)}
              className="p-space-lg rounded-2xl border border-surface-container bg-surface-container-lowest hover:border-primary/50 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-primary text-on-primary text-xs font-mono font-bold tracking-wider">
                    {lesson.lessonCode}
                  </span>
                  <span className="text-xs text-secondary font-medium">{lesson.session}</span>
                </div>

                <h3 className="font-headline-sm text-headline-sm text-primary font-bold group-hover:text-primary-container transition-colors">
                  {lesson.title}
                </h3>
                <p className="font-hanzi-body text-xs text-secondary mt-0.5">{lesson.hanziTitle}</p>
                <span className="text-[11px] text-secondary/80 block mt-1">{lesson.chapter}</span>

                {/* Tasks badges */}
                <div className="flex items-center gap-1.5 flex-wrap mt-3">
                  {lesson.tasks.map((t) => (
                    <span
                      key={t.id}
                      className="px-2 py-0.5 rounded bg-surface-container text-primary font-mono text-[10px] font-semibold"
                    >
                      {t.type === 'SBT'
                        ? 'SBT (300đ)'
                        : t.type === 'SGK'
                        ? 'SGK'
                        : t.type === 'VIDEO_KHOA'
                        ? 'Video 3 đoạn'
                        : 'Bổ sung'}
                    </span>
                  ))}
                </div>
              </div>

              {/* Stats Footer */}
              <div className="pt-3 border-t border-surface-container flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-secondary">Tiến độ chấm lớp:</span>
                  <span className="font-bold text-primary">
                    {gradedCount}/{totalStudents} học viên ({percentGraded}%)
                  </span>
                </div>

                <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${percentGraded}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between mt-1">
                  <span className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">schedule</span>
                    {pendingGradingCount > 0 ? `Chờ chấm: ${pendingGradingCount} HV` : 'Đã chấm đủ'}
                  </span>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                    Vào trang quản lý
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
