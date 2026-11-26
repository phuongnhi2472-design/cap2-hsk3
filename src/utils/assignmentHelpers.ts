import { HomeworkAssignment, SbtQuestion, SbtGradeResult } from '../types';

/**
 * Generate 30 SBT questions template (27 MCQ + 3 Essay) for standard HSK3 lesson
 */
export function generateDefaultSbtQuestions(lessonTitle: string): SbtQuestion[] {
  const mcqQuestions: SbtQuestion[] = [
    { number: 1, type: 'MCQ', stem: 'Chọn từ thích hợp điền vào chỗ trống: 请把护照和机票____我看一看。', hanziStem: '请把护照和机票____我看一看。', options: [{ key: 'A', text: '给' }, { key: 'B', text: '在' }, { key: 'C', text: '从' }, { key: 'D', text: '向' }], correctAnswer: 'A' },
    { number: 2, type: 'MCQ', stem: 'Chọn trật tự từ đúng của câu chữ 把:', hanziStem: '你 / 把 / 房间 / 打扫 / 一下', options: [{ key: 'A', text: '你打扫一下把房间。' }, { key: 'B', text: '你把房间打扫一下。' }, { key: 'C', text: '房间把你打扫一下。' }, { key: 'D', text: '把房间你打扫一下。' }], correctAnswer: 'B' },
    { number: 3, type: 'MCQ', stem: 'Từ nào KHÔNG THỂ dùng làm vị ngữ trực tiếp sau chữ 把 nếu không có thành phần bổ trợ?', hanziStem: '下列动词哪个不能单独用于“把”字句？', options: [{ key: 'A', text: '看' }, { key: 'B', text: '放' }, { key: 'C', text: '搬' }, { key: 'D', text: '拿' }], correctAnswer: 'A' },
    { number: 4, type: 'MCQ', stem: 'Chọn đáp án đúng: 他____作业做完了。', hanziStem: '他____作业做完了。', options: [{ key: 'A', text: '把' }, { key: 'B', text: '被' }, { key: 'C', text: '比' }, { key: 'D', text: '跟' }], correctAnswer: 'A' },
    { number: 5, type: 'MCQ', stem: 'Điền giới từ: 老师把书放在桌子____。', hanziStem: '老师把书放在桌子____。', options: [{ key: 'A', text: '里' }, { key: 'B', text: '上' }, { key: 'C', text: '下' }, { key: 'D', text: '外' }], correctAnswer: 'B' },
    { number: 6, type: 'MCQ', stem: 'Chọn câu có trật tự phó từ phủ định đúng:', hanziStem: '否定词“没”在“把”字句中的正确位置：', options: [{ key: 'A', text: '我把药没吃。' }, { key: 'B', text: '我没把药吃。' }, { key: 'C', text: '我把没药吃。' }, { key: 'D', text: '我吃没把药。' }], correctAnswer: 'B' },
    { number: 7, type: 'MCQ', stem: 'Chọn động từ năng nguyện thích hợp: 我想____那本书借来看几天。', hanziStem: '我想____那本书借来看几天。', options: [{ key: 'A', text: '把' }, { key: 'B', text: '给' }, { key: 'C', text: '被' }, { key: 'D', text: '让' }], correctAnswer: 'A' },
    { number: 8, type: 'MCQ', stem: 'Trọng âm và ngữ điệu trong câu chữ 把 thường rơi vào đâu?', hanziStem: '“把”字句的重音一般落在：', options: [{ key: 'A', text: 'Chữ 把' }, { key: 'B', text: 'Tân ngữ của 把 và động từ chính' }, { key: 'C', text: 'Chủ ngữ' }, { key: 'D', text: 'Trợ từ' }], correctAnswer: 'B' },
    { number: 9, type: 'MCQ', stem: 'Chọn câu biến đổi đúng từ: 我喝完了咖啡。 -> Câu chữ 把:', hanziStem: '将“我喝完了咖啡”改写为“把”字句：', options: [{ key: 'A', text: '我把咖啡喝完了。' }, { key: 'B', text: '咖啡把我喝完了。' }, { key: 'C', text: '我喝完把咖啡了。' }, { key: 'D', text: '把咖啡我喝完了。' }], correctAnswer: 'A' },
    { number: 10, type: 'MCQ', stem: 'Từ nào có Pinyin là \"bān jiā\"?', hanziStem: '“搬家”的正确拼音是：', options: [{ key: 'A', text: 'bān jiā' }, { key: 'B', text: 'pān jiā' }, { key: 'C', text: 'màn jiā' }, { key: 'D', text: 'bǎn jiā' }], correctAnswer: 'A' },
    { number: 11, type: 'MCQ', stem: 'Nghĩa tiếng Việt của \"伞 (sǎn)\" là gì?', hanziStem: '“伞”的意思是：', options: [{ key: 'A', text: 'Cái mũ' }, { key: 'B', text: 'Chiếc ô / dù' }, { key: 'C', text: 'Cái quạt' }, { key: 'D', text: 'Áo mưa' }], correctAnswer: 'B' },
    { number: 12, type: 'MCQ', stem: 'Điền từ nối: 外面下雨了，你把伞____吧。', hanziStem: '外面下雨了，你把伞____吧。', options: [{ key: 'A', text: '带上' }, { key: 'B', text: '放开' }, { key: 'C', text: '走开' }, { key: 'D', text: '看好' }], correctAnswer: 'A' },
    { number: 13, type: 'MCQ', stem: 'Chọn chữ Hán có bộ \"Thủ\" (扌):', hanziStem: '下列哪个汉字包含提手旁（扌）？', options: [{ key: 'A', text: '搬' }, { key: 'B', text: '放' }, { key: 'C', text: '盘' }, { key: 'D', text: '角' }], correctAnswer: 'A' },
    { number: 14, type: 'MCQ', stem: 'Điền phương vị từ: 请把行李放____车后备箱里。', hanziStem: '请把行李放____车后备箱里。', options: [{ key: 'A', text: '到' }, { key: 'B', text: '去' }, { key: 'C', text: '在' }, { key: 'D', text: '来' }], correctAnswer: 'A' },
    { number: 15, type: 'MCQ', stem: 'Chọn cặp từ trái nghĩa đúng:', hanziStem: '下列哪组是反义词？', options: [{ key: 'A', text: '借 - 还' }, { key: 'B', text: '买 - 拿' }, { key: 'C', text: '开 - 行' }, { key: 'D', text: '走 - 跑' }], correctAnswer: 'A' },
    { number: 16, type: 'MCQ', stem: 'Điền vào chỗ trống: 别忘了把门____。', hanziStem: '别忘了把门____。', options: [{ key: 'A', text: '关好' }, { key: 'B', text: '关开' }, { key: 'C', text: '好看' }, { key: 'D', text: '开走' }], correctAnswer: 'A' },
    { number: 17, type: 'MCQ', stem: 'Chọn câu sai về mặt ngữ pháp:', hanziStem: '下列哪个句子语法有误？', options: [{ key: 'A', text: '我把那本书看了。' }, { key: 'B', text: '我看了那本书。' }, { key: 'C', text: '我没看那本书。' }, { key: 'D', text: '我没有把那本书看了。' }], correctAnswer: 'D' },
    { number: 18, type: 'MCQ', stem: 'Điền lượng từ thích hợp: 这____照片拍得真漂亮。', hanziStem: '这____照片拍得真漂亮。', options: [{ key: 'A', text: '张' }, { key: 'B', text: '本' }, { key: 'C', text: '个' }, { key: 'D', text: '条' }], correctAnswer: 'A' },
    { number: 19, type: 'MCQ', stem: 'Chọn nghĩa đúng của từ \"简单\":', hanziStem: '“简单”的含义是：', options: [{ key: 'A', text: 'Phức tạp' }, { key: 'B', text: 'Đơn giản' }, { key: 'C', text: 'Khó khăn' }, { key: 'D', text: 'Dài dòng' }], correctAnswer: 'B' },
    { number: 20, type: 'MCQ', stem: 'Điền bổ ngữ kết quả: 弟弟把牛奶喝____了。', hanziStem: '弟弟把牛奶喝____了。', options: [{ key: 'A', text: '完' }, { key: 'B', text: '来' }, { key: 'C', text: '去' }, { key: 'D', text: '在' }], correctAnswer: 'A' },
    { number: 21, type: 'MCQ', stem: 'Chọn cách dùng đúng của phó từ \"又\":', hanziStem: '“又”在下列哪种情况中使用？', options: [{ key: 'A', text: 'Hành động đã lặp lại trong quá khứ' }, { key: 'B', text: 'Hành động sắp lặp lại trong tương lai' }, { key: 'C', text: 'Dùng trong câu cầu khiến' }, { key: 'D', text: 'Thay thế cho chữ “再”' }], correctAnswer: 'A' },
    { number: 22, type: 'MCQ', stem: 'Điền từ thích hợp: 请把空调____，房间太冷了。', hanziStem: '请把空调____，房间太冷了。', options: [{ key: 'A', text: '关上' }, { key: 'B', text: '打开' }, { key: 'C', text: '拿来' }, { key: 'D', text: '搬走' }], correctAnswer: 'A' },
    { number: 23, type: 'MCQ', stem: 'Chữ Hán nào có nghĩa là \"Túi xách / Bao bì\"?', hanziStem: '表示“包”的汉字是：', options: [{ key: 'A', text: '包' }, { key: 'B', text: '饱' }, { key: 'C', text: '抱' }, { key: 'D', text: '跑' }], correctAnswer: 'A' },
    { number: 24, type: 'MCQ', stem: 'Chọn đáp án đúng điền vào hội thoại: A: 我的眼镜呢？ B: 你____放在茶几上了。', hanziStem: '你____放在茶几上了。', options: [{ key: 'A', text: '把它' }, { key: 'B', text: '它把' }, { key: 'C', text: '被它' }, { key: 'D', text: '给它' }], correctAnswer: 'A' },
    { number: 25, type: 'MCQ', stem: 'Chọn vị trí của trợ từ động thái 了:', hanziStem: '他把那盘水果吃____。', options: [{ key: 'A', text: '完了' }, { key: 'B', text: '了完' }, { key: 'C', text: '在' }, { key: 'D', text: '过' }], correctAnswer: 'A' },
    { number: 26, type: 'MCQ', stem: 'Từ nào đồng nghĩa với \"帮助\"?', hanziStem: '与“帮助”意思最相近的词是：', options: [{ key: 'A', text: '帮忙' }, { key: 'B', text: '参加' }, { key: 'C', text: '习惯' }, { key: 'D', text: '离开' }], correctAnswer: 'A' },
    { number: 27, type: 'MCQ', stem: 'Chọn đại từ nghi vấn thích hợp: 你把钥匙放在____了？', hanziStem: '你把钥匙放在____了？', options: [{ key: 'A', text: '哪儿' }, { key: 'B', text: '什么' }, { key: 'C', text: '谁' }, { key: 'D', text: '怎么' }], correctAnswer: 'A' },
  ];

  const essayQuestions: SbtQuestion[] = [
    {
      number: 28,
      type: 'ESSAY',
      stem: 'Câu 28 (Tự luận): Viết lại 2 câu sau thành câu chữ 把 hoàn chỉnh và dịch sang tiếng Việt: (1) 我洗完了衣服。 (2) 他放好了书包。',
      prompt: 'Nhập câu trả lời viết lại và dịch nghĩa của bạn:',
    },
    {
      number: 29,
      type: 'ESSAY',
      stem: 'Câu 29 (Tự luận): Đặt một đoạn văn ngắn (3–4 câu) sử dụng câu chữ 把 miêu tả hành động dọn dẹp phòng hoặc chuẩn bị đồ dùng đi học.',
      prompt: 'Nhập đoạn văn tiếng Trung kèm Pinyin hoặc dịch nghĩa:',
    },
    {
      number: 30,
      type: 'ESSAY',
      stem: 'Câu 30 (Tự luận): Dịch câu sau sang tiếng Trung có dùng cấu trúc 把: \"Xin bạn hãy đưa cuốn sách này cho thầy giáo Vương giúp tôi.\"',
      prompt: 'Nhập câu dịch tiếng Trung của bạn:',
    },
  ];

  return [...mcqQuestions, ...essayQuestions];
}

/**
 * Compute SBT Score on 300 scale
 * MCQ (1-27): 10 pts each, checked against answer key
 * Essay (28-30): teacher points (0-10 each)
 */
export function computeSbtScore(
  studentAnswers: Record<number, string>,
  questions: SbtQuestion[],
  essayScores: Record<number, number>
): {
  mcqScore: number;
  mcqCorrectCount: number;
  essayTotalScore: number;
  totalScore: number;
} {
  let mcqCorrectCount = 0;
  questions.filter((q) => q.type === 'MCQ').forEach((q) => {
    const studentAns = (studentAnswers[q.number] || '').trim().toUpperCase();
    const correctAns = (q.correctAnswer || '').trim().toUpperCase();
    if (studentAns && studentAns === correctAns) {
      mcqCorrectCount++;
    }
  });

  const mcqScore = mcqCorrectCount * 10; // max 270
  const s28 = Math.min(10, Math.max(0, essayScores[28] ?? 0));
  const s29 = Math.min(10, Math.max(0, essayScores[29] ?? 0));
  const s30 = Math.min(10, Math.max(0, essayScores[30] ?? 0));
  const essayTotalScore = s28 + s29 + s30; // max 30

  const totalScore = mcqScore + essayTotalScore; // max 300

  return {
    mcqScore,
    mcqCorrectCount,
    essayTotalScore,
    totalScore,
  };
}

/**
 * Get display badge and text for assignment card
 */
export function getAssignmentCardDisplay(assignment: HomeworkAssignment): {
  statusLabel: string;
  scoreText?: string;
  statusBadgeColor: string;
  isSbt: boolean;
  extraInfo?: string;
} {
  if (assignment.type === 'SBT') {
    if (assignment.status === 'NOT_SUBMITTED') {
      return {
        statusLabel: 'Chưa nộp',
        statusBadgeColor: 'bg-error-container text-on-error-container',
        isSbt: true,
      };
    }
    if (assignment.status === 'PENDING_REVIEW') {
      return {
        statusLabel: 'Chờ chấm',
        statusBadgeColor: 'bg-secondary-container text-on-secondary-container',
        isSbt: true,
      };
    }
    if (assignment.status === 'GRADED') {
      if (assignment.isLegacyUnmigrated || !assignment.sbtGradeResult?.isFullyGraded) {
        return {
          statusLabel: 'Chưa có kết quả theo thang 300',
          scoreText: 'Chưa có kết quả theo thang 300',
          statusBadgeColor: 'bg-surface-container-high text-secondary',
          isSbt: true,
        };
      }
      return {
        statusLabel: 'Đã chấm',
        scoreText: `${assignment.sbtGradeResult.totalScore}/300 điểm`,
        statusBadgeColor: 'bg-tertiary-fixed text-on-tertiary-fixed border border-tertiary-fixed-dim',
        isSbt: true,
      };
    }
  }

  // Dialogue (Hội thoại)
  if (assignment.type === 'HOI_THOAI') {
    const submittedCount = assignment.submittedDialoguesCount ?? 0;
    const totalCount = assignment.totalDialoguesCount ?? 3;
    const progressText = `${submittedCount}/${totalCount} đoạn`;

    if (assignment.status === 'NOT_SUBMITTED') {
      return {
        statusLabel: 'Chưa nộp',
        extraInfo: progressText,
        statusBadgeColor: 'bg-error-container text-on-error-container',
        isSbt: false,
      };
    }
    if (assignment.status === 'PENDING_REVIEW') {
      return {
        statusLabel: 'Đã nộp – Chờ nhận xét',
        extraInfo: progressText,
        statusBadgeColor: 'bg-secondary-container text-on-secondary-container',
        isSbt: false,
      };
    }
    if (assignment.status === 'NEEDS_REVISION') {
      return {
        statusLabel: 'Cần bổ sung',
        extraInfo: `${progressText}${assignment.dialogueRevisionNote ? ` • ${assignment.dialogueRevisionNote}` : ''}`,
        statusBadgeColor: 'bg-amber-100 text-amber-900 border border-amber-300',
        isSbt: false,
      };
    }
    // Completed
    return {
      statusLabel: 'Hoàn thành',
      extraInfo: progressText,
      statusBadgeColor: 'bg-tertiary-fixed text-on-tertiary-fixed border border-tertiary-fixed-dim',
      isSbt: false,
    };
  }

  // SGK or BO_SUNG
  if (assignment.status === 'NOT_SUBMITTED') {
    return {
      statusLabel: 'Chưa nộp',
      statusBadgeColor: 'bg-error-container text-on-error-container',
      isSbt: false,
    };
  }
  if (assignment.status === 'PENDING_REVIEW') {
    return {
      statusLabel: 'Đã nộp – Chờ nhận xét',
      statusBadgeColor: 'bg-secondary-container text-on-secondary-container',
      isSbt: false,
    };
  }
  if (assignment.status === 'NEEDS_REVISION') {
    return {
      statusLabel: 'Cần bổ sung',
      extraInfo: assignment.feedback?.revisionDetails || 'Cần nộp bổ sung theo yêu cầu cô giáo',
      statusBadgeColor: 'bg-amber-100 text-amber-900 border border-amber-300',
      isSbt: false,
    };
  }
  return {
    statusLabel: 'Hoàn thành',
    statusBadgeColor: 'bg-tertiary-fixed text-on-tertiary-fixed border border-tertiary-fixed-dim',
    isSbt: false,
  };
}

/**
 * Calculate Student SBT Average on 300 scale
 * ONLY includes SBT assignments that have valid 300-scale grading
 */
export function calculateSbtAverage(assignments: HomeworkAssignment[]): {
  averageScore: number | null;
  displayAverage: string;
  gradedCount: number;
  totalSbtCount: number;
} {
  const sbtList = assignments.filter((a) => a.type === 'SBT');
  const validGraded = sbtList.filter(
    (a) => a.status === 'GRADED' && a.sbtGradeResult?.isFullyGraded && !a.isLegacyUnmigrated
  );

  if (validGraded.length === 0) {
    return {
      averageScore: null,
      displayAverage: 'Chưa có',
      gradedCount: 0,
      totalSbtCount: sbtList.length,
    };
  }

  const sum = validGraded.reduce((acc, curr) => acc + (curr.sbtGradeResult?.totalScore ?? 0), 0);
  const avg = Math.round(sum / validGraded.length);

  return {
    averageScore: avg,
    displayAverage: `${avg}/300`,
    gradedCount: validGraded.length,
    totalSbtCount: sbtList.length,
  };
}
