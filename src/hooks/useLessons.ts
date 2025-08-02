import { useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { calculateLessonEarnings, calculateStatistics, calculateEarningsBreakdown } from '../utils/earningsCalculator';
import { isSameDate } from '../utils/dateUtils';
import { LOCAL_STORAGE_KEYS } from '../utils/constants';
import type { Lesson, LessonFormData, Statistics, Client } from '../types';

/**
 * Custom hook for managing lessons data and operations
 */
export function useLessons(clients: Client[] = []) {
  const [lessons, setLessons] = useLocalStorage<Lesson[]>(LOCAL_STORAGE_KEYS.LESSONS, []);



  /**
   * Add a new lesson
   */
  const addLesson = (lessonData: LessonFormData) => {
    const now = new Date();
    
    // Get client if provided
    const client = lessonData.clientId ? clients.find(c => c.id === lessonData.clientId) : undefined;
    
    const newLesson: Lesson = {
      id: crypto.randomUUID(),
      clientId: lessonData.clientId,
      date: new Date(lessonData.date),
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
    };

    // Calculate earnings and breakdown
    newLesson.earnings = calculateLessonEarnings(newLesson, client);
    newLesson.earningsBreakdown = calculateEarningsBreakdown(newLesson, client);

    setLessons(prevLessons => [...prevLessons, newLesson]);
    return newLesson;
  };

  /**
   * Update an existing lesson
   */
  const updateLesson = (id: string, updates: Partial<LessonFormData>) => {
    setLessons(prevLessons =>
      prevLessons.map(lesson => {
        if (lesson.id === id) {
          const client = updates.clientId 
            ? clients.find(c => c.id === updates.clientId)
            : lesson.clientId 
              ? clients.find(c => c.id === lesson.clientId)
              : undefined;

          const updatedLesson: Lesson = {
            ...lesson,
            ...updates,
            date: updates.date ? new Date(updates.date) : lesson.date,
            // Update with client defaults if client changed
            duration: client?.defaultDuration || updates.duration || lesson.duration,
            rate: client?.hourlyRate || updates.rate || lesson.rate,
            actualEarnings: updates.actualEarnings !== undefined ? updates.actualEarnings : lesson.actualEarnings,
            studentName: client?.name || updates.studentName || lesson.studentName,
            lessonType: client?.defaultLessonType || updates.lessonType || lesson.lessonType,
            instructor: client?.instructor || updates.instructor || lesson.instructor,
            updatedAt: new Date()
          };
          
          // Recalculate earnings and breakdown
          updatedLesson.earnings = calculateLessonEarnings(updatedLesson, client);
          updatedLesson.earningsBreakdown = calculateEarningsBreakdown(updatedLesson, client);
          
          return updatedLesson;
        }
        return lesson;
      })
    );
  };

  /**
   * Delete a lesson
   */
  const deleteLesson = (id: string) => {
    setLessons(prevLessons => prevLessons.filter(lesson => lesson.id !== id));
  };

  /**
   * Get lessons for a specific date
   */
  const getLessonsForDate = (date: Date): Lesson[] => {
    return lessons.filter(lesson => isSameDate(lesson.date, date));
  };

  /**
   * Get lessons for a specific client
   */
  const getLessonsForClient = (clientId: string): Lesson[] => {
    return lessons.filter(lesson => lesson.clientId === clientId);
  };

  /**
   * Get a specific lesson by ID
   */
  const getLessonById = (id: string): Lesson | undefined => {
    return lessons.find(lesson => lesson.id === id);
  };

  /**
   * Calculate comprehensive statistics
   */
  const statistics: Statistics = useMemo(() => {
    return calculateStatistics(lessons, clients);
  }, [lessons, clients]);

  /**
   * Get lessons sorted by date (most recent first)
   */
  const sortedLessons = useMemo(() => {
    return [...lessons].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [lessons]);

  /**
   * Get upcoming lessons (scheduled and in the future)
   */
  const upcomingLessons = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return lessons
      .filter(lesson => 
        lesson.status === 'scheduled' && 
        lesson.date >= today
      )
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [lessons]);

  /**
   * Get completed lessons
   */
  const completedLessons = useMemo(() => {
    return lessons.filter(lesson => lesson.status === 'completed');
  }, [lessons]);

  /**
   * Get lessons with client information
   */
  const lessonsWithClients = useMemo(() => {
    return lessons.map(lesson => {
      const client = lesson.clientId ? clients.find(c => c.id === lesson.clientId) : undefined;
      return {
        ...lesson,
        client
      };
    });
  }, [lessons, clients]);

  /**
   * Recalculate all lesson earnings (useful when client rates change)
   */
  const recalculateAllEarnings = () => {
    setLessons(prevLessons =>
      prevLessons.map(lesson => {
        const client = lesson.clientId ? clients.find(c => c.id === lesson.clientId) : undefined;
        const earnings = calculateLessonEarnings(lesson, client);
        const earningsBreakdown = calculateEarningsBreakdown(lesson, client);
        
        return {
          ...lesson,
          earnings,
          earningsBreakdown,
          updatedAt: new Date()
        };
      })
    );
  };

  /**
   * Import lessons from JSON data (for backup/restore)
   */
  const importLessons = (lessonsData: Lesson[]) => {
    try {
      // Validate and convert dates
      const validatedLessons = lessonsData.map(lesson => {
        const client = lesson.clientId ? clients.find(c => c.id === lesson.clientId) : undefined;
        return {
          ...lesson,
          date: new Date(lesson.date),
          createdAt: new Date(lesson.createdAt),
          updatedAt: new Date(lesson.updatedAt),
          earnings: calculateLessonEarnings(lesson, client),
          earningsBreakdown: calculateEarningsBreakdown(lesson, client),
          // Add default instructor if missing (for backwards compatibility)
          instructor: lesson.instructor || 'me'
        };
      });
      
      setLessons(validatedLessons);
    } catch (error) {
      console.error('Error importing lessons:', error);
      throw new Error('Invalid lesson data format');
    }
  };

  /**
   * Export lessons as JSON (for backup)
   */
  const exportLessons = (): string => {
    return JSON.stringify(lessons, null, 2);
  };

  /**
   * Clear all lessons (with confirmation in UI)
   */
  const clearAllLessons = () => {
    setLessons([]);
  };

  return {
    // Data
    lessons,
    sortedLessons,
    upcomingLessons,
    completedLessons,
    lessonsWithClients,
    statistics,
    
    // Operations
    addLesson,
    updateLesson,
    deleteLesson,
    getLessonsForDate,
    getLessonsForClient,
    getLessonById,
    recalculateAllEarnings,
    
    // Import/Export
    importLessons,
    exportLessons,
    clearAllLessons
  };
} 