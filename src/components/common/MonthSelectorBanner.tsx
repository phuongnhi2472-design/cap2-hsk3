import React from 'react';
import {
  getMonthDateRange,
  getVietnamCurrentYearMonth,
} from '../../utils/monthStatsHelper';

interface MonthSelectorBannerProps {
  selectedYearMonth: string;
  onChangeYearMonth: (yearMonth: string) => void;
  title?: string;
  badgeText?: string;
  extraActions?: React.ReactNode;
}

export const MonthSelectorBanner: React.FC<MonthSelectorBannerProps> = ({
  selectedYearMonth,
  onChangeYearMonth,
  title,
  badgeText,
  extraActions,
}) => {
  const currentVietnamYM = getVietnamCurrentYearMonth();
  const isCurrentMonth = selectedYearMonth === currentVietnamYM;

  const { displayMonthTitle, formattedRange, year, month } =
    getMonthDateRange(selectedYearMonth);

  // Generate selectable months from 2026-09 to 2027-06 for testing
  const monthList: { value: string; label: string }[] = [];
  const startY = 2026;
  for (let y = startY; y <= 2027; y++) {
    const startM = y === 2026 ? 9 : 1;
    const endM = y === 2026 ? 12 : 12;
    for (let m = startM; m <= endM; m++) {
      const val = `${y}-${String(m).padStart(2, '0')}`;
      monthList.push({
        value: val,
        label: `Tháng ${String(m).padStart(2, '0')}/${y}`,
      });
    }
  }

  const handlePrev = () => {
    const curDate = new Date(year, month - 1, 1);
    curDate.setMonth(curDate.getMonth() - 1);
    const prevY = curDate.getFullYear();
    const prevM = String(curDate.getMonth() + 1).padStart(2, '0');
    onChangeYearMonth(`${prevY}-${prevM}`);
  };

  const handleNext = () => {
    const curDate = new Date(year, month - 1, 1);
    curDate.setMonth(curDate.getMonth() + 1);
    const nextY = curDate.getFullYear();
    const nextM = String(curDate.getMonth() + 1).padStart(2, '0');
    onChangeYearMonth(`${nextY}-${nextM}`);
  };

  const handleGoToCurrentMonth = () => {
    onChangeYearMonth(currentVietnamYM);
  };

  return (
    <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-surface-container-high/70 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Title & Range Display */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center flex-wrap gap-2">
          {badgeText && (
            <span className="px-2.5 py-0.5 rounded-md bg-primary-container text-on-primary text-xs font-semibold">
              {badgeText}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-surface-container-high text-primary text-xs font-bold">
            <span className="material-symbols-outlined text-[16px] text-tertiary">calendar_month</span>
            <span>{displayMonthTitle}</span>
          </span>
          {isCurrentMonth ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Tháng hiện tại
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-medium">
              Chế độ xem lịch sử / tương lai
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-2 mt-0.5">
          <h2 className="text-lg sm:text-xl font-bold text-primary tracking-tight">
            {title || displayMonthTitle}
          </h2>
        </div>

        <p className="text-xs text-secondary font-medium flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[15px] text-secondary">date_range</span>
          <span>{formattedRange}</span>
          <span className="text-slate-300">•</span>
          <span>Múi giờ: Asia/Ho_Chi_Minh</span>
        </p>
      </div>

      {/* Month Navigator Toolbar */}
      <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
        {/* Previous / Select / Next Stepper */}
        <div className="flex items-center bg-surface-container-low p-1 rounded-xl border border-surface-container-high shadow-xs">
          <button
            type="button"
            onClick={handlePrev}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-container transition-colors"
            title="Tháng trước"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
          </button>

          <select
            value={selectedYearMonth}
            onChange={(e) => onChangeYearMonth(e.target.value)}
            className="bg-transparent px-2.5 py-1 text-xs font-bold text-primary focus:outline-none cursor-pointer"
          >
            {monthList.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleNext}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-container transition-colors"
            title="Tháng sau"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>

        {/* Go to Current Month button */}
        {!isCurrentMonth && (
          <button
            type="button"
            onClick={handleGoToCurrentMonth}
            className="px-3 py-1.5 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant hover:bg-tertiary-fixed/80 text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
            title="Quay lại tháng hiện tại"
          >
            <span className="material-symbols-outlined text-[16px]">today</span>
            <span>Tháng hiện tại</span>
          </button>
        )}

        {extraActions}
      </div>
    </div>
  );
};
