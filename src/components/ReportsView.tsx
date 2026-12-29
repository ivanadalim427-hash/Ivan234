import { useMemo } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import type {
  AttendanceRecord,
  ClassSession,
  Student,
} from '../types/attendance';

interface ReportsViewProps {
  courseCode: string;
  students: Student[];
  sessions: ClassSession[];
  records: AttendanceRecord[];
  exportCsvUrl: string;
  onOpenSession: (sessionId: string) => void;
}

export function ReportsView({
  courseCode,
  students,
  sessions,
  records,
  exportCsvUrl,
  onOpenSession,
}: ReportsViewProps) {
  const sessionSummaries = useMemo(() => {
    return [...sessions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((session) => {
        const sessionRecs = records.filter((r) => r.sessionId === session.id);
        const present = sessionRecs.filter((r) => r.status === 'present').length;
        const late = sessionRecs.filter((r) => r.status === 'late').length;
        const absent = sessionRecs.filter((r) => r.status === 'absent').length;
        const excused = sessionRecs.filter((r) => r.status === 'excused').length;
        const marked = present + late + absent + excused;
        const rate = marked > 0 ? Math.round(((present + late) / marked) * 100) : null;
        return { session, present, late, absent, excused, marked, rate };
      });
  }, [sessions, records]);

  const atRiskStudents = useMemo(() => {
    const sessionIds = new Set(sessions.map((s) => s.id));
    return students
      .map((student) => {
        const relevant = records.filter(
          (r) => r.studentId === student.id && sessionIds.has(r.sessionId)
        );
        const attended = relevant.filter(
          (r) => r.status === 'present' || r.status === 'late'
        ).length;
        const absences = relevant.filter((r) => r.status === 'absent').length;
        const marked = relevant.length;
        const rate = marked > 0 ? Math.round((attended / marked) * 100) : null;
        return { student, attended, marked, absences, rate };
      })
      .filter((row) => row.rate !== null && row.rate < 80)
      .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0));
  }, [students, sessions, records]);

  const overall = useMemo(() => {
    const sessionIds = new Set(sessions.map((s) => s.id));
    const relevant = records.filter((r) => sessionIds.has(r.sessionId));
    const attended = relevant.filter(
      (r) => r.status === 'present' || r.status === 'late'
    ).length;
    const marked = relevant.length;
    return {
      marked,
      rate: marked > 0 ? Math.round((attended / marked) * 100) : null,
    };
  }, [sessions, records]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Attendance summary · {courseCode}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {overall.rate !== null
              ? `${overall.rate}% overall attendance across ${sessions.length} sessions (${overall.marked} total marks)`
              : 'No attendance entries recorded yet.'}
          </p>
        </div>

        <a
          href={exportCsvUrl}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV Report</span>
        </a>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">Session history</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any session to review or update individual student marks.
            </p>
          </div>

          {sessionSummaries.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No sessions recorded for this course yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-5 pr-3">Date</th>
                    <th className="py-2.5 px-3">Topic</th>
                    <th className="py-2.5 px-3">Breakdown</th>
                    <th className="py-2.5 px-3 text-right">Rate</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sessionSummaries.map(({ session, present, late, absent, excused, marked, rate }) => {
                    const total = Math.max(1, students.length);
                    return (
                      <tr key={session.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 pl-5 pr-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {session.date}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900">
                          {session.topic}
                        </td>
                        <td className="py-3 px-3 w-52">
                          <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="bg-emerald-600"
                              style={{ width: `${(present / total) * 100}%` }}
                              title={`Present: ${present}`}
                            />
                            <div
                              className="bg-amber-500"
                              style={{ width: `${(late / total) * 100}%` }}
                              title={`Late: ${late}`}
                            />
                            <div
                              className="bg-red-500"
                              style={{ width: `${(absent / total) * 100}%` }}
                              title={`Absent: ${absent}`}
                            />
                            <div
                              className="bg-slate-400"
                              style={{ width: `${(excused / total) * 100}%` }}
                              title={`Excused: ${excused}`}
                            />
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                            {present}P · {late}L · {absent}A · {excused}E ({marked}/{students.length})
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                          {rate !== null ? `${rate}%` : '—'}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap cursor-pointer"
                          >
                            <span>View</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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

        <aside className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">Below 80% attendance</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Students who may need follow-up.
            </p>
          </div>
          {atRiskStudents.length === 0 ? (
            <div className="p-5 text-xs text-slate-500 leading-relaxed">
              Every marked student is currently at or above 80% attendance.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {atRiskStudents.map(({ student, attended, marked, absences, rate }) => (
                <li key={student.id} className="px-5 py-3.5 text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-slate-900 truncate">
                      {student.fullName}
                    </span>
                    <span className="font-mono font-semibold text-red-600 tabular-nums shrink-0">
                      {rate}%
                    </span>
                  </div>
                  <div className="mt-0.5 text-slate-500 tabular-nums">
                    {student.studentNumber} · {attended}/{marked} attended · {absences} absent
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
