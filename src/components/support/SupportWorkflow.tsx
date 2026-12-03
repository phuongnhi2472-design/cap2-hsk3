import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { UserAccount } from '../../types';
import type { LessonSession, StudentInquiry } from '../../types';
import { StudentInquiries } from '../student/StudentInquiries';

const CLASS_ID = 'daca9d89-66d0-4ae9-8da7-a5187207184e';
type Request = {
  id: string; student_id: string; class_id: string; title: string; details: string;
  status: 'WAITING' | 'ANSWERED' | 'PLAN_NEEDED'; teacher_reply: string | null;
  created_at: string;
  topic_context?: string | null; attachment_name?: string | null;
};
type Plan = {
  id: string; request_id: string; student_id: string; class_id: string;
  title: string; baseline: string; target: string; activities: string; task_prompt: string | null;
  material_url: string | null; material_note: string | null; zoom_url: string | null; zoom_at: string | null;
  review_date: string; status: 'PENDING_APPROVAL' | 'REJECTED' | 'ACTIVE' | 'COMPLETED' | 'ADJUSTMENT';
  manager_note: string | null; reviewed_result: string | null; outcome: 'MET' | 'NOT_MET' | null;
};
type Report = { id: string; plan_id: string; student_id: string; report: string; created_at: string };
type Attendance = { student_id: string; status: string };
type SubmissionSummary = { student_id: string; status: string; total_score: number | null };

export const SupportWorkflow: React.FC<{
  user: UserAccount;
  accounts: UserAccount[];
  sessions?: LessonSession[];
  onNavigatePlan?: () => void;
  view: 'inquiries' | 'plans';
}> = ({ user, accounts, sessions = [], onNavigatePlan, view }) => {
  const [requests, setRequests] = useState<Request[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionSummary[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [reply, setReply] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Record<string, Partial<Plan>>>({});
  const [selectedActivities, setSelectedActivities] = useState<Record<string, { material: boolean; exercise: boolean; zoom: boolean }>>({});
  const [reportText, setReportText] = useState<Record<string, string>>({});
  const [evaluation, setEvaluation] = useState<Record<string, string>>({});
  const [managerNote, setManagerNote] = useState<Record<string, string>>({});
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user.supabaseId) return;
    const [r, p, s] = await Promise.all([
      supabase.from('support_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('support_workflow_plans').select('*').order('created_at', { ascending: false }),
      supabase.from('support_reports').select('*').order('created_at', { ascending: false }),
    ]);
    const error = r.error || p.error || s.error;
    if (error) { setMessage(`Không tải được dữ liệu hỗ trợ: ${error.message}. Hãy chạy migration support_workflow trong Supabase.`); return; }
    setRequests((r.data || []) as Request[]);
    setPlans((p.data || []) as Plan[]);
    setReports((s.data || []) as Report[]);
    if (user.role !== 'STUDENT') {
      const [a, grades] = await Promise.all([
        supabase.from('attendance').select('student_id, status'),
        supabase.from('submissions').select('student_id, status, total_score'),
      ]);
      if (a.error || grades.error) setMessage(`Không tải được một phần minh chứng học tập: ${a.error?.message || grades.error?.message}`);
      else { setAttendance((a.data || []) as Attendance[]); setSubmissions((grades.data || []) as SubmissionSummary[]); }
    }
  }, [user.supabaseId]);
  useEffect(() => { void load(); }, [load]);

  const action = async (run: () => PromiseLike<{ error: { message: string } | null }>, success: string) => {
    if (busy) return;
    setBusy(true); setMessage('');
    try {
      const result = await run();
      if (result.error) throw new Error(result.error.message);
      await load(); setMessage(success);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không lưu được.');
    } finally { setBusy(false); }
  };
  const nameOf = (id: string) => accounts.find((item) => item.supabaseId === id)?.name || id;
  const statusOf = (value: string) => ({ WAITING: 'Chờ giáo viên', ANSWERED: 'Đã giải đáp', PLAN_NEEDED: 'Cần kế hoạch', PENDING_APPROVAL: 'Chờ quản lý duyệt', REJECTED: 'Cần sửa đề xuất', ACTIVE: 'Đang thực hiện', COMPLETED: 'Đã đạt mục tiêu', ADJUSTMENT: 'Cần điều chỉnh' } as Record<string, string>)[value] || value;
  const inputClass = 'w-full rounded-lg border border-outline-variant bg-white p-2 text-sm';
  const activityTypes = (key: string, plan?: Plan) => selectedActivities[key] || {
    material: !!plan?.material_url, exercise: !!plan?.task_prompt, zoom: !!plan?.zoom_url,
  };
  const updateActivity = (key: string, type: 'material' | 'exercise' | 'zoom', checked: boolean, plan?: Plan) =>
    setSelectedActivities(previous => ({ ...previous, [key]: { ...activityTypes(key, plan), [type]: checked } }));
  const validLink = (value: string) => {
    try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch { return false; }
  };

  if (user.role === 'STUDENT' && view === 'inquiries') {
    const inquiries: StudentInquiry[] = requests.map(item => ({
      id: item.id, topicContext: item.topic_context || 'Chung về kiến thức HSK3',
      categoryBadge: item.status === 'WAITING' ? 'Mới gửi' : 'Đã phản hồi',
      title: item.title, studentQuestion: item.details,
      studentAskedAt: new Date(item.created_at).toLocaleString('vi-VN'),
      attachmentName: item.attachment_name || undefined,
      status: item.status === 'WAITING' ? 'WAITING_TEACHER' : 'RESOLVED',
      teacherResponse: item.teacher_reply ? {
        teacherName: 'Giáo viên phụ trách', respondedAt: 'Đã phản hồi', content: item.teacher_reply,
        ...(plans.some(p => p.request_id === item.id) ? { actionPlan: {
          title: 'Kế hoạch hỗ trợ', desc: 'Xem kế hoạch đã được duyệt', planId: plans.find(p => p.request_id === item.id)!.id,
        } } : {}),
      } : undefined,
    }));
    return <div>
      {message && <p role="alert" className="mb-3 rounded-lg bg-blue-50 p-3 text-sm">{message}</p>}
      <StudentInquiries inquiries={inquiries} currentUser={user} sessions={sessions}
        onNavigatePlan={() => onNavigatePlan?.()}
        onAddInquiry={async inquiry => {
          const { error } = await supabase.from('support_requests').insert({
            student_id: user.supabaseId, class_id: CLASS_ID, title: inquiry.title,
            details: inquiry.studentQuestion, topic_context: inquiry.topicContext,
            attachment_name: inquiry.attachmentName || null,
          });
          if (error) throw error;
          await load();
        }}
        onEditInquiry={async (id, updated) => {
          const { error } = await supabase.from('support_requests').update({
            title: updated.title, details: updated.studentQuestion, topic_context: updated.topicContext,
          }).eq('id', id).select('id').single();
          if (error) throw error;
          await load();
        }}
        onDeleteInquiry={async id => {
          const { error } = await supabase.from('support_requests').delete().eq('id', id).select('id').single();
          if (error) throw error;
          await load();
        }} />
    </div>;
  }

  if (user.role === 'STUDENT' && view === 'plans' && plans.length === 0) {
    return <div className="flex w-full pb-space-xl"><div className="bg-surface-container-lowest rounded-2xl p-space-xl shadow-sm border border-surface-container-high/60 flex flex-col items-center justify-center text-center gap-space-md py-16 w-full">
      <span className="material-symbols-outlined text-[36px] text-secondary">record_voice_over</span>
      <h2 className="font-headline-md text-headline-md text-primary font-bold">Chưa có kế hoạch hỗ trợ 1-1</h2>
      <p className="font-body-md text-body-md text-on-surface-variant max-w-md">Kế hoạch được quản lý phê duyệt sẽ hiển thị tại đây.</p>
      {message && <p role="alert" className="text-red-700">{message}</p>}
    </div></div>;
  }

  if (user.role === 'TEACHER' && view === 'inquiries') {
    const selected = requests.find(item => item.id === selectedRequestId) || requests[0];
    return <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container">
      <span className="px-2 py-0.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md">KÊNH GIẢI ĐÁP HỌC VỤ 1-1</span>
      <h2 className="font-headline-lg text-headline-lg text-primary mt-1">Giải đáp câu hỏi & Tháo gỡ khó khăn</h2>
      <p className="font-body-md text-body-md text-secondary mb-space-md">Xem thắc mắc của học viên, phản hồi hoặc chuyển sang kế hoạch hỗ trợ.</p>
      {message && <p role="status" className="mb-3 rounded-lg bg-blue-50 p-3 text-sm">{message}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <div className="lg:col-span-5 flex flex-col gap-2">
          <strong className="text-primary text-sm">Hộp thư thắc mắc:</strong>
          {requests.length === 0 && <p className="rounded-xl bg-surface-container-low p-5 text-sm">Chưa có phản hồi nào.</p>}
          {requests.map(item => <button key={item.id} type="button" onClick={() => setSelectedRequestId(item.id)}
            className={`text-left p-3 rounded-xl border transition-all ${selected?.id === item.id ? 'bg-surface-container-low border-primary shadow-xs' : 'bg-surface-container-lowest border-surface-container hover:bg-surface-container-low/50'}`}>
            <div className="flex items-start justify-between gap-2"><strong className="text-primary text-sm">{item.title}</strong><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.status === 'WAITING' ? 'bg-error-container text-on-error-container' : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'}`}>{item.status === 'WAITING' ? 'Chưa trả lời' : 'Đã giải đáp'}</span></div>
            <p className="text-xs text-secondary mt-1">{nameOf(item.student_id)} · {item.topic_context || 'Chung về HSK3'}</p>
            <p className="text-xs text-on-surface-variant line-clamp-2 mt-1">{item.details}</p>
          </button>)}
        </div>
        {selected && <div className="lg:col-span-7 bg-surface-container-low/50 p-space-md rounded-xl border border-surface-container flex flex-col gap-space-md">
          <div><span className="text-xs text-secondary">Thắc mắc của {nameOf(selected.student_id)} · {selected.topic_context || 'Chung về HSK3'}</span>
            <h3 className="font-headline-sm text-headline-sm text-primary mt-1">{selected.title}</h3>
            <p className="mt-2 p-3 bg-surface-container-lowest rounded-lg border border-surface-container text-sm whitespace-pre-wrap">{selected.details}</p>
            <p className="mt-2 text-xs text-secondary">Minh chứng: {attendance.filter(a => a.student_id === selected.student_id).length} lượt điểm danh · {submissions.filter(s => s.student_id === selected.student_id).length} bài nộp</p>
          </div>
          {selected.teacher_reply && <p className="p-3 bg-tertiary-fixed/30 rounded-lg text-sm"><strong>Giáo viên đã phản hồi:</strong> {selected.teacher_reply}</p>}
          {selected.status === 'WAITING' && <div className="flex flex-col gap-3">
            <label className="text-xs font-bold text-primary">Soạn câu trả lời cho học viên:</label>
            <textarea rows={4} className={inputClass} value={reply[selected.id] || ''} onChange={e => setReply(prev => ({ ...prev, [selected.id]: e.target.value }))} placeholder="Viết hướng dẫn và ví dụ minh họa..." />
            <div className="flex flex-wrap justify-end gap-2">{(['ANSWERED','PLAN_NEEDED'] as const).map(status => <button key={status} type="button" disabled={busy || !reply[selected.id]?.trim()} className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white disabled:opacity-50" onClick={() => void action(() => supabase.from('support_requests').update({ status, teacher_reply: reply[selected.id].trim(), replied_at: new Date().toISOString() }).eq('id', selected.id).select('id').single(), status === 'ANSWERED' ? 'Đã giải đáp.' : 'Đã chuyển sang lập kế hoạch.')}>{status === 'ANSWERED' ? 'Gửi phản hồi' : 'Gửi và lập kế hoạch'}</button>)}</div>
          </div>}
        </div>}
      </div>
    </div>;
  }

  return <div className="space-y-5 pb-10">
    <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
      <div><h2 className="text-xl font-bold text-primary">{view === 'inquiries' ? 'Phản hồi khó khăn học tập' : 'Kế hoạch hỗ trợ cá nhân'}</h2>
        <p className="text-sm text-secondary">{view === 'inquiries' ? 'Ghi nhận, giải đáp và chuyển nhu cầu cần hỗ trợ dài hạn.' : 'Đề xuất → quản lý duyệt → học viên thực hiện → giáo viên đánh giá lại.'}</p></div>
      <button type="button" onClick={() => void load()} className="rounded-lg border px-3 py-2 text-sm">Làm mới</button>
    </div>
    {message && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm">{message}</p>}

    {view === 'inquiries' && <>
      {user.role === 'STUDENT' && <form className="space-y-3 rounded-xl bg-surface-container-lowest p-5 shadow-sm" onSubmit={(event) => {
        event.preventDefault(); if (!user.supabaseId || !title.trim() || !details.trim()) return;
        void action(async () => {
          const result = await supabase.from('support_requests').insert({ student_id: user.supabaseId, class_id: CLASS_ID, title: title.trim(), details: details.trim() });
          if (!result.error) { setTitle(''); setDetails(''); }
          return result;
        }, 'Đã gửi khó khăn cho giáo viên.');
      }}><h3 className="font-bold">Gửi khó khăn mới</h3>
        <input required className={inputClass} placeholder="Ví dụ: Chưa phân biệt được âm zh và z" value={title} onChange={e => setTitle(e.target.value)} />
        <textarea required rows={4} className={inputClass} placeholder="Mô tả bài học, câu hỏi và chỗ bạn chưa hiểu" value={details} onChange={e => setDetails(e.target.value)} />
        <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-50">Gửi khó khăn</button>
      </form>}
      {requests.length === 0 && <p className="rounded-xl bg-white p-5">Chưa có phản hồi nào.</p>}
      {requests.map(item => <section key={item.id} className="space-y-3 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
        <div className="flex flex-wrap justify-between gap-2"><strong>{item.title}</strong><span className="text-sm text-secondary">{statusOf(item.status)}</span></div>
        {user.role !== 'STUDENT' && <p className="text-sm">Học viên: {nameOf(item.student_id)}</p>}
        <p className="whitespace-pre-wrap text-sm">{item.details}</p>
        {user.role !== 'STUDENT' && <p className="rounded-lg bg-surface-container-low p-3 text-sm">
          <strong>Minh chứng hiện có:</strong> {attendance.filter(a => a.student_id === item.student_id).length} lượt điểm danh
          {' · '}{attendance.filter(a => a.student_id === item.student_id && a.status !== 'PRESENT').length} lượt vắng/đi muộn
          {' · '}{submissions.filter(s => s.student_id === item.student_id).length} bài nộp
          {submissions.filter(s => s.student_id === item.student_id && s.total_score != null).length > 0 &&
            ` · ${submissions.filter(s => s.student_id === item.student_id && s.total_score != null).length} bài đã chấm`}
        </p>}
        <p className="text-xs text-secondary">Gửi: {new Date(item.created_at).toLocaleString('vi-VN')}</p>
        {item.teacher_reply && <div className="rounded-lg bg-blue-50 p-3 text-sm"><strong>Giáo viên trả lời:</strong> {item.teacher_reply}</div>}
        {plans.find(p => p.request_id === item.id && p.status !== 'REJECTED') && <p className="text-sm text-emerald-700">Đã liên kết với kế hoạch hỗ trợ.</p>}
        {user.role === 'TEACHER' && item.status === 'WAITING' && <div className="space-y-2 border-t pt-3">
          <textarea className={inputClass} rows={3} placeholder="Hướng dẫn hoặc kết quả xác minh khó khăn" value={reply[item.id] || ''} onChange={e => setReply(prev => ({ ...prev, [item.id]: e.target.value }))} />
          <div className="flex flex-wrap gap-2">{(['ANSWERED','PLAN_NEEDED'] as const).map(status => <button key={status} type="button" disabled={busy || !reply[item.id]?.trim()} className="rounded-lg bg-primary px-3 py-2 text-sm text-white disabled:opacity-50" onClick={() => void action(() => supabase.from('support_requests').update({ status, teacher_reply: reply[item.id].trim(), replied_at: new Date().toISOString() }).eq('id', item.id).select('id').single(), status === 'ANSWERED' ? 'Đã giải đáp.' : 'Đã chuyển sang lập kế hoạch.')}>{status === 'ANSWERED' ? 'Trả lời và kết thúc' : 'Trả lời và lập kế hoạch'}</button>)}</div>
        </div>}
      </section>)}
    </>}

    {view === 'plans' && <>
      {user.role === 'TEACHER' && requests.filter(r => r.status === 'PLAN_NEEDED' && !plans.some(p => p.request_id === r.id && p.status !== 'ADJUSTMENT')).map(r => <form key={r.id} className="space-y-3 rounded-xl bg-white p-5 shadow-sm" onSubmit={e => {
        e.preventDefault(); if (!user.supabaseId) return;
        const form = draft[r.id] || {};
        const selected = activityTypes(r.id);
        if (!form.title?.trim() || !form.baseline?.trim() || !form.target?.trim() || !form.activities?.trim() || !form.review_date) return;
        if (!selected.material && !selected.exercise && !selected.zoom) { setMessage('Chọn ít nhất một hoạt động hỗ trợ.'); return; }
        if ((selected.material && (!form.material_url?.trim() || !validLink(form.material_url))) ||
            (selected.exercise && !form.task_prompt?.trim()) ||
            (selected.zoom && (!form.zoom_url?.trim() || !validLink(form.zoom_url) || !form.zoom_at))) {
          setMessage('Điền đủ nội dung hoạt động đã chọn và dùng liên kết http hoặc https hợp lệ.'); return;
        }
        void action(() => supabase.from('support_workflow_plans').insert({ request_id: r.id, student_id: r.student_id, class_id: r.class_id, teacher_id: user.supabaseId, title: form.title!.trim(), baseline: form.baseline!.trim(), target: form.target!.trim(), activities: form.activities!.trim(), task_prompt: selected.exercise ? form.task_prompt!.trim() : null, material_url: selected.material ? form.material_url!.trim() : null, material_note: selected.material ? form.material_note?.trim() || null : null, zoom_url: selected.zoom ? form.zoom_url!.trim() : null, zoom_at: selected.zoom ? new Date(form.zoom_at!).toISOString() : null, review_date: form.review_date }), 'Đã gửi kế hoạch hỗ trợ cho quản lý duyệt.');
      }}><h3 className="font-bold">Lập kế hoạch cho {nameOf(r.student_id)}: {r.title}</h3>
        {(['title','baseline','target','activities'] as const).map((field) => <label key={field} className="block text-sm">{({ title: 'Tên kế hoạch', baseline: 'Kết quả trước hỗ trợ', target: 'Mục tiêu đo được', activities: 'Hoạt động bổ trợ và cách thực hiện' })[field]}
          <textarea required rows={field === 'activities' ? 3 : 2} className={inputClass} value={draft[r.id]?.[field] || ''} onChange={e => setDraft(prev => ({ ...prev, [r.id]: { ...prev[r.id], [field]: e.target.value } }))} /></label>)}
        <fieldset className="space-y-3 rounded-lg border p-3"><legend className="font-semibold text-sm">Chọn hoạt động hỗ trợ (có thể chọn nhiều)</legend>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={activityTypes(r.id).material} onChange={e => updateActivity(r.id, 'material', e.target.checked)} /> Giao tài liệu để học viên xem</label>
          {activityTypes(r.id).material && <div className="space-y-2 pl-5"><label className="block text-sm">Link tài liệu<input type="url" required className={inputClass} value={draft[r.id]?.material_url || ''} onChange={e => setDraft(prev => ({ ...prev, [r.id]: { ...prev[r.id], material_url: e.target.value } }))} /></label><label className="block text-sm">Hướng dẫn đọc (tùy chọn)<textarea className={inputClass} value={draft[r.id]?.material_note || ''} onChange={e => setDraft(prev => ({ ...prev, [r.id]: { ...prev[r.id], material_note: e.target.value } }))} /></label></div>}
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={activityTypes(r.id).exercise} onChange={e => updateActivity(r.id, 'exercise', e.target.checked)} /> Giao bài tập bổ trợ để học viên nộp</label>
          {activityTypes(r.id).exercise && <label className="block pl-5 text-sm">Đề bài tập<textarea required rows={4} className={inputClass} value={draft[r.id]?.task_prompt || ''} onChange={e => setDraft(prev => ({ ...prev, [r.id]: { ...prev[r.id], task_prompt: e.target.value } }))} /></label>}
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={activityTypes(r.id).zoom} onChange={e => updateActivity(r.id, 'zoom', e.target.checked)} /> Hẹn buổi kèm riêng qua Zoom</label>
          {activityTypes(r.id).zoom && <div className="space-y-2 pl-5"><label className="block text-sm">Thời gian kèm<input required type="datetime-local" className={inputClass} value={draft[r.id]?.zoom_at || ''} onChange={e => setDraft(prev => ({ ...prev, [r.id]: { ...prev[r.id], zoom_at: e.target.value } }))} /></label><label className="block text-sm">Link Zoom<input required type="url" className={inputClass} value={draft[r.id]?.zoom_url || ''} onChange={e => setDraft(prev => ({ ...prev, [r.id]: { ...prev[r.id], zoom_url: e.target.value } }))} /></label></div>}
        </fieldset>
        <label className="block text-sm">Ngày đánh giá lại<input required type="date" className={inputClass} value={draft[r.id]?.review_date || ''} onChange={e => setDraft(prev => ({ ...prev, [r.id]: { ...prev[r.id], review_date: e.target.value } }))} /></label>
        <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-50">Gửi quản lý duyệt</button>
      </form>)}
      {plans.length === 0 && <p className="rounded-xl bg-white p-5">Chưa có kế hoạch hỗ trợ nào.</p>}
      {plans.map(p => {
        const r = requests.find(item => item.id === p.request_id);
        const report = reports.find(item => item.plan_id === p.id);
        return <section key={p.id} className="space-y-3 rounded-xl bg-white p-5 shadow-sm">
          <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{p.title}</h3><span className="rounded-full bg-blue-50 px-3 py-1 text-sm">{statusOf(p.status)}</span></div>
          {user.role !== 'STUDENT' && <p className="text-sm">Học viên: {nameOf(p.student_id)}</p>}
          {r && <p className="text-sm">Khó khăn gốc: {r.title}</p>}
          <div className="grid gap-3 text-sm md:grid-cols-2"><p><strong>Trước hỗ trợ:</strong> {p.baseline}</p><p><strong>Mục tiêu:</strong> {p.target}</p></div>
          <p className="whitespace-pre-wrap text-sm"><strong>Hoạt động:</strong> {p.activities}</p>
          {p.material_url && <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm"><strong>Tài liệu bổ trợ:</strong> {p.material_note && <p className="whitespace-pre-wrap">{p.material_note}</p>}<a className="block break-all text-blue-700 underline" href={p.material_url} target="_blank" rel="noopener noreferrer">Mở tài liệu</a></div>}
          {p.task_prompt && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm"><strong>Bài tập bổ trợ:</strong><p className="mt-1 whitespace-pre-wrap">{p.task_prompt}</p></div>}
          {p.zoom_url && <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm"><strong>Buổi kèm riêng:</strong> {p.zoom_at ? new Date(p.zoom_at).toLocaleString('vi-VN') : 'Chưa đặt giờ'}<a className="block break-all text-blue-700 underline" href={p.zoom_url} target="_blank" rel="noopener noreferrer">Vào phòng Zoom</a></div>}
          <p className="text-sm">Ngày đánh giá lại: {p.review_date}</p>
          {p.manager_note && <p className="rounded-lg bg-amber-50 p-3 text-sm"><strong>Quản lý:</strong> {p.manager_note}</p>}
          {report && <p className="rounded-lg bg-emerald-50 p-3 text-sm whitespace-pre-wrap"><strong>{p.task_prompt ? 'Bài làm của học viên:' : 'Học viên báo cáo:'}</strong> {report.report}</p>}
          {p.reviewed_result && <p className="rounded-lg bg-blue-50 p-3 text-sm"><strong>Đánh giá lại:</strong> {p.reviewed_result} — {p.outcome === 'MET' ? 'Đạt mục tiêu' : 'Cần điều chỉnh'}</p>}
          {user.role === 'ADMIN' && p.status === 'PENDING_APPROVAL' && <div className="space-y-2 border-t pt-3"><textarea className={inputClass} placeholder="Nhận xét hoặc lý do từ chối" value={managerNote[p.id] || ''} onChange={e => setManagerNote(prev => ({ ...prev, [p.id]: e.target.value }))} /><div className="flex gap-2"><button disabled={busy} type="button" className="rounded-lg bg-emerald-700 px-3 py-2 text-white" onClick={() => void action(() => supabase.from('support_workflow_plans').update({ status: 'ACTIVE', manager_note: managerNote[p.id] || null, approved_at: new Date().toISOString() }).eq('id', p.id).select('id').single(), 'Đã duyệt; học viên có thể xem kế hoạch.')}>Phê duyệt</button><button disabled={busy || !managerNote[p.id]?.trim()} type="button" className="rounded-lg bg-red-700 px-3 py-2 text-white disabled:opacity-50" onClick={() => void action(() => supabase.from('support_workflow_plans').update({ status: 'REJECTED', manager_note: managerNote[p.id]!.trim() }).eq('id', p.id).select('id').single(), 'Đã trả đề xuất cho giáo viên.')}>Từ chối</button></div></div>}
          {user.role === 'TEACHER' && p.status === 'REJECTED' && <div className="space-y-2 border-t pt-3"><strong className="text-sm">Chỉnh sửa theo góp ý của quản lý</strong>
            {(['title','baseline','target','activities'] as const).map(field => <label key={field} className="block text-sm">{({ title: 'Tên kế hoạch', baseline: 'Kết quả trước hỗ trợ', target: 'Mục tiêu', activities: 'Hoạt động' })[field]}
              <textarea className={inputClass} value={draft[p.id]?.[field] ?? p[field]} onChange={e => setDraft(prev => ({ ...prev, [p.id]: { ...prev[p.id], [field]: e.target.value } }))} /></label>)}
            <fieldset className="space-y-2 rounded-lg border p-3"><legend className="text-sm font-semibold">Sửa hoạt động hỗ trợ</legend>
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={activityTypes(p.id, p).material} onChange={e => updateActivity(p.id, 'material', e.target.checked, p)} /> Tài liệu</label>
              {activityTypes(p.id, p).material && <div className="pl-5 space-y-2"><label className="block text-sm">Link tài liệu<input type="url" className={inputClass} value={draft[p.id]?.material_url ?? p.material_url ?? ''} onChange={e => setDraft(prev => ({ ...prev, [p.id]: { ...prev[p.id], material_url: e.target.value } }))} /></label><label className="block text-sm">Hướng dẫn<textarea className={inputClass} value={draft[p.id]?.material_note ?? p.material_note ?? ''} onChange={e => setDraft(prev => ({ ...prev, [p.id]: { ...prev[p.id], material_note: e.target.value } }))} /></label></div>}
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={activityTypes(p.id, p).exercise} onChange={e => updateActivity(p.id, 'exercise', e.target.checked, p)} /> Bài tập bổ trợ</label>
              {activityTypes(p.id, p).exercise && <label className="block pl-5 text-sm">Đề bài<textarea rows={4} className={inputClass} value={draft[p.id]?.task_prompt ?? p.task_prompt ?? ''} onChange={e => setDraft(prev => ({ ...prev, [p.id]: { ...prev[p.id], task_prompt: e.target.value } }))} /></label>}
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={activityTypes(p.id, p).zoom} onChange={e => updateActivity(p.id, 'zoom', e.target.checked, p)} /> Buổi kèm riêng</label>
              {activityTypes(p.id, p).zoom && <div className="pl-5 space-y-2"><label className="block text-sm">Thời gian<input type="datetime-local" className={inputClass} value={draft[p.id]?.zoom_at ?? (p.zoom_at ? new Date(new Date(p.zoom_at).getTime() - new Date(p.zoom_at).getTimezoneOffset() * 60000).toISOString().slice(0,16) : '')} onChange={e => setDraft(prev => ({ ...prev, [p.id]: { ...prev[p.id], zoom_at: e.target.value } }))} /></label><label className="block text-sm">Link Zoom<input type="url" className={inputClass} value={draft[p.id]?.zoom_url ?? p.zoom_url ?? ''} onChange={e => setDraft(prev => ({ ...prev, [p.id]: { ...prev[p.id], zoom_url: e.target.value } }))} /></label></div>}
            </fieldset>
            <label className="block text-sm">Ngày đánh giá lại<input type="date" className={inputClass} value={draft[p.id]?.review_date ?? p.review_date} onChange={e => setDraft(prev => ({ ...prev, [p.id]: { ...prev[p.id], review_date: e.target.value } }))} /></label>
            <button disabled={busy} className="rounded-lg bg-primary px-3 py-2 text-white" onClick={() => {
              const fields = draft[p.id] || {}; const chosen = activityTypes(p.id, p);
              const material = fields.material_url ?? p.material_url ?? ''; const exercise = fields.task_prompt ?? p.task_prompt ?? '';
              const zoom = fields.zoom_url ?? p.zoom_url ?? ''; const zoomAt = fields.zoom_at ?? p.zoom_at ?? '';
              if (!chosen.material && !chosen.exercise && !chosen.zoom) { setMessage('Chọn ít nhất một hoạt động hỗ trợ.'); return; }
              if ((chosen.material && !validLink(material)) || (chosen.exercise && !exercise.trim()) || (chosen.zoom && (!validLink(zoom) || !zoomAt))) { setMessage('Điền đủ nội dung cho các hoạt động đã chọn.'); return; }
              void action(() => supabase.from('support_workflow_plans').update({ ...fields, task_prompt: chosen.exercise ? exercise.trim() : null, material_url: chosen.material ? material.trim() : null, material_note: chosen.material ? fields.material_note ?? p.material_note : null, zoom_url: chosen.zoom ? zoom.trim() : null, zoom_at: chosen.zoom ? new Date(zoomAt).toISOString() : null, status: 'PENDING_APPROVAL' }).eq('id', p.id).select('id').single(), 'Đã gửi lại đề xuất.');
            }}>Lưu và gửi duyệt lại</button>
          </div>}
          {user.role === 'STUDENT' && p.status === 'ACTIVE' && !report && <div className="space-y-2 border-t pt-3"><label className="block text-sm font-semibold">{p.task_prompt ? 'Câu trả lời bài tập bổ trợ' : 'Báo cáo thực hiện kế hoạch'}<textarea className={inputClass} rows={5} placeholder={p.task_prompt ? 'Viết câu trả lời cho đề bài ở trên...' : 'Em đã thực hiện hoạt động nào? Kết quả ra sao?'} value={reportText[p.id] || ''} onChange={e => setReportText(prev => ({ ...prev, [p.id]: e.target.value }))} /></label><button type="button" disabled={busy || !reportText[p.id]?.trim()} className="rounded-lg bg-primary px-3 py-2 text-white disabled:opacity-50" onClick={() => void action(() => supabase.from('support_reports').insert({ plan_id: p.id, student_id: user.supabaseId, report: reportText[p.id]!.trim() }), p.task_prompt ? 'Đã nộp bài tập bổ trợ; chờ giáo viên đánh giá.' : 'Đã gửi báo cáo hoàn thành; chờ giáo viên đánh giá lại.')}>{p.task_prompt ? 'Nộp bài tập bổ trợ' : 'Gửi báo cáo thực hiện'}</button></div>}
          {user.role === 'TEACHER' && p.status === 'ACTIVE' && report && <div className="space-y-2 border-t pt-3"><textarea className={inputClass} rows={3} placeholder="Minh chứng và kết quả sau hỗ trợ; đối chiếu với mục tiêu ban đầu" value={evaluation[p.id] || ''} onChange={e => setEvaluation(prev => ({ ...prev, [p.id]: e.target.value }))} /><div className="flex gap-2">{(['MET','NOT_MET'] as const).map(outcome => <button key={outcome} type="button" disabled={busy || !evaluation[p.id]?.trim()} className="rounded-lg bg-primary px-3 py-2 text-white disabled:opacity-50" onClick={() => void action(() => supabase.from('support_workflow_plans').update({ status: outcome === 'MET' ? 'COMPLETED' : 'ADJUSTMENT', outcome, reviewed_result: evaluation[p.id]!.trim(), evaluated_at: new Date().toISOString() }).eq('id', p.id).select('id').single(), 'Đã lưu đánh giá lại.')}>{outcome === 'MET' ? 'Đạt mục tiêu' : 'Cần điều chỉnh'}</button>)}</div></div>}
        </section>;
      })}
    </>}
  </div>;
};
