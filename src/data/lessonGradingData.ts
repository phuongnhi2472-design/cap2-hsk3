import { LessonGradingItem } from '../types';

export const DEFAULT_B7_ANSWER_KEYS: Record<number, 'A' | 'B' | 'C' | 'D'> = {
  1: 'A', 2: 'B', 3: 'A', 4: 'A', 5: 'B', 6: 'B', 7: 'A', 8: 'B', 9: 'A', 10: 'A',
  11: 'B', 12: 'A', 13: 'A', 14: 'A', 15: 'A', 16: 'A', 17: 'D', 18: 'A', 19: 'B', 20: 'A',
  21: 'A', 22: 'A', 23: 'A', 24: 'A', 25: 'A', 26: 'B', 27: 'A',
};

export const DEFAULT_B7_ESSAY_PROMPTS: Record<number, { stem: string; prompt: string }> = {
  28: {
    stem: 'Câu 28 (Tự luận): Dùng chữ 比 viết lại câu so sánh mức độ chạy nhanh giữa hai người: 他跑得快，我跑得慢。',
    prompt: 'Nhập câu biến đổi bằng tiếng Trung kèm dịch nghĩa:',
  },
  29: {
    stem: 'Câu 29 (Tự luận): Dùng chữ 没有 viết câu so sánh thời tiết hôm nay và hôm qua (Hôm nay không lạnh bằng hôm qua).',
    prompt: 'Nhập câu tiếng Trung có cấu trúc 没有:',
  },
  30: {
    stem: 'Câu 30 (Tự luận): Viết câu so sánh chiều cao giữa hai anh em có dùng bổ ngữ chỉ sai biệt một chút (一点儿).',
    prompt: 'Nhập câu so sánh tiếng Trung:',
  },
};

export const INITIAL_LESSON_GRADING_DATA: LessonGradingItem[] = [];
