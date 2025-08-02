import { supabase, TABLES } from './supabase'
import { appClientToDbInsert, appLessonToDbInsert, getSupabaseErrorMessage } from './supabaseHelpers'
import { LOCAL_STORAGE_KEYS } from '../utils/constants'
import type { Client, Lesson } from '../types'

interface MigrationResult {
  success: boolean
  clientsMigrated: number
  lessonsMigrated: number
  errors: string[]
}

/**
 * Check if there's data in localStorage that needs migration
 */
export function hasLocalStorageData(): boolean {
  const clientsData = localStorage.getItem('tennis-tracker-clients')
  const lessonsData = localStorage.getItem(LOCAL_STORAGE_KEYS.LESSONS)
  
  return !!(clientsData && clientsData !== '[]') || !!(lessonsData && lessonsData !== '[]')
}

/**
 * Get localStorage data for preview
 */
export function getLocalStorageData(): { clients: Client[], lessons: Lesson[] } {
  try {
    const clientsData = localStorage.getItem('tennis-tracker-clients')
    const lessonsData = localStorage.getItem(LOCAL_STORAGE_KEYS.LESSONS)
    
    const clients: Client[] = clientsData ? JSON.parse(clientsData, (key, value) => {
      if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
        return new Date(value)
      }
      return value
    }) : []

    const lessons: Lesson[] = lessonsData ? JSON.parse(lessonsData, (key, value) => {
      if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
        return new Date(value)
      }
      return value
    }) : []

    return { clients, lessons }
  } catch (error) {
    console.error('Error parsing localStorage data:', error)
    return { clients: [], lessons: [] }
  }
}

/**
 * Migrate localStorage data to Supabase
 */
export async function migrateToSupabase(): Promise<MigrationResult> {
  const result: MigrationResult = {
    success: false,
    clientsMigrated: 0,
    lessonsMigrated: 0,
    errors: []
  }

  try {
    const { clients, lessons } = getLocalStorageData()
    
    if (clients.length === 0 && lessons.length === 0) {
      result.success = true
      return result
    }

    // Migrate clients first
    if (clients.length > 0) {
      try {
        const dbClients = clients.map(appClientToDbInsert)
        
        const { error: clientsError } = await supabase
          .from(TABLES.CLIENTS)
          .insert(dbClients)

        if (clientsError) {
          throw new Error(`Failed to migrate clients: ${getSupabaseErrorMessage(clientsError)}`)
        }
        
        result.clientsMigrated = clients.length
        console.log(`Successfully migrated ${clients.length} clients`)
      } catch (error) {
        const errorMsg = getSupabaseErrorMessage(error)
        result.errors.push(`Client migration failed: ${errorMsg}`)
        console.error('Client migration error:', error)
      }
    }

    // Migrate lessons
    if (lessons.length > 0) {
      try {
        const dbLessons = lessons.map(appLessonToDbInsert)
        
        const { error: lessonsError } = await supabase
          .from(TABLES.LESSONS)
          .insert(dbLessons)

        if (lessonsError) {
          throw new Error(`Failed to migrate lessons: ${getSupabaseErrorMessage(lessonsError)}`)
        }
        
        result.lessonsMigrated = lessons.length
        console.log(`Successfully migrated ${lessons.length} lessons`)
      } catch (error) {
        const errorMsg = getSupabaseErrorMessage(error)
        result.errors.push(`Lesson migration failed: ${errorMsg}`)
        console.error('Lesson migration error:', error)
      }
    }

    result.success = result.errors.length === 0
    return result

  } catch (error) {
    const errorMsg = getSupabaseErrorMessage(error)
    result.errors.push(`Migration failed: ${errorMsg}`)
    console.error('Migration error:', error)
    return result
  }
}

/**
 * Clear localStorage data after successful migration
 */
export function clearLocalStorageData(): void {
  try {
    localStorage.removeItem('tennis-tracker-clients')
    localStorage.removeItem(LOCAL_STORAGE_KEYS.LESSONS)
    console.log('localStorage data cleared after successful migration')
  } catch (error) {
    console.error('Error clearing localStorage:', error)
  }
}

/**
 * Create backup of localStorage data before migration
 */
export function createLocalStorageBackup(): string {
  const { clients, lessons } = getLocalStorageData()
  const backup = {
    clients,
    lessons,
    backupDate: new Date().toISOString(),
    version: '1.0'
  }
  
  return JSON.stringify(backup, null, 2)
}

/**
 * Check Supabase connection and tables
 */
export async function checkSupabaseConnection(): Promise<{ connected: boolean, error?: string }> {
  try {
    // Test connection by trying to query the clients table
    const { data, error } = await supabase
      .from(TABLES.CLIENTS)
      .select('id')
      .limit(1)

    if (error) {
      return { connected: false, error: getSupabaseErrorMessage(error) }
    }

    return { connected: true }
  } catch (error) {
    return { connected: false, error: getSupabaseErrorMessage(error) }
  }
} 