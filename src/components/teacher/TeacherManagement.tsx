import React, { useState } from 'react';
import {
  HomeworkAssignment,
  StudentSupportPlan,
  StudentInquiry,
  UserAccount,
  SbtGradeResult,
  LessonGradingItem,
} from '../../types';
import { computeSbtScore } from '../../utils/assignmentHelpers';
import { TeacherGradingFlow } from './TeacherGradingFlow';

interface TeacherManagementProps {
  currentTab: string;
  assignments: HomeworkAssignment[];
  onGradeAssignment: (
    assignmentId: string,
    scoreOrUpdated: number | Partial<HomeworkAssignment>,
    comment?: string
  ) => void;
  supportPlan: StudentSupportPlan;
  onUpdateSupportPlan: (updatedPlan: StudentSupportPlan) => void;
  inquiries: StudentInquiry[];
  onReplyInquiry: (inquiryId: string, reply: string) => void;
  students: UserAccount[];
  lessonsData?: LessonGradingItem[];
  onUpdateLessonsData?: React.Dispatch<React.SetStateAction<LessonGradingItem[]>>;
}

export const TeacherManagement: React.FC<TeacherManagementProps> = ({
  currentTab,
  assignments,
  onGradeAssignment,
  supportPlan,
  onUpdateSupportPlan,
  inquiries,
  onReplyInquiry,
  students,
  lessonsData,
  onUpdateLessonsData,
}) => {
  // Normalize currentTab
  const normalizedTab = currentTab.replace(/-/g, '_');

  // Grading state
  const [selectedGradingId, setSelectedGradingId] = useState<string>(
    assignments.find((a) => a.status === 'PENDING_REVIEW')?.id ||
      assignments[0]?.id ||
      'bt09-sbt'
  );
  const [gradingComment, setGradingComment] = useState<string>('');
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);

  // SBT essay scores & comments state
  const [essayScores, setEssayScores] = useState<Record<number, number>>({
    28: 8,
    29: 8,
    30: 8,
  });
  const [essayComments, setEssayComments] = useState<Record<number, string>>({
    28: 'Câu biến đổi ngữ pháp chuẩn.',
    29: 'Vận dụng từ vựng đúng ngữ cảnh.',
    30: 'Dịch đúng cấu trúc câu.',
  });

  // Non-SBT status & revision note state
  const [otherStatus, setOtherStatus] = useState<'COMPLETED' | 'NEEDS_REVISION'>('COMPLETED');
  const [dialogueRevisionText, setDialogueRevisionText] = useState<string>(
    'Cần sửa đoạn 2: chú ý thanh điệu câu 3'
  );

  // Inquiries reply state
  const [selectedInquiryId, setSelectedInquiryId] = useState<string>(
    inquiries.find((i) => i.status === 'WAITING_TEACHER')?.id || inquiries[0]?.id || ''
  );
  const [inquiryReplyText, setInquiryReplyText] = useState<string>('');

  // Attendance state
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, Record<number, boolean>>>({
    HV0001: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true },
    HV0002: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: false, 7: true, 8: true, 9: true, 10: true },
    HV0003: { 1: true, 2: true, 3: false, 4: true, 5: false, 6: true, 7: false, 8: true, 9: true, 10: true },
    HV0004: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true },
    HV0005: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true },
    HV0006: { 1: true, 2: true, 3: true, 4: false, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true },
  });

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleGradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item = assignments.find((a) => a.id === selectedGradingId);
    if (!item) return;

    if (item.type === 'SBT') {
      const questions = item.sbtQuestions || [];
      const answers = item.sbtStudentAnswers || {};

      // Check MCQ answer keys
      const mcqQuestions = questions.filter((q) => q.type === 'MCQ');
      const hasAllMcqKeys = mcqQuestions.every((q) => q.correctAnswer);
      if (!hasAllMcqKeys) {
        alert('Cần có đủ đáp án đúng cho 27 câu trắc nghiệm trước khi chấm bài.');
        return;
      }

      // Check essay scores (0 to 10 each)
      const s28 = Number(essayScores[28] ?? 0);
      const s29 = Number(essayScores[29] ?? 0);
      const s30 = Number(essayScores[30] ?? 0);
      if (
        isNaN(s28) || s28 < 0 || s28 > 10 ||
        isNaN(s29) || s29 < 0 || s29 > 10 ||
        isNaN(s30) || s30 < 0 || s30 > 10
      ) {
        alert('Vui lòng nhập điểm hợp lệ từ 0 đến 10 cho cả 3 câu tự luận 28, 29 và 30.');
        return;
      }

      const scoreResult = computeSbtScore(answers, questions, essayScores);
      const gradeResult: SbtGradeResult = {
        mcqScore: scoreResult.mcqScore,
        mcqCorrectCount: scoreResult.mcqCorrectCount,
        essayScores: { 28: s28, 29: s29, 30: s30 },
        essayComments,
        totalScore: scoreResult.totalScore,
        teacherComment: gradingComment || 'Bài làm SBT hoàn thành tốt, đạt chuẩn HSK3.',
        gradedDate: 'Hôm nay',
        teacherName: 'Cô Quỳnh Anh',
        isFullyGraded: true,
      };

      onGradeAssignment(selectedGradingId, {
        status: 'GRADED',
        isLegacyUnmigrated: false,
        sbtGradeResult: gradeResult,
      });

      showToast(`Đã chấm xong bài SBT ${item.code}: ${scoreResult.totalScore}/300 điểm!`);
      setGradingComment('');
      return;
    }

    if (item.type === 'HOI_THOAI') {
      onGradeAssignment(selectedGradingId, {
        status: otherStatus,
        dialogueRevisionNote: otherStatus === 'NEEDS_REVISION' ? dialogueRevisionText : undefined,
        feedback: {
          teacherName: 'Cô Quỳnh Anh',
          gradedDate: 'Hôm nay',
          comment:
            gradingComment ||
            (otherStatus === 'COMPLETED'
              ? 'Đã duyệt đạt chuẩn 3 đoạn hội thoại, phát âm tự nhiên.'
              : 'Cần ghi âm lại đoạn yêu cầu.'),
          revisionRequested: otherStatus === 'NEEDS_REVISION',
          revisionDetails: otherStatus === 'NEEDS_REVISION' ? dialogueRevisionText : undefined,
        },
      });
      showToast(
        `Đã lưu nhận xét cho ${item.code}: ${
          otherStatus === 'COMPLETED' ? 'Hoàn thành' : 'Cần bổ sung'
        }!`
      );
      setGradingComment('');
      return;
    }

    // SGK or BO_SUNG
    onGradeAssignment(selectedGradingId, {
      status: otherStatus,
      feedback: {
        teacherName: 'Cô Quỳnh Anh',
        gradedDate: 'Hôm nay',
        comment: gradingComment || 'Đã kiểm tra bài tập, hoàn thành tốt.',
      },
    });
    showToast(
      `Đã lưu nhận xét cho ${item.code}: ${
        otherStatus === 'COMPLETED' ? 'Hoàn thành' : 'Cần bổ sung'
      }!`
    );
    setGradingComment('');
  };


  const handleSendInquiryReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryReplyText.trim()) return;
    onReplyInquiry(selectedInquiryId, inquiryReplyText);
    showToast('Đã gửi phản hồi giải đáp cho học viên!');
    setInquiryReplyText('');
  };

  const toggleAttendance = (studentId: string, sessionNum: number) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [sessionNum]: !prev[studentId]?.[sessionNum],
      },
    }));
  };

  const selectedGradingItem = assignments.find((a) => a.id === selectedGradingId);
  const selectedInquiryItem = inquiries.find((i) => i.id === selectedInquiryId);

  return (
    <div className="flex flex-col w-full gap-space-lg">
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-lg border border-primary-container flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">check_circle</span>
          <span className="font-label-md text-label-md">{toastMsg}</span>
        </div>
      )}

      {/* --- TAB: CHẤM BÀI VÀ TRẢ KẾT QUẢ / BÀI TẬP (NEW 3-STEP WORKFLOW) --- */}
      {(normalizedTab === 'giao_vien_cham_bai' || normalizedTab === 'giao_vien_bai_tap') && (
        <TeacherGradingFlow
          lessonsData={lessonsData}
          onUpdateLessonsData={onUpdateLessonsData}
          onSyncWithAssignments={(studentId, lessonNumber, sbtScore, teacherComment) => {
            if (studentId === 'HV0001') {
              const target =
                assignments.find((a) => a.lessonNumber === lessonNumber && a.type === 'SBT') ||
                assignments.find((a) => a.id.includes(`b0${lessonNumber}`) || a.id.includes(`b${lessonNumber}`));
              if (target) {
                onGradeAssignment(target.id, {
                  status: 'GRADED',
                  sbtGradeResult: {
                    mcqScore: target.sbtGradeResult?.mcqScore || 250,
                    mcqCorrectCount: target.sbtGradeResult?.mcqCorrectCount || 25,
                    essayScores: { 28: 9, 29: 8, 30: 9 },
                    totalScore: sbtScore,
                    teacherComment: teacherComment || 'Bài làm SBT hoàn thành tốt, đạt chuẩn HSK3.',
                    gradedDate: 'Hôm nay',
                    teacherName: 'Cô Quỳnh Anh',
                    isFullyGraded: true,
                  },
                });
              }
            }
          }}
        />
      )}

      {/* --- TAB: ĐIỂM DANH LỚP HỌC --- */}
      {normalizedTab === 'giao_vien_diem_danh' && (
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm mb-space-md">
            <div>
              <span className="px-2 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md">
                SỔ ĐIỂM DANH ĐIỆN TỬ
              </span>
              <h2 className="font-headline-lg text-headline-lg text-primary mt-1">
                Điểm danh Chuyên cần Lớp HSK3 Cấp tốc K01
              </h2>
              <p className="font-body-md text-body-md text-secondary">
                Đánh dấu có mặt hoặc vắng cho từng buổi học (Tổng 10 buổi). Bấm vào ô để đổi trạng thái.
              </p>
            </div>
            <button
              onClick={() => showToast('Đã lưu toàn bộ sổ điểm danh!')}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold hover:opacity-95 flex items-center gap-1 self-start"
            >
              <span className="material-symbols-outlined text-[16px]">save</span>
              Lưu sổ điểm danh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-secondary border-b border-surface-container">
                  <th className="py-2.5 px-3 text-left">Học viên</th>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((session) => (
                    <th key={session} className="py-2.5 px-2">
                      B{session}
                    </th>
                  ))}
                  <th className="py-2.5 px-3">Tỷ lệ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {students
                  .filter((s) => s.role === 'STUDENT')
                  .map((student) => {
                    const studentAttendance = attendanceRecords[student.id] || {};
                    const attendedCount = Object.values(studentAttendance).filter(Boolean).length;
                    const percent = Math.round((attendedCount / 10) * 100);

                    return (
                      <tr key={student.id} className="hover:bg-surface-container-low/40">
                        <td className="py-2.5 px-3 text-left font-bold text-primary flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-[10px]">
                            {student.avatarText || student.name.charAt(0)}
                          </span>
                          <div>
                            <div>{student.name}</div>
                            <div className="text-[10px] text-secondary font-normal">{student.id}</div>
                          </div>
                        </td>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((session) => {
                          const isPresent = studentAttendance[session] !== false;
                          return (
                            <td key={session} className="py-2.5 px-2">
                              <button
                                type="button"
                                onClick={() => toggleAttendance(student.id, session)}
                                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                                  isPresent
                                    ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant hover:opacity-80'
                                    : 'bg-error-container text-on-error-container hover:opacity-80'
                                }`}
                                title={isPresent ? 'Có mặt' : 'Vắng'}
                              >
                                {isPresent ? '✓' : '✗'}
                              </button>
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-3 font-bold">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] ${
                              percent >= 80
                                ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                                : 'bg-error-container text-on-error-container'
                            }`}
                          >
                            {percent}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB: PHẢN HỒI KHÓ KHĂN HỌC VIÊN --- */}
      {normalizedTab === 'giao_vien_phan_hoi' && (
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm mb-space-md">
            <div>
              <span className="px-2 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md">
                KÊNH GIẢI ĐÁP HỌC VỤ 1-1
              </span>
              <h2 className="font-headline-lg text-headline-lg text-primary mt-1">
                Giải đáp câu hỏi & Tháo gỡ khó khăn
              </h2>
              <p className="font-body-md text-body-md text-secondary">
                Học viên gửi thắc mắc ngữ pháp, phân biệt trợ từ kết cấu và phát âm thanh điệu.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
            {/* List of inquiries */}
            <div className="lg:col-span-5 flex flex-col gap-2">
              <span className="font-label-md text-label-md text-primary font-bold">Hộp thư thắc mắc:</span>
              {inquiries.map((inq) => {
                const isSelected = inq.id === selectedInquiryId;
                return (
                  <div
                    key={inq.id}
                    onClick={() => setSelectedInquiryId(inq.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-surface-container-low border-primary shadow-xs'
                        : 'bg-surface-container-lowest border-surface-container hover:bg-surface-container-low/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-label-md text-label-md text-primary font-bold">{inq.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          inq.status === 'WAITING_TEACHER'
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                        }`}
                      >
                        {inq.status === 'WAITING_TEACHER' ? 'Chưa trả lời' : 'Đã giải đáp'}
                      </span>
                    </div>
                    <div className="text-xs text-secondary mt-1">
                      Chủ đề: <strong className="text-primary">{inq.topicContext}</strong> • {inq.studentAskedAt}
                    </div>
                    <p className="text-xs text-on-surface-variant line-clamp-2 mt-1">{inq.studentQuestion}</p>
                  </div>
                );
              })}
            </div>

            {/* Inquiry reply form */}
            {selectedInquiryItem && (
              <div className="lg:col-span-7 bg-surface-container-low/50 p-space-md rounded-xl border border-surface-container flex flex-col gap-space-md">
                <div>
                  <span className="text-xs text-secondary">
                    Thắc mắc về: <strong>{selectedInquiryItem.topicContext}</strong>
                  </span>
                  <h3 className="font-headline-sm text-headline-sm text-primary mt-1">
                    {selectedInquiryItem.title}
                  </h3>
                  <div className="mt-2 p-3 bg-surface-container-lowest rounded-lg border border-surface-container text-xs text-on-surface leading-relaxed">
                    {selectedInquiryItem.studentQuestion}
                  </div>
                </div>

                {selectedInquiryItem.teacherResponse && (
                  <div className="p-3 bg-tertiary-fixed/30 rounded-lg border border-tertiary-fixed">
                    <span className="text-xs font-bold text-on-tertiary-fixed-variant">
                      Cô Quỳnh Anh đã phản hồi ({selectedInquiryItem.teacherResponse.respondedAt}):
                    </span>
                    <p className="text-xs text-on-surface mt-1">{selectedInquiryItem.teacherResponse.content}</p>
                  </div>
                )}

                <form onSubmit={handleSendInquiryReply} className="flex flex-col gap-3">
                  <label className="text-xs font-bold text-primary">
                    Soạn câu trả lời sư phạm của Cô Quỳnh Anh:
                  </label>
                  <textarea
                    rows={4}
                    value={inquiryReplyText}
                    onChange={(e) => setInquiryReplyText(e.target.value)}
                    placeholder="Viết hướng dẫn phân biệt, ví dụ pinyin chữ Hán minh họa cho học viên..."
                    className="w-full p-3 rounded-lg border border-surface-container bg-surface-container-lowest text-xs focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-primary text-on-primary text-xs font-bold rounded-lg hover:opacity-95 flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">send</span>
                      Gửi phản hồi cho học viên
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- TAB: KẾ HOẠCH BỔ TRỢ & THEO DÕI TIẾN ĐỘ --- */}
      {(normalizedTab === 'giao_vien_ke_hoach_bo_tro' || normalizedTab === 'giao_vien_theo_doi_canh_bao') && (
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm mb-space-md">
            <div>
              <span className="px-2 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md">
                KẾ HOẠCH BỔ TRỢ & CẢNH BÁO TIẾN ĐỘ HSK3
              </span>
              <h2 className="font-headline-lg text-headline-lg text-primary mt-1">
                Duyệt Kế Hoạch 1-1 & Can Thiệp Sớm
              </h2>
              <p className="font-body-md text-body-md text-secondary">
                Xem xét kết quả nộp bài bù của học viên và phê duyệt hoàn thành lộ trình bổ trợ.
              </p>
            </div>
            <button
              onClick={() => {
                onUpdateSupportPlan({
                  ...supportPlan,
                  status: 'APPROVED',
                  progressPercent: 100,
                  submittedTasksCount: supportPlan.totalTasksCount,
                });
                showToast('Đã phê duyệt hoàn thành kế hoạch bổ trợ cho học viên!');
              }}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold hover:opacity-95 flex items-center gap-1.5 self-start"
            >
              <span className="material-symbols-outlined text-[16px]">verified</span>
              Phê duyệt hoàn thành Plan
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-space-lg">
            {students.filter((s) => s.role === 'STUDENT').length === 0 ||
            supportPlan.id === 'HT-HV0001-K01' ? (
              <>
                <div className="p-space-lg rounded-xl bg-surface-container-low border border-dashed border-outline-variant text-center flex flex-col items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-[32px] text-secondary">
                    psychology_alt
                  </span>
                  <p className="font-headline-sm text-headline-sm text-primary font-semibold">
                    Chưa có kế hoạch bổ trợ 1-1 nào
                  </p>
                  <p className="text-xs text-secondary">
                    Khi có học viên cần kèm cặp phát âm hoặc ngữ pháp, kế hoạch bổ trợ sẽ hiển thị tại đây.
                  </p>
                </div>
                <div className="p-space-lg rounded-xl bg-surface-container-low border border-dashed border-outline-variant text-center flex flex-col items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-[32px] text-emerald-600">
                    verified_user
                  </span>
                  <p className="font-headline-sm text-headline-sm text-primary font-semibold">
                    Không có cảnh báo học vụ nào
                  </p>
                  <p className="text-xs text-secondary">
                    Tất cả học viên đều đang ở trạng thái an toàn.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="p-space-md rounded-xl bg-surface-container-low border border-surface-container">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-xs px-2 py-0.5 rounded bg-primary text-on-primary">
                      Mã kế hoạch: {supportPlan.code}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-tertiary-fixed text-on-tertiary-fixed-variant">
                      {supportPlan.status}
                    </span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-primary">{supportPlan.title}</h3>
                  <p className="text-xs text-secondary mt-1">
                    Học viên: <strong>{students[0]?.name}</strong> • {students[0]?.id}
                  </p>
                  <p className="text-xs text-on-surface mt-2 bg-surface-container-lowest p-2.5 rounded-lg border border-surface-container">
                    Lý do lập kế hoạch: {supportPlan.description}
                  </p>
                </div>

                <div className="p-space-lg rounded-xl bg-surface-container-low border border-dashed border-outline-variant text-center flex flex-col items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-[32px] text-emerald-600">
                    verified_user
                  </span>
                  <p className="font-headline-sm text-headline-sm text-primary font-semibold">
                    Không có cảnh báo học vụ nào
                  </p>
                  <p className="text-xs text-secondary">
                    Chưa ghi nhận học viên nào vắng buổi hoặc điểm phát âm dưới chuẩn.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* --- TAB: LỚP PHỤ TRÁCH & BUỔI HỌC VÀ TÀI LIỆU --- */}
      {(normalizedTab === 'giao_vien_lop_hoc' || normalizedTab === 'giao_vien_buoi_hoc_tai_lieu') && (
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container">
          <div className="flex items-center justify-between mb-space-md">
            <div>
              <span className="px-2 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md">
                GIÁO TRÌNH & TIẾN TRÌNH GIẢNG DẠY
              </span>
              <h2 className="font-headline-lg text-headline-lg text-primary mt-1">
                Khung bài giảng HSK3 Chuẩn - Cô Quỳnh Anh
              </h2>
            </div>
            <button
              onClick={() => showToast('Đã tạo buổi học mới!')}
              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Tạo buổi học
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md">
            {[
              {
                id: 10,
                title: 'Buổi 10: Ôn tập ngữ pháp câu chữ 把 và chữ 被',
                date: '24/10/2024',
                status: 'Sắp diễn ra',
                materials: 'Slide_B10.pdf, Audio_LuyenNghe_B10.mp3',
              },
              {
                id: 9,
                title: 'Buổi 09: Trợ từ kết cấu 的, 得, 地 trong giao tiếp',
                date: '22/10/2024',
                status: 'Đã hoàn thành',
                materials: 'Slide_B09.pdf, BaiTap_B09.docx',
              },
              {
                id: 8,
                title: 'Buổi 08: Luyện thanh điệu & Biến điệu Thanh 3',
                date: '19/10/2024',
                status: 'Đã hoàn thành',
                materials: 'Slide_B08.pdf, BangAm_HSK3.pdf',
              },
            ].map((b) => (
              <div key={b.id} className="p-4 rounded-xl bg-surface-container-low border border-surface-container">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs px-2 py-0.5 rounded bg-surface-container text-primary">
                    Buổi {b.id}
                  </span>
                  <span className="text-[11px] text-secondary">{b.date}</span>
                </div>
                <h4 className="font-label-md text-label-md text-primary font-bold mt-2">{b.title}</h4>
                <div className="text-xs text-secondary mt-2">
                  <span className="font-semibold text-primary">Tài liệu:</span> {b.materials}
                </div>
                <div className="mt-3 flex items-center justify-between pt-2 border-t border-surface-container">
                  <span className="text-xs font-semibold text-on-tertiary-container">{b.status}</span>
                  <button
                    onClick={() => showToast(`Mở tài liệu Buổi ${b.id}`)}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Xem chi tiết →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
