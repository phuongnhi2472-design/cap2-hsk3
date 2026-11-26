import type { VocabWord } from '../types';

// Read the first worksheet of an Excel .xlsx file without a network dependency.
async function unzipXml(file: File): Promise<Map<string, string>> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error('File không phải Excel .xlsx hợp lệ.');
  const entries = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  const files = new Map<string, string>();
  for (let i = 0; i < entries; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new Error('Cấu trúc file Excel không hợp lệ.');
    const method = view.getUint16(offset + 10, true);
    const size = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const name = new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    const local = view.getUint32(offset + 42, true);
    if (name === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(name)) {
      const dataStart = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const compressed = bytes.subarray(dataStart, dataStart + size);
      let data: Uint8Array;
      if (method === 0) data = compressed;
      else if (method === 8) {
        const stream = new Blob([new Uint8Array(compressed)]).stream().pipeThrough(new DecompressionStream('deflate-raw' as CompressionFormat));
        data = new Uint8Array(await new Response(stream).arrayBuffer());
      } else throw new Error('File Excel dùng định dạng nén chưa được hỗ trợ.');
      files.set(name, new TextDecoder().decode(data));
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

export async function readXlsxRows(file: File): Promise<string[][]> {
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Vui lòng chọn file Excel .xlsx.');
  if (file.size > 5 * 1024 * 1024) throw new Error('File Excel phải nhỏ hơn 5 MB.');
  const files = await unzipXml(file);
  const parser = new DOMParser();
  const shared = files.get('xl/sharedStrings.xml');
  const strings = shared ? Array.from(parser.parseFromString(shared, 'application/xml').getElementsByTagName('si'))
    .map((item) => Array.from(item.getElementsByTagName('t')).map((node) => node.textContent || '').join('')) : [];
  const sheet = [...files.entries()].filter(([name]) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
    .sort(([a], [b]) => Number(a.match(/\d+\.xml$/)?.[0].replace('.xml', '')) - Number(b.match(/\d+\.xml$/)?.[0].replace('.xml', '')))[0]?.[1];
  if (!sheet) throw new Error('Không tìm thấy trang tính trong file Excel.');
  const xml = parser.parseFromString(sheet, 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) throw new Error('Không đọc được trang tính Excel.');
  const rows = Array.from(xml.getElementsByTagName('row')).map((row) => {
    const cells: string[] = [];
    for (const cell of Array.from(row.getElementsByTagName('c'))) {
      const ref = cell.getAttribute('r') || '';
      const letters = ref.match(/^[A-Z]+/)?.[0] || '';
      let index = 0;
      for (const letter of letters) index = index * 26 + letter.charCodeAt(0) - 64;
      if (index < 1 || index > 100) continue;
      const value = cell.getElementsByTagName('v')[0]?.textContent || '';
      cells[index - 1] = (cell.getAttribute('t') === 's' ? strings[Number(value)] :
        cell.getAttribute('t') === 'inlineStr' ? Array.from(cell.getElementsByTagName('t')).map((t) => t.textContent || '').join('') : value) || '';
    }
    return cells;
  });
  return rows;
}

export async function importVocabXlsx(file: File): Promise<{ title: string; words: VocabWord[] }> {
  const rows = await readXlsxRows(file);
  const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
  const headerIndex = rows.findIndex((row) => row.some((cell) => /chu han|hanzi/.test(normalize(cell || ''))) && row.some((cell) => /nghia/.test(normalize(cell || ''))));
  if (headerIndex < 0) throw new Error('Thiếu hàng tiêu đề “Chữ Hán (Hanzi)” và “Nghĩa tiếng Việt”.');
  const headers = rows[headerIndex].map((cell) => normalize(cell || ''));
  const column = (pattern: RegExp) => headers.findIndex((header) => pattern.test(header));
  const hanzi = column(/chu han|hanzi/);
  const meaning = column(/nghia tieng viet|^nghia$/);
  const pinyin = column(/^pinyin$/);
  const kind = column(/tu loai/);
  const example = column(/^vi du$/);
  const examplePinyin = column(/pinyin vi du/);
  const translation = column(/nghia vi du|dich vi du/);
  if (hanzi < 0 || meaning < 0) throw new Error('File cần có cột Chữ Hán và Nghĩa tiếng Việt.');
  const cell = (row: string[], index: number) => index < 0 ? '' : (row[index] || '').trim();
  const words = rows.slice(headerIndex + 1).filter((row) => cell(row, hanzi) && cell(row, meaning))
    .map((row) => ({
      id: `w-${crypto.randomUUID()}`, hanzi: cell(row, hanzi), pinyin: cell(row, pinyin),
      meaning: cell(row, meaning), partOfSpeech: cell(row, kind) || undefined,
      exampleSentence: cell(row, example) || undefined, examplePinyin: cell(row, examplePinyin) || undefined,
      exampleTranslation: cell(row, translation) || undefined,
    }));
  if (!words.length) throw new Error('Không tìm thấy dòng từ vựng có đủ chữ Hán và nghĩa.');
  return { title: (rows[0]?.find(Boolean) || file.name.replace(/\.xlsx$/i, '')).trim(), words };
}
