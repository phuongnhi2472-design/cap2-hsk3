import React, { useEffect, useState } from 'react';
import { UserAccount } from '../../types';
import { supabase } from '../../lib/supabase';

interface AdminOverviewProps {
  accounts: UserAccount[];
  sessions?: { status?: string; type?: string }[];
  assignments?: { id: string; status?: string }[];
  onOpenCreateAccount: (role: 'TEACHER' | 'STUDENT') => void;
  onResetPassword: (user: UserAccount) => Promise<string | void>;
  onToggleLock?: (user: UserAccount) => void;
  onNavigateTab: (tabId: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  accounts,
  sessions = [],
  assignments = [],
  onOpenCreateAccount,
  onResetPassword,
  onToggleLock,
  onNavigateTab,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'cohort' | 'accounts'>('overview');
  const [searchQuery, setSearchQuery] = useState('');

  const [submittedRows, setSubmittedRows] = useState<{ assignment_id: string; student_id: string }[]>([]);
  const [supportPlanCount, setSupportPlanCount] = useState<number | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState('');
  useEffect(() => {
    let active = true;
    void Promise.all([
      supabase.from('submissions').select('assignment_id,student_id'),
      supabase.from('support_workflow_plans').select('id'),
    ]).then(([submissionResult, planResult]) => {
      if (!active) return;
      const error = submissionResult.error || planResult.error;
      if (error) setMetricsError('Không tải được chỉ số: ' + error.message);
      else {
        setSubmittedRows((submissionResult.data || []) as { assignment_id: string; student_id: string }[]);
        setSupportPlanCount(planResult.data?.length || 0);
      }
      setMetricsLoading(false);
    });
    return () => { active = false; };
  }, []);

  const studentCount = accounts.filter((a) => a.role === 'STUDENT').length;
  const teachers = accounts.filter((a) => a.role === 'TEACHER');
  const teacherCount = teachers.length;
  const completedSessionsCount = sessions.filter((s) => s.status === 'COMPLETED' && s.type !== 'CANCELLED' && s.type !== 'RESCHEDULED').length;
  const totalSessionsTarget = 24;
  const sessionProgressPercent = Math.round((completedSessionsCount / totalSessionsTarget) * 1000) / 10;
  const activeStudents = accounts.filter((account) => account.role === 'STUDENT' && account.status !== 'LOCKED' && account.supabaseId);
  const assignedIds = new Set(assignments.map((assignment) => assignment.id));
  const activeStudentIds = new Set(activeStudents.map((student) => student.supabaseId));
  const submittedCount = new Set(submittedRows.filter((row) =>
    assignedIds.has(row.assignment_id) && activeStudentIds.has(row.student_id)
  ).map((row) => `${row.student_id}:${row.assignment_id}`)).size;
  const totalAssignmentOpportunities = assignedIds.size * activeStudents.length;
  const assignmentCompletionPercent = totalAssignmentOpportunities && !metricsLoading && !metricsError
    ? Math.round(submittedCount / totalAssignmentOpportunities * 100) : 0;

  const filteredAccounts = accounts.filter((acc) => {
    const q = searchQuery.toLowerCase();
    return (
      acc.id.toLowerCase().includes(q) ||
      acc.name.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      (acc.phone && acc.phone.includes(q))
    );
  });

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Top Academic Context Banner */}
      <div className="w-full bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-space-md border border-surface-container-high/60">
        <div className="flex flex-col">
          <div className="flex items-center gap-space-xs">
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider font-semibold">
              Trang Điều Phối Học Vụ
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold border border-tertiary-fixed-dim">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
              Đang Hoạt Động
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-primary mt-1 font-bold">
            Bảng Điều Khiển Quản Lý Trung Tâm
          </h1>
          <p className="font-body-md text-body-md text-secondary">
            Giám sát vận hành lớp chuẩn HSK3, quản trị cấp phát tài khoản & đối soát an toàn thông tin
          </p>
        </div>

        {/* Security Notice */}
        <div className="flex items-center gap-space-sm bg-surface-container-low px-space-md py-space-sm rounded-xl max-w-md border border-surface-container-high/60">
          <span className="material-symbols-outlined text-secondary text-[22px] shrink-0">
            admin_panel_settings
          </span>
          <p className="font-label-sm text-label-sm text-on-surface-variant leading-relaxed">
            <strong className="text-primary font-semibold">Quy chuẩn thẩm quyền:</strong> Quản lý chỉ quản trị tài khoản & lịch trình. Nghiêm cấm can thiệp điểm số và nội dung chấm bài chuyên môn của Giảng viên.
          </p>
        </div>
      </div>

      {/* Internal Navigation Tabs */}
      <div className="w-full bg-surface-container-lowest rounded-xl p-space-xs shadow-sm flex flex-wrap items-center gap-space-xs border border-surface-container-high/60">
        <button
          type="button"
          onClick={() => setActiveSubTab('overview')}
          className={`tab-btn px-space-md py-2 rounded-lg font-label-md text-label-md flex items-center gap-space-xs transition-all ${
            activeSubTab === 'overview'
              ? 'bg-primary-container text-on-primary shadow-sm font-semibold'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">analytics</span>
          <span>1. Tổng Quan Chỉ Số</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('cohort')}
          className={`tab-btn px-space-md py-2 rounded-lg font-label-md text-label-md flex items-center gap-space-xs transition-all ${
            activeSubTab === 'cohort'
              ? 'bg-primary-container text-on-primary shadow-sm font-semibold'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">cast_for_education</span>
          <span>2. Lớp Thử Nghiệm HSK3</span>
        </button>
      </div>

      {/* Section 1: Metrics Overview */}
      {(activeSubTab === 'overview' || activeSubTab === 'cohort') && (
        <section className="flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs">
              <span className="w-1.5 h-4 bg-primary rounded-full"></span>
              <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                Chỉ Số Tổng Quan Vận Hành
              </h2>
            </div>
            <span className="font-label-sm text-label-sm text-secondary font-medium">
              Trạng thái: Sẵn sàng khai giảng
            </span>
          </div>

          {/* 5 KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-md">
            {/* KPI 1 */}
            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex flex-col justify-between border border-surface-container-high/60">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
                  Tổng Học Viên
                </span>
                <span className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[18px]">groups</span>
                </span>
              </div>
              <div className="mt-space-md">
                <div className="flex items-baseline gap-1">
                  <span className="font-display-lg text-display-lg text-primary font-bold">{studentCount}</span>
                  <span className="font-headline-sm text-headline-sm text-secondary font-medium">/ 8</span>
                </div>
                <div className="w-full bg-surface-container-high h-1.5 rounded-full mt-space-xs overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${Math.min(100, (studentCount / 8) * 100)}%` }}
                  ></div>
                </div>
                <p className="font-label-sm text-label-sm text-on-surface-variant mt-space-xs flex items-center gap-1 font-medium">
                  <span className="material-symbols-outlined text-secondary text-[14px]">check_circle</span>
                  {studentCount === 0 ? 'Chưa có học viên' : `${studentCount}/8 học viên chính thức`}
                </p>
              </div>
            </div>

            {/* KPI 2 */}
            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex flex-col justify-between border border-surface-container-high/60">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
                  Giáo Viên Phụ Trách
                </span>
                <span className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-container">
                  <span className="material-symbols-outlined text-[18px]">co_present</span>
                </span>
              </div>
              <div className="mt-space-md">
                <div className="flex items-baseline gap-1">
                  <span className="font-display-lg text-display-lg text-primary font-bold">{teacherCount}</span>
                  <span className="font-body-md text-body-md text-secondary">giảng viên</span>
                </div>
                <p className="font-body-md text-body-md text-primary font-bold mt-space-xs flex items-center gap-1 truncate">
                  <span className="w-2 h-2 rounded-full bg-tertiary-container shrink-0"></span>
                  {teachers[0]?.name || 'Chưa phân công'}
                </p>
                <p className="font-label-sm text-label-sm text-secondary">
                  {teacherCount === 0 ? 'Cấp tài khoản giảng viên để bắt đầu' : 'Trực tiếp dẫn dắt ngữ âm'}
                </p>
              </div>
            </div>

            {/* KPI 3 */}
            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex flex-col justify-between border border-surface-container-high/60">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
                  Buổi Đã Tổ Chức
                </span>
                <span className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[18px]">event_available</span>
                </span>
              </div>
              <div className="mt-space-md">
                <div className="flex items-baseline gap-1">
                  <span className="font-display-lg text-display-lg text-primary font-bold">
                    {completedSessionsCount}
                  </span>
                  <span className="font-headline-sm text-headline-sm text-secondary font-medium">
                    / {totalSessionsTarget}
                  </span>
                </div>
                <div className="w-full bg-surface-container-high h-1.5 rounded-full mt-space-xs overflow-hidden">
                  <div
                    className="bg-primary-container h-full rounded-full"
                    style={{ width: `${sessionProgressPercent}%` }}
                  ></div>
                </div>
                <p className="font-label-sm text-label-sm text-on-surface-variant mt-space-xs flex items-center gap-1">
                  <span className="material-symbols-outlined text-secondary text-[14px]">schedule</span>
                  Tiến độ khóa: {sessionProgressPercent}%
                </p>
              </div>
            </div>

            {/* KPI 4 */}
            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex flex-col justify-between border border-surface-container-high/60">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
                  Tỷ Lệ Bài Đã Nộp
                </span>
                <span className="w-8 h-8 rounded-lg bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed-variant">
                  <span className="material-symbols-outlined text-[18px]">assignment_turned_in</span>
                </span>
              </div>
              <div className="mt-space-md">
                <div className="flex items-baseline gap-1">
                  <span className="font-display-lg text-display-lg text-primary font-bold">
                    {metricsLoading ? '…' : metricsError || !totalAssignmentOpportunities ? '—' : assignmentCompletionPercent}
                  </span>
                  {!metricsLoading && !metricsError && totalAssignmentOpportunities > 0 && <span className="font-headline-sm text-headline-sm text-secondary font-medium">%</span>}
                </div>
                <div className="w-full bg-surface-container-high h-1.5 rounded-full mt-space-xs overflow-hidden">
                  <div
                    className="bg-tertiary-container h-full rounded-full"
                    style={{ width: `${assignmentCompletionPercent}%` }}
                  ></div>
                </div>
                <p className="font-label-sm text-label-sm text-on-surface-variant mt-space-xs flex items-center gap-1 font-semibold text-tertiary-container">
                  <span className="material-symbols-outlined text-[14px]">trending_up</span>
                  {metricsError ? 'Không tải được bài nộp' : metricsLoading ? 'Đang tải bài nộp...' : !totalAssignmentOpportunities ? 'Chưa có bài tập hoặc học viên' : `${submittedCount}/${totalAssignmentOpportunities} lượt bài đã nộp`}
                </p>
              </div>
            </div>

            {/* KPI 5 */}
            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex flex-col justify-between border border-surface-container-high/60">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
                  Kế Hoạch Bổ Trợ
                </span>
                <span className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined text-[18px]">psychology_alt</span>
                </span>
              </div>
              <div className="mt-space-md">
                <div className="flex items-baseline gap-1">
                  <span className="font-display-lg text-display-lg text-primary font-bold">{metricsLoading ? "…" : metricsError ? "—" : supportPlanCount}</span>
                  <span className="font-body-md text-body-md text-secondary">kế hoạch</span>
                </div>
                <div className="flex flex-col gap-0.5 mt-space-xs">
                  <span className="font-label-sm text-label-sm text-secondary">{metricsError ? "Không tải được kế hoạch" : metricsLoading ? "Đang tải kế hoạch..." : supportPlanCount ? `${supportPlanCount} kế hoạch đã tạo` : "Chưa có kế hoạch bổ trợ"}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: Experimental Cohort HSK3 */}
      {(activeSubTab === 'cohort' || activeSubTab === 'overview') && (
        <section className="flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs">
              <span className="w-1.5 h-4 bg-primary rounded-full"></span>
              <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                Lớp Học Thử Nghiệm HSK3
              </h2>
            </div>
            <span className="px-space-sm py-0.5 rounded-lg bg-surface-container-high font-label-md text-label-md text-on-surface font-semibold border border-surface-container-highest">
              Mã Lớp: HSK3-EXP-2024
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-md">
            {/* Cohort Summary Main Card */}
            <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between border border-surface-container-high/60">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-md border-b border-surface-container-high/60">
                  <div>
                    <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
                      Mô hình lớp tiêu điểm
                    </span>
                    <h3 className="font-headline-lg text-headline-lg text-primary font-bold">
                      HSK3 Cấp Tốc K01
                    </h3>
                    <p className="font-pinyin-caption text-pinyin-caption text-secondary">
                      Lộ trình 600 từ vựng cốt lõi & Ngữ pháp ứng dụng phản xạ giao tiếp
                    </p>
                  </div>
                  <div className="flex items-center gap-space-xs">
                    <span className="px-space-sm py-1 rounded-lg bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-semibold">
                      Sĩ Số Chuẩn: 8 Học Viên
                    </span>
                    <span className="px-space-sm py-1 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold border border-tertiary-fixed-dim">
                      Khóa Đang Dạy
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md my-space-md p-space-md bg-surface-container-low rounded-xl border border-surface-container-high/50">
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-secondary flex items-center gap-1 font-semibold">
                      <span className="material-symbols-outlined text-[16px]">person</span> Giảng Viên
                    </span>
                    <span className="font-headline-sm text-headline-sm text-primary font-bold mt-1">
                      {teachers[0]?.name || 'Chưa phân công'}
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      Chủ nhiệm lớp & Giám sát ngữ âm
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-secondary flex items-center gap-1 font-semibold">
                      <span className="material-symbols-outlined text-[16px]">calendar_month</span> Lịch Học Cố Định
                    </span>
                    <span className="font-headline-sm text-headline-sm text-primary font-bold mt-1">
                      T2 - T6
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      21:00 – 22:30 (90 phút/buổi)
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-secondary flex items-center gap-1 font-semibold">
                      <span className="material-symbols-outlined text-[16px]">public</span> Múi Giờ Hệ Thống
                    </span>
                    <span className="font-headline-sm text-headline-sm text-primary font-bold mt-1">
                      Asia/Ho_Chi_Minh
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      GMT+7 (Giờ Hà Nội)
                    </span>
                  </div>
                </div>
              </div>

              {/* Syllabus Breakdown Visualizer */}
              <div>
                <div className="flex items-center justify-between font-label-sm text-label-sm text-secondary mb-1">
                  <span>Tiến độ giảng dạy theo giáo án: {completedSessionsCount} / 24 buổi</span>
                  <span className="font-bold text-primary">
                    {sessions.some((s) => s.status === 'UPCOMING')
                      ? 'Đã lên lịch buổi tiếp theo'
                      : 'Chưa có lịch buổi tiếp theo'}
                  </span>
                </div>
                <div className="grid grid-cols-24 gap-1 h-3 rounded-lg bg-surface-container-high p-0.5 border border-surface-container-highest">
                  {completedSessionsCount > 0 && (
                    <div
                      className="bg-primary rounded-xs h-full"
                      style={{ gridColumn: `span ${Math.min(24, completedSessionsCount)} / span ${Math.min(24, completedSessionsCount)}` }}
                      title={`${completedSessionsCount} buổi đã hoàn thành`}
                    ></div>
                  )}
                  <div
                    className="bg-surface-container rounded-xs h-full"
                    style={{ gridColumn: `span ${Math.max(0, 24 - completedSessionsCount)} / span ${Math.max(0, 24 - completedSessionsCount)}` }}
                    title={`${Math.max(0, 24 - completedSessionsCount)} buổi còn lại`}
                  ></div>
                </div>
                <div className="flex items-center justify-between mt-2 text-on-surface-variant font-label-sm text-label-sm">
                  <span className="flex items-center gap-1 font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-primary"></span> Đã hoàn thành ({completedSessionsCount})
                  </span>
                  <span className="flex items-center gap-1 font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-tertiary-fixed-dim"></span> Buổi tiếp theo ({sessions.filter((s) => s.status === 'UPCOMING').length > 0 ? 1 : 0})
                  </span>
                  <span className="flex items-center gap-1 font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-surface-container"></span> Chưa diễn ra ({Math.max(0, 24 - completedSessionsCount)})
                  </span>
                </div>
              </div>
            </div>

            {/* Instructor Profile Card */}
            <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between border border-surface-container-high/60">
              <div className="flex flex-col gap-space-md">
                <div className="flex items-center gap-space-md">
                  <img
                    className="w-16 h-16 rounded-xl object-cover shadow-sm border border-primary/20"
                    alt="Chân dung cô giáo Quỳnh Anh"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuArXJdUJjORLV15oqh5esTsMEQWV-xistCVNJv8JF78XZ99foYmxJoHz6SSt1cmRnniVyER98Js72n50_HRz_knzE_lDqncbk61cHVMkLNYchoozw8G-Ayg2JeYQaIpcqZt5Y8kF4cOQLUNY7llAAFpJbKwjC0EawT7C0ROTiBfsbdEGh_kAjsK4Vqi82WlsviPe14azAHMLc1kEZyeEJnsGDBNZzrNaZy97C6IiNGSyI6fAENPicwZ"
                  />
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold">
                      Phụ trách chuyên môn HSK3
                    </span>
                    <span className="font-headline-md text-headline-md text-primary font-bold">
                      Cô Quỳnh Anh
                    </span>
                    <span className="font-pinyin-caption text-pinyin-caption text-secondary">
                      HSK 6 • 8 năm giảng dạy Hanzi
                    </span>
                  </div>
                </div>

                <div className="bg-surface-container-low p-space-md rounded-xl flex flex-col gap-space-xs border border-surface-container-high/50">
                  <span className="font-label-md text-label-md text-primary font-semibold">
                    Nguyên tắc lớp thử nghiệm:
                  </span>
                  <ul className="font-label-sm text-label-sm text-on-surface-variant flex flex-col gap-1 list-disc list-inside">
                    <li>100% học viên hoàn thành Pinyin audio trước 18:00 ngày học.</li>
                    <li>Tỷ lệ phản xạ chữ Hán đạt tối thiểu 80% mỗi chuyên đề.</li>
                    <li>Bộ phận Học vụ không can thiệp ghi nhận bảng điểm.</li>
                  </ul>
                </div>
              </div>

              <div className="pt-space-md flex items-center justify-between text-secondary font-label-sm text-label-sm border-t border-surface-container-high/60">
                <span>Liên hệ học vụ lớp:</span>
                <span className="font-mono text-primary font-medium">hocvu@quynhanhchinese.edu.vn</span>
              </div>
            </div>
          </div>
        </section>
      )}

      </div>
  );
};
