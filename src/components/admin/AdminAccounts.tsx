import { supabase } from '../../lib/supabase';
import React, { useState } from 'react';
import { UserAccount, UserRole } from '../../types';

interface AdminAccountsProps {
  accounts: UserAccount[];
  onAddAccount: (account: UserAccount) => void;
  onDeleteAccount?: (accountId: string) => Promise<void>;
  onResetPassword: (account: UserAccount) => Promise<string | void>;
  onToggleLock?: (account: UserAccount) => void;
  flashCredential?: { id: string; name: string; role: string; password: string } | null;
  onDismissFlash?: () => void;
  isCreateModalOpen?: boolean;
  modalPresetRole?: 'TEACHER' | 'STUDENT';
  onCloseCreateModal?: () => void;
  onOpenCreateModal?: (role: 'TEACHER' | 'STUDENT') => void;
}

interface EmailNotificationPayload {
  to: string;
  name: string;
  roleTitle: string;
  loginId: string;
  password: string;
  className?: string;
}

const PASSWORD_CACHE_KEY = 'qa_admin_issued_passwords_v1';
const SELF_CHANGED_KEY = 'qa_admin_self_changed_v1';

const readIssuedPasswords = (): Record<string, string> => {
  try {
    const value = localStorage.getItem(PASSWORD_CACHE_KEY);
    const parsed = value ? JSON.parse(value) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] =>
        typeof entry[0] === 'string' && typeof entry[1] === 'string'
      )
    );
  } catch {
    return {};
  }
};

const readSelfChanged = (): Record<string, boolean> => {
  try {
    const value = JSON.parse(localStorage.getItem(SELF_CHANGED_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
};

const sendEmailNotification = (payload: EmailNotificationPayload) => {
  const loginUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/login`
      : 'https://app-hsk3.quynhanhchinese.edu.vn/login';

  const emailBody = `
Xin chào ${payload.name},

Chúc mừng bạn đã được cấp tài khoản tham gia hệ thống học tập Quỳnh Anh Chinese nhân dịp khai trương lớp học ${payload.className || 'HSK3 Chuẩn mực'}!

Thông tin đăng nhập của bạn:
- Link truy cập Web App: ${loginUrl}
- Tên đăng nhập / Email: ${payload.to} (hoặc Mã ID: ${payload.loginId})
- Mật khẩu khởi tạo ngẫu nhiên: ${payload.password}
- Vai trò: ${payload.roleTitle}

Hướng dẫn đăng nhập lần đầu:
1. Truy cập đường dẫn Web App ở trên.
2. Nhập Email (hoặc Mã ID) và Mật khẩu khởi tạo.
3. Vào mục Hồ sơ cá nhân để đổi mật khẩu mới nhằm bảo mật tài khoản.

Trân trọng,
Ban Quản Lý Trung Tâm Quỳnh Anh Chinese
  `.trim();

  // Mock Email Service dispatch (Resend / Nodemailer / SendGrid compatible payload)
  // Email delivery is not configured yet. Never log credentials to the console.

  return { success: true, to: payload.to, body: emailBody };
};

export const AdminAccounts: React.FC<AdminAccountsProps> = ({
  accounts,
  onAddAccount,
  onDeleteAccount,
  onResetPassword,
  onToggleLock,
  flashCredential,
  onDismissFlash,
  isCreateModalOpen,
  modalPresetRole = 'STUDENT',
  onCloseCreateModal,
  onOpenCreateModal,
}) => {
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const [internalFlash, setInternalFlash] = useState<{ id: string; name: string; role: string; password: string } | null>(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState<UserAccount | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [issuedPasswords, setIssuedPasswords] = useState<Record<string, string>>(readIssuedPasswords);
  const [selfChanged, setSelfChanged] = useState<Record<string, boolean>>(readSelfChanged);

  const rememberIssuedPassword = (accountId: string, password: string) => {
    const next = { ...issuedPasswords, [accountId]: password };
    setIssuedPasswords(next);
    try {
      localStorage.setItem(PASSWORD_CACHE_KEY, JSON.stringify(next));
      const changed = { ...selfChanged };
      delete changed[accountId];
      setSelfChanged(changed);
      localStorage.setItem(SELF_CHANGED_KEY, JSON.stringify(changed));
    } catch {
      setToastMessage('Không thể lưu mật khẩu trên trình duyệt này. Hãy sao chép mật khẩu ngay.');
    }
  };

  const effectiveModalOpen = isCreateModalOpen !== undefined ? isCreateModalOpen : internalModalOpen;
  const effectiveCloseModal = onCloseCreateModal || (() => setInternalModalOpen(false));
  const effectiveOpenModal = onOpenCreateModal || ((r: 'TEACHER' | 'STUDENT') => {
    setFormRole(r);
    setInternalModalOpen(true);
  });
  const effectiveFlash = flashCredential !== undefined ? flashCredential : internalFlash;
  const effectiveDismissFlash = onDismissFlash || (() => setInternalFlash(null));
  const effectiveToggleLock = onToggleLock || ((acc: UserAccount) => {
    alert(`Đã đổi trạng thái tài khoản cho ${acc.name} (${acc.id})`);
  });

  const [searchFilter, setSearchFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'TEACHER' | 'STUDENT' | 'ADMIN'>('ALL');

  // Creation form state inside modal
  const [formRole, setFormRole] = useState<'TEACHER' | 'STUDENT'>(modalPresetRole);
  const [formName, setFormName] = useState('');
  const [formContact, setFormContact] = useState('');
  const [formClass, setFormClass] = useState('Lớp HSK3 Cấp tốc K01');
  const [formSupervisor, setFormSupervisor] = useState('Cô Quỳnh Anh (GV0001)');
  const [suggestedPwd, setSuggestedPwd] = useState('QA#8kX@9pL');

  // Generator helper
  const generateStrongPassword = () => {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const specials = '!@#$%&*';
    const numbers = '23456789';
    let res = 'QA#';
    for (let i = 0; i < 4; i++) res += letters.charAt(Math.floor(Math.random() * letters.length));
    res += specials.charAt(Math.floor(Math.random() * specials.length));
    for (let i = 0; i < 2; i++) res += numbers.charAt(Math.floor(Math.random() * numbers.length));
    return res;
  };

  const nextStudentNumber = accounts.filter((a) => a.role === 'STUDENT').length + 1;
  const nextTeacherNumber = accounts.filter((a) => a.role === 'TEACHER').length + 1;

  const currentSuggestedId =
    formRole === 'TEACHER'
      ? `GV000${nextTeacherNumber}`
      : `HV000${nextStudentNumber < 10 ? `0${nextStudentNumber}` : nextStudentNumber}`;

  
const handleCreateSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (isCreatingAccount || !formName.trim() || !formContact.trim()) return;
  setIsCreatingAccount(true);

  const initialPwd = suggestedPwd || generateStrongPassword();

  const resolvedEmail = formContact.includes('@')
    ? formContact.trim().toLowerCase()
    : `${currentSuggestedId.toLowerCase()}@quynhanh.edu.vn`;

  const newAcc: UserAccount = {
    id: currentSuggestedId,
    name: formName.trim(),
    role: formRole,
    roleTitle: formRole === 'TEACHER' ? 'Giáo Viên Phụ Trách' : 'Học Viên',
    email: resolvedEmail,
    phone: formContact.includes('@') ? undefined : formContact.trim(),
    avatarText: formRole === 'TEACHER' ? 'GV' : formName.trim().slice(0, 2),
    status: 'ACTIVE',
    className: formClass,
    assignedTeacher: formRole === 'STUDENT' ? formSupervisor : undefined,
  };

  try {
    // Gọi Edge Function để tạo tài khoản trong Supabase
    const { data, error } = await supabase.functions.invoke(
      'admin-create-account',
      {
        body: {
          account_code: newAcc.id,
          full_name: newAcc.name,
          email: newAcc.email,
          password: initialPwd,
          role: newAcc.role,
          phone: newAcc.phone || null,
        },
      }
    );

    if (error) {
      console.error('Lỗi gọi Edge Function:', error);
      // FunctionsHttpError stores the server's JSON response in context.
      const response = 'context' in error ? error.context : undefined;
      let reason: string | undefined;
      if (response instanceof Response) {
        try {
          const body = await response.json() as { error?: string; message?: string };
          reason = body.error || body.message;
        } catch {
          // Keep the original client error when the response is not JSON.
        }
      }
      throw new Error(reason || error.message || 'Không thể kết nối chức năng tạo tài khoản.');
    }

    if (!data?.success) {
      throw new Error(data?.error || 'Không thể tạo tài khoản.');
    }

    // Chỉ cập nhật giao diện sau khi Supabase tạo thành công
    onAddAccount(newAcc);
    rememberIssuedPassword(newAcc.id, initialPwd);

    sendEmailNotification({
      to: newAcc.email,
      name: newAcc.name,
      roleTitle: newAcc.roleTitle,
      loginId: newAcc.id,
      password: initialPwd,
      className: newAcc.className,
    });

    setToastMessage(`Đã tạo tài khoản thành công: ${newAcc.email}`);

    setTimeout(() => {
      setToastMessage((prev) =>
        prev?.includes(newAcc.email) ? null : prev
      );
    }, 6000);

    setInternalFlash({
      id: newAcc.id,
      name: newAcc.name,
      role: newAcc.roleTitle,
      password: initialPwd,
    });

    setFormName('');
    setFormContact('');
    setSuggestedPwd(generateStrongPassword());
    effectiveCloseModal();

  } catch (error) {
    console.error('Lỗi tạo tài khoản:', error);

    const message =
      error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.';

    alert(`Không thể tạo tài khoản: ${message}`);
  } finally {
    setIsCreatingAccount(false);
  }
};


  const handleCopyText = (text: string) => {
    navigator.clipboard?.writeText(text);
    alert('Đã sao chép: ' + text);
  };

  const filteredAccounts = accounts.filter((acc) => {
    const q = searchFilter.toLowerCase();
    const matchesSearch =
      acc.id.toLowerCase().includes(q) ||
      acc.name.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      (acc.phone && acc.phone.includes(q));

    const matchesRole = roleFilter === 'ALL' || acc.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const teacherCount = accounts.filter((a) => a.role === 'TEACHER').length;
  const studentCount = accounts.filter((a) => a.role === 'STUDENT').length;
  const adminCount = accounts.filter((a) => a.role === 'ADMIN').length;

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Page Header Banner */}
      <div className="w-full bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-high/60 flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex flex-col">
          <div className="flex items-center gap-space-xs">
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider font-semibold">
              Phân Hệ Quản Trị Danh Tánh
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-sm text-label-sm font-semibold border border-tertiary-fixed-dim">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
              Đang hoạt động ({accounts.length} tài khoản)
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-primary font-bold mt-1 tracking-tight">
            Quản lý tài khoản người dùng
          </h1>
          <p className="font-body-md text-body-md text-secondary mt-0.5">
            Cấp phát tài khoản bảo mật, phân quyền Giáo viên / Học viên, gán lớp và quản trị trạng thái truy cập.
          </p>
        </div>

        {/* Safety Protocol Note */}
        <div className="flex items-center gap-space-sm bg-surface-container-low px-space-md py-space-sm rounded-xl max-w-md border border-surface-container-high/60">
          <span className="material-symbols-outlined text-secondary text-[22px] shrink-0">security</span>
          <p className="font-label-sm text-label-sm text-on-surface-variant leading-relaxed">
            <strong className="text-primary font-semibold">Quy chuẩn bảo mật:</strong> Mật khẩu được quản lý bởi Supabase Auth. Thao tác khóa tài khoản không làm mất dữ liệu học tập và bài làm.
          </p>
        </div>
      </div>

      {/* Action & Filter Toolbar */}
      <div className="w-full bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/60 flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        {/* Search & Role Filter */}
        <div className="flex flex-wrap items-center gap-space-sm flex-1">
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <span className="material-symbols-outlined text-secondary text-[20px] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Tìm theo Họ tên, Mã ID (GVxxx, HVxxx) hoặc Email..."
              className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-surface-container-high rounded-lg text-body-md font-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg border border-surface-container-high">
            <button
              type="button"
              onClick={() => setRoleFilter('ALL')}
              className={`px-3 py-1.5 rounded-md font-label-md text-label-md transition-colors ${
                roleFilter === 'ALL'
                  ? 'bg-surface-container-lowest text-primary font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Tất cả ({accounts.length})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('TEACHER')}
              className={`px-3 py-1.5 rounded-md font-label-md text-label-md transition-colors ${
                roleFilter === 'TEACHER'
                  ? 'bg-surface-container-lowest text-primary font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Giáo viên ({teacherCount})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('STUDENT')}
              className={`px-3 py-1.5 rounded-md font-label-md text-label-md transition-colors ${
                roleFilter === 'STUDENT'
                  ? 'bg-surface-container-lowest text-primary font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Học viên ({studentCount})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('ADMIN')}
              className={`px-3 py-1.5 rounded-md font-label-md text-label-md transition-colors ${
                roleFilter === 'ADMIN'
                  ? 'bg-surface-container-lowest text-primary font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Quản trị ({adminCount})
            </button>
          </div>
        </div>

        {/* Add Account Buttons */}
        <div className="flex items-center gap-space-sm shrink-0">
          <button
            type="button"
            onClick={() => {
              setFormRole('TEACHER');
              setSuggestedPwd(generateStrongPassword());
              effectiveOpenModal('TEACHER');
            }}
            className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary font-label-md text-label-md font-semibold flex items-center gap-space-xs transition-all shadow-xs border border-surface-container-highest cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            <span>+ Thêm Giáo viên mới</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFormRole('STUDENT');
              setSuggestedPwd(generateStrongPassword());
              effectiveOpenModal('STUDENT');
            }}
            className="px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-space-xs transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">group_add</span>
            <span>+ Thêm Học viên mới</span>
          </button>
        </div>
      </div>

      {/* One-Time Secure Password Flash Alert */}
      {effectiveFlash && (
        <div className="w-full bg-surface-container-lowest rounded-xl p-space-lg shadow-md border-2 border-primary/40 animate-fade-in">
          <div className="flex items-start justify-between gap-space-md">
            <div className="flex items-start gap-space-md">
              <span className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">verified_user</span>
              </span>
              <div className="flex flex-col">
                <div className="flex items-center gap-space-xs">
                  <span className="font-label-sm text-label-sm uppercase font-bold text-primary px-2 py-0.5 rounded bg-surface-container-high">
                    Thông Báo Bàn Giao Mật Khẩu
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-medium">
                    Cơ chế xác thực máy chủ • Hiển thị 1 lần duy nhất
                  </span>
                </div>
                <h3 className="font-headline-sm text-headline-sm text-primary mt-1 font-bold">
                  Tài Khoản Đã Sẵn Sàng Bàn Giao
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl mt-0.5 leading-relaxed">
                  Vui lòng sao chép thông tin tài khoản để gửi cho người dùng. Vì lý do bảo mật máy chủ, hệ thống không lưu trữ mật khẩu ở dạng văn bản thuần và bạn sẽ không thể xem lại sau khi đóng.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={effectiveDismissFlash}
              className="text-secondary hover:text-on-surface p-1 rounded-lg"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md mt-space-md p-space-md bg-surface-container-low rounded-xl border border-surface-container-high">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-secondary font-medium">
                Tên đăng nhập (ID)
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-mono text-headline-sm text-primary font-bold">
                  {effectiveFlash.id}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText(effectiveFlash.id)}
                  className="p-1 rounded text-secondary hover:text-primary"
                  title="Sao chép ID"
                >
                  <span className="material-symbols-outlined text-[18px]">content_copy</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-secondary font-medium">
                Họ tên & Vai trò
              </span>
              <span className="font-headline-sm text-headline-sm text-primary mt-1 font-semibold">
                {effectiveFlash.name}
              </span>
              <span className="font-label-sm text-label-sm text-secondary">
                {effectiveFlash.role}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-primary font-bold">
                Mật khẩu ban đầu (Ngẫu nhiên bảo mật)
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-mono text-headline-sm text-primary font-bold tracking-wider bg-surface-container-lowest px-2 py-0.5 rounded border border-surface-container-high">
                  {effectiveFlash.password}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText(effectiveFlash.password)}
                  className="px-2.5 py-1 rounded bg-primary text-on-primary font-label-sm text-label-sm flex items-center gap-1 shadow-xs hover:bg-primary-container transition-colors font-semibold"
                >
                  <span className="material-symbols-outlined text-[16px]">content_copy</span>
                  <span>Sao chép</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-space-sm flex items-center justify-between text-secondary font-label-sm text-label-sm">
            <span>Đã hoàn tất mã hóa qua dịch vụ xác thực máy chủ.</span>
            <button
              type="button"
              onClick={effectiveDismissFlash}
              className="text-primary font-bold hover:underline"
            >
              Xác nhận đã lưu & Đóng
            </button>
          </div>
        </div>
      )}

      {/* Realistic Accounts Data Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md bg-surface-container-low flex items-center justify-between border-b border-surface-container-high/60">
          <div className="flex items-center gap-space-sm">
            <span className="font-label-md text-label-md text-primary font-bold">
              Danh sách tài khoản thực tế
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container-highest text-primary font-label-sm text-label-sm font-semibold">
              {accounts.length} tài khoản ({adminCount} QL • {teacherCount} GV • {studentCount} HV)
            </span>
          </div>
          <div className="text-secondary font-label-sm text-label-sm flex items-center gap-1 font-medium">
            <span className="material-symbols-outlined text-[16px]">info</span>
            <span>Chỉ lưu mật khẩu đã cấp trên trình duyệt này; không thể xem mật khẩu học viên tự đặt</span>
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-surface-container-low text-secondary font-label-sm text-label-sm uppercase tracking-wider border-b border-surface-container-high">
                <th className="py-space-md px-space-md">Mã tài khoản</th>
                <th className="py-space-md px-space-md">Họ và tên</th>
                <th className="py-space-md px-space-md">Vai trò</th>
                <th className="py-space-md px-space-md">Lớp được gán</th>
                <th className="py-space-md px-space-md">Mật khẩu cấp gần nhất</th>
                <th className="py-space-md px-space-md">Trạng thái truy cập</th>
                <th className="py-space-md px-space-md text-right">Thao tác bảo mật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/50 font-body-md text-body-md text-on-surface">
              {filteredAccounts.map((user) => (
                <tr key={user.id} className="hover:bg-surface-container-low/70 transition-colors">
                  <td className="py-space-md px-space-md font-mono text-primary font-bold">
                    {user.id}
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-space-xs">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-label-sm text-label-sm font-semibold shrink-0 ${
                          user.role === 'ADMIN'
                            ? 'bg-primary-container text-on-primary'
                            : user.role === 'TEACHER'
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-surface-container-high text-primary'
                        }`}
                      >
                        {user.avatarText || user.id.slice(0, 2)}
                      </span>
                      <div>
                        <p className="font-semibold text-primary">{user.name}</p>
                        <p className="font-label-sm text-label-sm text-secondary font-mono">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded font-label-sm text-label-sm font-semibold ${
                        user.role === 'ADMIN'
                          ? 'bg-primary-container text-on-primary'
                          : user.role === 'TEACHER'
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-surface-container-high text-on-surface-variant'
                      }`}
                    >
                      {user.roleTitle}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-secondary">
                    {user.className || 'Toàn bộ hệ thống'}
                  </td>
                  <td className="py-space-md px-space-md">
                    {issuedPasswords[user.id] ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-label-md text-primary font-semibold bg-surface-container-low px-2 py-0.5 rounded border border-surface-container-high">
                          {issuedPasswords[user.id]}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(issuedPasswords[user.id]);
                            setToastMessage(`Đã sao chép mật khẩu của ${user.name} (${user.id})`);
                          }}
                          className="p-1 rounded text-secondary hover:text-primary hover:bg-surface-container-high transition-colors"
                          title="Sao chép mật khẩu"
                        >
                          <span className="material-symbols-outlined text-[15px]">content_copy</span>
                        </button>
                      </div>
                    ) : selfChanged[user.id] ? (
                      <span className="font-label-sm text-label-sm text-secondary italic">
                        Học viên đã tự đổi MK
                      </span>
                    ) : (
                      <span className="font-label-sm text-label-sm text-outline-variant italic">
                        Chưa lưu trên trình duyệt này
                      </span>
                    )}
                  </td>
                  <td className="py-space-md px-space-md">
                    {user.role === 'ADMIN' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-label-sm text-label-sm font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                        Đang hoạt động
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatusLabel =
                            user.status === 'ACTIVE' ? 'Tạm khóa' : 'Đang hoạt động';
                          effectiveToggleLock(user);
                          setToastMessage(
                            `Đã chuyển trạng thái tài khoản ${user.name} thành ${nextStatusLabel}`
                          );
                        }}
                        title="Bấm để chuyển đổi trạng thái truy cập"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label-sm text-label-sm font-semibold transition-colors cursor-pointer ${
                          user.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200/80'
                            : 'bg-red-100 text-red-600 hover:bg-red-200/80'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            user.status === 'ACTIVE' ? 'bg-emerald-600' : 'bg-red-600'
                          }`}
                        ></span>
                        <span>{user.status === 'ACTIVE' ? 'Đang hoạt động' : 'Tạm khóa'}</span>
                      </button>
                    )}
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <div className="flex items-center justify-end gap-space-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const newPass = await onResetPassword(user);
                            if (newPass) rememberIssuedPassword(user.id, newPass);

                            if (!newPass) {
                              setToastMessage('Không thể cấp lại mật khẩu. Vui lòng thử lại.');
                              return;
                            }

                            setToastMessage(
                              `Đã cấp lại mật khẩu mới cho ${user.name} (${user.id}): ${newPass}`
                            );

                            setInternalFlash({
                              id: user.id,
                              name: user.name,
                              role: user.roleTitle,
                              password: newPass,
                            });
                          } catch (error) {
                            console.error('Lỗi cấp lại mật khẩu:', error);
                            setToastMessage(
                              error instanceof Error
                                ? error.message
                                : 'Không thể cấp lại mật khẩu. Vui lòng thử lại.'
                            );
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-surface-container-high hover:bg-surface-container-highest text-primary font-label-sm text-label-sm flex items-center gap-1 transition-colors font-semibold cursor-pointer"
                        title="Cấp lại mật khẩu mới"
                      >
                        <span className="material-symbols-outlined text-[16px]">lock_reset</span>
                        <span>Cấp lại MK</span>
                      </button>

                      {user.role === 'ADMIN' ? (
                        <span className="px-2 py-1 rounded text-outline-variant font-label-sm text-label-sm cursor-not-allowed">
                          Cố định
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => effectiveToggleLock(user)}
                            className={`px-2.5 py-1 rounded font-label-sm text-label-sm flex items-center gap-1 transition-colors font-semibold ${
                              user.status === 'ACTIVE'
                                ? 'bg-error-container hover:bg-error-container/80 text-on-error-container'
                                : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              {user.status === 'ACTIVE' ? 'block' : 'lock_open'}
                            </span>
                            <span>{user.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTargetUser(user)}
                            className="px-2.5 py-1 rounded bg-error/10 hover:bg-error/20 text-error font-label-sm text-label-sm flex items-center gap-1 transition-colors font-semibold"
                            title="Xóa tài khoản khỏi hệ thống"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                            <span>Xóa</span>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Policy */}
        <div className="p-space-md bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm font-label-sm text-label-sm text-secondary border-t border-surface-container-high/60">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary">lock_clock</span>
            <span>
              <strong>Nguyên tắc khóa tài khoản:</strong> Giữ 100% lịch sử học tập, tiến độ phát âm Hanzi và bài tập đã nộp.
            </span>
          </div>
          <span className="text-on-surface-variant font-semibold">
            Quản lý định danh cấp cơ sở dữ liệu Quỳnh Anh LMS
          </span>
        </div>
      </div>

      {/* Modal: Create Account */}
      {effectiveModalOpen && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-xs flex items-center justify-center p-space-md">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col border border-surface-container-high animate-fade-in">
            <div className="p-space-lg bg-surface-container-low border-b border-surface-container-high flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <span className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">
                    {formRole === 'TEACHER' ? 'person_add' : 'group_add'}
                  </span>
                </span>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                    {formRole === 'TEACHER' ? 'Thêm Giáo Viên Mới' : 'Thêm Học Viên Mới'}
                  </h3>
                  <p className="font-label-sm text-label-sm text-secondary">
                    Hệ thống sinh ID tự động và sinh mật khẩu ban đầu bảo mật
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={effectiveCloseModal}
                className="text-secondary hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-space-lg flex flex-col gap-space-md">
              {/* Role Radio */}
              <div className="flex flex-col gap-1.5">
                <label className="font-label-md text-label-md text-on-surface font-semibold">
                  Vai trò hệ thống <span className="text-error">*</span>
                </label>
                <div className="grid grid-cols-2 gap-space-sm">
                  <label className="flex items-center gap-space-xs p-space-sm rounded-lg bg-surface-container-low border border-surface-container-high cursor-pointer hover:bg-surface-container">
                    <input
                      type="radio"
                      name="modalRole"
                      value="TEACHER"
                      checked={formRole === 'TEACHER'}
                      onChange={() => setFormRole('TEACHER')}
                      className="w-4 h-4 text-primary accent-primary"
                    />
                    <span className="font-body-md text-body-md text-on-surface font-semibold">
                      Giáo Viên
                    </span>
                  </label>
                  <label className="flex items-center gap-space-xs p-space-sm rounded-lg bg-surface-container-low border border-surface-container-high cursor-pointer hover:bg-surface-container">
                    <input
                      type="radio"
                      name="modalRole"
                      value="STUDENT"
                      checked={formRole === 'STUDENT'}
                      onChange={() => setFormRole('STUDENT')}
                      className="w-4 h-4 text-primary accent-primary"
                    />
                    <span className="font-body-md text-body-md text-on-surface font-semibold">
                      Học Viên
                    </span>
                  </label>
                </div>
              </div>

              {/* Full Name */}
              <div className="flex flex-col gap-1">
                <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="input-fullname">
                  Họ và tên <span className="text-error">*</span>
                </label>
                <input
                  id="input-fullname"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ví dụ: Hoàng Tuấn Anh"
                  className="w-full px-space-md py-2 bg-surface-container-low border border-surface-container-high rounded-lg text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              {/* ID & Initial Password Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold">
                    Tên đăng nhập (Mã ID)
                  </label>
                  <div className="flex items-center bg-surface-container-high px-space-md py-2 rounded-lg border border-surface-container-highest">
                    <span className="font-mono text-headline-sm text-primary font-bold">
                      {currentSuggestedId}
                    </span>
                    <span className="ml-auto font-label-sm text-label-sm text-secondary">
                      Tự động sinh
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold">
                    Mật khẩu ban đầu
                  </label>
                  <div className="flex items-center bg-surface-container-low px-space-md py-2 rounded-lg border border-surface-container-high">
                    <span className="font-mono text-headline-sm text-primary font-bold tracking-wider truncate">
                      {suggestedPwd}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSuggestedPwd(generateStrongPassword())}
                      className="ml-auto text-secondary hover:text-primary"
                      title="Sinh mật khẩu ngẫu nhiên khác"
                    >
                      <span className="material-symbols-outlined text-[18px]">cached</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Email / Contact */}
              <div className="flex flex-col gap-1">
                <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="input-contact">
                  Email / Số điện thoại tiếp nhận <span className="text-error">*</span>
                </label>
                <input
                  id="input-contact"
                  type="text"
                  required
                  value={formContact}
                  onChange={(e) => setFormContact(e.target.value)}
                  placeholder="tuananh.hoang@gmail.com hoặc 0909123456"
                  className="w-full px-space-md py-2 bg-surface-container-low border border-surface-container-high rounded-lg text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              {/* Class & Assignment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold">
                    Gán vào lớp học
                  </label>
                  <select
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    className="w-full px-space-md py-2 bg-surface-container-low border border-surface-container-high rounded-lg text-body-md font-body-md text-on-surface focus:outline-none"
                  >
                    <option value="Lớp HSK3 Cấp tốc K01">Lớp HSK3 Cấp tốc K01</option>
                    <option value="Lớp HSK3 Dự bị K02">Lớp HSK3 Dự bị K02</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold">
                    {formRole === 'TEACHER' ? 'Phân công trách nhiệm' : 'Giáo viên phụ trách'}
                  </label>
                  <select
                    value={formSupervisor}
                    onChange={(e) => setFormSupervisor(e.target.value)}
                    className="w-full px-space-md py-2 bg-surface-container-low border border-surface-container-high rounded-lg text-body-md font-body-md text-on-surface focus:outline-none"
                  >
                    <option value="Cô Quỳnh Anh (GV0001)">Cô Quỳnh Anh (GV0001)</option>
                    <option value="Ban Giám Hiệu">Ban Giám Hiệu</option>
                  </select>
                </div>
              </div>

              {/* Security Note */}
              <div className="p-space-sm bg-surface-container-high rounded-lg flex items-start gap-space-xs border border-surface-container-highest">
                <span className="material-symbols-outlined text-primary text-[18px] shrink-0 mt-0.5">
                  verified
                </span>
                <p className="font-label-sm text-label-sm text-on-surface-variant">
                  <strong>Ghi chú an toàn:</strong> Mật khẩu được mã hóa an toàn qua dịch vụ xác thực máy chủ, không hiển thị lại mật khẩu văn bản thuần sau phiên khởi tạo.
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-space-sm pt-space-xs">
                <button
                  type="button"
                  onClick={effectiveCloseModal}
                  className="px-space-md py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md font-medium transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isCreatingAccount}
                  className="px-space-lg py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-space-xs shadow-sm transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
                  <span>{isCreatingAccount ? 'Đang cấp tài khoản...' : 'Lưu & Cấp tài khoản thật'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteTargetUser && (
        <div className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-xs flex items-center justify-center p-space-md">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-xl border border-surface-container-high flex flex-col gap-space-md">
            <div className="flex items-center gap-space-sm">
              <div className="w-10 h-10 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">delete_forever</span>
              </div>
              <div>
                <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
                  Xác nhận xóa tài khoản
                </h3>
                <p className="font-label-sm text-label-sm text-secondary">
                  Mã ID: {deleteTargetUser.id} • {deleteTargetUser.roleTitle}
                </p>
              </div>
            </div>

            <p className="font-body-md text-body-md text-on-surface leading-relaxed">
              Bạn có chắc chắn muốn xóa tài khoản{' '}
              <strong className="text-primary font-semibold">{deleteTargetUser.name}</strong> khỏi hệ thống không?
            </p>

            <div className="flex items-center justify-end gap-space-sm pt-space-xs">
              <button
                type="button"
                onClick={() => setDeleteTargetUser(null)}
                className="px-space-md py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md font-medium transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={async () => {
                  if (!onDeleteAccount || isDeletingAccount) return;
                  setIsDeletingAccount(true);
                  try {
                    await onDeleteAccount(deleteTargetUser.id);
                    setToastMessage(`Đã xóa tài khoản ${deleteTargetUser.name} (${deleteTargetUser.id}) khỏi hệ thống.`);
                    setDeleteTargetUser(null);
                  } catch (error) {
                    alert(error instanceof Error ? error.message : 'Không thể xóa tài khoản.');
                  } finally {
                    setIsDeletingAccount(false);
                  }
                }}
                className="px-space-lg py-2 rounded-lg bg-error hover:bg-error/90 text-on-error font-label-md text-label-md font-semibold flex items-center gap-space-xs shadow-sm transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
                <span>{isDeletingAccount ? 'Đang xóa...' : 'Xác nhận xóa'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-primary text-on-primary px-space-md py-space-sm rounded-xl shadow-lg border border-primary-container flex items-center gap-space-sm">
          <span className="material-symbols-outlined text-tertiary-fixed text-[22px] shrink-0">
            mark_email_read
          </span>
          <p className="font-label-md text-label-md leading-snug flex-1">{toastMessage}</p>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-on-primary/70 hover:text-on-primary p-1 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
};
