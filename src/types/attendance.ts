export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export interface Course {
  id: string;
  code: string;
  name: string;
  schedule: string;
  createdAt: string;
}

export interface Student {
  id: string;
  courseId: string;
  studentNumber: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface ClassSession {
  id: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  topic: string;
  createdAt: string;
}

export interface AttendanceRecord {
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  note: string;
  updatedAt: string;
}

export interface AttendanceData {
  courses: Course[];
  students: Student[];
  sessions: ClassSession[];
  records: AttendanceRecord[];
}
