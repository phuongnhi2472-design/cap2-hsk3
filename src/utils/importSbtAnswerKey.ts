import { readXlsxRows } from './importVocabXlsx';

export type SbtAnswerKey = Record<string, 'A' | 'B' | 'C' | 'D'>;

export async function importSbtAnswerKey(file: File): Promise<SbtAnswerKey> {
  const rows = await readXlsxRows(file);
  const key: SbtAnswerKey = {};
  for (const row of rows) {
    const label = (row[0] || '').trim();
    const match = label.match(/^(?:câu\s*)?(\d+)$/i);
    if (!match) continue;
    const number = Number(match[1]);
    if (number < 1 || number > 27) throw new Error(`Câu ${number} nằm ngoài phạm vi 1–27.`);
    const answer = (row[1] || '').trim().toUpperCase();
    if (!['A', 'B', 'C', 'D'].includes(answer)) throw new Error(`Câu ${number} phải có đáp án A, B, C hoặc D.`);
    if (key[number]) throw new Error(`Câu ${number} bị lặp trong file.`);
    key[number] = answer as SbtAnswerKey[string];
  }
  const missing = Array.from({ length: 27 }, (_, i) => i + 1).filter((number) => !key[number]);
  if (missing.length) throw new Error(`File thiếu đáp án câu: ${missing.join(', ')}.`);
  return key;
}
