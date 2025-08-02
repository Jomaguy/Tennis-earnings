import type { Client, Lesson } from '../types'
import type { ClientRow, LessonRow, ClientInsert, LessonInsert } from '../types/supabase'

/**
 * Convert database client row to app client object
 */
export function dbClientToAppClient(dbClient: ClientRow): Client {
  return {
    id: dbClient.id,
    name: dbClient.name,
    hourlyRate: dbClient.hourly_rate,
    instructor: dbClient.instructor,
    defaultLessonType: dbClient.default_lesson_type,
    defaultDuration: dbClient.default_duration,
    email: dbClient.email,
    phone: dbClient.phone,
    notes: dbClient.notes,
    isActive: dbClient.is_active,
    createdAt: new Date(dbClient.created_at),
    updatedAt: new Date(dbClient.updated_at)
  }
}

/**
 * Convert app client object to database insert object
 */
export function appClientToDbInsert(appClient: Partial<Client>): ClientInsert {
  return {
    id: appClient.id,
    name: appClient.name!,
    hourly_rate: appClient.hourlyRate!,
    instructor: appClient.instructor!,
    default_lesson_type: appClient.defaultLessonType!,
    default_duration: appClient.defaultDuration!,
    email: appClient.email,
    phone: appClient.phone,
    notes: appClient.notes,
    is_active: appClient.isActive !== undefined ? appClient.isActive : true,
    created_at: appClient.createdAt?.toISOString(),
    updated_at: appClient.updatedAt?.toISOString()
  }
}

/**
 * Convert database lesson row to app lesson object
 */
export function dbLessonToAppLesson(dbLesson: LessonRow): Lesson {
  // Parse date as local date to avoid timezone issues
  const [year, month, day] = dbLesson.date.split('-').map(Number);
  const localDate = new Date(year, month - 1, day); // month is 0-indexed
  
  return {
    id: dbLesson.id,
    clientId: dbLesson.client_id,
    date: localDate,
    startTime: dbLesson.start_time,
    duration: dbLesson.duration,
    rate: dbLesson.rate,
    rateType: dbLesson.rate_type,
    actualEarnings: dbLesson.actual_earnings,
    studentName: dbLesson.student_name,
    lessonType: dbLesson.lesson_type,
    status: dbLesson.status,
    instructor: dbLesson.instructor,
    notes: dbLesson.notes,
    earnings: dbLesson.earnings,
    createdAt: new Date(dbLesson.created_at),
    updatedAt: new Date(dbLesson.updated_at)
  }
}

/**
 * Convert app lesson object to database insert object
 */
export function appLessonToDbInsert(appLesson: Partial<Lesson>): LessonInsert {
  // Format date as YYYY-MM-DD in local timezone to avoid timezone shifts
  const date = appLesson.date!;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const localDateString = `${year}-${month}-${day}`;
  
  return {
    id: appLesson.id,
    client_id: appLesson.clientId && appLesson.clientId.trim() !== '' ? appLesson.clientId : undefined, // Convert empty strings to undefined
    date: localDateString,
    start_time: appLesson.startTime!,
    duration: appLesson.duration!,
    rate: appLesson.rate!,
    rate_type: appLesson.rateType!,
    actual_earnings: appLesson.actualEarnings,
    student_name: appLesson.studentName && appLesson.studentName.trim() !== '' ? appLesson.studentName : undefined, // Also ensure student_name handles empty strings
    lesson_type: appLesson.lessonType!,
    status: appLesson.status!,
    instructor: appLesson.instructor!,
    notes: appLesson.notes && appLesson.notes.trim() !== '' ? appLesson.notes : undefined, // Also ensure notes handles empty strings
    earnings: appLesson.earnings!,
    created_at: appLesson.createdAt?.toISOString(),
    updated_at: appLesson.updatedAt?.toISOString()
  }
}

/**
 * Convert app lesson object to database update object
 * Only includes defined fields and properly handles empty strings for UUID/optional fields
 */
export function appLessonToDbUpdate(appLesson: Partial<Lesson>, updates: any = {}): any {
  const dbUpdates: any = {}
  
  if (appLesson.clientId !== undefined) {
    dbUpdates.client_id = appLesson.clientId && appLesson.clientId.trim() !== '' ? appLesson.clientId : null
  }
  if (appLesson.date !== undefined) {
    const year = appLesson.date.getFullYear();
    const month = String(appLesson.date.getMonth() + 1).padStart(2, '0');
    const day = String(appLesson.date.getDate()).padStart(2, '0');
    dbUpdates.date = `${year}-${month}-${day}`;
  }
  if (appLesson.startTime !== undefined) {
    dbUpdates.start_time = appLesson.startTime
  }
  if (appLesson.duration !== undefined) {
    dbUpdates.duration = appLesson.duration
  }
  if (appLesson.rate !== undefined) {
    dbUpdates.rate = appLesson.rate
  }
  if (appLesson.rateType !== undefined) {
    dbUpdates.rate_type = appLesson.rateType
  }
  if (appLesson.actualEarnings !== undefined) {
    dbUpdates.actual_earnings = appLesson.actualEarnings
  }
  if (appLesson.studentName !== undefined) {
    dbUpdates.student_name = appLesson.studentName && appLesson.studentName.trim() !== '' ? appLesson.studentName : null
  }
  if (appLesson.lessonType !== undefined) {
    dbUpdates.lesson_type = appLesson.lessonType
  }
  if (appLesson.status !== undefined) {
    dbUpdates.status = appLesson.status
  }
  if (appLesson.instructor !== undefined) {
    dbUpdates.instructor = appLesson.instructor
  }
  if (appLesson.notes !== undefined) {
    dbUpdates.notes = appLesson.notes && appLesson.notes.trim() !== '' ? appLesson.notes : null
  }
  if (appLesson.earnings !== undefined) {
    dbUpdates.earnings = appLesson.earnings
  }
  if (appLesson.updatedAt !== undefined) {
    dbUpdates.updated_at = appLesson.updatedAt.toISOString()
  }
  
  return dbUpdates
}

/**
 * Generate error message for Supabase operations
 */
export function getSupabaseErrorMessage(error: any): string {
  if (error?.message) {
    return error.message
  }
  return 'An unexpected error occurred'
} 