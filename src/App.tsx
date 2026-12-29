import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Download,
  Menu,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { attendanceApi } from './api/attendanceApi';
import type {
  AttendanceData,
  AttendanceStatus,
  ClassSession,
  Course,
  Student,
} from './types/attendance';
import { TakeAttendanceView } from './components/TakeAttendanceView';
import { RosterView } from './components/RosterView';
import { ReportsView } from './components/ReportsView';
import {
  ConfirmDeleteModal,
  CourseModal,
  NoteModal,
  SessionModal,
  StudentModal,
} from './components/AttendanceModals';

type ViewId = 'attendance' | 'roster' | 'reports';

const NAV_ITEMS: { id: ViewId; label: string; icon: typeof ClipboardCheck }[] = [
  { id: 'attendance', label: 'Take Attendance', icon: ClipboardCheck },
  { id: 'roster', label: 'Roster & Courses', icon: Users },
  { id: 'reports', label: 'History & Reports', icon: BarChart3 },
];

export default function App() {
  const [data, setData] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [toast, setToast] = useState('');

  const [activeView, setActiveView] = useState<ViewId>('attendance');
  const [activeCourseId, setActiveCourseId] = useState<string>('');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [noteTarget, setNoteTarget] = useState<{
    student: Student;
    status: AttendanceStatus;
    note: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'course'; item: Course }
    | { type: 'student'; item: Student }
    | { type: 'session'; item: ClassSession }
    | null
  >(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 2400);
  }, []);

  const fetchBootstrap = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const payload = await attendanceApi.bootstrap();
      setData(payload);
      if (payload.courses.length > 0) {
        const firstCourseId = payload.courses[0].id;
        setActiveCourseId((prev) =>
          prev && payload.courses.some((c) => c.id === prev) ? prev : firstCourseId
        );
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const courses = data?.courses ?? [];
  const activeCourse = courses.find((c) => c.id === activeCourseId) ?? courses[0] ?? null;

  const courseStudents = useMemo(
    () => (data && activeCourse ? data.students.filter((s) => s.courseId === activeCourse.id) : []),
    [data, activeCourse]
  );

  const courseSessions = useMemo(
    () => (data && activeCourse ? data.sessions.filter((s) => s.courseId === activeCourse.id) : []),
    [data, activeCourse]
  );

  useEffect(() => {
    if (courseSessions.length === 0) {
      setActiveSessionId(null);
      return;
    }
    const stillValid = courseSessions.some((s) => s.id === activeSessionId);
    if (!stillValid) {
      const latest = [...courseSessions].sort((a, b) => b.date.localeCompare(a.date))[0];
      setActiveSessionId(latest.id);
    }
  }, [courseSessions, activeSessionId]);

  const handleMarkStatus = async (studentId: string, status: AttendanceStatus) => {
    if (!activeSessionId) return;
    setSavingKey(studentId);
    setActionError('');
    try {
      const updated = await attendanceApi.setAttendance({
        sessionId: activeSessionId,
        studentId,
        status,
      });
      setData((prev) => {
        if (!prev) return prev;
        const exists = prev.records.some(
          (r) => r.sessionId === updated.sessionId && r.studentId === updated.studentId
        );
        return {
          ...prev,
          records: exists
            ? prev.records.map((r) =>
                r.sessionId === updated.sessionId && r.studentId === updated.studentId
                  ? updated
                  : r
              )
            : [...prev.records, updated],
        };
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save attendance mark.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveNote = async (note: string) => {
    if (!activeSessionId || !noteTarget) return;
    setActionError('');
    const updated = await attendanceApi.setAttendance({
      sessionId: activeSessionId,
      studentId: noteTarget.student.id,
      status: noteTarget.status,
      note,
    });
    setData((prev) => {
      if (!prev) return prev;
      const exists = prev.records.some(
        (r) => r.sessionId === updated.sessionId && r.studentId === updated.studentId
      );
      return {
        ...prev,
        records: exists
          ? prev.records.map((r) =>
              r.sessionId === updated.sessionId && r.studentId === updated.studentId
                ? updated
                : r
            )
          : [...prev.records, updated],
      };
    });
    showToast('Note saved');
  };

  const handleBulkMarkPresent = async () => {
    if (!activeSessionId) return;
    setSavingKey('bulk');
    setActionError('');
    try {
      const res = await attendanceApi.bulkSetAttendance({
        sessionId: activeSessionId,
        status: 'present',
        onlyUnmarked: true,
      });
      setData((prev) => {
        if (!prev) return prev;
        const nextRecords = [...prev.records];
        for (const u of res.updated) {
          const idx = nextRecords.findIndex(
            (r) => r.sessionId === u.sessionId && r.studentId === u.studentId
          );
          if (idx >= 0) nextRecords[idx] = u;
          else nextRecords.push(u);
        }
        return { ...prev, records: nextRecords };
      });
      showToast(`Marked ${res.updated.length} students present`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update unmarked students.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleCreateCourse = async (payload: {
    code: string;
    name: string;
    schedule: string;
  }) => {
    const course = await attendanceApi.createCourse(payload);
    setData((prev) => (prev ? { ...prev, courses: [...prev.courses, course] } : prev));
    setActiveCourseId(course.id);
    showToast(`Added ${course.code}`);
  };

  const handleCreateOrUpdateStudent = async (payload: {
    courseId: string;
    studentNumber: string;
    fullName: string;
    email: string;
  }) => {
    if (editingStudent) {
      const updated = await attendanceApi.updateStudent(editingStudent.id, {
        studentNumber: payload.studentNumber,
        fullName: payload.fullName,
        email: payload.email,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
            }
          : prev
      );
      showToast('Student updated');
    } else {
      const created = await attendanceApi.createStudent(payload);
      setData((prev) => (prev ? { ...prev, students: [...prev.students, created] } : prev));
      showToast(`Added ${created.fullName}`);
    }
  };

  const handleCreateSession = async (payload: {
    courseId: string;
    date: string;
    topic: string;
  }) => {
    const session = await attendanceApi.createSession(payload);
    setData((prev) => (prev ? { ...prev, sessions: [...prev.sessions, session] } : prev));
    setActiveCourseId(session.courseId);
    setActiveSessionId(session.id);
    setActiveView('attendance');
    showToast('Session created');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError('');
    try {
      if (deleteTarget.type === 'course') {
        await attendanceApi.deleteCourse(deleteTarget.item.id);
        await fetchBootstrap();
        showToast(`Deleted ${deleteTarget.item.code}`);
      } else if (deleteTarget.type === 'student') {
        await attendanceApi.deleteStudent(deleteTarget.item.id);
        setData((prev) =>
          prev
            ? {
                ...prev,
                students: prev.students.filter((s) => s.id !== deleteTarget.item.id),
                records: prev.records.filter((r) => r.studentId !== deleteTarget.item.id),
              }
            : prev
        );
        showToast('Student removed');
      } else if (deleteTarget.type === 'session') {
        await attendanceApi.deleteSession(deleteTarget.item.id);
        setData((prev) =>
          prev
            ? {
                ...prev,
                sessions: prev.sessions.filter((s) => s.id !== deleteTarget.item.id),
                records: prev.records.filter((r) => r.sessionId !== deleteTarget.item.id),
              }
            : prev
        );
        showToast('Session deleted');
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const currentViewLabel =
    NAV_ITEMS.find((item) => item.id === activeView)?.label ?? 'Take Attendance';

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
          AttendDesk
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Main navigation" className="p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setMobileNavOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-slate-100 px-3 pt-4 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-xs font-semibold text-slate-500">Courses</span>
          <button
            type="button"
            onClick={() => {
              setShowCourseModal(true);
              setMobileNavOpen(false);
            }}
            className="text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
          >
            + New
          </button>
        </div>

        <ul className="space-y-1">
          {courses.map((course) => {
            const active = activeCourse?.id === course.id;
            const count =
              data?.students.filter((s) => s.courseId === course.id).length ?? 0;
            return (
              <li key={course.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCourseId(course.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50 text-sky-900 border border-sky-200'
                      : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">{course.code}</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">{count}</span>
                  </div>
                  <span className="text-xs text-slate-500 truncate mt-0.5">{course.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
        Attendance Monitoring System
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden border-r border-slate-200 bg-white lg:block lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-full w-64 bg-white border-r border-slate-200 shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              {activeCourse && (
                <>
                  <span className="font-mono text-xs text-slate-500 whitespace-nowrap">
                    {activeCourse.code}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <span className="font-semibold text-slate-900 truncate">{currentViewLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeCourse && (
              <a
                href={attendanceApi.getExportCsvUrl(activeCourse.id)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </a>
            )}
            <button
              type="button"
              disabled={!activeCourse}
              onClick={() => setShowSessionModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Session</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {actionError && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800"
            >
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError('')}
                className="font-medium underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4" aria-label="Loading attendance data">
              <div className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
              <div className="h-80 rounded-xl border border-slate-200 bg-white animate-pulse" />
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
              <h1 className="text-base font-semibold text-slate-900">Unable to load data</h1>
              <p className="mt-1 text-sm text-slate-600">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchBootstrap()}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : !activeCourse ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <h1 className="text-base font-semibold text-slate-900">No courses yet</h1>
              <p className="mt-1 text-sm text-slate-500">
                Create your first course or class section to begin tracking attendance.
              </p>
              <button
                type="button"
                onClick={() => setShowCourseModal(true)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create First Course</span>
              </button>
            </div>
          ) : (
            <>
              <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <div>
                  <h1 className="text-xl font-semibold text-slate-900">
                    {activeCourse.name}
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {activeCourse.code} · {activeCourse.schedule} · {courseStudents.length}{' '}
                    students
                  </p>
                </div>
              </div>

              {activeView === 'attendance' && (
                <TakeAttendanceView
                  students={courseStudents}
                  sessions={courseSessions}
                  records={data?.records ?? []}
                  activeSessionId={activeSessionId}
                  onSelectSession={setActiveSessionId}
                  onMarkStatus={handleMarkStatus}
                  onBulkMarkPresent={handleBulkMarkPresent}
                  onOpenNewSession={() => setShowSessionModal(true)}
                  onOpenNewStudent={() => {
                    setEditingStudent(null);
                    setShowStudentModal(true);
                  }}
                  onOpenNoteModal={(student, status, note) =>
                    setNoteTarget({ student, status, note })
                  }
                  onRequestDeleteSession={(session) =>
                    setDeleteTarget({ type: 'session', item: session })
                  }
                  savingKey={savingKey}
                />
              )}

              {activeView === 'roster' && (
                <RosterView
                  courses={courses}
                  activeCourseId={activeCourse.id}
                  students={courseStudents}
                  sessions={courseSessions}
                  records={data?.records ?? []}
                  onOpenNewStudent={() => {
                    setEditingStudent(null);
                    setShowStudentModal(true);
                  }}
                  onEditStudent={(student) => {
                    setEditingStudent(student);
                    setShowStudentModal(true);
                  }}
                  onRequestDeleteStudent={(student) =>
                    setDeleteTarget({ type: 'student', item: student })
                  }
                  onOpenNewCourse={() => setShowCourseModal(true)}
                  onRequestDeleteCourse={(course) =>
                    setDeleteTarget({ type: 'course', item: course })
                  }
                  onSelectCourse={setActiveCourseId}
                />
              )}

              {activeView === 'reports' && (
                <ReportsView
                  courseCode={activeCourse.code}
                  students={courseStudents}
                  sessions={courseSessions}
                  records={data?.records ?? []}
                  exportCsvUrl={attendanceApi.getExportCsvUrl(activeCourse.id)}
                  onOpenSession={(sessionId) => {
                    setActiveSessionId(sessionId);
                    setActiveView('attendance');
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {showCourseModal && (
        <CourseModal
          onClose={() => setShowCourseModal(false)}
          onSubmit={handleCreateCourse}
        />
      )}

      {showStudentModal && activeCourse && (
        <StudentModal
          courses={courses}
          defaultCourseId={activeCourse.id}
          editingStudent={editingStudent}
          onClose={() => {
            setShowStudentModal(false);
            setEditingStudent(null);
          }}
          onSubmit={handleCreateOrUpdateStudent}
        />
      )}

      {showSessionModal && activeCourse && (
        <SessionModal
          courses={courses}
          defaultCourseId={activeCourse.id}
          onClose={() => setShowSessionModal(false)}
          onSubmit={handleCreateSession}
        />
      )}

      {noteTarget && (
        <NoteModal
          studentName={noteTarget.student.fullName}
          initialNote={noteTarget.note}
          onClose={() => setNoteTarget(null)}
          onSave={handleSaveNote}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          title={
            deleteTarget.type === 'course'
              ? `Delete course ${deleteTarget.item.code}?`
              : deleteTarget.type === 'student'
              ? `Remove ${deleteTarget.item.fullName}?`
              : `Delete session "${deleteTarget.item.topic}"?`
          }
          description={
            deleteTarget.type === 'course'
              ? 'This permanently removes the course along with its enrolled students, sessions, and attendance records.'
              : deleteTarget.type === 'student'
              ? 'This removes the student from the roster and deletes their attendance history.'
              : 'All attendance marks recorded for this session will be deleted.'
          }
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
