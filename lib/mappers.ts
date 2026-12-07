export type UserRole = "LEARNER" | "TEACHER" | "ADMIN";

function toDate(val: string | Date | null | undefined): Date | null {
  if (!val) return null;
  return val instanceof Date ? val : new Date(val);
}

export function mapUser(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    email: row.email as string,
    name: row.name as string,
    image: (row.image ?? null) as string | null,
    emailVerified: toDate(row.email_verified),
    role: row.role as UserRole,
    createdAt: toDate(row.created_at) ?? new Date(),
    updatedAt: toDate(row.updated_at) ?? new Date(),
    lastActive: toDate(row.last_active) ?? new Date(),
  };
}

export function mapClassroom(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    code: row.code as string,
    name: row.name as string,
    description: (row.description ?? null) as string | null,
    teacherId: row.teacher_id as string,
    createdAt: toDate(row.created_at) ?? new Date(),
    updatedAt: toDate(row.updated_at) ?? new Date(),
  };
}

export function mapEnrollment(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    userId: row.user_id as string,
    classroomId: row.classroom_id as string,
    exp: (row.exp ?? 0) as number,
    createdAt: toDate(row.created_at) ?? new Date(),
  };
}

export function mapAssignment(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    title: row.title as string,
    description: (row.description ?? null) as string | null,
    bandType: row.band_type as string,
    assignmentType: (row.assignment_type ?? "RESISTOR") as string,
    questionCount: row.question_count as number,
    dueDate: toDate(row.due_date),
    allowLate: Boolean(row.allow_late),
    isExam: Boolean(row.is_exam),
    timeLimit: (row.time_limit ?? null) as number | null,
    allowMobile: row.allow_mobile !== undefined ? Boolean(row.allow_mobile) : true,
    showSolutions: Boolean(row.show_solutions),
    questionMode: (row.question_mode ?? "INPUT") as string,
    multimeterMode: (row.multimeter_mode ?? "ALL") as string,
    classroomId: row.classroom_id as string,
    createdAt: toDate(row.created_at) ?? new Date(),
    updatedAt: toDate(row.updated_at) ?? new Date(),
  };
}

export function mapSubmission(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    assignmentId: row.assignment_id as string,
    studentId: row.student_id as string,
    score: row.score as number,
    answers: row.answers,
    violationCount: (row.violation_count ?? 0) as number,
    isAutoSubmitted: Boolean(row.is_auto_submitted),
    createdAt: toDate(row.created_at) ?? new Date(),
    completedAt: toDate(row.completed_at) ?? new Date(),
  };
}

export function mapExamViolation(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    assignmentId: row.assignment_id as string,
    studentId: row.student_id as string,
    type: row.type as string,
    details: (row.details ?? null) as string | null,
    createdAt: toDate(row.created_at) ?? new Date(),
  };
}

export function mapSystemLog(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    action: row.action as string,
    status: row.status as string,
    details: row.details as string,
    userId: (row.user_id ?? null) as string | null,
    createdAt: toDate(row.created_at) ?? new Date(),
  };
}

export function mapSystemSetting(row: any) {
  if (!row) return null;
  return {
    id: row.id as string,
    maintenanceMode: Boolean(row.maintenance_mode),
    announcementText: (row.announcement_text ?? null) as string | null,
    announcementEnabled: Boolean(row.announcement_enabled),
    announcementType: (row.announcement_type ?? "INFO") as string,
    updatedAt: toDate(row.updated_at) ?? new Date(),
  };
}

export function mapBannedIP(row: any) {
  if (!row) return null;
  return {
    ip: row.ip as string,
    reason: row.reason as string,
    createdAt: toDate(row.created_at) ?? new Date(),
    expiresAt: toDate(row.expires_at),
    bannedById: (row.banned_by_id ?? null) as string | null,
  };
}
