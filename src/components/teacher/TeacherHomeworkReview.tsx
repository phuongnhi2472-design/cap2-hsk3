import React, { useEffect, useState } from 'react';
import type { HomeworkAssignment, UserAccount } from '../../types';
import { supabase } from '../../lib/supabase';
import { importSbtAnswerKey, type SbtAnswerKey } from '../../utils/importSbtAnswerKey';

type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  answers: Record<string, any> | null;
  status: string;
  submitted_at: string | null;
  total_score: number | null;
  feedback: string | null;
};
interface Props { assignments: HomeworkAssignment[]; students: UserAccount[] }

export const TeacherHomeworkReview: React.FC<Props> = ({ assignments, students }) => {
  const [items, setItems] = useState<Submission[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [searchStudent, setSearchStudent] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'GRADED' | 'PENDING' | 'MISSING'>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [essayScores, setEssayScores] = useState<Record<number, string>>({ 28: '', 29: '', 30: '' });
  const [answerKeys, setAnswerKeys] = useState<Record<string, SbtAnswerKey>>({});
  const [keyPreview, setKeyPreview] = useState<{ assignmentId: string; key: SbtAnswerKey } | null>(null);
  const [mcqResult, setMcqResult] = useState<{ submissionId: string; correct: number; score: number } | null>(null);
  const [feedback, setFeedback] = useState('');
  const [essayComments, setEssayComments] = useState<Record<number, string>>({});
  const [reviewOutcome, setReviewOutcome] = useState<'PASS' | 'REVISE'>('PASS');
  const [videoReviews, setVideoReviews] = useState<Record<number, { result: 'PASS' | 'REVISE'; comment: string }>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = async () => {
    const { data, error } = await supabase.from('submissions')
      .select('id, assignment_id, student_id, answers, status, submitted_at, total_score, feedback')
      .order('submitted_at', { ascending: false });
    if (error) setMessage(`Không thể tải bài nộp: ${error.message}`);
    else setItems((data || []) as Submission[]);
  };
  useEffect(() => { void refresh(); }, []);
  useEffect(() => {
    let active = true;
    supabase.from('sbt_answer_keys').select('assignment_id, answers').then(({ data, error }) => {
      if (error) { setMessage(`Không thể tải đáp án: ${error.message}`); return; }
      if (active) setAnswerKeys(Object.fromEntries((data || []).map((row) => [row.assignment_id, row.answers as SbtAnswerKey])));
    });
    return () => { active = false; };
  }, []);

  const uploadAnswerKey = async (assignmentId: string, file?: File) => {
    if (!file) return;
    try { setMessage(''); setKeyPreview({ assignmentId, key: await importSbtAnswerKey(file) }); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Không đọc được file đáp án.'); }
  };

  const saveAnswerKey = async () => {
    if (!keyPreview || busy) return;
    setBusy(true);
    const { error } = await supabase.from('sbt_answer_keys').upsert({
      assignment_id: keyPreview.assignmentId, answers: keyPreview.key, updated_at: new Date().toISOString(),
    });
    if (error) setMessage(`Không thể lưu đáp án: ${error.message}`);
    else {
      setAnswerKeys((prev) => ({ ...prev, [keyPreview.assignmentId]: keyPreview.key }));
      setKeyPreview(null);
      setMcqResult(null);
      setMessage('Đã lưu đáp án cho bài tập. Mỗi bài nộp của học viên sẽ dùng bộ đáp án này.');
    }
    setBusy(false);
  };

  const gradeMcq = (item: Submission) => {
    const key = answerKeys[item.assignment_id];
    if (!key) { setMessage('Hãy tải đáp án cho bài tập này trước khi chấm.'); return; }
    const answers = item.answers?.sbtAnswers as Record<string, string> | undefined;
    if (!answers) { setMessage('Bài nộp chưa có câu trả lời trắc nghiệm.'); return; }
    const correct = Array.from({ length: 27 }, (_, i) => i + 1)
      .filter((number) => (answers[number] || '').trim().toUpperCase() === key[number]).length;
    setMcqResult({ submissionId: item.id, correct, score: correct * 10 });
    setMessage(`Đã đối chiếu ${correct}/27 câu. Hãy chấm thủ công câu 28–30 trước khi lưu kết quả.`);
  };

  const openFile = async (path: string) => {
    const { data, error } = await supabase.storage.from('homework-files').createSignedUrl(path, 60);
    if (error || !data?.signedUrl) { setMessage(`Không thể mở tệp: ${error?.message || 'Không có quyền truy cập.'}`); return; }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const saveGrade = async (item: Submission, type: HomeworkAssignment['type']) => {
    if (busy) return;
    if (type === 'HOI_THOAI') {
      const videos = Array.isArray(item.answers?.files) ? item.answers.files : [];
      if (videos.some((_: unknown, index: number) => !videoReviews[index + 1]?.result)) {
        setMessage('Hãy đánh giá từng video trước khi lưu kết quả.'); return;
      }
      if (Object.values(videoReviews).some((review) => review.result === 'REVISE') && reviewOutcome !== 'REVISE') {
        setMessage('Có video cần sửa. Hãy chọn “Cần làm lại / Sửa” cho đánh giá chung.'); return;
      }
    }
    const essayValues = [28, 29, 30].map((number) => Number(essayScores[number]));
    if (type === 'SBT' && (!mcqResult || mcqResult.submissionId !== item.id)) {
      setMessage('Hãy bấm “Chấm trắc nghiệm” trước khi lưu kết quả.'); return;
    }
    if (type === 'SBT' && [28, 29, 30].some((number, index) => essayScores[number]?.trim() === '' ||
      !Number.isFinite(essayValues[index]) || essayValues[index] < 0 || essayValues[index] > 10)) {
      setMessage('Nhập điểm riêng cho câu 28, 29 và 30 (mỗi câu 0–10 điểm).'); return;
    }
    const essayTotal = essayValues.reduce((sum, value) => sum + value, 0);
    setBusy(true); setMessage('');
    const { error } = await supabase.from('submissions').update({
      teacher_score: type === 'SBT' ? essayTotal : null,
      total_score: type === 'SBT' ? mcqResult!.score + essayTotal : null,
      ...(type === 'SBT' ? { answers: { ...item.answers, grading: {
        mcqCorrectCount: mcqResult!.correct, mcqScore: mcqResult!.score,
        essayScores: { 28: essayValues[0], 29: essayValues[1], 30: essayValues[2] },
        essayComments,
      }, review: { result: reviewOutcome } } } : { answers: { ...item.answers, review: { result: reviewOutcome, videoReviews } } }),
      feedback: feedback.trim(),
      status: 'GRADED',
      graded_at: new Date().toISOString(),
    }).eq('id', item.id).select('id').single();
    if (error) setMessage(`Không thể lưu kết quả: ${error.message}`);
    else { await refresh(); setMessage('Đã lưu điểm và nhận xét cho học viên.'); setSelectedId(null); setMcqResult(null); }
    setBusy(false);
  };

  const lessonKey = (assignment: HomeworkAssignment) => assignment.sessionId ||
    (assignment.lessonNumber ? `lesson-${assignment.lessonNumber}` : assignment.lesson || assignment.id);
  const lessonNumber = (assignment: HomeworkAssignment) => assignment.lessonNumber ||
    Number((`${assignment.lesson} ${assignment.title}`.match(/bài\s*0*(\d+)/i) || [])[1]) || 0;
  const typeOrder: Record<HomeworkAssignment['type'], number> = { SBT: 0, SGK: 1, HOI_THOAI: 2, BO_SUNG: 3 };
  const lessonGroups = Array.from(new Set(assignments.map(lessonKey))).map((key) => ({
    key, assignments: assignments.filter((assignment) => lessonKey(assignment) === key)
      .sort((a, b) => typeOrder[a.type] - typeOrder[b.type]),
  })).sort((a, b) => lessonNumber(a.assignments[0]) - lessonNumber(b.assignments[0]) || a.key.localeCompare(b.key, 'vi'));
  const typeLabel: Record<HomeworkAssignment['type'], string> = {
    SBT: 'SBT (300đ)', SGK: 'SGK', HOI_THOAI: 'Video bài khóa', BO_SUNG: 'Bài bổ sung',
  };
  const sectionColor: Record<HomeworkAssignment['type'], string> = {
    SBT: 'bg-blue-600', SGK: 'bg-teal-600', HOI_THOAI: 'bg-purple-600', BO_SUNG: 'bg-amber-600',
  };
  const currentGroup = lessonGroups.find((group) => group.key === selectedLesson);
  const classStudents = students.filter((student) => student.role === 'STUDENT' && student.status === 'ACTIVE');
  const currentSubmissions = currentGroup ? items.filter((item) => currentGroup.assignments.some((assignment) => assignment.id === item.assignment_id)) : [];
  const submissionsForStudent = (studentId: string) => currentSubmissions.filter((item) => item.student_id === studentId);
  const studentGradeStatus = (studentId: string) => {
    const submitted = submissionsForStudent(studentId);
    if (!submitted.length) return 'MISSING';
    return currentGroup && submitted.length === currentGroup.assignments.length && submitted.every((item) => item.status === 'GRADED') ? 'GRADED' : 'PENDING';
  };
  const gradedStudents = classStudents.filter((student) => student.supabaseId && studentGradeStatus(student.supabaseId) === 'GRADED').length;
  const visibleStudents = classStudents.filter((student) => {
    const query = searchStudent.trim().toLowerCase();
    return (!query || `${student.name} ${student.id}`.toLowerCase().includes(query)) &&
      (statusFilter === 'ALL' || (student.supabaseId && studentGradeStatus(student.supabaseId) === statusFilter));
  });
  const studentDetail = classStudents.find((student) => student.supabaseId === selectedStudent);

  return <div className="flex flex-col gap-5 pb-12">
    <header className="p-6 md:p-8 bg-surface-container-lowest border border-surface-container-high/60 rounded-2xl shadow-sm flex items-center justify-between gap-4">
      <div><p className="inline-flex px-3 py-1 rounded-full bg-primary text-white text-xs font-bold">CỔNG CHẤM BÀI & TRẢ KẾT QUẢ HSK3</p><h1 className="mt-2 text-2xl md:text-3xl font-bold text-primary">Chấm bài và trả kết quả theo bài học</h1><p className="mt-2 text-sm text-secondary">Chọn bài học để quản lý bài tập và chấm bài nộp của từng học viên trong lớp.</p></div>
      <button className="px-3 py-2 bg-surface-container rounded-lg shrink-0" onClick={() => void refresh()}>Tải lại</button>
    </header>
    {message && <p role="status" className="p-3 bg-surface-container rounded-lg">{message}</p>}
    {!currentGroup && <section className="space-y-4">
      <h2 className="text-xl font-bold text-primary">Danh sách bài học giảng dạy ({lessonGroups.length} bài)</h2>
      {!lessonGroups.length && <p className="p-5 bg-white rounded-xl border">Chưa có bài tập được công bố. Bài học sẽ xuất hiện khi giáo viên giao bài tập.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{lessonGroups.map((group) => {
        const graded = classStudents.filter((student) => student.supabaseId && group.assignments.every((assignment) =>
          items.some((item) => item.student_id === student.supabaseId && item.assignment_id === assignment.id && item.status === 'GRADED'))).length;
        return <button key={group.key} type="button" onClick={() => { setSelectedLesson(group.key); setSelectedStudent(null); }} className="p-6 rounded-2xl border border-surface-container-high/60 bg-white text-left hover:border-primary shadow-sm space-y-3 min-h-[245px] flex flex-col">
          <span className="self-start px-2 py-1 rounded bg-primary text-white text-xs font-bold">BÀI {String(lessonNumber(group.assignments[0])).padStart(2, '0')}</span>
          <h3 className="text-lg font-bold text-primary">{group.assignments[0].lesson || `Bài ${group.assignments[0].lessonNumber || group.assignments[0].title}`}</h3>
          <div className="flex flex-wrap gap-1">{group.assignments.map((assignment) => <span key={assignment.id} className="px-2 py-1 rounded bg-surface-container text-xs font-semibold text-primary">{typeLabel[assignment.type]}</span>)}</div>
          <div className="mt-auto pt-3 border-t border-surface-container-high/60 w-full"><p className="text-sm">Tiến độ chấm lớp: <strong>{graded}/{classStudents.length} học viên</strong></p>
          <div className="h-1.5 bg-surface-container-high rounded-full my-2"><div className="h-full bg-emerald-600 rounded-full" style={{ width: `${classStudents.length ? graded / classStudents.length * 100 : 0}%` }} /></div>
          <p className="font-semibold text-primary">Vào trang quản lý →</p></div>
        </button>;
      })}</div>
    </section>}
    {currentGroup && <>
      <section className="p-6 md:p-8 rounded-2xl border border-surface-container-high/60 bg-white shadow-sm space-y-4">
        <button type="button" onClick={() => { setSelectedLesson(null); setSelectedStudent(null); }} className="text-secondary font-semibold">← Danh sách bài học</button>
        <h2 className="text-2xl font-bold text-primary">{currentGroup.assignments[0].lesson || `Bài ${currentGroup.assignments[0].lessonNumber}`}</h2>
        <p className="text-secondary">Quản lý bài tập và chấm bài nộp của học viên.</p>
        <div className="grid gap-3 sm:grid-cols-3"><div className="p-4 rounded-xl bg-surface-container-low"><p className="text-xs uppercase text-secondary">Tổng số học viên lớp</p><strong className="text-xl">{classStudents.length} học viên</strong></div><div className="p-4 rounded-xl bg-emerald-50"><p className="text-xs uppercase text-emerald-700">Đã chấm xong</p><strong className="text-xl">{gradedStudents} học viên</strong></div><div className="p-4 rounded-xl bg-amber-50"><p className="text-xs uppercase text-amber-700">Chờ chấm / chưa nộp</p><strong className="text-xl">{classStudents.length - gradedStudents} học viên</strong></div></div>
      </section>
      {!selectedStudent && <>
        <section className="p-6 bg-white border border-surface-container-high/60 shadow-sm rounded-2xl space-y-4">
          <h2 className="text-xl font-bold text-primary">Phần 1 · Danh sách bài tập cần quản lý ({currentGroup.assignments.length} bài)</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{currentGroup.assignments.map((assignment) => <div key={assignment.id} className="p-4 bg-surface-container-low border border-surface-container-high/50 rounded-xl space-y-2">
            <span className="text-xs font-bold bg-primary text-white rounded px-2 py-1">{typeLabel[assignment.type]}</span><h3 className="font-bold text-primary">{assignment.title}</h3>
            <p className="text-sm text-secondary">{items.filter((item) => item.assignment_id === assignment.id).length} bài đã nộp</p>
            {assignment.type === 'SBT' && <label className="block cursor-pointer p-2 bg-white rounded-lg border text-sm font-semibold">{answerKeys[assignment.id] ? 'Đã có đáp án · Thay file .xlsx' : 'Tải file đáp án .xlsx'}
              <input type="file" accept=".xlsx" className="sr-only" onChange={(event) => { void uploadAnswerKey(assignment.id, event.target.files?.[0]); event.target.value = ''; }} />
            </label>}
          </div>)}</div>
          {keyPreview && <div className="p-3 rounded-xl border border-primary flex flex-col gap-2"><strong>Xem trước đáp án: {currentGroup.assignments.find((assignment) => assignment.id === keyPreview.assignmentId)?.title}</strong>
            <p className="text-sm">Đủ 27 câu · {Array.from({ length: 5 }, (_, i) => `Câu ${i + 1}: ${keyPreview.key[i + 1]}`).join(' · ')}...</p>
            <div className="flex gap-2"><button onClick={() => setKeyPreview(null)} className="px-3 py-2 border rounded-lg">Hủy</button><button disabled={busy} onClick={() => void saveAnswerKey()} className="px-3 py-2 bg-primary text-on-primary rounded-lg">Lưu đáp án cho bài tập</button></div></div>}
        </section>
        <section className="p-6 bg-white border border-surface-container-high/60 shadow-sm rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold text-primary">Phần 2 · Danh sách học viên ({classStudents.length} học viên)</h2>
            <div className="flex gap-2"><input placeholder="Tìm tên, mã học viên..." value={searchStudent} onChange={(event) => setSearchStudent(event.target.value)} className="p-2 rounded-lg border" />
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="p-2 rounded-lg border"><option value="ALL">Tất cả trạng thái</option><option value="GRADED">Đã chấm</option><option value="PENDING">Chờ chấm</option><option value="MISSING">Chưa nộp</option></select></div></div>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-surface-container-low text-left text-secondary"><tr><th className="p-3">Mã học viên</th><th className="p-3">Họ tên</th>{currentGroup.assignments.map((assignment) => <th key={assignment.id} className="p-3">{assignment.type === 'HOI_THOAI' ? 'Video bài khóa (3 đoạn)' : typeLabel[assignment.type]}</th>)}<th className="p-3">Tình trạng chung</th><th className="p-3">Xem bài nộp</th></tr></thead>
            <tbody>{visibleStudents.map((student) => <tr key={student.id} className="border-b border-surface-container-high/50 hover:bg-surface-container-low/40"><td className="p-3 font-semibold">{student.id}</td><td className="p-3 font-semibold text-primary">{student.name}</td>
              {currentGroup.assignments.map((assignment) => { const submission = items.find((item) => item.student_id === student.supabaseId && item.assignment_id === assignment.id); return <td key={assignment.id} className="p-3">{!submission ? <em className="text-secondary">Chưa nộp</em> : submission.status === 'GRADED' ? <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 font-semibold">{assignment.type === 'SBT' && submission.total_score != null ? `${submission.total_score}/300đ` : 'Đã chấm'}</span> : <span className="px-2 py-1 rounded bg-blue-50 text-blue-800 font-semibold">Đã nộp · Chờ chấm</span>}</td>; })}
              <td className="p-3"><span className={`px-2 py-1 rounded font-semibold ${student.supabaseId && studentGradeStatus(student.supabaseId) === 'GRADED' ? 'bg-emerald-50 text-emerald-800' : student.supabaseId && studentGradeStatus(student.supabaseId) === 'PENDING' ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-800'}`}>{student.supabaseId && studentGradeStatus(student.supabaseId) === 'GRADED' ? 'Đã hoàn thành' : student.supabaseId && studentGradeStatus(student.supabaseId) === 'PENDING' ? 'Chờ chấm / thiếu bài' : 'Chưa nộp'}</span></td>
              <td className="p-3"><button className="px-3 py-2 rounded-lg bg-primary text-on-primary font-semibold" onClick={() => setSelectedStudent(student.supabaseId || '')}>Xem bài nộp →</button></td></tr>)}</tbody></table></div>
        </section>
      </>}
      {selectedStudent && <section className="space-y-4"><button onClick={() => { setSelectedStudent(null); setSelectedId(null); }} className="text-secondary font-semibold">← Quay lại danh sách học viên</button>
        <h2 className="text-xl font-bold text-primary">Bài nộp của {studentDetail?.name || 'học viên'}</h2>
        {!submissionsForStudent(selectedStudent).length && <p className="p-5 bg-white border rounded-xl">Học viên chưa nộp bài tập nào của bài học này.</p>}
    </section>}
    </>}
    {(selectedStudent ? submissionsForStudent(selectedStudent) : []).map((item) => {
      const assignment = assignments.find((a) => a.id === item.assignment_id);
      if (!assignment) return null;
      const student = students.find((s) => s.supabaseId === item.student_id);
      const answers = item.answers || {};
      const files = Array.isArray(answers.files) ? answers.files as { path: string; name: string; kind: string }[] : [];
      return <section key={item.id} className="overflow-hidden bg-white border border-surface-container-high/70 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low px-5 py-4">
          <div className="flex items-center gap-3"><span className={`rounded-lg px-3 py-2 font-bold text-white ${sectionColor[assignment.type]}`}>{typeOrder[assignment.type] + 1}</span><div><h2 className="font-bold text-primary">{assignment.title}</h2><p className="text-sm text-secondary">{typeLabel[assignment.type]} · {item.submitted_at ? new Date(item.submitted_at).toLocaleString('vi-VN') : ''}</p></div></div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${item.status === 'GRADED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{item.status === 'GRADED' ? answers.review?.result === 'REVISE' ? 'Đã chấm · Cần sửa' : 'Đã chấm' : 'Chờ chấm'}</span>
        </div>
        <div className="flex flex-col gap-4 p-5">
        {assignment.type === 'SBT' && <div className="space-y-4 text-sm">
          <div className="rounded-xl bg-surface-container-low p-4"><h3 className="mb-3 font-bold">Phần I · 27 câu trắc nghiệm (270 điểm)</h3><div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-9">{Array.from({ length: 27 }, (_, i) => <div key={i} className="rounded-lg bg-white p-2">Câu {i + 1}: <strong>{answers.sbtAnswers?.[i + 1] || '—'}</strong></div>)}</div></div>
          <div className="space-y-3"><h3 className="font-bold">Phần II · 3 câu tự luận (30 điểm)</h3>{[28, 29, 30].map((num) => <div key={num} className="rounded-xl bg-surface-container-low p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong>Câu {num} · tối đa 10 điểm</strong>{selectedId === item.id && <label className="font-semibold">Điểm <input type="number" min={0} max={10} step="0.5" value={essayScores[num] || ''} onChange={(event) => setEssayScores((prev) => ({ ...prev, [num]: event.target.value }))} className="ml-2 w-20 rounded-lg border bg-white p-2" /> /10</label>}{item.status === 'GRADED' && <strong>{answers.grading?.essayScores?.[num] ?? '—'}/10</strong>}</div><div className="mt-3 rounded-lg bg-white p-3 whitespace-pre-wrap break-words">{answers.sbtAnswers?.[num] || '—'}</div>{selectedId === item.id && <input value={essayComments[num] || ''} onChange={(event) => setEssayComments((prev) => ({ ...prev, [num]: event.target.value }))} placeholder={`Nhận xét riêng câu ${num} (tùy chọn)`} className="mt-3 w-full rounded-lg border bg-white p-2" />}{item.status === 'GRADED' && answers.grading?.essayComments?.[num] && <p className="mt-2">Nhận xét: {answers.grading.essayComments[num]}</p>}</div>)}</div>
        </div>}
        {answers.note && <p className="rounded-lg bg-surface-container-low p-3 text-sm">Ghi chú SGK: {answers.note}</p>}
        {answers.text && <p className="whitespace-pre-wrap rounded-lg bg-surface-container-low p-3 text-sm">Bài làm bổ sung: {answers.text}</p>}
        {!!files.length && <div className={`grid gap-3 ${assignment.type === 'HOI_THOAI' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>{files.map((file, index) => <div key={`${file.path}-${index}`} className="rounded-xl bg-surface-container-low p-4 text-sm"><p className="font-semibold">{assignment.type === 'HOI_THOAI' ? `Đoạn ${index + 1}` : file.kind === 'SGK' ? 'Ảnh bài SGK' : 'Ảnh vở chữ Mễ'}</p><button className="mt-2 w-full rounded-lg border bg-white p-3 text-left font-semibold text-primary hover:underline break-all" onClick={() => void openFile(file.path)}>{assignment.type === 'HOI_THOAI' ? '▶' : '▣'} {file.name} · Xem tệp</button>{selectedId === item.id && assignment.type === 'HOI_THOAI' && <div className="mt-3 space-y-2"><div className="flex gap-3"><label><input type="radio" name={`video-${item.id}-${index}`} checked={videoReviews[index + 1]?.result === 'PASS'} onChange={() => setVideoReviews((prev) => ({ ...prev, [index + 1]: { result: 'PASS', comment: prev[index + 1]?.comment || '' } }))} /> Đạt</label><label><input type="radio" name={`video-${item.id}-${index}`} checked={videoReviews[index + 1]?.result === 'REVISE'} onChange={() => setVideoReviews((prev) => ({ ...prev, [index + 1]: { result: 'REVISE', comment: prev[index + 1]?.comment || '' } }))} /> Cần sửa</label></div><input className="w-full rounded-lg border p-2" placeholder="Nhận xét đoạn này" value={videoReviews[index + 1]?.comment || ''} onChange={(event) => setVideoReviews((prev) => ({ ...prev, [index + 1]: { result: prev[index + 1]?.result || 'PASS', comment: event.target.value } }))} /></div>}{item.status === 'GRADED' && answers.review?.videoReviews?.[index + 1] && <p className="mt-2">{answers.review.videoReviews[index + 1].result === 'PASS' ? 'Đạt' : 'Cần sửa'} · {answers.review.videoReviews[index + 1].comment}</p>}</div>)}</div>}
        {answers.grading && <p className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Trắc nghiệm: {answers.grading.mcqCorrectCount}/27 ({answers.grading.mcqScore}/270 điểm) · Tự luận: {item.total_score! - answers.grading.mcqScore}/30 điểm · Tổng: {item.total_score}/300 điểm</p>}
        {item.feedback && <p className="rounded-lg bg-surface-container-low p-3 text-sm">Nhận xét đã lưu: {item.feedback}</p>}
        {item.status !== 'GRADED' && <>
          <button className="self-start bg-primary text-white px-4 py-2 rounded-lg font-semibold" onClick={() => { setSelectedId(selectedId === item.id ? null : item.id); setEssayScores({ 28: '', 29: '', 30: '' }); setEssayComments({}); setVideoReviews({}); setReviewOutcome('PASS'); setMcqResult(null); setFeedback(''); }}>Chấm và nhận xét</button>
          {selectedId === item.id && <div className="flex flex-col gap-2">
            {assignment.type === 'SBT' && <div className="flex flex-col gap-2">
              <button className="self-start px-3 py-2 bg-primary text-on-primary rounded-lg" onClick={() => gradeMcq(item)}>Chấm trắc nghiệm theo đáp án của bài tập</button>
              {mcqResult?.submissionId === item.id && <p className="font-semibold">Trắc nghiệm: {mcqResult.correct}/27 câu đúng · {mcqResult.score}/270 điểm</p>}
            </div>}
            {assignment.type !== 'SBT' && <div className="flex flex-wrap gap-4 text-sm font-semibold"><label><input type="radio" checked={reviewOutcome === 'PASS'} onChange={() => setReviewOutcome('PASS')} /> Hoàn thành / Đạt</label><label><input type="radio" checked={reviewOutcome === 'REVISE'} onChange={() => setReviewOutcome('REVISE')} /> Cần làm lại / Sửa</label></div>}
            <textarea rows={3} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Nhận xét cho học viên" className="border rounded-lg p-2" />
            {message && <p role="status" className="rounded-lg bg-surface-container p-3 text-sm">{message}</p>}
            <button disabled={busy} className="self-end bg-primary text-on-primary px-4 py-2 rounded-lg disabled:opacity-50" onClick={() => void saveGrade(item, assignment.type)}>Lưu kết quả</button>
          </div>}
        </>}
        </div>
      </section>;
    })}
  </div>;
};
