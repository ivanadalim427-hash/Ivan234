import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import type {
  AttendanceRecord,
  ClassSession,
  Course,
  Student,
} from '../types/attendance';

interface RosterViewProps {
  courses: Course[];
  activeCourseId: string;
  students: Student[];
  sessions: ClassSession[];
  records: AttendanceRecord[];
  onOpenNewStudent: () => void;
  onEditStudent: (student: Student) => void;
  onRequestDeleteStudent: (student: Student) => void;
  onOpenNewCourse: () => void;
  onRequestDeleteCourse: (course: Course) => void;
  onSelectCourse: (courseId: string) => void;
}

export function RosterView({
  courses,
  activeCourseId,
  students,
  sessions,
  records,
  onOpenNewStudent,
  onEditStudent,
  onRequestDeleteStudent,
  onOpenNewCourse,
  onRequestDeleteCourse,
  onSelectCourse,
}: RosterViewProps) {
  const [search, setSearch] = useState('');

  const sessionIds = useMemo(() => new Set(sessions.map((s) => s.id)), [sessions]);

  const studentStats = useMemo(() => {
    const stats = new Map<string, { attended: number; marked: number; rate: number | null }>();
    for (const s of students) {
      let attended = 0;
      let marked = 0;
      for (const r of records) {
        if (r.studentId === s.id && sessionIds.has(r.sessionId)) {
          marked += 1;
          if (r.status === 'present' || r.status === 'late') attended += 1;
        }
      }
      stats.set(s.id, {
        attended,
        marked,
        rate: marked > 0 ? Math.round((attended / marked) * 100) : null,
      });
    }
    return stats;
  }, [students, records, sessionIds]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...students]
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
      .filter(
        (s) =>
          !q ||
          s.fullName.toLowerCase().includes(q) ||
          s.studentNumber.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
      );
  }, [students, search]);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Enrolled students</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {students.length} students · {sessions.length} recorded sessions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roster..."
                aria-label="Search roster"
                className="w-44 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onOpenNewStudent}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Student</span>
            </button>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600">No students enrolled in this course yet.</p>
            <button
              type="button"
              onClick={onOpenNewStudent}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Add First Student</span>
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No students match "{search}".
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Student ID</th>
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3 text-right">Attended</th>
                  <th className="py-2.5 px-3 text-right">Rate</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((student) => {
                  const st = studentStats.get(student.id) ?? {
                    attended: 0,
                    marked: 0,
                    rate: null,
                  };
                  const low = st.rate !== null && st.rate < 80;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {student.studentNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{student.fullName}</div>
                        <div className="text-xs text-slate-400">{student.email || 'No email'}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {st.attended}/{st.marked}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono text-xs font-medium tabular-nums ${
                          st.rate === null
                            ? 'text-slate-400'
                            : low
                            ? 'text-red-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {st.rate !== null ? `${st.rate}%` : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditStudent(student)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                            aria-label={`Edit ${student.fullName}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteStudent(student)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            aria-label={`Remove ${student.fullName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <aside className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Courses</h2>
          <button
            type="button"
            onClick={onOpenNewCourse}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        <ul className="divide-y divide-slate-100">
          {courses.map((course) => {
            const isSelected = course.id === activeCourseId;
            return (
              <li
                key={course.id}
                className={`flex items-start justify-between gap-2 px-5 py-3.5 ${
                  isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCourse(course.id)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="font-mono text-xs font-semibold text-sky-700">
                    {course.code}
                  </div>
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {course.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{course.schedule}</div>
                </button>
                {courses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRequestDeleteCourse(course)}
                    className="mt-1 inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    aria-label={`Delete course ${course.code}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
