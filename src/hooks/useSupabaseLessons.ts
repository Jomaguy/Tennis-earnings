import { useState, useEffect, useMemo } from 'react'
import { supabase, TABLES } from '../lib/supabase'
import { dbLessonToAppLesson, appLessonToDbInsert, appLessonToDbUpdate, getSupabaseErrorMessage } from '../lib/supabaseHelpers'
import { calculateLessonEarnings, calculateEarningsBreakdown, calculateStatistics } from '../utils/earningsCalculator'
import { isSameDate, parseLocalDateString } from '../utils/dateUtils'
import type { Lesson, LessonFormData, Statistics, Client } from '../types'

/**
 * Custom hook for managing lessons data with Supabase
 */
export function useSupabaseLessons(clients: Client[] = []) {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load lessons from Supabase
  const loadLessons = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const { data, error: supabaseError } = await supabase
        .from(TABLES.LESSONS)
        .select('*')
        .order('date', { ascending: false })

      if (supabaseError) {
        throw supabaseError
      }

      const appLessons = data?.map(dbLessonToAppLesson) || []
      console.log('📚 Loaded lessons from Supabase:', {
        count: appLessons.length,
        rawData: data?.slice(0, 2), // First 2 raw records
        processedData: appLessons.slice(0, 2) // First 2 processed records
      });
      setLessons(appLessons)
    } catch (err) {
      console.error('Error loading lessons:', err)
      setError(getSupabaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Load lessons on mount and when clients change
  useEffect(() => {
    loadLessons()
  }, [])

  // Recalculate earnings when clients change
  useEffect(() => {
    if (lessons.length > 0 && clients.length > 0) {
      recalculateAllEarnings()
    }
  }, [clients])

  /**
   * Add a new lesson
   */
  const addLesson = async (lessonData: LessonFormData): Promise<Lesson | null> => {
    try {
      setError(null)
      const now = new Date()
      
      // Get client if provided
      const client = lessonData.clientId ? clients.find(c => c.id === lessonData.clientId) : undefined
      
      const newLesson: Lesson = {
        id: crypto.randomUUID(),
        clientId: lessonData.clientId,
        date: parseLocalDateString(lessonData.date), // Parse as local date to avoid timezone shifts
        startTime: lessonData.startTime,
        duration: client?.defaultDuration || lessonData.duration,
        rate: client?.hourlyRate || lessonData.rate,
        rateType: 'hourly', // Always hourly for client-based lessons
        actualEarnings: lessonData.actualEarnings,
        studentName: client?.name || lessonData.studentName || undefined,
        lessonType: client?.defaultLessonType || lessonData.lessonType,
        status: lessonData.status,
        instructor: client?.instructor || lessonData.instructor,
        notes: lessonData.notes || undefined,
        earnings: 0, // Will be calculated below
        createdAt: now,
        updatedAt: now
      }

      // Calculate earnings and breakdown
      newLesson.earnings = calculateLessonEarnings(newLesson, client)
      newLesson.earningsBreakdown = calculateEarningsBreakdown(newLesson, client)

      const dbLesson = appLessonToDbInsert(newLesson)
      console.log('Inserting lesson to database:', dbLesson)
      
      const { error: supabaseError } = await supabase
        .from(TABLES.LESSONS)
        .insert([dbLesson])

      if (supabaseError) {
        console.error('Supabase error:', supabaseError)
        throw supabaseError
      }

      setLessons(prevLessons => [...prevLessons, newLesson])
      return newLesson
    } catch (err) {
      console.error('Error adding lesson:', err)
      console.error('Error details:', JSON.stringify(err, null, 2))
      setError(getSupabaseErrorMessage(err))
      return null
    }
  }

  /**
   * Update an existing lesson
   */
  const updateLesson = async (id: string, updates: Partial<LessonFormData>): Promise<boolean> => {
    try {
      setError(null)
      
      const existingLesson = lessons.find(l => l.id === id)
      if (!existingLesson) {
        throw new Error('Lesson not found')
      }

      const client = updates.clientId 
        ? clients.find(c => c.id === updates.clientId)
        : existingLesson.clientId 
          ? clients.find(c => c.id === existingLesson.clientId)
          : undefined

      const updatedLesson: Lesson = {
        ...existingLesson,
        ...updates,
        date: updates.date ? parseLocalDateString(updates.date) : existingLesson.date,
        // FIXED: User input takes priority over client defaults during updates
        duration: updates.duration ?? existingLesson.duration,
        rate: updates.rate ?? existingLesson.rate,
        actualEarnings: updates.actualEarnings !== undefined ? updates.actualEarnings : existingLesson.actualEarnings,
        studentName: updates.studentName ?? existingLesson.studentName,
        lessonType: updates.lessonType ?? existingLesson.lessonType,
        instructor: updates.instructor ?? existingLesson.instructor,
        updatedAt: new Date()
      }
      
      // Recalculate earnings and breakdown
      updatedLesson.earnings = calculateLessonEarnings(updatedLesson, client)
      updatedLesson.earningsBreakdown = calculateEarningsBreakdown(updatedLesson, client)

      // Use helper function to convert to database format with proper empty string handling
      const dbUpdates = appLessonToDbUpdate(updatedLesson)

      const { error: supabaseError } = await supabase
        .from(TABLES.LESSONS)
        .update(dbUpdates)
        .eq('id', id)

      if (supabaseError) {
        throw supabaseError
      }

      setLessons(prevLessons =>
        prevLessons.map(lesson => lesson.id === id ? updatedLesson : lesson)
      )
      return true
    } catch (err) {
      console.error('Error updating lesson:', err)
      setError(getSupabaseErrorMessage(err))
      return false
    }
  }

  /**
   * Delete a lesson
   */
  const deleteLesson = async (id: string): Promise<boolean> => {
    try {
      setError(null)
      
      const { error: supabaseError } = await supabase
        .from(TABLES.LESSONS)
        .delete()
        .eq('id', id)

      if (supabaseError) {
        throw supabaseError
      }

      setLessons(prevLessons => prevLessons.filter(lesson => lesson.id !== id))
      return true
    } catch (err) {
      console.error('Error deleting lesson:', err)
      setError(getSupabaseErrorMessage(err))
      return false
    }
  }

  /**
   * Get lessons for a specific date
   */
  const getLessonsForDate = (date: Date): Lesson[] => {
    return lessons.filter(lesson => isSameDate(lesson.date, date))
  }

  /**
   * Get lessons for a specific client
   */
  const getLessonsForClient = (clientId: string): Lesson[] => {
    return lessons.filter(lesson => lesson.clientId === clientId)
  }

  /**
   * Get a specific lesson by ID
   */
  const getLessonById = (id: string): Lesson | undefined => {
    return lessons.find(lesson => lesson.id === id)
  }

  /**
   * Calculate comprehensive statistics
   */
  const statistics: Statistics = useMemo(() => {
    console.log('🧮 Calculating statistics with:', {
      lessonsCount: lessons.length,
      clientsCount: clients.length,
      lessons: lessons.slice(0, 2), // First 2 lessons for debugging
      clients: clients.slice(0, 2)  // First 2 clients for debugging
    });
    const stats = calculateStatistics(lessons, clients);
    console.log('📊 Calculated statistics:', stats);
    return stats;
  }, [lessons, clients])

  /**
   * Get lessons sorted by date (most recent first)
   */
  const sortedLessons = useMemo(() => {
    return [...lessons].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [lessons])

  /**
   * Get upcoming lessons (scheduled and in the future)
   */
  const upcomingLessons = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    return lessons
      .filter(lesson => 
        lesson.status === 'scheduled' && 
        lesson.date >= today
      )
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }, [lessons])

  /**
   * Get completed lessons
   */
  const completedLessons = useMemo(() => {
    return lessons.filter(lesson => lesson.status === 'completed')
  }, [lessons])

  /**
   * Get lessons with client information
   */
  const lessonsWithClients = useMemo(() => {
    return lessons.map(lesson => {
      const client = lesson.clientId ? clients.find(c => c.id === lesson.clientId) : undefined
      return {
        ...lesson,
        client
      }
    })
  }, [lessons, clients])

  /**
   * Recalculate all lesson earnings (useful when client rates change)
   */
  const recalculateAllEarnings = async (): Promise<boolean> => {
    try {
      setError(null)
      
      const updatedLessons = lessons.map(lesson => {
        const client = lesson.clientId ? clients.find(c => c.id === lesson.clientId) : undefined
        const earnings = calculateLessonEarnings(lesson, client)
        const earningsBreakdown = calculateEarningsBreakdown(lesson, client)
        
        return {
          ...lesson,
          earnings,
          earningsBreakdown,
          updatedAt: new Date()
        }
      })

      // Update all lessons in Supabase
      const updatePromises = updatedLessons.map(lesson => {
        const dbUpdate = {
          earnings: lesson.earnings,
          updated_at: lesson.updatedAt.toISOString()
        }
        
        return supabase
          .from(TABLES.LESSONS)
          .update(dbUpdate)
          .eq('id', lesson.id)
      })

      const results = await Promise.all(updatePromises)
      const hasErrors = results.some(result => result.error)
      
      if (hasErrors) {
        throw new Error('Some lessons failed to update')
      }

      setLessons(updatedLessons)
      return true
    } catch (err) {
      console.error('Error recalculating earnings:', err)
      setError(getSupabaseErrorMessage(err))
      return false
    }
  }

  return {
    // Data
    lessons,
    sortedLessons,
    upcomingLessons,
    completedLessons,
    lessonsWithClients,
    statistics,
    loading,
    error,
    
    // Operations
    addLesson,
    updateLesson,
    deleteLesson,
    getLessonsForDate,
    getLessonsForClient,
    getLessonById,
    recalculateAllEarnings,
    loadLessons
  }
} 