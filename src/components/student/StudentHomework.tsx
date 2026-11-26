import React, { useEffect, useMemo, useState } from 'react';
import type { HomeworkAssignment, UserAccount } from '../../types';
import { supabase } from '../../lib/supabase';

const BUCKET = 'homework-files';
type Submission = {
  id: string;
  assignment_id: string;
  answers: Record<string, unknown> | null;
  status: string;
  submitted_at: string | null;
  total_score: number | null;
  feedback: string | null;
};
type LabeledFile = { file: File; kind: 'SGK' | 'VO_ME' };

interface Props { currentUser: UserAccount; assignments: HomeworkAssignment[]; onSubmitted?: (id: string) => void }

export const StudentHomework: React.FC<Props> = ({ currentUser, assignments, onSubmitted }) => {
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Record<string, Submission>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showSbt, setShowSbt] = useState(false);
  const [sbtAnswers, setSbtAnswers] = useState<Record<number, string>>({});
  const [sgkFiles, setSgkFiles] = useState<LabeledFile[]>([]);
  const [sgkNote, setSgkNote] = useState('');
  const [videos, setVideos] = useState<Record<number, File>>({});
  const [extraText, setExtraText] = useState('');
  const draftKey = (assignmentId: string) => `qa_homework_draft_${currentUser.supabaseId || currentUser.id}_${assignmentId}`;
  const saveTextDraft = (assignmentId: string, value: unknown) => {
    try { localStorage.setItem(draftKey(assignmentId), JSON.stringify(value)); return true; }
    catch { setError('Không thể lưu nháp trên trình duyệt này.'); return false; }
  };

  useEffect(() => {
    if (!currentUser.supabaseId) { setLoading(false); return; }
    let live = true;
    setLoading(true);
    supabase.from('submissions')
      .select('id, assignment_id, answers, status, submitted_at, total_score, feedback')
      .eq('student_id', currentUser.supabaseId)
      .then(({ data, error: queryError }) => {
        if (!live) return;
        if (queryError) setError(`Không thể tải bài đã nộp: ${queryError.message}`);
        else setSubmissions(Object.fromEntries((data || []).map((item: Submission) => [item.assignment_id, item])));
        setLoading(false);
      });
    return () => { live = false; };
  }, [currentUser.supabaseId]);

  const groups = useMemo(() => {
    const map = new Map<string, HomeworkAssignment[]>();
    for (const assignment of assignments) {
      const key = assignment.sessionId || `lesson-${assignment.lessonNumber}-${assignment.lesson}`;
      map.set(key, [...(map.get(key) || []), assignment]);
    }
    return [...map.entries()].sort((a, b) =>
      (a[1][0]?.lessonNumber || 0) - (b[1][0]?.lessonNumber || 0)
    );
  }, [assignments]);
  const group = groups.find(([id]) => id === selectedSession);
  const ordered = group?.[1].slice().sort((a, b) =>
    ['SBT', 'SGK', 'HOI_THOAI', 'BO_SUNG'].indexOf(a.type) -
    ['SBT', 'SGK', 'HOI_THOAI', 'BO_SUNG'].indexOf(b.type)
  ) || [];
  const doneInSelected = ordered.filter((item) => !!submissions[item.id]).length;
  const completeLessons = groups.filter(([, items]) => items.filter((item) => item.type !== 'BO_SUNG').every((item) => !!submissions[item.id])).length;
  const pendingLessons = groups.filter(([, items]) => items.filter((item) => item.type !== 'BO_SUNG').some((item) => !submissions[item.id])).length;
  const revisionLessons = groups.filter(([, items]) => items.some((item) => submissions[item.id]?.status === 'NEEDS_REVISION')).length;
  const labelFor = (type: HomeworkAssignment['type']) => type === 'SBT' ? 'SBT 300đ' : type === 'SGK' ? 'SGK' : type === 'HOI_THOAI' ? 'Video ba đoạn bài khóa' : 'Bổ sung';

  useEffect(() => {
    const sbt = ordered.find((item) => item.type === 'SBT');
    if (!sbt) { setSbtAnswers({}); return; }
    try {
      setSbtAnswers(JSON.parse(localStorage.getItem(draftKey(sbt.id)) || localStorage.getItem(`qa_sbt_draft_${currentUser.id}_${sbt.id}`) || '{}'));
    } catch { setSbtAnswers({}); }
    setShowSbt(false);
    setSgkFiles([]);
    try {
      const sgk = ordered.find((item) => item.type === 'SGK');
      setSgkNote(sgk ? JSON.parse(localStorage.getItem(draftKey(sgk.id)) || '""') : '');
      const extra = ordered.find((item) => item.type === 'BO_SUNG');
      setExtraText(extra ? JSON.parse(localStorage.getItem(draftKey(extra.id)) || '""') : '');
    } catch { setSgkNote(''); setExtraText(''); }
    setVideos({});
  }, [selectedSession, currentUser.id]);

  const saveDraft = (assignment: HomeworkAssignment) => {
    if (saveTextDraft(assignment.id, sbtAnswers)) setError('Đã lưu nháp SBT trên trình duyệt này.');
  };

  const uploadFiles = async (files: LabeledFile[] | { file: File; kind: string }[]) => {
    const uploaded: { path: string; name: string; kind: string }[] = [];
    try {
      for (const { file, kind } of files) {
        if (file.size > 50 * 1024 * 1024) throw new Error(`${file.name} vượt quá 50 MB.`);
        const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
        const path = `${currentUser.supabaseId}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false });
        if (uploadError) throw uploadError;
        uploaded.push({ path, name: file.name, kind });
      }
      return uploaded;
    } catch (uploadError) {
      if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded.map((item) => item.path));
      throw uploadError;
    }
  };

  const submit = async (assignment: HomeworkAssignment) => {
    if (!currentUser.supabaseId || submissions[assignment.id] || busy) return;
    setError('');
    let answers: Record<string, unknown>;
    let selectedFiles: { file: File; kind: string }[] = [];
    if (assignment.type === 'SBT') {
      const missing = Array.from({ length: 30 }, (_, i) => i + 1).filter((q) => !sbtAnswers[q]?.trim());
      if (missing.length) {
        setError(`Chưa thể nộp SBT: bạn còn thiếu câu ${missing.join(', ')}. Đáp án hiện tại đã được lưu nháp.`);
        saveTextDraft(assignment.id, sbtAnswers);
        return;
      }
      saveTextDraft(assignment.id, sbtAnswers);
      answers = { sbtAnswers };
    } else if (assignment.type === 'SGK') {
      if (!sgkFiles.length) { setError('Vui lòng chọn ít nhất một ảnh SGK hoặc vở chữ Mễ.'); return; }
      selectedFiles = sgkFiles;
      answers = { note: sgkNote };
    } else if (assignment.type === 'HOI_THOAI') {
      if ([1, 2, 3].some((id) => !videos[id])) { setError('Vui lòng chọn đủ video của 3 đoạn.'); return; }
      selectedFiles = [1, 2, 3].map((id) => ({ file: videos[id], kind: `DOAN_${id}` }));
      answers = {};
    } else {
      if (!extraText.trim()) { setError('Vui lòng nhập câu trả lời bài bổ sung.'); return; }
      answers = { text: extraText.trim() };
    }

    setBusy(true);
    let uploaded: { path: string; name: string; kind: string }[] = [];
    try {
      if (selectedFiles.length) uploaded = await uploadFiles(selectedFiles);
      if (uploaded.length) answers.files = uploaded;
      const { data, error: insertError } = await supabase.from('submissions').insert({
        assignment_id: assignment.id,
        student_id: currentUser.supabaseId,
        answers,
        status: 'SUBMITTED',
        submitted_at: new Date().toISOString(),
      }).select('id, assignment_id, answers, status, submitted_at, total_score, feedback').single();
      if (insertError) throw insertError;
      setSubmissions((previous) => ({ ...previous, [assignment.id]: data as Submission }));
      onSubmitted?.(assignment.id);
      localStorage.removeItem(draftKey(assignment.id));
      if (assignment.type === 'SBT') localStorage.removeItem(`qa_sbt_draft_${currentUser.id}_${assignment.id}`);
      setError('Đã nộp bài thành công. Giáo viên có thể xem bài làm đã lưu.');
    } catch (submitError) {
      if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded.map((item) => item.path));
      const failure = submitError as { message?: string; details?: string; hint?: string; code?: string } | null;
      const reason = failure?.message || (submitError instanceof Error ? submitError.message : String(submitError));
      setError(`Không thể nộp bài: ${reason}${failure?.code ? ` (mã ${failure.code})` : ''}${failure?.details ? ` — ${failure.details}` : ''}. Đáp án đã lưu nháp, bạn có thể thử lại sau.`);
    } finally { setBusy(false); }
  };

  const fileInput = (kind: 'SGK' | 'VO_ME') => (
    <label className="px-3 py-2 rounded-lg bg-surface-container border border-surface-container-high cursor-pointer text-sm">
      + Thêm ảnh {kind === 'SGK' ? 'bài SGK' : 'vở chữ Mễ'}
      <input className="sr-only" type="file" accept="image/*" multiple onChange={(event) => {
        const files = Array.from(event.target.files || []).map((file) => ({ file, kind }));
        setSgkFiles((previous) => [...previous, ...files]);
        event.target.value = '';
      }} />
    </label>
  );

  return (
    <div className="flex min-w-0 flex-col gap-space-lg pb-12">
      <header className="p-space-lg bg-surface-container-lowest border border-surface-container-high shadow-xs rounded-2xl flex items-center justify-between gap-4 flex-wrap">
        <div className="flex gap-3 items-center"><span className="material-symbols-outlined rounded-xl bg-primary/10 p-2 text-primary">task</span><div><h1 className="font-headline-md text-headline-md font-bold">Bài tập của tôi</h1>
        <p className="text-sm text-on-surface-variant">Danh sách bài học được giáo viên giao. Bấm vào bài học để làm và nộp SBT, SGK, video bài khóa và bài bổ sung.</p></div></div>
        <span className="rounded-lg bg-surface-container px-3 py-2 text-sm">Học viên: <strong>{currentUser.name}</strong> ({currentUser.id})</span>
      </header>
      {error && <p role="status" className="p-3 rounded-lg bg-surface-container text-sm">{error}</p>}
      {loading && <p>Đang tải bài đã nộp...</p>}
      {!selectedSession ? (
        <>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-md">
          {[
            ['Tổng số bài học', groups.length, 'library_books'],
            ['Đã nộp đủ', completeLessons, 'check_circle'],
            ['Thiếu bài / Cần nộp', pendingLessons, 'warning'],
            ['Cần bổ sung / Sửa', revisionLessons, 'build_circle'],
          ].map(([label, count, icon]) => <div key={label} className="bg-surface-container-lowest border border-surface-container-high rounded-2xl p-space-md flex items-center gap-3"><span className="material-symbols-outlined rounded-xl bg-primary/10 p-2 text-primary">{icon}</span><div><p className="font-label-sm text-label-sm text-on-surface-variant">{label}</p><strong className="font-headline-sm text-headline-sm">{count} bài</strong></div></div>)}
        </div>
        <h2 className="font-bold">Danh sách bài học đã được giao</h2>
        {groups.length ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map(([key, items]) => {
            const mandatory = items.filter((item) => item.type !== 'BO_SUNG');
            const done = mandatory.filter((item) => submissions[item.id]).length;
            const first = items[0];
            const revision = items.some((item) => submissions[item.id]?.status === 'NEEDS_REVISION');
            const sbt = items.find((item) => item.type === 'SBT');
            const gradedSbt = sbt ? submissions[sbt.id] : undefined;
            return <article key={key} className="p-space-lg bg-surface-container-lowest border border-surface-container-high rounded-2xl flex flex-col justify-between gap-space-md shadow-xs">
              <div className="flex flex-wrap justify-between items-start gap-2"><span className="rounded bg-surface-container px-2 py-1 text-xs">{first.chapter || 'Buổi học'}</span><div className="flex flex-wrap gap-2">{revision && <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">Cần bổ sung</span>}<span className={`rounded-full px-3 py-1 text-xs font-semibold ${done === mandatory.length ? 'bg-emerald-100 text-emerald-800' : 'bg-surface-container text-secondary'}`}>{done === mandatory.length ? 'Đã nộp đủ' : done ? 'Thiếu bài' : 'Chưa nộp'}</span></div></div>
              <div><h3 className="font-bold">{first.lesson || first.session || 'Buổi học'}</h3>{first.hanziTitle && <p className="text-sm font-hanzi-body">{first.hanziTitle}</p>}</div>
              <div className="bg-surface-container rounded-xl p-3"><div className="flex justify-between text-xs mb-2"><span>Nhiệm vụ bắt buộc đã nộp:</span><strong>{done}/{mandatory.length} nhiệm vụ</strong></div><div className="h-2 rounded-full bg-surface-container-high overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${100 * done / Math.max(mandatory.length, 1)}%` }} /></div><div className="flex flex-wrap gap-2 mt-3 text-xs">{items.map((item) => <span key={item.id} className={`rounded border px-2 py-1 ${submissions[item.id] ? 'text-emerald-700 border-emerald-200 bg-emerald-50' : 'bg-surface-container-lowest border-surface-container-high'}`}>{labelFor(item.type)} {submissions[item.id] ? '✓' : ''}</span>)}</div></div>
              {gradedSbt?.status === 'GRADED' && gradedSbt.total_score != null && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-bold text-emerald-800"><span>☆ &nbsp; Điểm SBT chính thức:</span><span>{gradedSbt.total_score} / 300 điểm</span></div>}
              <div className="flex justify-between items-center"><span className="text-xs text-secondary">{first.session || `${items.length} nhiệm vụ`}</span><button className="bg-primary text-on-primary px-4 py-2 rounded-lg" onClick={() => { setError(''); setSelectedSession(key); }}>Xem và nộp bài →</button></div>
            </article>;
          })}
        </div> : <p className="p-6 bg-surface-container-lowest border rounded-xl">Giáo viên chưa giao bài tập cho lớp. Khi giáo viên giao bài, bài học sẽ xuất hiện ở đây.</p>}
        </>
      ) : <>
        <div className="p-space-lg bg-surface-container-lowest border border-surface-container-high shadow-xs rounded-2xl flex flex-col gap-3"><div className="flex items-center justify-between flex-wrap gap-2"><button className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high rounded-xl font-label-md" onClick={() => setSelectedSession(null)}>← Quay lại danh sách bài học</button><span className="rounded bg-surface-container px-3 py-1 text-xs">Học viên: <strong>{currentUser.name}</strong> ({currentUser.id})</span></div><div className="border-t border-surface-container-high pt-3 flex flex-wrap justify-between gap-3"><div><p className="text-xs text-on-surface-variant">{ordered[0]?.chapter} · {ordered[0]?.session}</p><h2 className="font-headline-md text-headline-md font-bold">{ordered[0]?.lesson || ordered[0]?.session}</h2>{ordered[0]?.hanziTitle && <p className="font-hanzi-body text-primary">{ordered[0].hanziTitle}</p>}</div><span className="self-start text-xs rounded-full bg-surface-container px-3 py-1">{doneInSelected === ordered.length ? 'Đã nộp đủ các nhiệm vụ' : doneInSelected ? 'Đang thiếu bài' : 'Chưa hoàn thành'}</span></div></div>
        {ordered.map((item) => {
          const submission = submissions[item.id];
          return <section key={item.id} className="min-w-0 p-space-lg bg-surface-container-lowest border border-surface-container-high shadow-xs rounded-2xl flex flex-col gap-space-md">
            <div className="flex flex-wrap justify-between gap-4 border-b border-surface-container-high pb-5">
              <div className="flex min-w-0 gap-3">
                <span className={`material-symbols-outlined flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[26px] ${item.type === 'SGK' ? 'bg-teal-50 text-teal-700' : item.type === 'HOI_THOAI' ? 'bg-purple-50 text-purple-700' : 'bg-primary/10 text-primary'}`}>{item.type === 'SBT' ? 'quiz' : item.type === 'SGK' ? 'menu_book' : item.type === 'HOI_THOAI' ? 'videocam' : 'edit_note'}</span>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-lg">{item.title}</h3><span className={`rounded-full border px-3 py-0.5 text-xs font-bold ${item.type === 'SGK' ? 'border-teal-200 bg-teal-50 text-teal-800' : item.type === 'HOI_THOAI' ? 'border-purple-200 bg-purple-50 text-purple-800' : 'border-primary/20 bg-primary/10 text-primary'}`}>{item.type === 'SBT' ? 'Thang điểm 300' : item.type === 'SGK' ? 'Sách giáo khoa & Vở chữ Mễ' : labelFor(item.type)}</span><span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">{item.type === 'BO_SUNG' ? 'Bổ sung' : 'Bắt buộc'}</span></div>
                  <p className="text-sm text-on-surface-variant">{item.type === 'SBT' ? '27 câu trắc nghiệm + 3 câu tự luận; tổng 300 điểm.' : item.type === 'HOI_THOAI' ? 'Nộp video của 3 đoạn bài khóa.' : item.type === 'SGK' ? 'Nộp ảnh bài SGK và vở chữ Mễ.' : item.teacherNote || item.requirements[0]}</p>
                  <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-on-surface-variant"><span>▣ Hạn nộp: <strong className="text-on-surface">{item.dueDate || 'Chưa đặt'}</strong></span><span>{item.type === 'SBT' ? '27 câu trắc nghiệm (10đ/câu) + 3 câu tự luận (10đ/câu)' : item.type === 'HOI_THOAI' ? `Tiến độ: ${Object.keys(videos).length}/3 đoạn đã chọn` : item.type === 'SGK' ? 'Chấp nhận nhiều ảnh bài làm' : 'Trả lời bằng văn bản'}</span></p>
                </div>
              </div>
              <span className="h-fit shrink-0 rounded-full bg-surface-container px-3 py-1 text-sm font-semibold">{submission ? submission.status === 'GRADED' ? item.type === 'SBT' ? `Đã chấm: ${submission.total_score ?? '–'}/300` : 'Đã chấm' : submission.status === 'NEEDS_REVISION' ? 'Cần bổ sung / Sửa' : 'Đã nộp – chờ chấm' : 'Chưa nộp bài'}</span>
            </div>
            {item.requirements.length > 0 && <div className="rounded-xl bg-surface-container/40 p-3 text-sm"><strong>Yêu cầu bài tập:</strong> {item.requirements.join(' · ')}</div>}
            {submission ? <>
              <p className="text-sm">Đã lưu bài nộp lúc {submission.submitted_at ? new Date(submission.submitted_at).toLocaleString('vi-VN') : '—'}.</p>
              {submission.feedback && <p className="text-sm">Nhận xét giáo viên: {submission.feedback}</p>}
              {item.type === 'SBT' && submission.answers?.sbtAnswers && <details className="min-w-0 rounded-xl border border-surface-container-high bg-surface-container/40 p-4"><summary className="cursor-pointer font-semibold">Xem lại phiếu trả lời đã nộp</summary><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 27 }, (_, index) => index + 1).map((num) => <p key={num} className="rounded-lg bg-white p-2 text-sm">Câu {num}: <strong>{String((submission.answers?.sbtAnswers as Record<string, string>)[num] || '—')}</strong></p>)}</div>{[28,29,30].map((num) => <p key={num} className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-sm"><strong>Câu {num}:</strong> {String((submission.answers?.sbtAnswers as Record<string, string>)[num] || '—')}</p>)}</details>}
            </> : item.type === 'SBT' ? <>
              <button className="self-end bg-primary text-on-primary px-4 py-2 rounded-lg" onClick={() => setShowSbt((previous) => !previous)}>{showSbt ? 'Đóng bài làm' : 'Làm bài tập SBT (27 TN + 3 TL)'}</button>
              {showSbt && <>
                <div className="min-w-0 space-y-5 rounded-2xl border border-surface-container-high bg-surface-container/40 p-4 sm:p-5">
                  <div className="border-b border-surface-container-high pb-3"><h4 className="font-bold">Phiếu trả lời bài tập SBT {item.lesson}</h4><p className="text-sm text-on-surface-variant">Chọn đáp án cho 27 câu trắc nghiệm (10đ/câu) và điền câu trả lời cho 3 câu tự luận cuối.</p></div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><strong><span className="mr-2 rounded bg-primary px-2 py-1 text-white">I</span> Phần Trắc nghiệm (Câu 1 đến Câu 27 – 10 điểm/câu)</strong><span>Tổng: 270 điểm</span></div>
                  <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 27 }, (_, index) => index + 1).map((num) => {
                    return <div key={num} role="group" aria-label={`Câu ${num}`} className="flex min-w-0 flex-col gap-2 rounded-xl border border-surface-container-high bg-white p-3"><strong className="block text-sm">Câu {num}</strong>
                      <div className="grid grid-cols-4 gap-1">{(['A','B','C','D'] as const).map((choice) => <label key={choice} className={`cursor-pointer rounded py-1.5 text-center text-sm ${sbtAnswers[num] === choice ? 'bg-primary font-bold text-white' : 'bg-surface-container'}`}><input className="sr-only" type="radio" name={`sbt-${item.id}-${num}`} checked={sbtAnswers[num] === choice} onChange={() => { const next = { ...sbtAnswers, [num]: choice }; setSbtAnswers(next); saveTextDraft(item.id, next); }} />{choice}</label>)}</div>
                    </div>;
                  })}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-container-high pt-4 text-sm"><strong><span className="mr-2 rounded bg-secondary px-2 py-1 text-white">II</span> Phần Tự luận (Câu 28, 29, 30 – tối đa 10 điểm/câu)</strong><span>Tổng: 30 điểm</span></div>
                  <div className="grid gap-4">{[28,29,30].map((num) => {
                    return <label key={num} className="block min-w-0 rounded-xl border border-surface-container-high bg-white p-4 text-sm"><strong>Câu {num} (Tự luận):</strong><textarea rows={3} className="mt-3 block w-full min-w-0 resize-y rounded-xl border border-surface-container-high bg-surface p-3" placeholder={`Nhập câu trả lời câu ${num}`} value={sbtAnswers[num] || ''} onChange={(event) => { const next = { ...sbtAnswers, [num]: event.target.value }; setSbtAnswers(next); saveTextDraft(item.id, next); }} /></label>;
                  })}</div>
                  <div className="flex flex-wrap justify-end gap-2 border-t border-surface-container-high pt-5"><button className="rounded-lg bg-surface-container px-4 py-2" onClick={() => saveDraft(item)}>Lưu nháp</button><button disabled={busy || loading} className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-50" onClick={() => submit(item)}>{busy ? 'Đang nộp...' : 'Nộp bài SBT'}</button></div>
                  {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
                </div>
              </>}
            </> : item.type === 'SGK' ? <>
              <div className="flex justify-between gap-2 flex-wrap items-center"><strong className="text-sm">Tải ảnh bài tập SGK &amp; vở chữ Mễ ({sgkFiles.length} ảnh đã chọn):</strong><div className="flex gap-2 flex-wrap">{fileInput('VO_ME')}{fileInput('SGK')}</div></div>
              {sgkFiles.length ? <div className="grid md:grid-cols-2 gap-2">{sgkFiles.map(({ file, kind }, index) => <div key={`${file.name}-${index}`} className="text-sm border border-surface-container-high rounded-lg p-3 flex justify-between gap-2"><span>{kind === 'SGK' ? 'Ảnh SGK' : 'Ảnh vở chữ Mễ'}: {file.name}</span><button className="text-rose-700" onClick={() => setSgkFiles((prev) => prev.filter((_, i) => i !== index))}>Gỡ</button></div>)}</div> : <div className="text-center border border-dashed border-surface-container-high rounded-xl p-8 text-sm text-on-surface-variant">Chưa có ảnh bài tập SGK nào được chọn. Bấm nút “+ Thêm ảnh” ở trên để tải lên bài làm.</div>}
              <label className="text-xs text-on-surface-variant">Ghi chú hoặc lời nhắn thêm cho cô giáo (tùy chọn):<textarea className="block w-full mt-1 border border-surface-container-high rounded-lg p-2" placeholder="Ghi chú cho giáo viên" value={sgkNote} onChange={(event) => { setSgkNote(event.target.value); saveTextDraft(item.id, event.target.value); }} /></label>
              <button disabled={busy || loading} className="self-end px-4 py-2 bg-teal-600 text-white rounded-lg disabled:opacity-50" onClick={() => submit(item)}>{busy ? 'Đang nộp...' : 'Nộp bài SGK'}</button>
              {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
            </> : item.type === 'HOI_THOAI' ? <>
              <p className="text-sm font-semibold">Chi tiết ba đoạn bài khóa (Đã chọn {Object.keys(videos).length}/3 đoạn):</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{[1,2,3].map((num) => <div key={num} className="border border-surface-container-high rounded-xl p-4 text-sm"><div className="flex justify-between gap-2"><strong>Đoạn {num}</strong><span className="rounded-full bg-surface-container px-2">{videos[num] ? 'Đã chọn' : 'Chưa tải'}</span></div><p className="my-3 min-h-9 border-b border-surface-container-high pb-2 text-on-surface-variant break-words">{videos[num]?.name || item.dialogues?.find((dialogue) => dialogue.id === num)?.title || `Video đoạn ${num}`}</p><label className="block cursor-pointer rounded-lg bg-purple-600 p-2 text-center text-white">+ Tải video đoạn {num}<input className="sr-only" type="file" accept="video/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) setVideos((prev) => ({ ...prev, [num]: file })); }} /></label></div>)}</div>
              <button disabled={busy || loading} className="self-end px-4 py-2 bg-purple-600 text-white rounded-lg disabled:opacity-50" onClick={() => submit(item)}>{busy ? 'Đang nộp...' : 'Nộp video bài khóa'}</button>
              {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
            </> : <>
              <p className="text-sm">{item.teacherNote || item.requirements[0] || 'Bài bổ sung'}</p>
              <textarea rows={4} className="border rounded-lg p-2" placeholder="Nhập câu trả lời của bạn" value={extraText} onChange={(event) => { setExtraText(event.target.value); saveTextDraft(item.id, event.target.value); }} />
              <button disabled={busy || loading} className="self-end px-4 py-2 bg-primary text-on-primary rounded-lg disabled:opacity-50" onClick={() => submit(item)}>{busy ? 'Đang nộp...' : 'Nộp bài bổ sung'}</button>
              {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
            </>}
          </section>;
        })}
        {!ordered.some((item) => item.type === 'SGK') && <section className="flex min-w-0 flex-col gap-5 rounded-2xl border border-surface-container-high bg-white p-space-lg shadow-xs" aria-label="Bài tập SGK">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-container-high pb-5"><div className="flex min-w-0 items-start gap-3"><span className="material-symbols-outlined flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[26px] text-teal-700">menu_book</span><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">Bài tập SGK {ordered[0]?.lesson || 'buổi học'}</h3><span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-0.5 text-xs font-bold text-teal-800">Sách giáo khoa & Vở chữ Mễ</span><span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">Bắt buộc</span></div><p className="mt-1 text-sm text-on-surface-variant">Nộp ảnh bài SGK và vở chữ Mễ khi giáo viên giao phần này.</p></div></div><span className="rounded-full bg-surface-container px-3 py-1 text-sm font-semibold">Chưa được giao</span></div>
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">Tải ảnh bài tập SGK & vở chữ Mễ (0 ảnh đã chọn):</strong><div className="flex flex-wrap gap-2"><span className="rounded-lg bg-surface-container px-3 py-2 text-sm opacity-60">+ Thêm ảnh vở chữ Mễ</span><span className="rounded-lg bg-surface-container px-3 py-2 text-sm opacity-60">+ Thêm ảnh bài SGK</span></div></div>
          <div className="rounded-xl border border-dashed border-surface-container-high p-8 text-center text-sm text-on-surface-variant">Giáo viên chưa giao bài SGK cho buổi học này.</div>
          <div className="flex justify-end"><button type="button" disabled className="rounded-lg bg-teal-600 px-4 py-2 text-white opacity-50">Nộp bài SGK</button></div>
        </section>}
        {!ordered.some((item) => item.type === 'HOI_THOAI') && <section className="flex min-w-0 flex-col gap-5 rounded-2xl border border-surface-container-high bg-white p-space-lg shadow-xs" aria-label="Video bài khóa">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-container-high pb-5"><div className="flex min-w-0 items-start gap-3"><span className="material-symbols-outlined flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[26px] text-purple-700">videocam</span><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">Video ba đoạn bài khóa {ordered[0]?.lesson || 'buổi học'}</h3><span className="rounded-full border border-purple-200 bg-purple-50 px-3 py-0.5 text-xs font-bold text-purple-800">Video ba đoạn bài khóa</span><span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">Bắt buộc</span></div><p className="mt-1 text-sm text-on-surface-variant">Tải video của ba đoạn khi giáo viên giao phần này.</p></div></div><span className="rounded-full bg-surface-container px-3 py-1 text-sm font-semibold">Chưa được giao</span></div>
          <strong className="text-sm">Chi tiết ba đoạn bài khóa (Đã chọn 0/3 đoạn):</strong>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{[1, 2, 3].map((num) => <div key={num} className="rounded-xl border border-surface-container-high p-4 text-sm"><div className="flex justify-between gap-2"><strong>Đoạn {num}</strong><span className="rounded-full bg-surface-container px-2">Chưa tải</span></div><p className="my-3 border-b border-surface-container-high pb-2 text-on-surface-variant">Giáo viên chưa giao video đoạn {num}.</p><button type="button" disabled className="w-full rounded-lg bg-purple-600 p-2 text-white opacity-50">+ Tải video Đoạn {num}</button></div>)}</div>
          <div className="flex justify-end"><button type="button" disabled className="rounded-lg bg-purple-600 px-4 py-2 text-white opacity-50">Nộp video bài khóa</button></div>
        </section>}
      </>}
    </div>
  );
};
