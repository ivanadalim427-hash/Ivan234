import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AttendanceData,
  AttendanceRecord,
  AttendanceStatus,
  ClassSession,
  Course,
  Student,
} from './src/types/attendance.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'attendance.json');

const VALID_STATUSES = new Set<AttendanceStatus>(['present', 'late', 'absent', 'excused']);

function safeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidEmail(value: string): boolean {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function csvEscape(raw: string): string {
  let value = raw ?? '';
  // Prevent CSV formula injection in spreadsheet tools
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  return `"${value.replace(/"/g, '""')}"`;
}

function ensureDataDir(): void {
  if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createInitialData(): AttendanceData {
  const now = new Date().toISOString();
  const c1: Course = {
    id: 'crs-it213',
    code: 'IT213-A',
    name: 'Platform Technologies',
    schedule: 'Mon / Wed · 09:00 AM',
    createdAt: now,
  };
  const c2: Course = {
    id: 'crs-it214',
    code: 'IT214-B',
    name: 'Web Systems & Technologies',
    schedule: 'Tue / Thu · 01:30 PM',
    createdAt: now,
  };

  const students: Student[] = [
    { id: 'stu-1', courseId: c1.id, studentNumber: '2024-0012', fullName: 'Mendoza, Andrea Cruz', email: 'a.mendoza@campus.edu', createdAt: now },
    { id: 'stu-2', courseId: c1.id, studentNumber: '2024-0018', fullName: 'Reyes, Miguel Santos', email: 'm.reyes@campus.edu', createdAt: now },
    { id: 'stu-3', courseId: c1.id, studentNumber: '2024-0024', fullName: 'Villanueva, Paolo Tan', email: 'p.villanueva@campus.edu', createdAt: now },
    { id: 'stu-4', courseId: c1.id, studentNumber: '2024-0031', fullName: 'Bautista, Camille Lim', email: 'c.bautista@campus.edu', createdAt: now },
    { id: 'stu-5', courseId: c1.id, studentNumber: '2024-0045', fullName: 'Torres, Daniel Navarro', email: 'd.torres@campus.edu', createdAt: now },
    { id: 'stu-6', courseId: c1.id, studentNumber: '2024-0053', fullName: 'Garcia, Sofia Aquino', email: 's.garcia@campus.edu', createdAt: now },
    { id: 'stu-7', courseId: c1.id, studentNumber: '2024-0067', fullName: 'Castillo, Gabriel Ong', email: 'g.castillo@campus.edu', createdAt: now },
    { id: 'stu-8', courseId: c1.id, studentNumber: '2024-0072', fullName: 'Flores, Hannah Ramos', email: 'h.flores@campus.edu', createdAt: now },
    { id: 'stu-9', courseId: c2.id, studentNumber: '2024-0104', fullName: 'Diaz, Rafael Morales', email: 'r.diaz@campus.edu', createdAt: now },
    { id: 'stu-10', courseId: c2.id, studentNumber: '2024-0111', fullName: 'Lopez, Bianca Soriano', email: 'b.lopez@campus.edu', createdAt: now },
    { id: 'stu-11', courseId: c2.id, studentNumber: '2024-0119', fullName: 'Salazar, Kevin Bautista', email: 'k.salazar@campus.edu', createdAt: now },
    { id: 'stu-12', courseId: c2.id, studentNumber: '2024-0126', fullName: 'Rivera, Jasmine Go', email: 'j.rivera@campus.edu', createdAt: now },
  ];

  const today = new Date();
  const formatOffsetDate = (daysAgo: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };

  const sessions: ClassSession[] = [
    {
      id: 'ses-1',
      courseId: c1.id,
      date: formatOffsetDate(7),
      topic: 'Git & GitHub Version Control',
      createdAt: now,
    },
    {
      id: 'ses-2',
      courseId: c1.id,
      date: formatOffsetDate(2),
      topic: 'Dockerfiles & Container Builds',
      createdAt: now,
    },
    {
      id: 'ses-3',
      courseId: c1.id,
      date: formatOffsetDate(0),
      topic: 'Remote Server Deployment & Firewall',
      createdAt: now,
    },
    {
      id: 'ses-4',
      courseId: c2.id,
      date: formatOffsetDate(1),
      topic: 'REST API Design & Testing',
      createdAt: now,
    },
  ];

  const records: AttendanceRecord[] = [
    { sessionId: 'ses-1', studentId: 'stu-1', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-1', studentId: 'stu-2', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-1', studentId: 'stu-3', status: 'late', note: 'Arrived 10 min late', updatedAt: now },
    { sessionId: 'ses-1', studentId: 'stu-4', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-1', studentId: 'stu-5', status: 'absent', note: 'No notice submitted', updatedAt: now },
    { sessionId: 'ses-1', studentId: 'stu-6', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-1', studentId: 'stu-7', status: 'excused', note: 'Clinic clearance sent', updatedAt: now },
    { sessionId: 'ses-1', studentId: 'stu-8', status: 'present', note: '', updatedAt: now },

    { sessionId: 'ses-2', studentId: 'stu-1', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-2', studentId: 'stu-2', status: 'late', note: 'Transit delay', updatedAt: now },
    { sessionId: 'ses-2', studentId: 'stu-3', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-2', studentId: 'stu-4', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-2', studentId: 'stu-5', status: 'absent', note: '', updatedAt: now },
    { sessionId: 'ses-2', studentId: 'stu-6', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-2', studentId: 'stu-7', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-2', studentId: 'stu-8', status: 'present', note: '', updatedAt: now },

    { sessionId: 'ses-3', studentId: 'stu-1', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-3', studentId: 'stu-2', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-3', studentId: 'stu-3', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-3', studentId: 'stu-4', status: 'late', note: 'Arrived 6 min late', updatedAt: now },
    { sessionId: 'ses-3', studentId: 'stu-6', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-3', studentId: 'stu-7', status: 'present', note: '', updatedAt: now },

    { sessionId: 'ses-4', studentId: 'stu-9', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-4', studentId: 'stu-10', status: 'present', note: '', updatedAt: now },
    { sessionId: 'ses-4', studentId: 'stu-11', status: 'late', note: '', updatedAt: now },
    { sessionId: 'ses-4', studentId: 'stu-12', status: 'excused', note: 'University event', updatedAt: now },
  ];

  return { courses: [c1, c2], students, sessions, records };
}

function readData(): AttendanceData {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    const seeded = createInitialData();
    writeData(seeded);
    return seeded;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw) as AttendanceData;
}

function writeData(data: AttendanceData): void {
  ensureDataDir();
  const tempFile = path.resolve(DATA_DIR, `attendance.${crypto.randomBytes(6).toString('hex')}.tmp`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, DATA_FILE);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/bootstrap', (_req, res) => {
    try {
      res.json(readData());
    } catch {
      res.status(500).json({ error: 'Failed to load attendance data.' });
    }
  });

  app.post('/api/courses', (req, res) => {
    const code = sanitizeText(req.body?.code, 24).toUpperCase();
    const name = sanitizeText(req.body?.name, 80);
    const schedule = sanitizeText(req.body?.schedule, 80);

    if (!code || !name) {
      res.status(400).json({ error: 'Course code and name are required.' });
      return;
    }

    const data = readData();
    const course: Course = {
      id: safeId('crs'),
      code,
      name,
      schedule: schedule || 'Schedule TBD',
      createdAt: new Date().toISOString(),
    };
    data.courses.push(course);
    writeData(data);
    res.status(201).json(course);
  });

  app.delete('/api/courses/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 64);
    const data = readData();
    const exists = data.courses.some((c) => c.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const removedStudentIds = new Set(data.students.filter((s) => s.courseId === id).map((s) => s.id));
    const removedSessionIds = new Set(data.sessions.filter((s) => s.courseId === id).map((s) => s.id));

    data.courses = data.courses.filter((c) => c.id !== id);
    data.students = data.students.filter((s) => s.courseId !== id);
    data.sessions = data.sessions.filter((s) => s.courseId !== id);
    data.records = data.records.filter(
      (r) => !removedStudentIds.has(r.studentId) && !removedSessionIds.has(r.sessionId)
    );
    writeData(data);
    res.json({ ok: true });
  });

  app.post('/api/students', (req, res) => {
    const courseId = sanitizeText(req.body?.courseId, 64);
    const studentNumber = sanitizeText(req.body?.studentNumber, 32);
    const fullName = sanitizeText(req.body?.fullName, 100);
    const email = sanitizeText(req.body?.email, 120);

    if (!courseId || !studentNumber || !fullName) {
      res.status(400).json({ error: 'Course, student ID, and full name are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const data = readData();
    if (!data.courses.some((c) => c.id === courseId)) {
      res.status(404).json({ error: 'Selected course does not exist.' });
      return;
    }
    if (
      data.students.some(
        (s) => s.courseId === courseId && s.studentNumber.toLowerCase() === studentNumber.toLowerCase()
      )
    ) {
      res.status(409).json({ error: 'A student with that ID is already enrolled in this course.' });
      return;
    }

    const student: Student = {
      id: safeId('stu'),
      courseId,
      studentNumber,
      fullName,
      email,
      createdAt: new Date().toISOString(),
    };
    data.students.push(student);
    writeData(data);
    res.status(201).json(student);
  });

  app.put('/api/students/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 64);
    const studentNumber = sanitizeText(req.body?.studentNumber, 32);
    const fullName = sanitizeText(req.body?.fullName, 100);
    const email = sanitizeText(req.body?.email, 120);

    if (!studentNumber || !fullName) {
      res.status(400).json({ error: 'Student ID and full name are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const data = readData();
    const student = data.students.find((s) => s.id === id);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    if (
      data.students.some(
        (s) =>
          s.id !== id &&
          s.courseId === student.courseId &&
          s.studentNumber.toLowerCase() === studentNumber.toLowerCase()
      )
    ) {
      res.status(409).json({ error: 'Another student already uses that ID in this course.' });
      return;
    }

    student.studentNumber = studentNumber;
    student.fullName = fullName;
    student.email = email;
    writeData(data);
    res.json(student);
  });

  app.delete('/api/students/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 64);
    const data = readData();
    const exists = data.students.some((s) => s.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    data.students = data.students.filter((s) => s.id !== id);
    data.records = data.records.filter((r) => r.studentId !== id);
    writeData(data);
    res.json({ ok: true });
  });

  app.post('/api/sessions', (req, res) => {
    const courseId = sanitizeText(req.body?.courseId, 64);
    const date = sanitizeText(req.body?.date, 10);
    const topic = sanitizeText(req.body?.topic, 120);

    if (!courseId || !isValidDate(date) || !topic) {
      res.status(400).json({ error: 'Valid course, date (YYYY-MM-DD), and topic are required.' });
      return;
    }

    const data = readData();
    if (!data.courses.some((c) => c.id === courseId)) {
      res.status(404).json({ error: 'Selected course does not exist.' });
      return;
    }

    const session: ClassSession = {
      id: safeId('ses'),
      courseId,
      date,
      topic,
      createdAt: new Date().toISOString(),
    };
    data.sessions.push(session);
    writeData(data);
    res.status(201).json(session);
  });

  app.delete('/api/sessions/:id', (req, res) => {
    const id = sanitizeText(req.params.id, 64);
    const data = readData();
    const exists = data.sessions.some((s) => s.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    data.sessions = data.sessions.filter((s) => s.id !== id);
    data.records = data.records.filter((r) => r.sessionId !== id);
    writeData(data);
    res.json({ ok: true });
  });

  app.put('/api/attendance', (req, res) => {
    const sessionId = sanitizeText(req.body?.sessionId, 64);
    const studentId = sanitizeText(req.body?.studentId, 64);
    const statusRaw = sanitizeText(req.body?.status, 16) as AttendanceStatus;
    const note = sanitizeText(req.body?.note, 200);

    if (!sessionId || !studentId || !VALID_STATUSES.has(statusRaw)) {
      res.status(400).json({ error: 'Valid sessionId, studentId, and status are required.' });
      return;
    }

    const data = readData();
    if (!data.sessions.some((s) => s.id === sessionId) || !data.students.some((s) => s.id === studentId)) {
      res.status(404).json({ error: 'Session or student not found.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = data.records.find(
      (r) => r.sessionId === sessionId && r.studentId === studentId
    );
    if (existing) {
      existing.status = statusRaw;
      if (req.body?.note !== undefined) {
        existing.note = note;
      }
      existing.updatedAt = now;
      writeData(data);
      res.json(existing);
      return;
    }

    const record: AttendanceRecord = {
      sessionId,
      studentId,
      status: statusRaw,
      note,
      updatedAt: now,
    };
    data.records.push(record);
    writeData(data);
    res.status(201).json(record);
  });

  app.post('/api/attendance/bulk', (req, res) => {
    const sessionId = sanitizeText(req.body?.sessionId, 64);
    const statusRaw = sanitizeText(req.body?.status, 16) as AttendanceStatus;
    const onlyUnmarked = Boolean(req.body?.onlyUnmarked);

    if (!sessionId || !VALID_STATUSES.has(statusRaw)) {
      res.status(400).json({ error: 'Valid sessionId and status are required.' });
      return;
    }

    const data = readData();
    const session = data.sessions.find((s) => s.id === sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }

    const enrolled = data.students.filter((s) => s.courseId === session.courseId);
    const now = new Date().toISOString();
    const updated: AttendanceRecord[] = [];

    for (const student of enrolled) {
      const existing = data.records.find(
        (r) => r.sessionId === sessionId && r.studentId === student.id
      );
      if (existing) {
        if (!onlyUnmarked) {
          existing.status = statusRaw;
          existing.updatedAt = now;
          updated.push(existing);
        }
      } else {
        const record: AttendanceRecord = {
          sessionId,
          studentId: student.id,
          status: statusRaw,
          note: '',
          updatedAt: now,
        };
        data.records.push(record);
        updated.push(record);
      }
    }

    writeData(data);
    res.json({ updated });
  });

  app.get('/api/export/csv', (req, res) => {
    const courseId = sanitizeText(req.query.courseId, 64);
    const data = readData();
    const course = data.courses.find((c) => c.id === courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const courseSessions = data.sessions
      .filter((s) => s.courseId === courseId)
      .sort((a, b) => a.date.localeCompare(b.date));
    const courseStudents = data.students
      .filter((s) => s.courseId === courseId)
      .sort((a, b) => a.fullName.localeCompare(b.fullName));

    const header = [
      'Student ID',
      'Full Name',
      'Email',
      ...courseSessions.map((s) => `${s.date} (${s.topic})`),
      'Attendance Rate',
    ];

    const rows = courseStudents.map((student) => {
      let attended = 0;
      let marked = 0;
      const cells = courseSessions.map((session) => {
        const rec = data.records.find(
          (r) => r.sessionId === session.id && r.studentId === student.id
        );
        if (!rec) return 'unmarked';
        marked += 1;
        if (rec.status === 'present' || rec.status === 'late') attended += 1;
        return rec.note ? `${rec.status} (${rec.note})` : rec.status;
      });
      const rate = marked > 0 ? `${Math.round((attended / marked) * 100)}%` : 'N/A';
      return [student.studentNumber, student.fullName, student.email, ...cells, rate];
    });

    const csv = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
    const safeFileCode = course.code.replace(/[^a-zA-Z0-9_-]/g, '_');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileCode}_attendance.csv"`);
    res.send(csv);
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`AttendDesk running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
