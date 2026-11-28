import React from 'react';
import { LessonSession, HomeworkAssignment} from '../../types';
import { SessionScheduleCalendar } from '../sessions/SessionScheduleCalendar';
import { MOCK_REPOSITORIES } from '../../data/mockData';

interface StudentScheduleMaterialsProps {
  lessons: LessonSession[];
  assignments: HomeworkAssignment[];
}

export const StudentScheduleMaterials: React.FC<StudentScheduleMaterialsProps> = ({
  lessons,
  assignments,
}) => {
  return (
    <div className="flex flex-col w-full gap-space-lg">
      {/* Unified Sessions Calendar & Monthly List (Read-only for Students) */}
    <SessionScheduleCalendar
      sessions={lessons}
      onSaveSession={() => {}}
      isTeacher={false}
      accounts={[]}
      attendanceRecords={{}}
      onUpdateAttendance={() => {}}
      onDeleteAttendance={() => {}}
      assignments={assignments}
      onAddAssignment={async () => {}}
      onDeleteAssignment={async () => { throw new Error('Học viên không có quyền xóa bài tập.'); }}
    />

      {/* Exclusive Learning Repository (Khung Tài Liệu Độc Quyền) */}
      <section className="bg-surface-container-lowest rounded-2xl p-space-md md:p-space-lg shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md">
        <div className="flex items-center justify-between pb-space-xs border-b border-surface-container-high/60">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-primary font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">folder_special</span>
              Kho Tài Liệu Độc Quyền HSK3 • Cô Quỳnh Anh
            </h3>
            <p className="font-pinyin-caption text-pinyin-caption text-secondary mt-0.5">
              Học liệu lưu hành nội bộ bổ trợ phản xạ nghe nói và tự ôn tập tại nhà
            </p>
          </div>
          <span className="px-2.5 py-1 bg-surface-container rounded-full text-xs font-semibold text-secondary">
            Miễn phí cho học viên K01
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
          {MOCK_REPOSITORIES.map((repo) => (
            <div
              key={repo.id}
              className="p-space-md rounded-xl bg-surface-container-low/70 border border-surface-container-high/60 flex flex-col justify-between gap-space-sm hover:shadow-xs transition-shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-label-md text-label-md text-primary font-bold">{repo.title}</h4>
                  <p className="font-body-md text-xs text-secondary mt-0.5">{repo.subtitle}</p>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-surface-container-high text-primary font-label-sm text-[10px] font-bold shrink-0">
                  {repo.size}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-surface-container-high/60">
                <button
                  type="button"
                  className="flex-1 py-1.5 px-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary font-label-sm text-xs font-semibold transition-colors flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px]">visibility</span>
                  <span>Xem nhanh</span>
                </button>
                <button
                  type="button"
                  className="flex-1 py-1.5 px-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-sm text-xs font-semibold transition-colors flex items-center justify-center gap-1 shadow-xs"
                >
                  <span className="material-symbols-outlined text-[15px]">download</span>
                  <span>Tải về</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

