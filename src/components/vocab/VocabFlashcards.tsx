import React, { useState, useEffect } from 'react';
import { VocabDeck, VocabWord, UserAccount } from '../../types';

interface VocabFlashcardsProps {
  decks: VocabDeck[];
  currentUser: UserAccount;
  masteredWordIds: Set<string>;
  onMarkWordMastered: (wordId: string) => Promise<void>;
  onNavigateTab?: (tabId: string) => void;
  initialDeckId?: string;
}

export const VocabFlashcards: React.FC<VocabFlashcardsProps> = ({
  decks,
  currentUser,
  masteredWordIds,
  onMarkWordMastered,
  onNavigateTab,
  initialDeckId,
}) => {
  // Only show published decks to students (or all if teacher/preview)
  const publishedDecks = decks.filter((d) => d.isPublished || currentUser.role === 'TEACHER');

  // Currently selected deck
  const [selectedDeckId, setSelectedDeckId] = useState<string>(() => {
    if (initialDeckId && publishedDecks.some((d) => d.id === initialDeckId)) {
      return initialDeckId;
    }
    return publishedDecks[0]?.id || '';
  });

  // Current deck object
  const currentDeck = publishedDecks.find((d) => d.id === selectedDeckId) || publishedDecks[0];

  // Filter mode inside current deck: 'ALL' | 'UNMASTERED' | 'MASTERED'
  const [filterMode, setFilterMode] = useState<'ALL' | 'UNMASTERED' | 'MASTERED'>('ALL');

  // Words list according to filter
  const allWords = currentDeck?.words || [];
  const masteredInDeck = allWords.filter((w) => masteredWordIds.has(w.id));
  const unmasteredInDeck = allWords.filter((w) => !masteredWordIds.has(w.id));

  const displayWords =
    filterMode === 'UNMASTERED'
      ? unmasteredInDeck
      : filterMode === 'MASTERED'
      ? masteredInDeck
      : allWords;

  // Current card index in displayWords
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Card flip state: false = front (Hanzi), true = back (Pinyin & Vietnamese)
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [markingWordId, setMarkingWordId] = useState<string | null>(null);

  // Reset index and flip when changing deck or filter
  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [selectedDeckId, filterMode]);

  // Current word
  const currentWord: VocabWord | undefined = displayWords[currentIndex];

  // Check if current word is mastered
  const isCurrentWordMastered = currentWord ? masteredWordIds.has(currentWord.id) : false;

  // Deck statistics
  const totalWordsCount = allWords.length;
  const masteredWordsCount = masteredInDeck.length;
  const unmasteredWordsCount = totalWordsCount - masteredWordsCount;
  const completionPercent =
    totalWordsCount > 0 ? Math.round((masteredWordsCount / totalWordsCount) * 100) : 0;
  const isDeckFullyCompleted = totalWordsCount > 0 && masteredWordsCount === totalWordsCount;

  // Navigation handlers
  const handleNext = () => {
    if (displayWords.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % displayWords.length);
  };

  const handlePrev = () => {
    if (displayWords.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + displayWords.length) % displayWords.length);
  };

  // Mark mastered action
  const handleMarkMastered = async () => {
    if (!currentWord || isCurrentWordMastered) return;
    setMarkingWordId(currentWord.id);
    try { await onMarkWordMastered(currentWord.id); }
    catch (error) { alert(error instanceof Error ? error.message : 'Không thể lưu tiến độ.'); }
    finally { setMarkingWordId(null); }
  };

  // Mark unmastered (keep in review pool)
  const handleMarkUnmastered = () => {
    // When marking unmastered, advance to next word to keep flowing
    handleNext();
  };

  // Pronounce word with SpeechSynthesis
  const handleSpeak = (text: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = 0.85; // Natural learning pace
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('SpeechSynthesis error:', err);
    }
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [displayWords.length]);

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Top Header Banner */}
      <div className="bg-surface-container-lowest rounded-2xl p-space-lg md:p-space-xl border border-surface-container-high/60 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-label-sm font-label-sm bg-tertiary-container text-tertiary-fixed font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[15px]">style</span>
              Flashcard Quizlet HSK3
            </span>
            <span className="text-secondary font-label-sm text-label-sm">
              Học viên: <strong className="text-primary font-semibold">{currentUser.name}</strong>
            </span>
          </div>
          <h1 className="font-display-md text-display-md text-primary font-bold tracking-tight">
            Ôn tập từ vựng theo bài học
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Lật thẻ phản xạ âm - nghĩa, lưu tiến độ độc lập cho từng học viên. Bấm thẻ để lật,
            sử dụng phím mũi tên hoặc phím cách để chuyển thẻ nhanh.
          </p>
        </div>

        {/* Global Deck Stats summary */}
        <div className="flex items-center gap-space-md bg-surface-container-low px-space-lg py-space-md rounded-xl border border-surface-container-high/60 shrink-0">
          <div className="flex flex-col items-center">
            <span className="font-headline-md text-headline-md text-tertiary font-bold">
              {masteredWordsCount}/{totalWordsCount}
            </span>
            <span className="font-label-sm text-label-sm text-secondary font-medium">Từ đã thuộc</span>
          </div>
          <div className="h-10 w-px bg-surface-container-high"></div>
          <div className="flex flex-col items-center">
            <span className="font-headline-md text-headline-md text-primary font-bold">
              {completionPercent}%
            </span>
            <span className="font-label-sm text-label-sm text-secondary font-medium">Hoàn thành</span>
          </div>
        </div>
      </div>

      {/* Lesson Selector Ribbon */}
      <div className="flex flex-col gap-space-sm bg-surface-container-lowest p-space-md rounded-xl border border-surface-container-high/60 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="font-label-md text-label-md text-primary font-bold flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-tertiary">collections_bookmark</span>
            Chọn bộ từ vựng theo bài:
          </span>
          <span className="text-secondary font-label-sm text-label-sm">
            {publishedDecks.length} bộ từ vựng sẵn sàng
          </span>
        </div>

        {/* Deck Chips Scroll */}
        <div className="flex items-center gap-space-sm overflow-x-auto pb-1 pt-1 no-scrollbar">
          {publishedDecks.map((deck) => {
            const isSelected = deck.id === currentDeck?.id;
            const deckMasteredCount = deck.words.filter((w) => masteredWordIds.has(w.id)).length;
            const deckTotal = deck.words.length;
            const deckPercent = deckTotal > 0 ? Math.round((deckMasteredCount / deckTotal) * 100) : 0;
            const isDeckDone = deckTotal > 0 && deckMasteredCount === deckTotal;

            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => setSelectedDeckId(deck.id)}
                className={`flex flex-col items-start px-space-md py-2.5 rounded-xl text-left transition-all border shrink-0 min-w-[200px] ${
                  isSelected
                    ? 'bg-primary text-on-primary border-primary shadow-md ring-2 ring-primary/20'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container border-surface-container-high/70'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <span
                    className={`font-label-sm text-label-sm uppercase font-bold tracking-wider ${
                      isSelected ? 'text-tertiary-fixed' : 'text-secondary'
                    }`}
                  >
                    {deck.chapter}
                  </span>
                  {isDeckDone && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-1.5 py-0.2 rounded-full ${
                        isSelected
                          ? 'bg-tertiary-fixed text-on-primary font-bold'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]">check</span>
                      100%
                    </span>
                  )}
                </div>

                <span className="font-headline-xs text-headline-xs font-bold mt-0.5 line-clamp-1">
                  {deck.title}
                </span>

                <div className="flex items-center justify-between w-full mt-2 gap-2 text-label-sm font-label-sm">
                  <span className={isSelected ? 'text-on-primary/80' : 'text-secondary'}>
                    {deckMasteredCount}/{deckTotal} từ — {deckPercent}%
                  </span>
                </div>

                {/* Mini progress bar */}
                <div
                  className={`w-full h-1.5 rounded-full mt-1.5 overflow-hidden ${
                    isSelected ? 'bg-white/20' : 'bg-surface-variant'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSelected ? 'bg-tertiary-fixed' : 'bg-tertiary'
                    }`}
                    style={{ width: `${deckPercent}%` }}
                  ></div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Flashcard Practice Area */}
      {currentDeck && (
        <div className="flex flex-col gap-space-md">
          {/* Deck Context & Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm bg-surface-container-low px-space-lg py-space-sm rounded-xl border border-surface-container-high/60">
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-bold text-label-sm font-label-sm">
                  {currentDeck.chapter}
                </span>
                <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                  {currentDeck.lessonTitle}
                </h2>
              </div>
              <p className="font-label-sm text-label-sm text-secondary mt-0.5">
                {currentDeck.title} có {totalWordsCount} từ thực tế • Đã thuộc {masteredWordsCount} từ (
                {completionPercent}%) • Còn lại {unmasteredWordsCount} từ
              </p>
            </div>

            {/* Filter Toggle: All / Unmastered / Mastered */}
            <div className="flex items-center bg-surface-container-lowest p-1 rounded-lg border border-surface-container-high/80 shrink-0 self-start sm:self-center">
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`px-3 py-1 rounded-md text-label-sm font-label-sm transition-all ${
                  filterMode === 'ALL'
                    ? 'bg-primary text-on-primary font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-primary font-medium'
                }`}
              >
                Tất cả ({totalWordsCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('UNMASTERED')}
                className={`px-3 py-1 rounded-md text-label-sm font-label-sm transition-all ${
                  filterMode === 'UNMASTERED'
                    ? 'bg-amber-600 text-white font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-amber-700 font-medium'
                }`}
              >
                Chưa thuộc ({unmasteredWordsCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('MASTERED')}
                className={`px-3 py-1 rounded-md text-label-sm font-label-sm transition-all ${
                  filterMode === 'MASTERED'
                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-emerald-700 font-medium'
                }`}
              >
                Đã thuộc ({masteredWordsCount})
              </button>
            </div>
          </div>

          {/* Congratulations banner if fully completed */}
          {isDeckFullyCompleted && (
            <div className="p-space-md rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-space-md shadow-xs">
              <div className="flex items-center gap-space-sm">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">verified</span>
                </div>
                <div>
                  <h4 className="font-headline-xs text-headline-xs font-bold text-emerald-900">
                    Xuất sắc! Bạn đã thuộc 100% bộ {currentDeck.title} ({totalWordsCount}/{totalWordsCount} từ)
                  </h4>
                  <p className="font-body-sm text-body-sm text-emerald-700">
                    Trạng thái đã được khóa và lưu vĩnh viễn vào tiến độ học thuật của bạn. Bạn vẫn có thể lật xem lại bất cứ lúc nào!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilterMode('ALL');
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className="px-space-md py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-label-sm text-label-sm font-bold shrink-0 shadow-sm"
              >
                Xem lại tất cả thẻ
              </button>
            </div>
          )}

          {/* Empty display words check */}
          {displayWords.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-space-xl text-center border border-surface-container-high/60 flex flex-col items-center gap-space-sm">
              <span className="material-symbols-outlined text-secondary text-[48px]">
                sentiment_satisfied
              </span>
              <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                {filterMode === 'UNMASTERED'
                  ? 'Tuyệt vời! Không còn từ nào chưa thuộc trong bài này.'
                  : 'Chưa có từ nào thuộc nhóm này.'}
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-md">
                {filterMode === 'UNMASTERED'
                  ? 'Bạn đã hoàn tất tất cả các từ trong bộ. Chuyển sang chế độ xem tất cả để ôn tập lại nhé.'
                  : 'Hãy bắt đầu lật thẻ để đánh dấu từ đã thuộc.'}
              </p>
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className="mt-2 px-space-lg py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-bold"
              >
                Xem toàn bộ từ vựng bài này
              </button>
            </div>
          ) : currentWord ? (
            <div className="flex flex-col items-center gap-space-md w-full max-w-3xl mx-auto">
              {/* Card Position & Progress indicator */}
              <div className="flex items-center justify-between w-full px-2 text-label-md font-label-md text-secondary">
                <span className="font-bold text-primary">
                  Thẻ {currentIndex + 1} / {displayWords.length}
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-secondary font-medium">Tiến độ bài:</span>
                  <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-tertiary-fixed font-bold text-label-sm">
                    {masteredWordsCount}/{totalWordsCount} từ — {completionPercent}%
                  </span>
                </div>
              </div>

              {/* Progress track */}
              <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / displayWords.length) * 100}%` }}
                ></div>
              </div>

              {/* Interactive Flashcard Card */}
              <div
                onClick={() => setIsFlipped((prev) => !prev)}
                className={`w-full min-h-[300px] md:min-h-[360px] rounded-3xl p-space-lg md:p-space-xl flex flex-col justify-between items-center text-center cursor-pointer transition-all duration-300 select-none shadow-md hover:shadow-xl relative border ${
                  isCurrentWordMastered
                    ? 'border-emerald-300 bg-gradient-to-b from-surface-container-lowest to-emerald-50/30'
                    : 'border-surface-container-high/80 bg-surface-container-lowest'
                }`}
              >
                {/* Top card action bar */}
                <div className="flex items-center justify-between w-full">
                  {/* Mastered Badge */}
                  <div>
                    {isCurrentWordMastered ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-label-sm font-bold border border-emerald-300">
                        <span className="material-symbols-outlined text-[16px] text-emerald-700">
                          check_circle
                        </span>
                        ĐÃ THUỘC
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-label-sm text-label-sm font-bold border border-amber-200">
                        <span className="material-symbols-outlined text-[16px] text-amber-700">
                          pending
                        </span>
                        Cần ôn luyện
                      </span>
                    )}
                  </div>

                  {/* Audio Speaker Button */}
                  <button
                    type="button"
                    onClick={(e) => handleSpeak(currentWord.hanzi, e)}
                    title="Nghe phát âm chuẩn giọng Bắc Kinh"
                    className="w-10 h-10 rounded-full bg-surface-container hover:bg-surface-container-high text-primary flex items-center justify-center transition-colors shadow-xs"
                  >
                    <span className="material-symbols-outlined text-[22px]">volume_up</span>
                  </button>
                </div>

                {/* Central Card Content (Front vs Back) */}
                <div className="flex flex-col items-center justify-center my-auto py-space-md w-full">
                  {!isFlipped ? (
                    /* FRONT OF CARD: Chinese Characters */
                    <div className="flex flex-col items-center gap-space-sm animate-fadeIn">
                      <span className="text-secondary font-label-sm text-label-sm tracking-widest uppercase">
                        Mặt trước: Chữ Hán
                      </span>
                      <h3 className="font-hanzi-display text-[64px] md:text-[80px] font-bold text-primary tracking-wide leading-tight select-all">
                        {currentWord.hanzi}
                      </h3>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-secondary font-label-sm text-label-sm mt-2">
                        <span className="material-symbols-outlined text-[16px]">touch_app</span>
                        <span>Bấm vào thẻ để xem Pinyin và nghĩa</span>
                      </div>
                    </div>
                  ) : (
                    /* BACK OF CARD: Pinyin, Vietnamese Meaning, and Examples */
                    <div className="flex flex-col items-center gap-space-sm animate-fadeIn w-full max-w-lg">
                      <span className="text-secondary font-label-sm text-label-sm tracking-widest uppercase">
                        Mặt sau: Phiên âm & Nghĩa
                      </span>

                      {/* Hanzi (compact) */}
                      <span className="font-hanzi-display text-[36px] font-bold text-primary leading-tight">
                        {currentWord.hanzi}
                      </span>

                      {/* Pinyin */}
                      <span className="text-tertiary-container font-headline-md text-headline-md font-bold tracking-wide">
                        {currentWord.pinyin}
                      </span>

                      {/* Vietnamese Meaning */}
                      <div className="px-4 py-2 rounded-xl bg-primary-container text-on-primary font-headline-sm text-headline-sm font-bold shadow-xs">
                        {currentWord.meaning}
                      </div>

                      {/* Example sentence if provided */}
                      {currentWord.exampleSentence && (
                        <div className="mt-space-sm p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60 w-full text-left">
                          <span className="font-label-xs text-label-xs text-secondary font-bold uppercase tracking-wider block mb-1">
                            Ví dụ thực tế:
                          </span>
                          <p className="font-hanzi-body text-body-md text-primary font-bold">
                            {currentWord.exampleSentence}
                          </p>
                          {currentWord.examplePinyin && (
                            <p className="font-body-sm text-body-sm text-secondary italic">
                              {currentWord.examplePinyin}
                            </p>
                          )}
                          {currentWord.exampleTranslation && (
                            <p className="font-body-sm text-body-sm text-on-surface-variant font-medium mt-0.5">
                              {currentWord.exampleTranslation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Flip Instruction Prompt */}
                <div className="flex items-center justify-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm opacity-70">
                  <span className="material-symbols-outlined text-[16px]">flip_camera_android</span>
                  <span>{isFlipped ? 'Bấm để lật lại mặt chữ Hán' : 'Bấm thẻ hoặc phím cách để lật'}</span>
                </div>
              </div>

              {/* Assessment Actions: "Đã thuộc" & "Chưa thuộc" */}
              <div className="w-full flex flex-col gap-space-sm">
                <div className="grid grid-cols-2 gap-space-md w-full">
                  {/* Button 1: CHƯA THUỘC */}
                  <button
                    type="button"
                    onClick={handleMarkUnmastered}
                    disabled={isCurrentWordMastered || markingWordId !== null}
                    className={`py-3.5 px-space-md rounded-xl font-label-md text-label-md font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${
                      isCurrentWordMastered
                        ? 'bg-surface-container-low text-secondary/40 border border-surface-container-high/50 cursor-not-allowed opacity-50'
                        : 'bg-surface-container-lowest hover:bg-amber-50 text-amber-900 border-2 border-amber-300 hover:border-amber-400 active:scale-[0.98]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px] text-amber-700">
                      replay
                    </span>
                    <span>Chưa thuộc (Ôn tiếp)</span>
                  </button>

                  {/* Button 2: ĐÃ THUỘC */}
                  <button
                    type="button"
                    onClick={handleMarkMastered}
                    disabled={isCurrentWordMastered || markingWordId !== null}
                    className={`py-3.5 px-space-md rounded-xl font-label-md text-label-md font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${
                      isCurrentWordMastered
                        ? 'bg-emerald-700 text-white border-2 border-emerald-700 cursor-default shadow-xs'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-emerald-600 active:scale-[0.98]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {isCurrentWordMastered ? 'check_circle' : 'done'}
                    </span>
                    <span>{isCurrentWordMastered ? 'Đã thuộc (Đã khóa)' : 'Đã thuộc'}</span>
                  </button>
                </div>

                {isCurrentWordMastered && (
                  <p className="text-center text-label-sm text-label-sm text-emerald-800 font-medium">
                    ✓ Từ này đã được lưu vào tiến độ cá nhân của {currentUser.name}. Bạn vẫn có thể mở và lật thẻ xem lại.
                  </p>
                )}
              </div>

              {/* Prev / Next controls */}
              <div className="flex items-center justify-between w-full pt-space-xs">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="inline-flex items-center gap-1.5 px-space-md py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md font-semibold transition-colors border border-surface-container-high/60"
                >
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                  <span>Thẻ trước</span>
                </button>

                <div className="flex items-center gap-1 text-label-sm text-label-sm text-secondary">
                  <span>Phím tắt:</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high text-primary font-mono text-[12px]">
                    ←
                  </kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high text-primary font-mono text-[12px]">
                    →
                  </kbd>
                  <span>Chuyển thẻ</span>
                  <span className="mx-1">•</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high text-primary font-mono text-[12px]">
                    Space
                  </kbd>
                  <span>Lật thẻ</span>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-space-md py-2 rounded-xl bg-primary text-on-primary hover:bg-primary/90 font-label-md text-label-md font-semibold transition-colors shadow-sm"
                >
                  <span>Thẻ tiếp theo</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>

              {/* Associated Links to Session & Homework */}
              {(currentDeck.sessionId || currentDeck.assignmentId) && onNavigateTab && (
                <div className="w-full flex items-center justify-center gap-space-md pt-space-md border-t border-surface-container-high/60 flex-wrap">
                  {currentDeck.sessionId && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('hoc_vien_lich_hoc')}
                      className="inline-flex items-center gap-1.5 text-secondary hover:text-primary font-label-sm text-label-sm font-semibold transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">calendar_month</span>
                      <span>Xem buổi học liên quan trên lịch</span>
                    </button>
                  )}
                  {currentDeck.assignmentId && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('hoc_vien_bai_tap')}
                      className="inline-flex items-center gap-1.5 text-secondary hover:text-primary font-label-sm text-label-sm font-semibold transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">task</span>
                      <span>Làm bài tập ứng dụng liên quan</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
