import React from 'react';
import { UserRole } from '../types';

interface SidebarProps {
  role: UserRole;
  currentTab: string;
  onTabChange: (tabId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ role, currentTab, onTabChange }) => {
  const getNavItems = () => {
    if (role === 'ADMIN') {
      return {
        sectionTitle: 'Quản Trị Trung Tâm',
        items: [
          {
            id: 'quan_ly_tong_quan',
            label: 'Tổng quan hệ thống',
            icon: 'dashboard',
          },
          {
            id: 'quan_ly_tai_khoan',
            label: 'Quản lý tài khoản',
            icon: 'manage_accounts',
          },
          {
            id: 'quan_ly_lop',
            label: 'Quản lý lớp',
            icon: 'cast_for_education',
          },
          {
            id: 'quan_ly_bao_cao',
            label: 'Báo cáo tổng hợp',
            icon: 'bar_chart',
          },
          {
            id: 'quan_ly_duyet_ho_tro',
            label: 'Duyệt kế hoạch hỗ trợ',
            icon: 'fact_check',
          },
        ],
      };
    }

    if (role === 'TEACHER') {
      return {
        sectionTitle: 'Giáo Viên HSK3',
        items: [
          {
            id: 'giao_vien_tong_quan',
            label: 'Tổng quan',
            icon: 'dashboard',
          },
          {
            id: 'giao_vien_buoi_hoc_tai_lieu',
            label: 'Buổi học và tài liệu',
            icon: 'menu_book',
          },
          {
            id: 'giao_vien_tu_vung',
            label: 'Quản lý từ vựng & Flashcard',
            icon: 'style',
          },
          {
            id: 'giao_vien_cham_bai',
            label: 'Chấm bài và trả kết quả',
            icon: 'rate_review',
          },
          {
            id: 'giao_vien_phan_hoi',
            label: 'Phản hồi khó khăn',
            icon: 'forum',
          },
          {
            id: 'giao_vien_ke_hoach_bo_tro',
            label: 'Kế hoạch bổ trợ',
            icon: 'rule',
          },
        ],
      };
    }

    // Default: STUDENT
    return {
      sectionTitle: 'Không gian Học viên',
      items: [
        {
          id: 'hoc_vien_tong_quan',
          label: 'Tổng quan (Việc cần làm)',
          icon: 'checklist',
        },
        {
          id: 'hoc_vien_ho_so',
          label: 'Hồ sơ và mục tiêu học tập',
          icon: 'account_box',
        },
        {
          id: 'hoc_vien_tu_vung',
          label: 'Ôn từ vựng (Flashcard)',
          icon: 'style',
        },
        {
          id: 'hoc_vien_lich_hoc',
          label: 'Lịch học và tài liệu',
          icon: 'calendar_month',
        },
        {
          id: 'hoc_vien_bai_tap',
          label: 'Bài tập của tôi',
          icon: 'task',
        },
        {
          id: 'hoc_vien_ket_qua',
          label: 'Kết quả và nhận xét',
          icon: 'rate_review',
        },
        {
          id: 'hoc_vien_phan_hoi',
          label: 'Phản hồi khó khăn',
          icon: 'forum',
        },
        {
          id: 'hoc_vien_ke_hoach',
          label: 'Kế hoạch hỗ trợ của tôi',
          icon: 'assignment_turned_in',
        },
      ],
    };
  };

  const navConfig = getNavItems();

  return (
    <aside className="fixed left-0 top-16 bottom-0 w-64 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.03)] z-40 flex flex-col justify-between py-space-md border-r border-surface-container-high/60">
      <div className="flex flex-col gap-space-md overflow-y-auto px-space-sm">
        <div className="px-space-md pt-space-xs">
          <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
            {navConfig.sectionTitle}
          </p>
        </div>
        <nav className="flex flex-col gap-1">
          {navConfig.items.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full text-left px-space-md py-2.5 rounded-lg transition-all flex items-center gap-space-sm ${
                  isActive
                    ? 'bg-surface-container-high text-primary font-semibold shadow-xs'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-body-md text-body-md'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    isActive ? 'text-primary' : 'text-secondary'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Standards Pill */}
      <div className="px-space-md pt-space-sm bg-surface-container-lowest border-t border-surface-container-high/60">
        <div className="p-space-sm bg-surface-container-low rounded-xl flex items-center justify-between border border-surface-container-high/60">
          <div className="flex items-center gap-space-xs">
            <span className="material-symbols-outlined text-tertiary-container text-[18px]">
              translate
            </span>
            <span className="font-label-md text-label-md text-primary font-semibold">
              HSK 3 Chuẩn 2024
            </span>
          </div>
          <span className="px-1.5 py-0.5 bg-secondary-container text-on-secondary-container font-label-sm text-label-sm rounded font-bold">
            B1
          </span>
        </div>
      </div>
    </aside>
  );
};
