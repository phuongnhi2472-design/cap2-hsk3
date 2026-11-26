
import React, { useState } from 'react';
import type { UserAccount } from '../types';
type AttendanceStatus =
  | 'PRESENT'
  | 'LATE'
  | 'EXCUSED'
  | 'UNEXCUSED';

interface LessonSession {
  id: string;
  chapterLesson: string;
  date: string;
  startTime?: string;
  endTime?: string;
}

interface TeacherAttendanceProps {
  accounts: UserAccount[];
  sessions: LessonSession[];
  attendanceRecords: Record<
    string,
    Record<string, AttendanceStatus>
  >;
  onUpdateAttendance: (
    studentId: string,
    sessionId: string,
    status: AttendanceStatus
  ) => void;
}

const OPTIONS: {
  value: AttendanceStatus;
  label: string;
  active: string;
}[] = [
  {
    value: 'PRESENT',
    label: 'Có mặt',
    active: 'bg-emerald-600 text-white',
  },
  {
    value: 'LATE',
    label: 'Đi muộn',
    active: 'bg-amber-500 text-white',
  },
  {
    value: 'EXCUSED',
    label: 'Có phép',
    active: 'bg-blue-600 text-white',
  },
  {
    value: 'UNEXCUSED',
    label: 'Không phép',
    active: 'bg-red-600 text-white',
  },
];

const TeacherAttendance: React.FC<TeacherAttendanceProps> = ({
  accounts,
  sessions,
  attendanceRecords,
  onUpdateAttendance,
}) => {
  const students = accounts.filter(
    (account) => account.role === 'STUDENT'
  );

  const [selectedSessionId, setSelectedSessionId] = useState('');

  const selectedSession = sessions.find(
    (session) => session.id === selectedSessionId
  );

  const getStatusLabel = (status?: AttendanceStatus) =>
    OPTIONS.find((option) => option.value === status)?.label ||
    'Chưa điểm danh';

  return (
    <div className="space-y-6">
      <section className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
        <h2 className="text-xl font-bold text-on-surface mb-2">
          Điểm danh học viên
        </h2>
        <p className="text-sm text-on-surface-variant mb-5">
          Chọn buổi học và ghi nhận tình trạng tham gia của từng học viên.
        </p>

        <div className="max-w-md">
          <label className="block text-sm font-semibold mb-2">
            Chọn buổi học
          </label>
          <select
            value={selectedSessionId}
            onChange={(event) =>
              setSelectedSessionId(event.target.value)
            }
            className="w-full rounded-lg border border-outline-variant p-3 bg-surface"
          >
            <option value="">-- Chọn buổi học --</option>
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>
                {session.chapterLesson} - {session.date}
              </option>
            ))}
          </select>
        </div>
      </section>

      {selectedSessionId && (
        <section className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
          <h3 className="font-bold text-lg mb-4">
            Danh sách điểm danh
          </h3>

          {students.length === 0 ? (
            <p className="text-sm text-on-surface-variant">
              Chưa có học viên trong danh sách.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-3 px-3">Học viên</th>
                    <th className="py-3 px-3">Mã học viên</th>
                    <th className="py-3 px-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => {
                    const status =
                      attendanceRecords[student.id]?.[
                        selectedSessionId
                      ];

                    return (
                      <tr
                        key={student.id}
                        className="border-b border-outline-variant"
                      >
                        <td className="py-3 px-3 font-medium">
                          {student.name}
                        </td>
                        <td className="py-3 px-3">
                          {student.id}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1.5">
                            {OPTIONS.map((option) => (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() =>
                                  onUpdateAttendance(
                                    student.id,
                                    selectedSessionId,
                                    option.value
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                  status === option.value
                                    ? option.active
                                    : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
                                }`}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                          <p className="mt-2 text-xs text-on-surface-variant">
                            Hiện tại: {getStatusLabel(status)}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {!selectedSessionId && (
        <p className="text-sm text-on-surface-variant">
          Vui lòng chọn buổi học để bắt đầu điểm danh.
        </p>
      )}
    </div>
  );
};

export default TeacherAttendance;
