import React, { useState, useMemo } from 'react';
import {
  UserAccount,
  LessonGradingItem,
  LessonTaskConfig,
  StudentLessonGradingRecord,
  HomeworkAssignment,
} from '../../types';
import {
  INITIAL_LESSON_GRADING_DATA,
  DEFAULT_B7_ANSWER_KEYS,
  DEFAULT_B7_ESSAY_PROMPTS,
} from '../../data/lessonGradingData';

interface StudentAssignmentsProps {
  currentUser?: UserAccount;
  lessonsData?: LessonGradingItem[];
  onUpdateStudentRecord?: (
    lessonNumber: number,
    studentId: string,
    updater: (prev: StudentLessonGradingRecord) => StudentLessonGradingRecord
  ) => void;
  selectedLessonNumber?: number | null;
  onSelectLessonNumber?: (num: number | null) => void;
  // Legacy compatibility props
  assignments?: HomeworkAssignment[];
  onAssignmentSubmitted?: (id: string, submission: any) => void;
}

interface UploadedImageItem {
  id: string;
  name: string;
  size: string;
  url: string;
}

export const StudentAssignments: React.FC<StudentAssignmentsProps> = ({
  currentUser,
  lessonsData = INITIAL_LESSON_GRADING_DATA,
  onUpdateStudentRecord,
  selectedLessonNumber: controlledSelectedLesson,
  onSelectLessonNumber: controlledSetSelectedLesson,
  assignments = [],
  onAssignmentSubmitted,
}) => {
  // Current Student Info
  const studentId = currentUser?.id || 'HV0001';
  const studentName = currentUser?.name || 'Nguyễn Minh An';

  // Navigation: Screen 1 (null) vs Screen 2 (lessonNumber)
  const [internalSelectedLesson, setInternalSelectedLesson] = useState<number | null>(null);
  const selectedLessonNumber =
    controlledSelectedLesson !== undefined ? controlledSelectedLesson : internalSelectedLesson;

  const handleSelectLesson = (num: number | null) => {
    if (controlledSetSelectedLesson) {
      controlledSetSelectedLesson(num);
    } else {
      setInternalSelectedLesson(num);
    }
  };

  // Toast feedback state
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Sort lessons according to curriculum numbering (Bài 7, Bài 8, Bài 9, Bài 10...)
  const sortedLessons = useMemo(() => {
    return [...lessonsData].sort((a, b) => a.lessonNumber - b.lessonNumber);
  }, [lessonsData]);

  // Currently selected lesson (for Screen 2)
  const currentLesson = useMemo(() => {
    if (selectedLessonNumber === null) return null;
    return sortedLessons.find((l) => l.lessonNumber === selectedLessonNumber) || null;
  }, [sortedLessons, selectedLessonNumber]);

  // Current student record for this lesson
  const currentRecord = useMemo(() => {
    if (!currentLesson) return null;
    return (
      currentLesson.students.find((s) => s.studentId === studentId) || {
        studentId,
        studentName,
        className: currentUser?.className || 'Lớp HSK3 Cấp tốc K01',
        sbt: {
          submitted: false,
          answers: {},
          mcqCorrectCount: 0,
          mcqScore: 0,
          essayScores: {},
          essayComments: {},
          totalScore: 0,
          comment: '',
          isGraded: false,
        },
        sgk: {
          submitted: false,
          status: 'CHUA_NOP' as const,
          comment: '',
        },
        video: {
          submitted: false,
          dialogues: [
            { id: 1, title: 'Đoạn 1', submitted: false, status: 'CHUA_NOP' as const },
            { id: 2, title: 'Đoạn 2', submitted: false, status: 'CHUA_NOP' as const },
            { id: 3, title: 'Đoạn 3', submitted: false, status: 'CHUA_NOP' as const },
          ],
          overallStatus: 'CHUA_NOP' as const,
          comment: '',
        },
        overallStatus: 'CHUA_HOAN_THANH' as const,
        gradingStatus: 'CHUA_CHAM' as const,
      }
    );
  }, [currentLesson, studentId, studentName, currentUser?.className]);

  // ==================== SCREEN 2 FORM STATES ====================
  // SBT form state
  const [showSbtForm, setShowSbtForm] = useState(false);
  const [sbtAnswers, setSbtAnswers] = useState<Record<number, string>>({});
  const [sbtDraftSaved, setSbtDraftSaved] = useState(false);

  // Sync SBT answers when entering a lesson
  React.useEffect(() => {
    if (currentRecord) {
      setSbtAnswers(currentRecord.sbt.answers || {});
      setSbtDraftSaved(false);
    }
  }, [currentLesson?.lessonNumber, currentRecord]);

  // SGK upload state
  const [sgkImages, setSgkImages] = useState<UploadedImageItem[]>([]);
  const [sgkText, setSgkText] = useState('');

  // Sync SGK state when entering a lesson
  React.useEffect(() => {
    if (currentRecord?.sgk) {
      const initialImages: UploadedImageItem[] = [];
      if (currentRecord.sgk.imageUrl) {
        initialImages.push({
          id: 'sgk-img-1',
          name: currentRecord.sgk.fileName || `vo_viet_bai${currentLesson?.lessonNumber || 7}.jpg`,
          size: currentRecord.sgk.fileSize || '2.4 MB',
          url: currentRecord.sgk.imageUrl,
        });
      }
      setSgkImages(initialImages);
      setSgkText(currentRecord.sgk.textContent || '');
    }
  }, [currentLesson?.lessonNumber, currentRecord]);

  // Video dialogues state
  const [videoDialoguesState, setVideoDialoguesState] = useState<
    {
      id: number;
      title: string;
      submitted: boolean;
      videoName?: string;
      videoSize?: string;
      duration?: string;
      status: 'CHUA_NOP' | 'DA_NOP' | 'DAT' | 'CAN_SUA';
      teacherNote?: string;
    }[]
  >([]);

  // Sync Video state when entering a lesson
  React.useEffect(() => {
    if (currentRecord?.video) {
      setVideoDialoguesState(currentRecord.video.dialogues || []);
    }
  }, [currentLesson?.lessonNumber, currentRecord]);

  // Extra Task (Bài bổ sung) state
  const [boSungText, setBoSungText] = useState('');
  const [boSungFileName, setBoSungFileName] = useState<string | null>(null);

  // Sync Bo Sung state when entering a lesson
  React.useEffect(() => {
    if (currentRecord?.boSung) {
      setBoSungText(currentRecord.boSung.content || '');
      setBoSungFileName(currentRecord.boSung.fileName || null);
    } else {
      setBoSungText('');
      setBoSungFileName(null);
    }
  }, [currentLesson?.lessonNumber, currentRecord]);

  // Helper to re-evaluate overall completion status
  const evaluateOverallStatus = (
    sbtSub: boolean,
    sgkSub: boolean,
    videoSub: boolean,
    mandatoryCount: number
  ) => {
    const subCount = (sbtSub ? 1 : 0) + (sgkSub ? 1 : 0) + (videoSub ? 1 : 0);
    if (subCount === 0) return 'CHUA_HOAN_THANH';
    if (subCount >= mandatoryCount) return 'DA_HOAN_THANH';
    return 'THIEU_BAI';
  };

  // ==================== SUBMISSION HANDLERS ====================

  // 1. SBT Handlers
  const handleSelectSbtMcq = (qNum: number, choice: string) => {
    setSbtAnswers((prev) => ({
      ...prev,
      [qNum]: choice,
    }));
    setSbtDraftSaved(false);
  };

  const handleEssayChange = (qNum: number, text: string) => {
    setSbtAnswers((prev) => ({
      ...prev,
      [qNum]: text,
    }));
    setSbtDraftSaved(false);
  };

  const handleSaveSbtDraft = () => {
    setSbtDraftSaved(true);
    showToast('Đã lưu bản nháp SBT thành công! Bạn có thể quay lại làm tiếp bất kỳ lúc nào.');
  };

  const handleSubmitSbt = () => {
    if (!currentLesson || !currentRecord) return;
    const sbtTask = currentLesson.tasks.find((t) => t.type === 'SBT');
    const answerKeys = sbtTask?.sbtAnswerKeys || DEFAULT_B7_ANSWER_KEYS;

    // Check answered MCQs
    let correctCount = 0;
    for (let i = 1; i <= 27; i++) {
      if (sbtAnswers[i] && sbtAnswers[i] === answerKeys[i]) {
        correctCount++;
      }
    }
    const mcqScore = correctCount * 10;

    const mandatoryTasks = currentLesson.tasks.filter((t) => t.isMandatory);
    const newOverall = evaluateOverallStatus(
      true,
      currentRecord.sgk.submitted,
      currentRecord.video.submitted,
      mandatoryTasks.length
    );

    const nowFormatted = new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    if (onUpdateStudentRecord) {
      onUpdateStudentRecord(currentLesson.lessonNumber, studentId, (prev) => ({
        ...prev,
        sbt: {
          ...prev.sbt,
          submitted: true,
          submittedAt: nowFormatted,
          answers: sbtAnswers,
          mcqCorrectCount: correctCount,
          mcqScore,
          totalScore: prev.sbt.isGraded
            ? mcqScore +
              (Number(prev.sbt.essayScores?.[28] || 0) +
                Number(prev.sbt.essayScores?.[29] || 0) +
                Number(prev.sbt.essayScores?.[30] || 0))
            : mcqScore,
        },
        overallStatus: newOverall,
      }));
    }

    if (onAssignmentSubmitted) {
      const matchAssignment = assignments.find(
        (a) => a.lessonNumber === currentLesson.lessonNumber && a.type === 'SBT'
      );
      if (matchAssignment) {
        onAssignmentSubmitted(matchAssignment.id, { sbtAnswers });
      }
    }

    setShowSbtForm(false);
    showToast('Nộp bài tập SBT thành công! Bài làm đang chờ cô giáo chấm 3 câu tự luận.');
  };

  // 2. SGK Handlers
  const handleAddSampleSgkImage = (imageType: 'vo_me' | 'sbt_pages') => {
    const newImg: UploadedImageItem =
      imageType === 'vo_me'
        ? {
            id: `img-${Date.now()}`,
            name: `vo_chu_me_bai${currentLesson?.lessonNumber || 7}_trang1.jpg`,
            size: '2.8 MB',
            url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
          }
        : {
            id: `img-${Date.now()}`,
            name: `bai_tap_sgk_trang65_68_bai${currentLesson?.lessonNumber || 7}.jpg`,
            size: '3.4 MB',
            url: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=600&auto=format&fit=crop&q=80',
          };
    setSgkImages((prev) => [...prev, newImg]);
    showToast(`Đã thêm ảnh "${newImg.name}". Bạn có thể xem trước hoặc gỡ bỏ trước khi nộp.`);
  };

  const handleRemoveSgkImage = (imgId: string) => {
    setSgkImages((prev) => prev.filter((img) => img.id !== imgId));
    showToast('Đã gỡ ảnh bài làm khỏi danh sách nộp.');
  };

  const handleSubmitSgk = () => {
    if (!currentLesson || !currentRecord) return;
    if (sgkImages.length === 0 && !sgkText.trim()) {
      alert('Vui lòng tải lên ít nhất một ảnh bài viết hoặc nhập nội dung bài tập SGK trước khi nộp.');
      return;
    }

    const mandatoryTasks = currentLesson.tasks.filter((t) => t.isMandatory);
    const newOverall = evaluateOverallStatus(
      currentRecord.sbt.submitted,
      true,
      currentRecord.video.submitted,
      mandatoryTasks.length
    );

    const nowFormatted = new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    if (onUpdateStudentRecord) {
      onUpdateStudentRecord(currentLesson.lessonNumber, studentId, (prev) => ({
        ...prev,
        sgk: {
          ...prev.sgk,
          submitted: true,
          submittedAt: nowFormatted,
          fileName: sgkImages[0]?.name || 'bai_tap_sgk.jpg',
          fileSize: sgkImages[0]?.size || '2.8 MB',
          imageUrl: sgkImages[0]?.url,
          textContent: sgkText,
          status: 'CHO_DUYET',
        },
        overallStatus: newOverall,
      }));
    }

    showToast('Đã nộp bài tập SGK thành công! Trạng thái: Chờ cô giáo duyệt.');
  };

  // 3. Video Handlers
  const handleUploadDialogueMock = (segmentId: number) => {
    setVideoDialoguesState((prev) =>
      prev.map((d) => {
        if (d.id === segmentId) {
          return {
            ...d,
            submitted: true,
            videoName: `${studentId.toLowerCase()}_b${currentLesson?.lessonNumber || 7}_doan${segmentId}.mp4`,
            videoSize: `${(15 + segmentId * 2.5).toFixed(1)} MB`,
            duration: `01:${15 + segmentId * 10}`,
            status: 'DA_NOP',
          };
        }
        return d;
      })
    );
    showToast(`Đã tải lên tệp video cho Đoạn ${segmentId}!`);
  };

  const handleSubmitVideo = () => {
    if (!currentLesson || !currentRecord) return;
    const submittedCount = videoDialoguesState.filter((d) => d.submitted).length;
    if (submittedCount === 0) {
      alert('Vui lòng tải lên video cho ít nhất một đoạn bài khóa trước khi nộp.');
      return;
    }

    const mandatoryTasks = currentLesson.tasks.filter((t) => t.isMandatory);
    const isAllSubmitted = submittedCount >= 3;
    const newOverall = evaluateOverallStatus(
      currentRecord.sbt.submitted,
      currentRecord.sgk.submitted,
      isAllSubmitted,
      mandatoryTasks.length
    );

    const nowFormatted = new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    if (onUpdateStudentRecord) {
      onUpdateStudentRecord(currentLesson.lessonNumber, studentId, (prev) => ({
        ...prev,
        video: {
          ...prev.video,
          submitted: true,
          submittedAt: nowFormatted,
          dialogues: videoDialoguesState,
          overallStatus: 'CHO_DUYET',
        },
        overallStatus: newOverall,
      }));
    }

    showToast(`Đã nộp video bài khóa (${submittedCount}/3 đoạn)! Đang chờ cô giáo duyệt phát âm.`);
  };

  // 4. Extra Task (Bài bổ sung) Handlers
  const handleSubmitBoSung = () => {
    if (!currentLesson || !currentRecord) return;
    if (!boSungText.trim() && !boSungFileName) {
      alert('Vui lòng nhập nội dung bài dịch hoặc đính kèm tệp trước khi nộp.');
      return;
    }

    const nowFormatted = new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    if (onUpdateStudentRecord) {
      onUpdateStudentRecord(currentLesson.lessonNumber, studentId, (prev) => ({
        ...prev,
        boSung: {
          submitted: true,
          submittedAt: nowFormatted,
          content: boSungText,
          fileName: boSungFileName || `dich_bosung_bai${currentLesson.lessonNumber}.docx`,
          status: 'CHO_DUYET',
          comment: '',
        },
      }));
    }

    showToast('Đã nộp bài bổ sung thành công! (Lưu ý: Không cộng vào thang điểm SBT 300đ)');
  };

  // =========================================================================
  // ========================= RENDER SCREEN 1 ===============================
  // =================== DANH SÁCH BÀI HỌC (LESSON LIST) ====================
  // =========================================================================
  if (selectedLessonNumber === null || !currentLesson || !currentRecord) {
    return (
      <div className="flex flex-col w-full gap-space-lg pb-12">
        {/* Toast */}
        {toastMsg && (
          <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary-container flex items-center gap-2 animate-fade-in">
            <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">check_circle</span>
            <span className="font-label-md text-label-md">{toastMsg}</span>
          </div>
        )}

        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md p-space-lg rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-primary/10 text-primary">
                <span className="material-symbols-outlined text-[24px]">task</span>
              </span>
              <div>
                <h1 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
                  Bài tập của tôi
                </h1>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Danh sách bài học theo giáo trình HSK3. Bấm vào bài học để làm bài, nộp bài SBT (thang 300), SGK, video bài khóa và bài bổ sung.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-container border border-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-primary text-[18px]">school</span>
              <span>
                Học viên: <strong className="text-on-surface">{studentName}</strong> ({studentId})
              </span>
            </div>
          </div>
        </div>

        {/* Summary Counter Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-space-md">
          <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[22px]">library_books</span>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Tổng số bài học</p>
              <p className="font-headline-sm text-headline-sm font-bold text-on-surface">
                {sortedLessons.length} bài
              </p>
            </div>
          </div>

          <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[22px]">check_circle</span>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Đã nộp đủ</p>
              <p className="font-headline-sm text-headline-sm font-bold text-emerald-600">
                {
                  sortedLessons.filter((les) => {
                    const st = les.students.find((s) => s.studentId === studentId);
                    const mandatories = les.tasks.filter((t) => t.isMandatory);
                    let count = 0;
                    if (st?.sbt.submitted) count++;
                    if (st?.sgk.submitted) count++;
                    if (st?.video.submitted) count++;
                    return count >= mandatories.length;
                  }).length
                }{' '}
                bài
              </p>
            </div>
          </div>

          <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[22px]">warning</span>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Thiếu bài / Cần nộp</p>
              <p className="font-headline-sm text-headline-sm font-bold text-amber-600">
                {
                  sortedLessons.filter((les) => {
                    const st = les.students.find((s) => s.studentId === studentId);
                    const mandatories = les.tasks.filter((t) => t.isMandatory);
                    let count = 0;
                    if (st?.sbt.submitted) count++;
                    if (st?.sgk.submitted) count++;
                    if (st?.video.submitted) count++;
                    return count > 0 && count < mandatories.length;
                  }).length
                }{' '}
                bài
              </p>
            </div>
          </div>

          <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[22px]">build_circle</span>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Cần bổ sung / Sửa</p>
              <p className="font-headline-sm text-headline-sm font-bold text-orange-600">
                {
                  sortedLessons.filter((les) => {
                    const st = les.students.find((s) => s.studentId === studentId);
                    return (
                      st?.sgk.status === 'CAN_SUA' ||
                      st?.video.overallStatus === 'CAN_SUA' ||
                      st?.video.dialogues?.some((d) => d.status === 'CAN_SUA') ||
                      st?.boSung?.status === 'CAN_SUA'
                    );
                  }).length
                }{' '}
                bài
              </p>
            </div>
          </div>
        </div>

        {/* SCREEN 1: ONLY LESSON CARDS (NO LOOSE SBT/SGK/VIDEO CARDS OUTSIDE) */}
        <div className="flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title-md text-title-md text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">view_timeline</span>
              Danh sách bài học trong giáo trình
            </h2>
            <span className="text-on-surface-variant font-label-sm text-label-sm">
              Sắp xếp theo thứ tự bài học thực tế
            </span>
          </div>

          {sortedLessons.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-space-xl shadow-sm border border-surface-container-high/60 flex flex-col items-center justify-center text-center gap-space-md py-16">
              <div className="w-16 h-16 rounded-2xl bg-surface-container-low text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-[36px]">assignment_turned_in</span>
              </div>
              <div className="flex flex-col gap-1 max-w-md">
                <h3 className="font-headline-md text-headline-md text-primary font-bold">
                  Chưa có bài tập đến hạn
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Hiện tại giảng viên chưa giao bài tập nào. Khi giảng viên khởi tạo buổi học và giao bài tập SBT, SGK hoặc Video bài khóa, các bài học sẽ hiển thị tại đây để bạn làm và nộp bài.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-lg">
              {sortedLessons.map((lesson) => {
              const rec = lesson.students.find((s) => s.studentId === studentId) || {
                sbt: { submitted: false, totalScore: 0, isGraded: false },
                sgk: { submitted: false, status: 'CHUA_NOP' },
                video: { submitted: false, overallStatus: 'CHUA_NOP', dialogues: [] },
                boSung: { submitted: false, status: 'CHUA_NOP' },
                overallStatus: 'CHUA_HOAN_THANH',
                gradingStatus: 'CHUA_CHAM',
              };

              const mandatoryTasks = lesson.tasks.filter((t) => t.isMandatory);
              const totalMandatory = mandatoryTasks.length;

              let submittedMandatoryCount = 0;
              if (mandatoryTasks.some((t) => t.type === 'SBT') && rec.sbt.submitted) submittedMandatoryCount++;
              if (mandatoryTasks.some((t) => t.type === 'SGK') && rec.sgk.submitted) submittedMandatoryCount++;
              if (mandatoryTasks.some((t) => t.type === 'VIDEO_KHOA') && rec.video.submitted) submittedMandatoryCount++;
              if (mandatoryTasks.some((t) => t.type === 'BO_SUNG') && rec.boSung?.submitted) submittedMandatoryCount++;

              // Status calculation
              let submissionBadgeText = 'Chưa nộp';
              let submissionBadgeStyle = 'bg-surface-container text-on-surface-variant border-surface-container-high';
              if (submittedMandatoryCount === totalMandatory) {
                submissionBadgeText = 'Đã nộp đủ';
                submissionBadgeStyle = 'bg-emerald-500/15 text-emerald-700 border-emerald-300';
              } else if (submittedMandatoryCount > 0) {
                submissionBadgeText = 'Thiếu bài';
                submissionBadgeStyle = 'bg-amber-500/15 text-amber-700 border-amber-300';
              }

              // Check if teacher requested revision
              const needsRevision =
                rec.sgk.status === 'CAN_SUA' ||
                rec.video.overallStatus === 'CAN_SUA' ||
                rec.video.dialogues?.some((d) => d.status === 'CAN_SUA') ||
                rec.boSung?.status === 'CAN_SUA';

              return (
                <div
                  key={lesson.lessonNumber}
                  className="group relative rounded-2xl bg-surface-container-lowest border border-surface-container-high hover:border-primary/50 shadow-xs hover:shadow-md transition-all p-space-lg flex flex-col justify-between gap-space-md"
                >
                  <div className="flex flex-col gap-space-sm">
                    {/* Chapter & Lesson Tag */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-md font-medium">
                        {lesson.chapter}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Nhãn Cần bổ sung nếu GV yêu cầu sửa */}
                        {needsRevision && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-label-sm font-bold bg-orange-500/15 text-orange-700 border border-orange-300 animate-pulse">
                            <span className="material-symbols-outlined text-[15px]">error</span>
                            Cần bổ sung
                          </span>
                        )}

                        {/* Tình trạng nộp */}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-label-sm font-bold border ${submissionBadgeStyle}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {submissionBadgeText}
                        </span>
                      </div>
                    </div>

                    {/* Lesson Title & Hanzi */}
                    <div>
                      <h3 className="font-title-lg text-title-lg font-bold text-on-surface group-hover:text-primary transition-colors">
                        {lesson.title}
                      </h3>
                      {lesson.hanziTitle && (
                        <p className="font-body-sm text-body-sm text-primary font-medium mt-0.5">
                          {lesson.hanziTitle}
                        </p>
                      )}
                    </div>

                    {/* Mandatory Tasks Progress Bar */}
                    <div className="p-3 rounded-xl bg-surface-container/60 border border-surface-container-high/60 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-label-sm font-label-sm">
                        <span className="text-on-surface-variant font-medium">
                          Nhiệm vụ bắt buộc đã nộp:
                        </span>
                        <span className="font-bold text-on-surface">
                          {submittedMandatoryCount}/{totalMandatory} nhiệm vụ
                        </span>
                      </div>
                      <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            submittedMandatoryCount === totalMandatory
                              ? 'bg-emerald-500'
                              : submittedMandatoryCount > 0
                              ? 'bg-amber-500'
                              : 'bg-transparent'
                          }`}
                          style={{
                            width: `${totalMandatory > 0 ? (submittedMandatoryCount / totalMandatory) * 100 : 0}%`,
                          }}
                        ></div>
                      </div>

                      {/* Mini task types indicators */}
                      <div className="flex items-center gap-2 pt-1 flex-wrap">
                        {lesson.tasks.map((task) => {
                          let isTaskDone = false;
                          let taskIcon = 'assignment';
                          let taskShort = 'SBT';
                          if (task.type === 'SBT') {
                            isTaskDone = rec.sbt.submitted;
                            taskIcon = 'quiz';
                            taskShort = 'SBT 300đ';
                          } else if (task.type === 'SGK') {
                            isTaskDone = rec.sgk.submitted;
                            taskIcon = 'menu_book';
                            taskShort = 'SGK';
                          } else if (task.type === 'VIDEO_KHOA') {
                            isTaskDone = rec.video.submitted;
                            taskIcon = 'videocam';
                            taskShort = 'Video 3 đoạn';
                          } else if (task.type === 'BO_SUNG') {
                            isTaskDone = !!rec.boSung?.submitted;
                            taskIcon = 'extension';
                            taskShort = 'Bổ sung';
                          }

                          return (
                            <span
                              key={task.id}
                              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                                isTaskDone
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-surface-container text-on-surface-variant'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[13px]">{taskIcon}</span>
                              {taskShort} {isTaskDone && '✓'}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* SBT official score if graded */}
                    {rec.sbt.isGraded && (
                      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-label-sm">
                        <span className="flex items-center gap-1.5 font-medium">
                          <span className="material-symbols-outlined text-[16px]">grade</span>
                          Điểm SBT chính thức:
                        </span>
                        <span className="font-bold text-[14px]">
                          {rec.sbt.totalScore} / 300 điểm
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Action Button */}
                  <div className="pt-2 border-t border-surface-container-high flex items-center justify-between">
                    <span className="text-label-sm font-label-sm text-on-surface-variant">
                      {lesson.session} • {lesson.tasks.length} nhiệm vụ
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectLesson(lesson.lessonNumber)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-bold shadow-xs hover:bg-primary/90 transition-colors"
                    >
                      <span>Xem và nộp bài</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // ========================= RENDER SCREEN 2 ===============================
  // =============== TRANG NỘP BÀI CỦA BÀI HỌC ĐÃ CHỌN =======================
  // =========================================================================

  const sbtTask = currentLesson.tasks.find((t) => t.type === 'SBT');
  const sgkTask = currentLesson.tasks.find((t) => t.type === 'SGK');
  const videoTask = currentLesson.tasks.find((t) => t.type === 'VIDEO_KHOA');
  const boSungTask = currentLesson.tasks.find((t) => t.type === 'BO_SUNG');

  const answerKeys = sbtTask?.sbtAnswerKeys || DEFAULT_B7_ANSWER_KEYS;
  const essayPrompts = sbtTask?.essayPrompts || DEFAULT_B7_ESSAY_PROMPTS;

  const needsRevisionScreen2 =
    currentRecord.sgk.status === 'CAN_SUA' ||
    currentRecord.video.overallStatus === 'CAN_SUA' ||
    currentRecord.video.dialogues?.some((d) => d.status === 'CAN_SUA') ||
    currentRecord.boSung?.status === 'CAN_SUA';

  const submittedSegmentsCount = videoDialoguesState.filter((d) => d.submitted).length;

  return (
    <div className="flex flex-col w-full gap-space-lg pb-16">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary-container flex items-center gap-2 animate-fade-in">
          <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">check_circle</span>
          <span className="font-label-md text-label-md">{toastMsg}</span>
        </div>
      )}

      {/* Screen 2 Top Navigation Bar */}
      <div className="flex flex-col gap-space-sm p-space-lg rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs">
        <div className="flex items-center justify-between flex-wrap gap-2">
          {/* Nút Quay lại danh sách bài học */}
          <button
            type="button"
            onClick={() => handleSelectLesson(null)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md font-semibold transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Quay lại danh sách bài học</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-md">
              Học viên: <strong className="text-on-surface">{studentName}</strong> ({studentId})
            </span>
          </div>
        </div>

        {/* Title & Hanzi */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-2 border-t border-surface-container-high">
          <div>
            <div className="flex items-center gap-2 text-label-sm font-label-sm text-on-surface-variant mb-1">
              <span>{currentLesson.chapter}</span>
              <span>•</span>
              <span>{currentLesson.session}</span>
            </div>
            <h1 className="font-headline-md text-headline-md font-bold text-on-surface">
              Bài tập Bài {currentLesson.lessonNumber} – {currentLesson.title.replace(/^Bài \d+:\s*/, '')}
            </h1>
            {currentLesson.hanziTitle && (
              <p className="font-body-md text-body-md text-primary font-medium mt-0.5">
                {currentLesson.hanziTitle}
              </p>
            )}
          </div>

          {/* Quick Overall Status */}
          <div className="flex items-center gap-2 flex-wrap">
            {needsRevisionScreen2 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-orange-500/15 text-orange-700 border border-orange-300">
                <span className="material-symbols-outlined text-[16px]">error</span>
                Cần bổ sung bài làm
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold border ${
                currentRecord.overallStatus === 'DA_HOAN_THANH'
                  ? 'bg-emerald-500/15 text-emerald-700 border-emerald-300'
                  : currentRecord.overallStatus === 'THIEU_BAI'
                  ? 'bg-amber-500/15 text-amber-700 border-amber-300'
                  : 'bg-surface-container text-on-surface-variant border-surface-container-high'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-current"></span>
              {currentRecord.overallStatus === 'DA_HOAN_THANH'
                ? 'Đã nộp đủ các nhiệm vụ'
                : currentRecord.overallStatus === 'THIEU_BAI'
                ? 'Đang thiếu bài'
                : 'Chưa hoàn thành'}
            </span>
          </div>
        </div>

        {/* General Teacher Feedback Callout if present */}
        {currentRecord.teacherGeneralComment && (
          <div className="mt-2 p-3.5 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3 text-on-surface">
            <span className="material-symbols-outlined text-primary text-[22px] shrink-0">comment</span>
            <div className="flex flex-col gap-0.5">
              <span className="font-label-md text-label-md font-bold text-primary">
                Nhận xét tổng thể của Cô Quỳnh Anh:
              </span>
              <p className="font-body-sm text-body-sm text-on-surface leading-relaxed">
                {currentRecord.teacherGeneralComment}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ==================== 1. SBT SECTION (THANG 300) ==================== */}
      {sbtTask && (
        <div className="p-space-lg rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-space-md">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-space-md pb-space-md border-b border-surface-container-high">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">quiz</span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-title-lg text-title-lg font-bold text-on-surface">
                    {sbtTask.title}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-label-sm font-bold bg-primary-container/20 text-primary border border-primary-container/40">
                    Thang điểm 300
                  </span>
                  {sbtTask.isMandatory && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/10 text-rose-700 border border-rose-200">
                      Bắt buộc
                    </span>
                  )}
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant max-w-2xl">
                  {sbtTask.description}
                </p>
                <div className="flex items-center gap-4 text-label-sm font-label-sm text-on-surface-variant mt-1">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">event</span>
                    Hạn nộp: <strong className="text-on-surface">{sbtTask.dueDate}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">format_list_numbered</span>
                    27 câu trắc nghiệm (10đ/câu) + 3 câu tự luận (10đ/câu)
                  </span>
                </div>
              </div>
            </div>

            {/* SBT Status Badge */}
            <div className="flex flex-col items-end gap-2 shrink-0">
              {currentRecord.sbt.isGraded ? (
                <div className="flex flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-300">
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    Đã chấm kết quả
                  </span>
                  <span className="font-display-sm text-display-sm font-black text-emerald-600">
                    {currentRecord.sbt.totalScore} / 300đ
                  </span>
                </div>
              ) : currentRecord.sbt.submitted ? (
                <div className="flex flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-blue-500/15 text-blue-700 border border-blue-300">
                    <span className="material-symbols-outlined text-[16px]">schedule</span>
                    Đã nộp – Chờ chấm
                  </span>
                  <span className="text-label-sm text-on-surface-variant">
                    Nộp lúc: {currentRecord.sbt.submittedAt || 'Hôm nay'}
                  </span>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-surface-container text-on-surface-variant border border-surface-container-high">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Chưa nộp bài
                </span>
              )}
            </div>
          </div>

          {/* đề thi file đính kèm */}
          <div className="p-3.5 rounded-xl bg-surface-container/50 border border-surface-container-high flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-rose-500 text-[24px]">picture_as_pdf</span>
              <div>
                <p className="font-label-md text-label-md font-semibold text-on-surface">
                  HSK3_BT_Bai{currentLesson.lessonNumber}_DeKiemTra_SBT300.pdf
                </p>
                <p className="font-label-sm text-label-sm text-on-surface-variant">
                  Tài liệu đề bài tập chính thức • 1.8 MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => showToast('Đang tải xuống tệp đề kiểm tra SBT...')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container border border-surface-container-high text-on-surface font-label-sm text-label-sm font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              <span>Tải file đề</span>
            </button>
          </div>

          {/* Graded Official Score Details if Graded */}
          {currentRecord.sbt.isGraded && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-300 flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-title-sm text-title-sm font-bold text-emerald-900 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[20px] text-emerald-600">stars</span>
                  Bảng điểm chi tiết SBT:
                </span>
                <span className="font-label-md text-label-md text-emerald-800">
                  Trắc nghiệm: <strong>{currentRecord.sbt.mcqScore}/270đ</strong> ({currentRecord.sbt.mcqCorrectCount}/27 câu đúng) • Tự luận: <strong>{currentRecord.sbt.totalScore - currentRecord.sbt.mcqScore}/30đ</strong>
                </span>
              </div>

              {/* Essay breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {[28, 29, 30].map((qNum) => (
                  <div key={qNum} className="p-2.5 rounded-lg bg-surface-container-lowest border border-emerald-200 flex flex-col gap-1 text-label-sm">
                    <div className="flex items-center justify-between">
                      <strong className="text-on-surface">Câu {qNum} (Tự luận):</strong>
                      <span className="font-bold text-emerald-600">
                        {currentRecord.sbt.essayScores?.[qNum] ?? 0} / 10đ
                      </span>
                    </div>
                    {currentRecord.sbt.essayComments?.[qNum] && (
                      <p className="text-on-surface-variant text-[11px] italic">
                        "{currentRecord.sbt.essayComments[qNum]}"
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Overall comment */}
              {currentRecord.sbt.comment && (
                <div className="pt-2 border-t border-emerald-200 text-label-sm text-emerald-900">
                  <strong>Nhận xét của Cô Quỳnh Anh: </strong>
                  <span>{currentRecord.sbt.comment}</span>
                </div>
              )}
            </div>
          )}

          {/* Toggle Button for Test Taking / Review */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-label-sm font-label-sm text-on-surface-variant">
              {currentRecord.sbt.submitted
                ? 'Học viên đã nộp bài. Bạn có thể mở lại để xem câu trả lời và đối chiếu đáp án.'
                : 'Bấm "Làm bài tập SBT" để nhập đáp án 27 câu trắc nghiệm và 3 câu tự luận.'}
            </span>
            <button
              type="button"
              onClick={() => setShowSbtForm(!showSbtForm)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-bold shadow-xs hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">
                {showSbtForm ? 'expand_less' : 'edit_note'}
              </span>
              <span>
                {showSbtForm
                  ? 'Đóng bài làm'
                  : currentRecord.sbt.submitted
                  ? 'Xem bài đã nộp & đối chiếu kết quả'
                  : 'Làm bài tập SBT (27 TN + 3 TL)'}
              </span>
            </button>
          </div>

          {/* SBT INTERACTIVE FORM ACCORDION */}
          {showSbtForm && (
            <div className="mt-2 p-space-md rounded-2xl bg-surface-container/40 border border-surface-container-high flex flex-col gap-space-lg">
              <div className="flex items-center justify-between pb-2 border-b border-surface-container-high flex-wrap gap-2">
                <div>
                  <h3 className="font-title-md text-title-md font-bold text-on-surface">
                    Phiếu trả lời bài tập SBT Bài {currentLesson.lessonNumber}
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Chọn đáp án cho 27 câu trắc nghiệm (10đ/câu) và điền câu trả lời cho 3 câu tự luận cuối.
                  </p>
                </div>
                {sbtDraftSaved && (
                  <span className="inline-flex items-center gap-1 text-label-sm text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-md font-medium">
                    <span className="material-symbols-outlined text-[16px]">check</span>
                    Đã lưu nháp
                  </span>
                )}
              </div>

              {/* Part 1: 27 Multiple-Choice Questions */}
              <div className="flex flex-col gap-space-sm">
                <div className="flex items-center justify-between">
                  <h4 className="font-label-lg text-label-lg font-bold text-on-surface flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-primary text-on-primary text-xs flex items-center justify-center font-bold">
                      I
                    </span>
                    Phần Trắc nghiệm (Câu 1 đến Câu 27 – 10 điểm / câu)
                  </h4>
                  <span className="text-label-sm font-label-sm text-primary font-bold">
                    Tổng: 270 điểm
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {Array.from({ length: 27 }, (_, i) => i + 1).map((qNum) => {
                    const currentSelected = sbtAnswers[qNum] || '';
                    const correctKey = answerKeys[qNum];
                    const isGraded = currentRecord.sbt.isGraded;
                    const isCorrect = currentSelected === correctKey;

                    return (
                      <div
                        key={qNum}
                        className={`p-2.5 rounded-xl border flex flex-col gap-2 ${
                          isGraded
                            ? isCorrect
                              ? 'bg-emerald-50/70 border-emerald-300'
                              : 'bg-rose-50/70 border-rose-300'
                            : currentSelected
                            ? 'bg-surface-container-lowest border-primary/50'
                            : 'bg-surface-container-lowest border-surface-container-high'
                        }`}
                      >
                        <div className="flex items-center justify-between text-label-sm font-semibold">
                          <span className="text-on-surface">Câu {qNum}</span>
                          {isGraded && (
                            <span
                              className={`text-[11px] font-bold ${
                                isCorrect ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {isCorrect ? '+10đ (Đúng)' : `0đ (Đáp án: ${correctKey})`}
                            </span>
                          )}
                        </div>

                        {/* Options A, B, C, D */}
                        <div className="grid grid-cols-4 gap-1">
                          {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                            const isChosen = currentSelected === opt;
                            let btnStyle = 'bg-surface-container text-on-surface hover:bg-surface-container-high';
                            if (isChosen) {
                              btnStyle = 'bg-primary text-on-primary font-bold shadow-xs';
                            }
                            if (isGraded) {
                              if (opt === correctKey) {
                                btnStyle = 'bg-emerald-600 text-white font-bold shadow-xs';
                              } else if (isChosen && !isCorrect) {
                                btnStyle = 'bg-rose-600 text-white font-bold line-through';
                              }
                            }

                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={currentRecord.sbt.isGraded}
                                onClick={() => handleSelectSbtMcq(qNum, opt)}
                                className={`py-1 rounded text-center text-label-sm font-medium transition-all ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Part 2: 3 Essay Questions (28, 29, 30) */}
              <div className="flex flex-col gap-space-sm pt-4 border-t border-surface-container-high">
                <div className="flex items-center justify-between">
                  <h4 className="font-label-lg text-label-lg font-bold text-on-surface flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-secondary text-on-secondary text-xs flex items-center justify-center font-bold">
                      II
                    </span>
                    Phần Tự luận (Câu 28, 29, 30 – Tối đa 10 điểm / câu)
                  </h4>
                  <span className="text-label-sm font-label-sm text-secondary font-bold">
                    Tổng: 30 điểm
                  </span>
                </div>

                <div className="flex flex-col gap-4">
                  {[28, 29, 30].map((qNum) => {
                    const promptInfo = essayPrompts[qNum] || {
                      stem: `Câu ${qNum} (Tự luận): Viết câu ứng dụng ngữ pháp chuẩn HSK3.`,
                      prompt: 'Nhập câu tiếng Trung và dịch nghĩa:',
                    };
                    const studentAnswer = sbtAnswers[qNum] || '';
                    const score = currentRecord.sbt.essayScores?.[qNum];
                    const comment = currentRecord.sbt.essayComments?.[qNum];

                    return (
                      <div
                        key={qNum}
                        className="p-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high flex flex-col gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-label-md text-label-md font-semibold text-on-surface">
                            {promptInfo.stem}
                          </p>
                          {currentRecord.sbt.isGraded && (
                            <span className="px-2.5 py-0.5 rounded-full text-label-sm font-bold bg-emerald-500/15 text-emerald-700 shrink-0">
                              {score ?? 0} / 10 điểm
                            </span>
                          )}
                        </div>

                        <label className="text-label-sm font-label-sm text-on-surface-variant">
                          {promptInfo.prompt}
                        </label>
                        <textarea
                          rows={2}
                          disabled={currentRecord.sbt.isGraded}
                          value={studentAnswer}
                          onChange={(e) => handleEssayChange(qNum, e.target.value)}
                          placeholder="Ví dụ: 他比我跑得快得多。(Anh ấy chạy nhanh hơn tôi rất nhiều.)"
                          className="w-full px-3 py-2 rounded-xl bg-surface border border-surface-container-high text-body-md text-on-surface focus:outline-none focus:border-primary disabled:opacity-85 font-mono"
                        />

                        {comment && (
                          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-label-sm text-emerald-900">
                            <strong>Cô Quỳnh Anh nhận xét: </strong>
                            <span>{comment}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Form Action Controls */}
              {!currentRecord.sbt.isGraded && (
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-container-high flex-wrap">
                  <button
                    type="button"
                    onClick={handleSaveSbtDraft}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md font-semibold transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">save</span>
                    <span>Lưu nháp</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmitSbt}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-bold shadow-md hover:bg-primary/90 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">send</span>
                    <span>{currentRecord.sbt.submitted ? 'Cập nhật nộp lại bài SBT' : 'Nộp bài SBT'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== 2. SGK SECTION (ẢNH / VĂN BẢN) ==================== */}
      {sgkTask && (
        <div className="p-space-lg rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-space-md">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-space-md pb-space-md border-b border-surface-container-high">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 text-teal-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">menu_book</span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-title-lg text-title-lg font-bold text-on-surface">
                    {sgkTask.title}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-label-sm font-bold bg-teal-500/10 text-teal-700 border border-teal-200">
                    Sách giáo khoa & Vở chữ Mễ
                  </span>
                  {sgkTask.isMandatory && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/10 text-rose-700 border border-rose-200">
                      Bắt buộc
                    </span>
                  )}
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant max-w-2xl">
                  {sgkTask.description}
                </p>
                <div className="flex items-center gap-4 text-label-sm font-label-sm text-on-surface-variant mt-1">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">event</span>
                    Hạn nộp: <strong className="text-on-surface">{sgkTask.dueDate}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">attachment</span>
                    Chấp nhận: Nhiều ảnh bài làm / Văn bản định dạng
                  </span>
                </div>
              </div>
            </div>

            {/* SGK Status Badge - KHÔNG HIỂN THỊ ĐIỂM SỐ */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              {currentRecord.sgk.status === 'HOAN_THANH' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-300">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  Hoàn thành
                </span>
              ) : currentRecord.sgk.status === 'CAN_SUA' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-orange-500/15 text-orange-700 border border-orange-300 animate-pulse">
                  <span className="material-symbols-outlined text-[16px]">build</span>
                  Cần bổ sung
                </span>
              ) : currentRecord.sgk.submitted ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-blue-500/15 text-blue-700 border border-blue-300">
                  <span className="material-symbols-outlined text-[16px]">schedule</span>
                  Đã nộp – Chờ duyệt
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-surface-container text-on-surface-variant border border-surface-container-high">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Chưa nộp bài
                </span>
              )}
              {currentRecord.sgk.submittedAt && (
                <span className="text-[11px] text-on-surface-variant">
                  Nộp: {currentRecord.sgk.submittedAt}
                </span>
              )}
            </div>
          </div>

          {/* Teacher Comment Callout if evaluated */}
          {currentRecord.sgk.comment && (
            <div
              className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                currentRecord.sgk.status === 'CAN_SUA'
                  ? 'bg-orange-500/10 border-orange-300 text-orange-950'
                  : 'bg-emerald-500/10 border-emerald-300 text-emerald-950'
              }`}
            >
              <span className="material-symbols-outlined text-[22px] shrink-0">
                {currentRecord.sgk.status === 'CAN_SUA' ? 'priority_high' : 'rate_review'}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-label-md text-label-md font-bold">
                  Nhận xét của Cô Quỳnh Anh (SGK):
                </span>
                <p className="font-body-sm text-body-sm leading-relaxed">
                  {currentRecord.sgk.comment}
                </p>
              </div>
            </div>
          )}

          {/* Multi-Image Upload & Preview Area with Remove Button */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="font-label-md text-label-md font-semibold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-[18px]">photo_library</span>
                Tải ảnh bài tập SGK & Vở ô chữ Mễ ({sgkImages.length} ảnh đã chọn):
              </label>

              {/* Mock upload helper buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddSampleSgkImage('vo_me')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">add_photo_alternate</span>
                  <span>+ Thêm ảnh vở chữ Mễ</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddSampleSgkImage('sbt_pages')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">add_photo_alternate</span>
                  <span>+ Thêm ảnh bài SGK</span>
                </button>
              </div>
            </div>

            {/* Images Grid with Preview and Remove (Gỡ file) button */}
            {sgkImages.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {sgkImages.map((img) => (
                  <div
                    key={img.id}
                    className="group relative rounded-xl overflow-hidden border border-surface-container-high bg-surface-container flex flex-col shadow-xs"
                  >
                    <div className="relative h-36 bg-black/5 overflow-hidden flex items-center justify-center">
                      <img
                        src={img.url}
                        alt={img.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {/* Nút Gỡ / Xóa ảnh trước khi nộp */}
                      <button
                        type="button"
                        onClick={() => handleRemoveSgkImage(img.id)}
                        title="Gỡ ảnh này"
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white shadow-md hover:bg-rose-700 transition-colors flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                    <div className="p-2.5 flex items-center justify-between text-label-sm bg-surface-container-lowest">
                      <span className="truncate max-w-[170px] font-medium text-on-surface">
                        {img.name}
                      </span>
                      <span className="text-on-surface-variant text-[11px]">{img.size}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border-2 border-dashed border-surface-container-high rounded-xl p-6 flex flex-col items-center justify-center gap-2 text-center bg-surface/50">
                <span className="material-symbols-outlined text-surface-container-highest text-[36px]">
                  cloud_upload
                </span>
                <p className="font-label-md text-label-md text-on-surface font-semibold">
                  Chưa có ảnh bài tập SGK nào được tải lên
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md">
                  Chụp ảnh các trang bài tập SGK hoặc vở ô Mễ, bấm nút "+ Thêm ảnh" ở trên để tải lên bài làm.
                </p>
              </div>
            )}

            {/* Optional written note */}
            <div className="flex flex-col gap-1.5 mt-2">
              <label className="text-label-sm font-label-sm text-on-surface-variant">
                Ghi chú hoặc lời nhắn thêm cho cô giáo (tùy chọn):
              </label>
              <textarea
                rows={2}
                value={sgkText}
                onChange={(e) => setSgkText(e.target.value)}
                placeholder="Ví dụ: Em đã hoàn thành đủ bài tập trang 65-68 và viết 10 câu ứng dụng vào vở chữ Mễ..."
                className="w-full px-3 py-2 rounded-xl bg-surface border border-surface-container-high text-body-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            {/* SGK Submit Action Button */}
            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={handleSubmitSgk}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white font-label-md text-label-md font-bold shadow-md hover:bg-teal-700 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">upload</span>
                <span>
                  {currentRecord.sgk.status === 'CAN_SUA' ? 'Nộp bổ sung bài SGK' : 'Nộp bài SGK'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3. VIDEO BÀI KHÓA SECTION ==================== */}
      {videoTask && (
        <div className="p-space-lg rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-space-md">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-space-md pb-space-md border-b border-surface-container-high">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">videocam</span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-title-lg text-title-lg font-bold text-on-surface">
                    {videoTask.title}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-label-sm font-bold bg-purple-500/10 text-purple-700 border border-purple-200">
                    Video ba đoạn bài khóa
                  </span>
                  {videoTask.isMandatory && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/10 text-rose-700 border border-rose-200">
                      Bắt buộc
                    </span>
                  )}
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant max-w-2xl">
                  {videoTask.description}
                </p>
                <div className="flex items-center gap-4 text-label-sm font-label-sm text-on-surface-variant mt-1">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">event</span>
                    Hạn nộp: <strong className="text-on-surface">{videoTask.dueDate}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">slow_motion_video</span>
                    Tiến độ: <strong className="text-purple-700">{submittedSegmentsCount}/3 đoạn đã tải lên</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Video Overall Status - KHÔNG HIỂN THỊ ĐIỂM SỐ */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              {currentRecord.video.overallStatus === 'HOAN_THANH' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-300">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  Hoàn thành (Đạt chuẩn)
                </span>
              ) : currentRecord.video.overallStatus === 'CAN_SUA' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-orange-500/15 text-orange-700 border border-orange-300 animate-pulse">
                  <span className="material-symbols-outlined text-[16px]">replay</span>
                  Cần quay lại / Sửa
                </span>
              ) : currentRecord.video.submitted ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-blue-500/15 text-blue-700 border border-blue-300">
                  <span className="material-symbols-outlined text-[16px]">schedule</span>
                  Đã nộp – Chờ duyệt
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-surface-container text-on-surface-variant border border-surface-container-high">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Chưa nộp video
                </span>
              )}
              {currentRecord.video.submittedAt && (
                <span className="text-[11px] text-on-surface-variant">
                  Nộp: {currentRecord.video.submittedAt}
                </span>
              )}
            </div>
          </div>

          {/* Teacher Comment Callout if evaluated */}
          {currentRecord.video.comment && (
            <div
              className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                currentRecord.video.overallStatus === 'CAN_SUA'
                  ? 'bg-orange-500/10 border-orange-300 text-orange-950'
                  : 'bg-emerald-500/10 border-emerald-300 text-emerald-950'
              }`}
            >
              <span className="material-symbols-outlined text-[22px] shrink-0">
                {currentRecord.video.overallStatus === 'CAN_SUA' ? 'warning' : 'record_voice_over'}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-label-md text-label-md font-bold">
                  Nhận xét của Cô Quỳnh Anh (Video bài khóa):
                </span>
                <p className="font-body-sm text-body-sm leading-relaxed">
                  {currentRecord.video.comment}
                </p>
              </div>
            </div>
          )}

          {/* 3 Segments List */}
          <div className="flex flex-col gap-3">
            <h3 className="font-label-lg text-label-lg font-bold text-on-surface">
              Chi tiết ba đoạn bài khóa (Đã nộp: {submittedSegmentsCount}/3 đoạn):
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[1, 2, 3].map((segId) => {
                const segConfig = videoTask.videoSegments?.find((s) => s.id === segId) || {
                  id: segId,
                  title: `Đoạn ${segId}: Đọc bài khóa chuẩn âm`,
                  criteria: 'Phát âm chuẩn thanh điệu và ngắt nghỉ tự nhiên',
                };
                const segData = videoDialoguesState.find((d) => d.id === segId) || {
                  id: segId,
                  title: segConfig.title,
                  submitted: false,
                  status: 'CHUA_NOP' as const,
                };

                return (
                  <div
                    key={segId}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                      segData.status === 'DAT'
                        ? 'bg-emerald-50/60 border-emerald-300'
                        : segData.status === 'CAN_SUA'
                        ? 'bg-orange-50/70 border-orange-300'
                        : segData.submitted
                        ? 'bg-blue-50/50 border-blue-200'
                        : 'bg-surface-container-lowest border-surface-container-high'
                    }`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-label-md text-label-md font-bold text-on-surface">
                          Đoạn {segId}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            segData.status === 'DAT'
                              ? 'bg-emerald-100 text-emerald-800'
                              : segData.status === 'CAN_SUA'
                              ? 'bg-orange-100 text-orange-800 animate-pulse'
                              : segData.submitted
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {segData.status === 'DAT'
                            ? 'Đạt chuẩn'
                            : segData.status === 'CAN_SUA'
                            ? 'Cần quay lại'
                            : segData.submitted
                            ? 'Đã tải lên'
                            : 'Chưa tải'}
                        </span>
                      </div>

                      <p className="font-label-sm text-label-sm font-semibold text-on-surface">
                        {segConfig.title}
                      </p>
                      {segConfig.criteria && (
                        <p className="text-[11px] text-on-surface-variant">
                          Tiêu chí: {segConfig.criteria}
                        </p>
                      )}

                      {/* Teacher Note on this segment */}
                      {segData.teacherNote && (
                        <div className="p-2 rounded bg-surface-container border border-surface-container-high text-[11px] text-on-surface mt-1">
                          <strong className="text-orange-700">Cô lưu ý: </strong>
                          {segData.teacherNote}
                        </div>
                      )}

                      {/* Video file info if submitted */}
                      {segData.submitted && (
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-surface-container-lowest border border-surface-container-high text-[12px] text-on-surface mt-1">
                          <span className="material-symbols-outlined text-purple-600 text-[18px]">
                            play_circle
                          </span>
                          <span className="truncate max-w-[130px] font-mono">
                            {segData.videoName || `doan_${segId}.mp4`}
                          </span>
                          <span className="text-on-surface-variant text-[11px] ml-auto">
                            {segData.duration || '01:15'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Upload button for this segment */}
                    <div className="pt-2 border-t border-surface-container-high/60">
                      <button
                        type="button"
                        onClick={() => handleUploadDialogueMock(segId)}
                        className={`w-full py-1.5 px-3 rounded-lg text-label-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                          segData.status === 'CAN_SUA'
                            ? 'bg-orange-600 text-white hover:bg-orange-700'
                            : segData.submitted
                            ? 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                            : 'bg-purple-600 text-white hover:bg-purple-700'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {segData.submitted ? 'replay' : 'video_call'}
                        </span>
                        <span>
                          {segData.status === 'CAN_SUA'
                            ? 'Quay lại video này'
                            : segData.submitted
                            ? 'Tải video thay thế'
                            : 'Tải video Đoạn ' + segId}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Video Submit Action */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-label-sm font-label-sm text-on-surface-variant">
                Đã sẵn sàng {submittedSegmentsCount}/3 đoạn video bài khóa.
              </span>
              <button
                type="button"
                onClick={handleSubmitVideo}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 text-white font-label-md text-label-md font-bold shadow-md hover:bg-purple-700 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                <span>Nộp video bài khóa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 4. BÀI BỔ SUNG NẾU CÓ (CONDITIONAL) ==================== */}
      {/* CHỈ XUẤT HIỆN KHI GIÁO VIÊN CÓ GIAO BÀI BỔ SUNG TRONG BÀI ĐÓ */}
      {boSungTask && (
        <div className="p-space-lg rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-space-md">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-space-md pb-space-md border-b border-surface-container-high">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">extension</span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-title-lg text-title-lg font-bold text-on-surface">
                    {boSungTask.title}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-label-sm font-bold bg-amber-500/10 text-amber-700 border border-amber-200">
                    Bài rèn luyện thêm
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-surface-container text-on-surface-variant">
                    Không tính vào điểm SBT 300đ
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant max-w-2xl">
                  {boSungTask.description}
                </p>
                {boSungTask.customRequirements && (
                  <p className="text-[12px] text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200 max-w-2xl">
                    <strong>Yêu cầu riêng: </strong>
                    {boSungTask.customRequirements}
                  </p>
                )}
                <div className="flex items-center gap-4 text-label-sm font-label-sm text-on-surface-variant mt-1">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">event</span>
                    Hạn nộp: <strong className="text-on-surface">{boSungTask.dueDate}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              {currentRecord.boSung?.status === 'HOAN_THANH' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-300">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  Hoàn thành
                </span>
              ) : currentRecord.boSung?.status === 'CAN_SUA' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-orange-500/15 text-orange-700 border border-orange-300">
                  <span className="material-symbols-outlined text-[16px]">build</span>
                  Cần bổ sung
                </span>
              ) : currentRecord.boSung?.submitted ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-blue-500/15 text-blue-700 border border-blue-300">
                  <span className="material-symbols-outlined text-[16px]">schedule</span>
                  Đã nộp – Chờ duyệt
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-bold bg-surface-container text-on-surface-variant border border-surface-container-high">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Chưa nộp
                </span>
              )}
            </div>
          </div>

          {/* Teacher Comment on Bo Sung if evaluated */}
          {currentRecord.boSung?.comment && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-300 text-amber-950 flex items-start gap-3">
              <span className="material-symbols-outlined text-amber-600 text-[22px] shrink-0">
                rate_review
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-label-md text-label-md font-bold">
                  Nhận xét của Cô Quỳnh Anh (Bài bổ sung):
                </span>
                <p className="font-body-sm text-body-sm leading-relaxed">
                  {currentRecord.boSung.comment}
                </p>
              </div>
            </div>
          )}

          {/* Submission Area */}
          <div className="flex flex-col gap-3">
            <label className="font-label-md text-label-md font-semibold text-on-surface">
              Nội dung bài làm bổ sung (Dịch câu / Bài viết / Đính kèm):
            </label>
            <textarea
              rows={4}
              value={boSungText}
              onChange={(e) => setBoSungText(e.target.value)}
              placeholder="Nhập 10 câu dịch tiếng Trung hoặc câu trả lời bổ sung tại đây..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-surface-container-high text-body-md text-on-surface focus:outline-none focus:border-primary font-mono"
            />

            <div className="flex items-center justify-between flex-wrap gap-2 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const sample = `dich_10cau_sosanh_${studentId.toLowerCase()}.docx`;
                    setBoSungFileName(sample);
                    showToast(`Đã đính kèm tệp: ${sample}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">attach_file</span>
                  <span>{boSungFileName ? `Đã đính kèm: ${boSungFileName}` : 'Đính kèm tệp bài làm (.docx, .pdf)'}</span>
                </button>
                {boSungFileName && (
                  <button
                    type="button"
                    onClick={() => setBoSungFileName(null)}
                    className="text-rose-600 hover:text-rose-800 text-label-sm"
                  >
                    Gỡ file
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleSubmitBoSung}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 text-white font-label-md text-label-md font-bold shadow-md hover:bg-amber-700 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                <span>Nộp bài bổ sung</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
