import type {
  AttendanceData,
  AttendanceRecord,
  AttendanceStatus,
  ClassSession,
  Course,
  Student,
} from '../types/attendance';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Keep default error message
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const attendanceApi = {
  bootstrap: () => requestJson<AttendanceData>('/api/bootstrap'),

  createCourse: (payload: { code: string; name: string; schedule: string }) =>
    requestJson<Course>('/api/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteCourse: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/courses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createStudent: (payload: {
    courseId: string;
    studentNumber: string;
    fullName: string;
    email: string;
  }) =>
    requestJson<Student>('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStudent: (
    id: string,
    payload: { studentNumber: string; fullName: string; email: string }
  ) =>
    requestJson<Student>(`/api/students/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteStudent: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/students/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createSession: (payload: { courseId: string; date: string; topic: string }) =>
    requestJson<ClassSession>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteSession: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  setAttendance: (payload: {
    sessionId: string;
    studentId: string;
    status: AttendanceStatus;
    note?: string;
  }) =>
    requestJson<AttendanceRecord>('/api/attendance', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  bulkSetAttendance: (payload: {
    sessionId: string;
    status: AttendanceStatus;
    onlyUnmarked?: boolean;
  }) =>
    requestJson<{ updated: AttendanceRecord[] }>('/api/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getExportCsvUrl: (courseId: string) =>
    `/api/export/csv?courseId=${encodeURIComponent(courseId)}`,
};
