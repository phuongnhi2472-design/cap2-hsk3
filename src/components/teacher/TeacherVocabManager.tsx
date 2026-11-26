import React, { useState } from 'react';
import { VocabDeck, VocabWord, LessonSession, HomeworkAssignment } from '../../types';
import { importVocabXlsx } from '../../utils/importVocabXlsx';

interface TeacherVocabManagerProps {
  decks: VocabDeck[];
  sessions: LessonSession[];
  assignments: HomeworkAssignment[];
  onSaveDeck: (deck: VocabDeck) => Promise<void>;
  onDeleteDeck: (deckId: string) => Promise<void>;
  onPreviewDeck?: (deckId: string) => void;
}

export const TeacherVocabManager: React.FC<TeacherVocabManagerProps> = ({
  decks,
  sessions,
  assignments,
  onSaveDeck,
  onDeleteDeck,
  onPreviewDeck,
}) => {
  const [selectedDeckId, setSelectedDeckId] = useState<string>(decks[0]?.id || '');
  const activeDeck = decks.find((d) => d.id === selectedDeckId) || decks[0];

  // Modals
  const [showDeckModal, setShowDeckModal] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [importPreview, setImportPreview] = useState<{ title: string; words: VocabWord[] } | null>(null);
  const [importTitle, setImportTitle] = useState('');
  const [importChapter, setImportChapter] = useState('Chương 1');
  const [importError, setImportError] = useState('');

  const handleImportFile = async (file?: File) => {
    if (!file) return;
    setImportError('');
    try {
      const parsed = await importVocabXlsx(file);
      setImportPreview(parsed);
      const match = parsed.title.match(/bài\s*\d+/i);
      setImportTitle(match ? `Từ vựng ${match[0]}` : file.name.replace(/\.xlsx$/i, ''));
      setImportChapter('Chương 1');
    } catch (error) { setImportPreview(null); setImportError(error instanceof Error ? error.message : 'Không đọc được file Excel.'); }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || !importTitle.trim()) return;
    setSaving(true);
    setImportError('');
    try {
      const deck: VocabDeck = {
        id: crypto.randomUUID(), title: importTitle.trim(), chapter: importChapter.trim() || 'Chương 1',
        lessonTitle: importPreview.title, isPublished: false, words: importPreview.words,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      await onSaveDeck(deck);
      setSelectedDeckId(deck.id);
      setImportPreview(null);
    } catch (error) { setImportError(error instanceof Error ? error.message : 'Không thể lưu bộ từ.'); }
    finally { setSaving(false); }
  };
  const [isEditingDeck, setIsEditingDeck] = useState<boolean>(false);
  const [deckForm, setDeckForm] = useState<{
    id?: string;
    title: string;
    chapter: string;
    lessonTitle: string;
    sessionId?: string;
    assignmentId?: string;
    isPublished: boolean;
  }>({
    title: '',
    chapter: 'Chương 7',
    lessonTitle: '',
    sessionId: '',
    assignmentId: '',
    isPublished: true,
  });

  const [showWordModal, setShowWordModal] = useState<boolean>(false);
  const [editingWordId, setEditingWordId] = useState<string | null>(null);
  const [wordForm, setWordForm] = useState<{
    hanzi: string;
    pinyin: string;
    meaning: string;
    exampleSentence: string;
    examplePinyin: string;
    exampleTranslation: string;
  }>({
    hanzi: '',
    pinyin: '',
    meaning: '',
    exampleSentence: '',
    examplePinyin: '',
    exampleTranslation: '',
  });

  // Open Create Deck
  const handleOpenCreateDeck = () => {
    setIsEditingDeck(false);
    setDeckForm({
      title: `Từ vựng Bài ${decks.length + 7}`,
      chapter: 'Chương 8',
      lessonTitle: `Bài ${decks.length + 7}: `,
      sessionId: '',
      assignmentId: '',
      isPublished: true,
    });
    setShowDeckModal(true);
  };

  // Open Edit Deck
  const handleOpenEditDeck = (deck: VocabDeck) => {
    setIsEditingDeck(true);
    setDeckForm({
      id: deck.id,
      title: deck.title,
      chapter: deck.chapter,
      lessonTitle: deck.lessonTitle,
      sessionId: deck.sessionId || '',
      assignmentId: deck.assignmentId || '',
      isPublished: deck.isPublished,
    });
    setShowDeckModal(true);
  };

  // Save Deck
  const handleSaveDeckSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckForm.title.trim()) return;
    setSaving(true);
    try {

    if (isEditingDeck && deckForm.id) {
      const existing = decks.find((d) => d.id === deckForm.id);
      if (existing) {
        await onSaveDeck({
          ...existing,
          title: deckForm.title,
          chapter: deckForm.chapter,
          lessonTitle: deckForm.lessonTitle,
          sessionId: deckForm.sessionId || undefined,
          assignmentId: deckForm.assignmentId || undefined,
          isPublished: deckForm.isPublished,
        });
      }
    } else {
      const newDeckId = crypto.randomUUID();
      const newDeck: VocabDeck = {
        id: newDeckId,
        title: deckForm.title,
        chapter: deckForm.chapter,
        lessonTitle: deckForm.lessonTitle,
        sessionId: deckForm.sessionId || undefined,
        assignmentId: deckForm.assignmentId || undefined,
        isPublished: deckForm.isPublished,
        words: [],
        createdAt: new Date().toISOString().split('T')[0],
      };
      await onSaveDeck(newDeck);
      setSelectedDeckId(newDeckId);
    }
    setShowDeckModal(false);
    } catch (error) { alert(error instanceof Error ? error.message : 'Không thể lưu bộ từ.'); }
    finally { setSaving(false); }
  };

  // Open Create Word
  const handleOpenCreateWord = () => {
    setEditingWordId(null);
    setWordForm({
      hanzi: '',
      pinyin: '',
      meaning: '',
      exampleSentence: '',
      examplePinyin: '',
      exampleTranslation: '',
    });
    setShowWordModal(true);
  };

  // Open Edit Word
  const handleOpenEditWord = (word: VocabWord) => {
    setEditingWordId(word.id);
    setWordForm({
      hanzi: word.hanzi,
      pinyin: word.pinyin,
      meaning: word.meaning,
      exampleSentence: word.exampleSentence || '',
      examplePinyin: word.examplePinyin || '',
      exampleTranslation: word.exampleTranslation || '',
    });
    setShowWordModal(true);
  };

  // Save Word Submit
  const handleSaveWordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wordForm.hanzi.trim() || !wordForm.meaning.trim() || !activeDeck) return;

    let updatedWords: VocabWord[];
    if (editingWordId) {
      updatedWords = activeDeck.words.map((w) =>
        w.id === editingWordId
          ? {
              ...w,
              hanzi: wordForm.hanzi.trim(),
              pinyin: wordForm.pinyin.trim(),
              meaning: wordForm.meaning.trim(),
              exampleSentence: wordForm.exampleSentence.trim() || undefined,
              examplePinyin: wordForm.examplePinyin.trim() || undefined,
              exampleTranslation: wordForm.exampleTranslation.trim() || undefined,
            }
          : w
      );
    } else {
      const newWord: VocabWord = {
        id: `w-${activeDeck.id}-${Date.now()}`,
        hanzi: wordForm.hanzi.trim(),
        pinyin: wordForm.pinyin.trim(),
        meaning: wordForm.meaning.trim(),
        exampleSentence: wordForm.exampleSentence.trim() || undefined,
        examplePinyin: wordForm.examplePinyin.trim() || undefined,
        exampleTranslation: wordForm.exampleTranslation.trim() || undefined,
      };
      updatedWords = [...activeDeck.words, newWord];
    }

    setSaving(true);
    try {
      await onSaveDeck({ ...activeDeck, words: updatedWords });
      setShowWordModal(false);
    } catch (error) { alert(error instanceof Error ? error.message : 'Không thể lưu từ vựng.'); }
    finally { setSaving(false); }
  };

  // Delete Word
  const handleDeleteWord = async (wordId: string) => {
    if (!activeDeck) return;
    if (window.confirm('Bạn có chắc chắn muốn xóa từ vựng này khỏi bộ?')) {
      const updatedWords = activeDeck.words.filter((w) => w.id !== wordId);
      try { await onSaveDeck({ ...activeDeck, words: updatedWords }); }
      catch (error) { alert(error instanceof Error ? error.message : 'Không thể xóa từ.'); }
    }
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Top Banner */}
      <div className="bg-surface-container-lowest rounded-2xl p-space-lg md:p-space-xl border border-surface-container-high/60 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-label-sm font-label-sm bg-primary/10 text-primary font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[15px]">school</span>
              Khu vực Giáo viên
            </span>
            <span className="text-secondary font-label-sm text-label-sm">
              Quản lý học liệu HSK3
            </span>
          </div>
          <h1 className="font-display-md text-display-md text-primary font-bold tracking-tight">
            Quản lý Bộ từ vựng & Flashcard Quizlet
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Tạo và cập nhật các bộ từ vựng theo từng bài học, bổ sung chữ Hán, Pinyin, nghĩa tiếng Việt
            và liên kết trực tiếp với buổi học, bài tập thực hành của lớp.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
        <label className="inline-flex items-center gap-2 px-space-lg py-2.5 rounded-xl border border-primary text-primary font-bold cursor-pointer hover:bg-primary/5">
          <span className="material-symbols-outlined text-[20px]">upload_file</span>
          Nhập từ Excel
          <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden"
            onChange={(event) => { void handleImportFile(event.target.files?.[0]); event.target.value = ''; }} />
        </label>
        <button
          type="button"
          onClick={handleOpenCreateDeck}
          className="inline-flex items-center gap-2 px-space-lg py-2.5 rounded-xl bg-primary hover:bg-primary/95 text-on-primary font-label-md text-label-md font-bold transition-all shadow-md shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add_box</span>
          <span>Tạo bộ từ mới</span>
        </button>
        </div>
      </div>

      {importError && <p role="alert" className="p-3 rounded-lg bg-red-50 text-red-700">{importError}</p>}
      {importPreview && (
        <div className="rounded-2xl p-space-lg bg-surface-container-lowest border border-surface-container-high shadow-sm flex flex-col gap-3">
          <h2 className="font-bold text-primary text-lg">Xem trước file Excel: {importPreview.words.length} từ</h2>
          <p className="text-secondary text-sm">{importPreview.title}. Kiểm tra vài dòng đầu, rồi lưu thành bản nháp để chỉnh sửa và công bố.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold">Tên bộ từ
              <input className="border rounded-lg p-2" value={importTitle} onChange={(event) => setImportTitle(event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">Chương
              <input className="border rounded-lg p-2" value={importChapter} onChange={(event) => setImportChapter(event.target.value)} />
            </label>
          </div>
          <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr className="border-b"><th>Chữ Hán</th><th>Pinyin</th><th>Nghĩa</th><th>Ví dụ</th></tr></thead>
            <tbody>{importPreview.words.slice(0, 5).map((word) => <tr key={word.id} className="border-b"><td>{word.hanzi}</td><td>{word.pinyin}</td><td>{word.meaning}</td><td>{word.exampleSentence || '—'}</td></tr>)}</tbody>
          </table></div>
          {importPreview.words.length > 5 && <p className="text-secondary text-sm">Và {importPreview.words.length - 5} từ khác.</p>}
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setImportPreview(null)} className="px-4 py-2 rounded-lg border">Hủy</button>
            <button type="button" disabled={saving || !importTitle.trim()} onClick={() => void handleConfirmImport()} className="px-4 py-2 rounded-lg bg-primary text-on-primary disabled:opacity-50">{saving ? 'Đang lưu...' : 'Lưu bộ từ (bản nháp)'}</button></div>
        </div>
      )}

      {/* Main Grid: Deck List (Left) & Active Deck Words (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left: Decks List (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
              Danh sách bộ từ ({decks.length})
            </h2>
          </div>

          <div className="flex flex-col gap-space-sm">
            {decks.map((deck) => {
              const isSelected = deck.id === activeDeck?.id;
              return (
                <div
                  key={deck.id}
                  onClick={() => setSelectedDeckId(deck.id)}
                  className={`p-space-md rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-primary-container/10 border-primary shadow-sm ring-1 ring-primary'
                      : 'bg-surface-container-lowest hover:bg-surface-container-low border-surface-container-high/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-label-xs font-label-xs font-bold bg-surface-container text-secondary uppercase">
                      {deck.chapter}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        deck.isPublished
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {deck.isPublished ? 'Đã công bố' : 'Bản nháp'}
                    </span>
                  </div>

                  <h3 className="font-headline-xs text-headline-xs text-primary font-bold line-clamp-1">
                    {deck.title}
                  </h3>

                  <p className="font-label-sm text-label-sm text-secondary line-clamp-1">
                    {deck.lessonTitle}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-surface-container-high/50 text-label-sm font-label-sm text-secondary">
                    <span>{deck.words.length} từ vựng</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditDeck(deck);
                        }}
                        className="p-1 hover:text-primary transition-colors"
                        title="Chỉnh sửa thông tin bộ"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Words Table & Details (8 cols) */}
        {activeDeck && (
          <div className="lg:col-span-8 flex flex-col gap-space-md">
            {/* Active Deck Header */}
            <div className="bg-surface-container-lowest p-space-lg rounded-xl border border-surface-container-high/60 shadow-sm flex flex-col gap-space-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-label-sm text-label-sm px-2 py-0.5 rounded bg-primary text-on-primary font-bold">
                      {activeDeck.chapter}
                    </span>
                    <h2 className="font-headline-md text-headline-md text-primary font-bold">
                      {activeDeck.title}
                    </h2>
                  </div>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                    {activeDeck.lessonTitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenEditDeck(activeDeck)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary font-label-sm text-label-sm font-semibold border border-surface-container-high/60 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">tune</span>
                    <span>Cấu hình bộ</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenCreateWord}
                    className="inline-flex items-center gap-1.5 px-space-md py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-on-primary font-label-sm text-label-sm font-bold shadow-sm transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    <span>Thêm từ vựng</span>
                  </button>
                </div>
              </div>

              {/* Linked Metadata Badges */}
              <div className="flex items-center gap-space-md pt-2 border-t border-surface-container-high/50 flex-wrap text-label-sm font-label-sm text-secondary">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">pin</span>
                  Tổng số từ: <strong className="text-primary font-bold">{activeDeck.words.length}</strong>
                </span>

                {activeDeck.sessionId && (
                  <span className="flex items-center gap-1 text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                    <span className="material-symbols-outlined text-[15px]">event</span>
                    Buổi học liên kết: {activeDeck.sessionId}
                  </span>
                )}

                {activeDeck.assignmentId && (
                  <span className="flex items-center gap-1 text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                    <span className="material-symbols-outlined text-[15px]">task</span>
                    Bài tập liên kết: {activeDeck.assignmentId}
                  </span>
                )}
              </div>
            </div>

            {/* Words Table */}
            <div className="bg-surface-container-lowest rounded-xl border border-surface-container-high/60 shadow-sm overflow-hidden">
              <div className="p-space-md border-b border-surface-container-high/60 flex items-center justify-between">
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Danh sách từ trong bộ ({activeDeck.words.length} mục từ)
                </h3>
                <span className="text-secondary font-label-sm text-label-sm">
                  HSK3 Chuẩn • Kèm phiên âm & dịch nghĩa
                </span>
              </div>

              {activeDeck.words.length === 0 ? (
                <div className="p-space-xl text-center flex flex-col items-center gap-2 text-secondary">
                  <span className="material-symbols-outlined text-[40px]">inventory_2</span>
                  <p className="font-body-md text-body-md">Bộ từ này hiện chưa có từ vựng nào.</p>
                  <button
                    type="button"
                    onClick={handleOpenCreateWord}
                    className="mt-2 px-space-md py-1.5 rounded-lg bg-primary text-on-primary font-label-sm text-label-sm font-bold"
                  >
                    + Thêm từ đầu tiên ngay
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-body-sm text-body-sm">
                    <thead className="bg-surface-container-low text-secondary font-label-sm text-label-sm border-b border-surface-container-high/60">
                      <tr>
                        <th className="py-2.5 px-space-md font-semibold">STT</th>
                        <th className="py-2.5 px-space-md font-semibold">Chữ Hán (Hanzi)</th>
                        <th className="py-2.5 px-space-md font-semibold">Pinyin</th>
                        <th className="py-2.5 px-space-md font-semibold">Nghĩa tiếng Việt</th>
                        <th className="py-2.5 px-space-md font-semibold hidden md:table-cell">Ví dụ</th>
                        <th className="py-2.5 px-space-md font-semibold text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-high/50">
                      {activeDeck.words.map((word, idx) => (
                        <tr key={word.id} className="hover:bg-surface-container-low/50 transition-colors">
                          <td className="py-3 px-space-md text-secondary font-mono">{idx + 1}</td>
                          <td className="py-3 px-space-md font-hanzi-body text-[18px] font-bold text-primary">
                            {word.hanzi}
                          </td>
                          <td className="py-3 px-space-md text-tertiary font-bold">{word.pinyin}</td>
                          <td className="py-3 px-space-md font-medium text-on-surface">
                            {word.meaning}
                          </td>
                          <td className="py-3 px-space-md text-secondary hidden md:table-cell max-w-xs truncate">
                            {word.exampleSentence || '—'}
                          </td>
                          <td className="py-3 px-space-md text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditWord(word)}
                                className="p-1.5 text-secondary hover:text-primary hover:bg-surface-container rounded-lg transition-colors"
                                title="Chỉnh sửa từ"
                              >
                                <span className="material-symbols-outlined text-[18px]">edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteWord(word.id)}
                                className="p-1.5 text-secondary hover:text-error hover:bg-error-container/20 rounded-lg transition-colors"
                                title="Xóa từ khỏi bộ"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal 1: Create / Edit Deck */}
      {showDeckModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl border border-surface-container-high flex flex-col gap-space-md animate-scaleUp">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high/60">
              <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                {isEditingDeck ? 'Chỉnh sửa bộ từ vựng' : 'Tạo bộ từ vựng mới'}
              </h3>
              <button
                type="button"
                onClick={() => setShowDeckModal(false)}
                className="text-secondary hover:text-primary"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveDeckSubmit} className="flex flex-col gap-space-md">
              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-primary font-semibold">
                  Tên bộ từ vựng *
                </label>
                <input
                  type="text"
                  required
                  value={deckForm.title}
                  onChange={(e) => setDeckForm({ ...deckForm, title: e.target.value })}
                  placeholder="Ví dụ: Từ vựng Bài 8"
                  className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-space-sm">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-primary font-semibold">
                    Chương phân loại *
                  </label>
                  <input
                    type="text"
                    required
                    value={deckForm.chapter}
                    onChange={(e) => setDeckForm({ ...deckForm, chapter: e.target.value })}
                    placeholder="Ví dụ: Chương 7"
                    className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-primary font-semibold">
                    Trạng thái
                  </label>
                  <select
                    value={deckForm.isPublished ? 'true' : 'false'}
                    onChange={(e) =>
                      setDeckForm({ ...deckForm, isPublished: e.target.value === 'true' })
                    }
                    className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                  >
                    <option value="true">Công bố cho học viên</option>
                    <option value="false">Lưu bản nháp</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-primary font-semibold">
                  Tên bài học đầy đủ *
                </label>
                <input
                  type="text"
                  required
                  value={deckForm.lessonTitle}
                  onChange={(e) => setDeckForm({ ...deckForm, lessonTitle: e.target.value })}
                  placeholder="Ví dụ: Bài 8: Động từ năng nguyện & Mua sắm"
                  className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-primary font-semibold">
                  Liên kết buổi học (Tùy chọn)
                </label>
                <select
                  value={deckForm.sessionId || ''}
                  onChange={(e) => setDeckForm({ ...deckForm, sessionId: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                >
                  <option value="">-- Không liên kết buổi học --</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.date} • {s.chapterLesson}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-primary font-semibold">
                  Liên kết bài tập về nhà (Tùy chọn)
                </label>
                <select
                  value={deckForm.assignmentId || ''}
                  onChange={(e) => setDeckForm({ ...deckForm, assignmentId: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                >
                  <option value="">-- Không liên kết bài tập --</option>
                  {assignments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} • {a.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-space-xs mt-2 border-t border-surface-container-high/60">
                {isEditingDeck && deckForm.id && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm('Bạn có chắc chắn muốn xóa bộ từ vựng này?')) {
                        try { await onDeleteDeck(deckForm.id!); setShowDeckModal(false); }
                        catch (error) { alert(error instanceof Error ? error.message : 'Không thể xóa bộ từ.'); }
                      }
                    }}
                    className="text-error font-label-md text-label-md hover:underline font-semibold"
                  >
                    Xóa bộ này
                  </button>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setShowDeckModal(false)}
                    className="px-space-md py-2 rounded-lg text-secondary hover:bg-surface-container font-label-md text-label-md font-semibold"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-space-lg py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md font-bold shadow-sm"
                  >
                    Lưu thông tin bộ
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Create / Edit Word */}
      {showWordModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl border border-surface-container-high flex flex-col gap-space-md animate-scaleUp">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high/60">
              <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                {editingWordId ? 'Chỉnh sửa từ vựng' : `Thêm từ vào ${activeDeck?.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setShowWordModal(false)}
                className="text-secondary hover:text-primary"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveWordSubmit} className="flex flex-col gap-space-md">
              <div className="grid grid-cols-2 gap-space-sm">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-primary font-semibold">
                    Chữ Hán (Hanzi) *
                  </label>
                  <input
                    type="text"
                    required
                    value={wordForm.hanzi}
                    onChange={(e) => setWordForm({ ...wordForm, hanzi: e.target.value })}
                    placeholder="Ví dụ: 超市"
                    className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface font-hanzi-body text-[18px]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-primary font-semibold">
                    Phiên âm (Pinyin) *
                  </label>
                  <input
                    type="text"
                    required
                    value={wordForm.pinyin}
                    onChange={(e) => setWordForm({ ...wordForm, pinyin: e.target.value })}
                    placeholder="Ví dụ: chāoshì"
                    className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface font-bold text-tertiary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-primary font-semibold">
                  Nghĩa tiếng Việt *
                </label>
                <input
                  type="text"
                  required
                  value={wordForm.meaning}
                  onChange={(e) => setWordForm({ ...wordForm, meaning: e.target.value })}
                  placeholder="Ví dụ: siêu thị"
                  className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface font-medium"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm text-primary font-semibold">
                  Câu ví dụ tiếng Trung (Tùy chọn)
                </label>
                <input
                  type="text"
                  value={wordForm.exampleSentence}
                  onChange={(e) => setWordForm({ ...wordForm, exampleSentence: e.target.value })}
                  placeholder="Ví dụ: 我们去超市买水果吧。"
                  className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface font-hanzi-body"
                />
              </div>

              <div className="grid grid-cols-2 gap-space-sm">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-primary font-semibold">
                    Pinyin câu ví dụ
                  </label>
                  <input
                    type="text"
                    value={wordForm.examplePinyin}
                    onChange={(e) => setWordForm({ ...wordForm, examplePinyin: e.target.value })}
                    placeholder="Wǒmen qù chāoshì..."
                    className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm text-primary font-semibold">
                    Dịch nghĩa câu ví dụ
                  </label>
                  <input
                    type="text"
                    value={wordForm.exampleTranslation}
                    onChange={(e) =>
                      setWordForm({ ...wordForm, exampleTranslation: e.target.value })
                    }
                    placeholder="Chúng mình ra siêu thị..."
                    className="px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container-high outline-none focus:ring-2 focus:ring-primary/20 text-on-surface"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-space-xs mt-2 border-t border-surface-container-high/60">
                <button
                  type="button"
                  onClick={() => setShowWordModal(false)}
                  className="px-space-md py-2 rounded-lg text-secondary hover:bg-surface-container font-label-md text-label-md font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-space-lg py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md font-bold shadow-sm"
                >
                  Lưu từ vựng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
