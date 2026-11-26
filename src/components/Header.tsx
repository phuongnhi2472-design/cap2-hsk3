import React, { useState } from 'react';
import { UserAccount } from '../types';

interface HeaderProps {
  currentUser: UserAccount;
  onLogout: () => void;
  onOpenResetPassword?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onLogout,
  onOpenResetPassword,
}) => {
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const getRoleBadge = () => {
    switch (currentUser.role) {
      case 'ADMIN':
        return {
          title: 'Quản trị viên Hệ thống',
          subtitle: 'Quản lý trung tâm',
          badgeText: 'QL',
          badgeBg: 'bg-primary-container text-on-primary',
        };
      case 'TEACHER':
        return {
          title: 'Cô Quỳnh Anh',
          subtitle: 'Giáo viên HSK3',
          badgeText: 'QA',
          badgeBg: 'bg-secondary text-on-secondary',
        };
      case 'STUDENT':
      default:
        return {
          title: currentUser.name,
          subtitle: 'Học viên chính thức',
          badgeText: currentUser.avatarText || '安',
          badgeBg: 'bg-primary text-on-primary',
        };
    }
  };

  const badgeInfo = getRoleBadge();

  return (
    <header className="fixed top-0 left-0 right-0 h-16 z-50 bg-surface-container-lowest/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-surface-container-high/60">
      <div className="w-full h-16 px-4 md:px-margin flex items-center justify-between gap-space-md">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-space-sm">
            <img
              alt="Quỳnh Anh Chinese Logo"
              className="h-8 w-auto object-contain"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCpU4TgaekgubjGSFSx0fVH7ZTqtjyWHmlJNwliCcxtZPuH1tAy4-FNQeP7AjvsGxHARoM8vJfQhr-HSHRpc7PX0rLdo0KBivqJcGrxrXWMZBpPYnRyaG9R7rB-JvKwWQbi3uYFc0wr5FArn6FqBWoEV-DTsKJjYPkX1zLHVaVFrc4ckbI3xKPTYtMrBgZm0_ZCqxHZJ-9hu0u_HGmNHluNw_Kf7hnbxhTi1gW_zyw0tXiwCAu5py8n"
            />
            <div className="flex flex-col">
              <span className="font-headline-sm text-headline-sm text-primary tracking-tight">
                Quỳnh Anh Chinese
              </span>
              <span className="font-pinyin-caption text-pinyin-caption text-secondary -mt-1 hidden sm:inline">
                {currentUser.role === 'STUDENT'
                  ? 'Cổng học tập Học viên HSK3'
                  : 'Hệ thống Quản lý Học tập & Lộ trình HSK3'}
              </span>
            </div>
          </div>
        </div>

        
        {/* Right User Bar */}
        <div className="flex items-center gap-space-sm sm:gap-space-md">
          {/* Student Academic Data Indicator */}
          {currentUser.role === 'STUDENT' && (
            <div className="hidden md:flex items-center gap-space-sm bg-surface-container-low px-space-md py-1.5 rounded-lg border border-surface-container-high/70">
              <span className="material-symbols-outlined text-tertiary-container text-[18px]">verified_user</span>
              <div className="flex flex-col items-start leading-none">
                <span className="font-label-md text-label-md text-primary font-semibold">
                  Dữ liệu học tập cá nhân
                </span>
                <span className="font-label-sm text-label-sm text-secondary">
                  Mã HV: {currentUser.id} • {currentUser.className}
                </span>
              </div>
            </div>
          )}

          {/* User Profile Badge */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center gap-space-sm bg-surface-container-low px-2 sm:px-space-sm py-1 rounded-xl border border-surface-container-high/60 hover:bg-surface-container transition-colors"
            >
              <div
                className={`w-8 h-8 rounded-full ${badgeInfo.badgeBg} flex items-center justify-center font-bold text-[14px] shrink-0`}
              >
                {badgeInfo.badgeText}
              </div>
              <div className="flex flex-col text-left pr-space-xs hidden sm:flex">
                <span className="font-label-md text-label-md text-primary font-semibold leading-tight">
                  {badgeInfo.title}
                </span>
                <span className="font-label-sm text-label-sm text-secondary">
                  {badgeInfo.subtitle}
                </span>
              </div>
              <span className="material-symbols-outlined text-[16px] text-secondary">expand_more</span>
            </button>
                      {showRoleMenu && (
  <div className="absolute right-0 top-12 w-64 bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container-high p-2 z-50">
    <div className="p-2 border-b border-surface-container-high/80">
      <p className="font-label-md text-label-md text-primary font-semibold">
        {badgeInfo.title}
      </p>
      <p className="font-label-sm text-label-sm text-secondary font-mono">
        {currentUser.email}
      </p>
    </div>

    {onOpenResetPassword && (
      <div className="pt-1">
        <button
          type="button"
          onClick={() => {
            setShowRoleMenu(false);
            onOpenResetPassword();
          }}
          className="w-full text-left px-2 py-1.5 rounded-lg text-body-md font-body-md text-on-surface hover:bg-surface-container-low flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px] text-secondary">lock_reset</span>
          <span>Đổi mật khẩu</span>
        </button>
      </div>
    )}
  </div>
)}
          </div>
  
          {/* Logout Button */}
          <button
            type="button"
            onClick={onLogout}
            className="px-2.5 sm:px-space-md py-1.5 rounded-lg text-error hover:bg-error-container hover:text-on-error-container transition-colors flex items-center gap-1 font-label-md text-label-md"
            title="Đăng xuất khỏi hệ thống"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>

        </div>
      </div>
    </header>
  );
};
