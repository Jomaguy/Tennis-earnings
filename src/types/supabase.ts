// Database row types that match our existing interfaces but with database-specific fields

export interface ClientRow {
  id: string
  name: string
  hourly_rate: number
  instructor: 'me' | 'richard'
  default_lesson_type: 'private' | 'group' | 'clinic'
  default_duration: number
  email?: string
  phone?: string
  notes?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LessonRow {
  id: string
  client_id?: string
  date: string
  start_time: string
  duration: number
  rate: number
  rate_type: 'hourly' | 'flat'
  actual_earnings?: number
  student_name?: string
  lesson_type: 'private' | 'group' | 'clinic'
  status: 'scheduled' | 'completed' | 'cancelled'
  instructor: 'me' | 'richard'
  notes?: string
  earnings: number
  created_at: string
  updated_at: string
}

// Database insert types (without auto-generated fields)
export interface ClientInsert {
  id?: string
  name: string
  hourly_rate: number
  instructor: 'me' | 'richard'
  default_lesson_type: 'private' | 'group' | 'clinic'
  default_duration: number
  email?: string
  phone?: string
  notes?: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface LessonInsert {
  id?: string
  client_id?: string
  date: string
  start_time: string
  duration: number
  rate: number
  rate_type: 'hourly' | 'flat'
  actual_earnings?: number
  student_name?: string
  lesson_type: 'private' | 'group' | 'clinic'
  status: 'scheduled' | 'completed' | 'cancelled'
  instructor: 'me' | 'richard'
  notes?: string
  earnings: number
  created_at?: string
  updated_at?: string
} 