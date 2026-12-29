import { useMemo, useState } from 'react';
import { CheckCheck, MessageSquare, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ClassSession,
  Student,
} from '../types/attendance';

interface TakeAttendanceViewProps {
  students: Student[];
  sessions: ClassSession[];
  records: AttendanceRecord[];
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onMarkStatus: (studentId: string, status: AttendanceStatus) => Promise<void>;
  onBulkMarkPresent: () => Promise<void>;
  onOpenNewSession: () => void;
  onOpenNewStudent: () => void;
  onOpenNoteModal: (student: Student, currentStatus: AttendanceStatus, currentNote: string) => void;
  onRequestDeleteSession: (session: ClassSession) => void;
  savingKey: string | null;
}

type StatusFilter = 'all' | AttendanceStatus | 'unmarked';

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; activeClass: string }[] = [
  {
    value: 'present',
    label: 'Present',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
  },
  {
    value: 'late',
    label: 'Late',
    activeClass: 'bg-amber-600 text-white border-amber-600',
  },
  {
    value: 'absent',
    label: 'Absent',
    activeClass: 'bg-red-600 text-white border-red-600',
  },
  {
    value: 'excused',
    label: 'Excused',
    activeClass: 'bg-slate-700 text-white border-slate-700',
  },
];

export function TakeAttendanceView({
  students,
  sessions,
  records,
  activeSessionId,
  onSelectSession,
  onMarkStatus,
  onBulkMarkPresent,
  onOpenNewSession,
  onOpenNewStudent,
  onOpenNoteModal,
  onRequestDeleteSession,
  savingKey,
}: TakeAttendanceViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');

  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => b.date.localeCompare(a.date)),
    [sessions]
  );

  const activeSession = sortedSessions.find((s) => s.id === activeSessionId) ?? null;

  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    if (!activeSession) return map;
    for (const r of records) {
      if (r.sessionId === activeSession.id) {
        map.set(r.studentId, r);
      }
    }
    return map;
  }, [records, activeSession]);

  const counts = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let excused = 0;
    let unmarked = 0;

    for (const s of students) {
      const r = recordMap.get(s.id);
      if (!r) unmarked += 1;
      else if (r.status === 'present') present += 1;
      else if (r.status === 'late') late += 1;
      else if (r.status === 'absent') absent += 1;
      else if (r.status === 'excused') excused += 1;
    }

    const marked = present + late + absent + excused;
    const rate = marked > 0 ? Math.round(((present + late) / marked) * 100) : 0;

    return { present, late, absent, excused, unmarked, marked, rate };
  }, [students, recordMap]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...students]
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
      .filter((student) => {
        const rec = recordMap.get(student.id);
        const status = rec?.status ?? 'unmarked';
        if (filter !== 'all' && status !== filter) return false;
        if (!query) return true;
        return (
          student.fullName.toLowerCase().includes(query) ||
          student.studentNumber.toLowerCase().includes(query) ||
          student.email.toLowerCase().includes(query)
        );
      });
  }, [students, recordMap, search, filter]);

  if (sortedSessions.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900">No class sessions yet</h2>
        <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
          Create your first dated session for this course to start marking student attendance.
        </p>
        <button
          type="button"
          onClick={onOpenNewSession}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create First Session</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
        <div className="px-5 py-4">
          <div className="text-xs text-slate-500">Attendance rate</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {counts.marked > 0 ? `${counts.rate}%` : '—'}
          </div>
          <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {counts.marked} of {students.length} marked
          </div>
        </div>
        <div className="px-5 py-4 border-l border-slate-200 lg:border-l-0">
          <div className="text-xs text-slate-500">Present</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
            {counts.present}
          </div>
          <div className="mt-0.5 text-xs text-slate-400">On time</div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-slate-500">Late</div>
          <div className="mt-1 text-2xl font-semibold text-amber-700 tabular-nums">
            {counts.late}
          </div>
          <div className="mt-0.5 text-xs text-slate-400">Counted attended</div>
        </div>
        <div className="px-5 py-4 border-l border-slate-200 lg:border-l-0">
          <div className="text-xs text-slate-500">Absent / Excused</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {counts.absent}{' '}
            <span className="text-sm font-normal text-slate-400">/ {counts.excused}</span>
          </div>
          <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {counts.unmarked} unmarked
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <label htmlFor="session-select" className="text-xs font-medium text-slate-500 shrink-0">
              Session
            </label>
            <select
              id="session-select"
              value={activeSession?.id ?? ''}
              onChange={(e) => onSelectSession(e.target.value)}
              className="max-w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
            >
              {sortedSessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.date} — {session.topic}
                </option>
              ))}
            </select>
            {activeSession && (
              <button
                type="button"
                onClick={() => onRequestDeleteSession(activeSession)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                aria-label={`Delete session ${activeSession.topic}`}
                title="Delete session"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {counts.unmarked > 0 && (
              <button
                type="button"
                onClick={onBulkMarkPresent}
                disabled={savingKey === 'bulk'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>Mark unmarked present ({counts.unmarked})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewStudent}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Student</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or student ID..."
              aria-label="Search students"
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-1"
            role="tablist"
            aria-label="Filter by attendance status"
          >
            {(
              [
                ['all', `All (${students.length})`],
                ['present', `Present (${counts.present})`],
                ['late', `Late (${counts.late})`],
                ['absent', `Absent (${counts.absent})`],
                ['excused', `Excused (${counts.excused})`],
                ['unmarked', `Unmarked (${counts.unmarked})`],
              ] as [StatusFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={filter === value}
                onClick={() => setFilter(value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  filter === value
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {students.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600">No students are enrolled in this course yet.</p>
            <button
              type="button"
              onClick={onOpenNewStudent}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Add First Student</span>
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No students match your current search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/40 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Student ID</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Attendance Status</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStudents.map((student) => {
                  const rec = recordMap.get(student.id);
                  const currentStatus = rec?.status;
                  const note = rec?.note ?? '';
                  const isSaving = savingKey === student.id;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {student.studentNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{student.fullName}</div>
                        {student.email && (
                          <div className="text-xs text-slate-400">{student.email}</div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1" role="group" aria-label={`Status for ${student.fullName}`}>
                          {STATUS_OPTIONS.map((opt) => {
                            const active = currentStatus === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={isSaving}
                                aria-pressed={active}
                                onClick={() => onMarkStatus(student.id, opt.value)}
                                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                                  active
                                    ? opt.activeClass
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenNoteModal(student, currentStatus ?? 'present', note)
                          }
                          className={`inline-flex max-w-[180px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                            note
                              ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                          }`}
                          title={note || 'Add note'}
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{note || 'Add note'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
