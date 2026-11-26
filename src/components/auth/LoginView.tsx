import React, { useState } from 'react';
import { UserAccount } from '../../types';
import { supabase } from '../../lib/supabase';

interface LoginViewProps {
  onLoginSuccess: (user: UserAccount) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isHighlightingSupport, setIsHighlightingSupport] = useState(false);


const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setErrorText(null);
  setIsSubmitting(true);

  try {
    const email = username.trim().toLowerCase();

    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (authError || !authData.user) {
      throw new Error('Email hoặc mật khẩu không chính xác.');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('account_code, full_name, role, email, phone, is_active')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      throw new Error('Không tìm thấy hồ sơ tài khoản. Vui lòng liên hệ quản lý.');
    }

    if (!profile.is_active) {
      await supabase.auth.signOut();
      throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản lý.');
    }

    if (!profile.account_code) {
      await supabase.auth.signOut();
      throw new Error('Tài khoản chưa được cấp mã định danh.');
    }

    const roleTitles: Record<string, string> = {
      ADMIN: 'Quản lý',
      TEACHER: 'Giáo viên',
      STUDENT: 'Học viên',
    };

    const user: UserAccount = {
      id: profile.account_code,
      supabaseId: authData.user.id,
      name: profile.full_name,
      role: profile.role,
      roleTitle: roleTitles[profile.role] || profile.role,
      email: profile.email || authData.user.email || '',
      phone: profile.phone || '',
      status: 'ACTIVE',
    };

    onLoginSuccess(user);
  } catch (error) {
    setErrorText(
      error instanceof Error
        ? error.message
        : 'Đã xảy ra lỗi khi đăng nhập. Vui lòng thử lại.'
    );
  } finally {
    setIsSubmitting(false);
  }
};

  return (
    <main className="w-full min-h-screen flex items-center justify-center p-4 md:p-margin bg-surface">
      <div className="relative w-full max-w-5xl mx-auto flex flex-col lg:flex-row shadow-2xl rounded-2xl overflow-hidden bg-surface-container-lowest border border-surface-container-high/60">
        {/* Left Column: Brand & Academic Ambience */}
        <div className="relative lg:w-5/12 bg-primary text-on-primary p-6 md:p-space-xl flex flex-col justify-between overflow-hidden">
          {/* Subtle Hanzi Watermark */}
          <div className="absolute -right-8 -bottom-10 select-none pointer-events-none opacity-5 font-hanzi-display text-[160px] leading-none text-surface-container-lowest">
            学而时习
          </div>
          <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-secondary-container/10 blur-2xl pointer-events-none"></div>

          {/* Header Brand */}
          <div className="relative z-10 flex flex-col gap-space-sm">
            <div className="inline-flex items-center gap-space-xs px-space-sm py-1 rounded bg-primary-container text-tertiary-fixed w-fit font-label-sm tracking-wide border border-tertiary-fixed/20">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              <span>HỆ THỐNG ĐÀO TẠO HSK3 CHUẨN MỰC</span>
            </div>
            <div className="mt-space-md">
              <div className="font-hanzi-display text-hanzi-display text-tertiary-fixed tracking-wider">
                琼英汉语
              </div>
              <h1 className="font-display-lg text-display-lg text-on-primary tracking-tight mt-1">
                Quỳnh Anh Chinese
              </h1>
              <p className="font-body-md text-body-md text-surface-variant/80 mt-space-xs leading-relaxed">
                Cổng thông tin nội bộ dành riêng cho Cán bộ Quản lý, Giảng viên và Học viên HSK3.
              </p>
            </div>
          </div>

          {/* Academic Philosophy Card */}
          <div className="relative z-10 my-space-lg p-space-md rounded-xl bg-primary-container/70 shadow-inner flex flex-col gap-space-sm border border-surface-container-high/20">
            <div className="flex items-center gap-space-xs text-tertiary-fixed font-label-md text-label-md">
              <span className="material-symbols-outlined text-[18px]">auto_stories</span>
              <span>TIÊU CHUẨN GIẢNG DẠY HSK3</span>
            </div>
            <p className="font-body-md text-body-md text-on-primary-container leading-relaxed">
              Tối ưu hóa phản xạ chữ Hán giản thể (汉字), chuẩn hóa phát âm Pinyin và kèm cặp lộ trình theo sát từng ngày học.
            </p>
            <div className="flex items-center gap-space-md pt-space-xs text-surface-variant font-label-sm text-label-sm">
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed"></span>
                <span>600+ Từ vựng HSK3</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-container"></span>
                <span>Ngữ pháp thực chiến</span>
              </div>
            </div>
          </div>

          {/* Footer Copyright */}
          <div className="relative z-10 pt-space-md flex items-center justify-between font-label-sm text-label-sm text-surface-variant/70 border-t border-surface-container-high/20">
            <span>© 2025 Quỳnh Anh Chinese</span>
            <span>Phiên bản v2.4.0</span>
          </div>
        </div>

        {/* Right Column: Authentication Form */}
        <div className="lg:w-7/12 p-6 md:p-space-xl flex flex-col justify-between bg-surface-container-lowest">
          <div className="w-full max-w-md mx-auto flex flex-col gap-space-lg">
            {/* Form Heading */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-secondary uppercase tracking-wider font-semibold">
                  Đăng nhập tài khoản
                </span>
                <span className="px-space-xs py-0.5 rounded bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-medium">
                  Bảo mật nội bộ
                </span>
              </div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
                Chào mừng trở lại
              </h2>
              <p className="font-body-md text-body-md text-outline">
                Vui lòng nhập mã định danh và mật khẩu được trung tâm cấp phát.
              </p>
            </div>

            {/* Error Notification Alert */}
            {errorText && (
              <div className="rounded-xl p-space-md flex items-start gap-space-sm bg-error-container text-on-error-container animate-fade-in shadow-sm border border-error/20">
                <span className="material-symbols-outlined text-[20px] text-error shrink-0 mt-0.5">
                  error
                </span>
                <div className="flex-1">
                  <p className="font-label-md text-label-md leading-snug">{errorText}</p>
                </div>
              </div>
            )}

            {/* Actual Form */}
            <form className="flex flex-col gap-space-md" onSubmit={handleSubmit}>
              {/* Username Input */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label-md text-label-md text-on-surface flex items-center justify-between font-semibold"
                  htmlFor="usernameInput"
                >
                  <span>Email đăng nhập</span>
                  <span className="text-outline font-label-sm text-label-sm font-normal">
                    Ví dụ: QL_ADMIN, GV0001, HV0001
                  </span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
                    badge
                  </span>
                  <input
                    id="usernameInput"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nhập email đã được cấp..."
                    className="w-full h-11 pl-10 pr-3 rounded-lg bg-surface-container-low text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-surface-container-high transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    className="font-label-md text-label-md text-on-surface font-semibold"
                    htmlFor="passwordInput"
                  >
                    Mật khẩu
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHighlightingSupport(true);
                      setTimeout(() => setIsHighlightingSupport(false), 1500);
                    }}
                    className="font-label-sm text-label-sm text-secondary hover:text-primary transition-colors cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
                    lock
                  </span>
                  <input
                    id="passwordInput"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu được cấp..."
                    className="w-full h-11 pl-10 pr-10 rounded-lg bg-surface-container-low text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-surface-container-high transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 p-1 text-outline hover:text-on-surface transition-colors cursor-pointer"
                    title="Hiển thị/Ẩn mật khẩu"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-space-xs">
                <button
                  id="submitBtn"
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-headline-sm flex items-center justify-center gap-space-sm shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <span className="material-symbols-outlined text-[20px] animate-spin">
                        progress_activity
                      </span>
                      <span>Đang cấp quyền truy cập...</span>
                    </>
                  ) : (
                    <>
                      <span>Đăng nhập hệ thống</span>
                      <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Security Notice Box */}
            <div
              className={`rounded-xl p-space-md text-on-surface flex items-start gap-space-sm transition-all duration-300 border border-surface-container-high ${
                isHighlightingSupport
                  ? 'bg-surface-container-high ring-2 ring-primary/40'
                  : 'bg-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] text-secondary shrink-0 mt-0.5">
                verified_user
              </span>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-space-xs">
                  <span className="font-label-md text-label-md text-primary font-bold">
                    Chính sách tài khoản đào tạo
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-error-container text-on-error-container font-label-sm text-label-sm font-semibold">
                    Không mở đăng ký tự do
                  </span>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                  Học viên & Giáo viên sử dụng tài khoản do Quản lý trung tâm cấp. Không hỗ trợ đăng ký tự do.
                  Mọi yêu cầu cấp mới hoặc khôi phục mã truy cập xin vui lòng liên hệ trực tiếp Bộ phận Học vụ.
                </p>
              </div>
            </div>

    
          </div>

          {/* Hotline Footer */}
          <div className="w-full max-w-md mx-auto pt-space-lg flex items-center justify-between text-outline font-label-sm text-label-sm border-t border-surface-container-high/60 mt-space-md">
            <span>Hỗ trợ kỹ thuật: hotro@quynhanhchinese.edu.vn</span>
            <span className="flex items-center gap-1.5 text-on-surface">
              <span className="w-2 h-2 rounded-full bg-on-tertiary-container animate-pulse"></span>
              <span className="font-medium">Máy chủ trực tuyến</span>
            </span>
          </div>
        </div>
      </div>
    </main>
  );
};
