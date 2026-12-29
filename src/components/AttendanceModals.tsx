import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Course, Student } from '../types/attendance';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ title, subtitle, onClose, children }: ModalShellProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

interface CourseModalProps {
  onClose: () => void;
  onSubmit: (payload: { code: string; name: string; schedule: string }) => Promise<void>;
}

export function CourseModal({ onClose, onSubmit }: CourseModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [schedule, setSchedule] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setError('Course code and name are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit({ code: code.trim(), name: name.trim(), schedule: schedule.trim() });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save course.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="New course" subtitle="Add a class or section to track attendance." onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="course-code" className="block text-xs font-medium text-slate-700 mb-1">
            Course / Section Code
          </label>
          <input
            id="course-code"
            type="text"
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="IT213-A"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="course-name" className="block text-xs font-medium text-slate-700 mb-1">
            Course Name
          </label>
          <input
            id="course-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Platform Technologies"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="course-schedule" className="block text-xs font-medium text-slate-700 mb-1">
            Schedule (optional)
          </label>
          <input
            id="course-schedule"
            type="text"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            placeholder="Mon / Wed · 09:00 AM"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Add Course'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface StudentModalProps {
  courses: Course[];
  defaultCourseId: string;
  editingStudent?: Student | null;
  onClose: () => void;
  onSubmit: (payload: {
    courseId: string;
    studentNumber: string;
    fullName: string;
    email: string;
  }) => Promise<void>;
}

export function StudentModal({
  courses,
  defaultCourseId,
  editingStudent,
  onClose,
  onSubmit,
}: StudentModalProps) {
  const [courseId, setCourseId] = useState(editingStudent?.courseId ?? defaultCourseId);
  const [studentNumber, setStudentNumber] = useState(editingStudent?.studentNumber ?? '');
  const [fullName, setFullName] = useState(editingStudent?.fullName ?? '');
  const [email, setEmail] = useState(editingStudent?.email ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentNumber.trim() || !fullName.trim()) {
      setError('Student ID and full name are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit({
        courseId,
        studentNumber: studentNumber.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save student.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={editingStudent ? 'Edit student' : 'Add student'}
      subtitle={
        editingStudent
          ? 'Update roster details for this student.'
          : 'Enroll a student in the selected course.'
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}
        {!editingStudent && (
          <div>
            <label htmlFor="stu-course" className="block text-xs font-medium text-slate-700 mb-1">
              Course
            </label>
            <select
              id="stu-course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="stu-number" className="block text-xs font-medium text-slate-700 mb-1">
            Student ID Number
          </label>
          <input
            id="stu-number"
            type="text"
            autoFocus
            value={studentNumber}
            onChange={(e) => setStudentNumber(e.target.value)}
            placeholder="2024-0140"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="stu-name" className="block text-xs font-medium text-slate-700 mb-1">
            Full Name
          </label>
          <input
            id="stu-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Dela Cruz, Juan Santos"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="stu-email" className="block text-xs font-medium text-slate-700 mb-1">
            Email Address (optional)
          </label>
          <input
            id="stu-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="j.delacruz@campus.edu"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : editingStudent ? 'Save Changes' : 'Add Student'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface SessionModalProps {
  courses: Course[];
  defaultCourseId: string;
  onClose: () => void;
  onSubmit: (payload: { courseId: string; date: string; topic: string }) => Promise<void>;
}

export function SessionModal({
  courses,
  defaultCourseId,
  onClose,
  onSubmit,
}: SessionModalProps) {
  const [courseId, setCourseId] = useState(defaultCourseId);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !topic.trim()) {
      setError('Date and session topic are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit({ courseId, date, topic: topic.trim() });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create session.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="New class session"
      subtitle="Create a dated session to record attendance."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="ses-course" className="block text-xs font-medium text-slate-700 mb-1">
            Course
          </label>
          <select
            id="ses-course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ses-date" className="block text-xs font-medium text-slate-700 mb-1">
            Session Date
          </label>
          <input
            id="ses-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="ses-topic" className="block text-xs font-medium text-slate-700 mb-1">
            Topic / Lesson Title
          </label>
          <input
            id="ses-topic"
            type="text"
            autoFocus
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Lab: Container Networking"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Creating...' : 'Create Session'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface NoteModalProps {
  studentName: string;
  initialNote: string;
  onClose: () => void;
  onSave: (note: string) => Promise<void>;
}

export function NoteModal({ studentName, initialNote, onClose, onSave }: NoteModalProps) {
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(note.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Attendance note" subtitle={studentName} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          autoFocus
          rows={3}
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add reason for lateness, excuse slip note, or remarks..."
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400 tabular-nums">{note.length}/200</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

interface ConfirmDeleteModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({
  title,
  description,
  confirmLabel = 'Delete',
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
      <div className="mt-5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={handleConfirm}
          className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
        >
          {deleting ? 'Deleting...' : confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}
