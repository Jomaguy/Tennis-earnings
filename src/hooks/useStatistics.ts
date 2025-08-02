import { useMemo } from 'react';
import { 
  filterLessonsByPeriod, 
  calculateTotalEarnings, 
  getEarningsByDayOfWeek,
  calculatePotentialEarnings,
  formatCurrency
} from '../utils/earningsCalculator';
import type { Lesson, PeriodFilter } from '../types';

/**
 * Custom hook for advanced statistics and filtering
 */
export function useStatistics(lessons: Lesson[]) {
  /**
   * Get earnings for a specific period
   */
  const getEarningsForPeriod = (period: PeriodFilter) => {
    const filteredLessons = filterLessonsByPeriod(lessons, period);
    const completedLessons = filteredLessons.filter(lesson => lesson.status === 'completed');
    return calculateTotalEarnings(completedLessons);
  };

  /**
   * Get lesson count for a specific period
   */
  const getLessonCountForPeriod = (period: PeriodFilter) => {
    const filteredLessons = filterLessonsByPeriod(lessons, period);
    return filteredLessons.filter(lesson => lesson.status === 'completed').length;
  };

  /**
   * Get earnings breakdown by day of week
   */
  const earningsByDayOfWeek = useMemo(() => {
    return getEarningsByDayOfWeek(lessons);
  }, [lessons]);

  /**
   * Get earnings by lesson type
   */
  const earningsByLessonType = useMemo(() => {
    const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
    const breakdown = {
      private: 0,
      group: 0,
      clinic: 0
    };

    completedLessons.forEach(lesson => {
      breakdown[lesson.lessonType] += lesson.earnings;
    });

    return breakdown;
  }, [lessons]);

  /**
   * Get potential earnings from scheduled lessons
   */
  const potentialEarnings = useMemo(() => {
    return calculatePotentialEarnings(lessons);
  }, [lessons]);

  /**
   * Get top earning days
   */
  const topEarningDays = useMemo(() => {
    const dayEarnings = earningsByDayOfWeek;
    return Object.entries(dayEarnings)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([day, earnings]) => ({ day, earnings }));
  }, [earningsByDayOfWeek]);

  /**
   * Get monthly earnings breakdown
   */
  const monthlyEarnings = useMemo(() => {
    const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
    const monthlyBreakdown: Record<string, number> = {};

    completedLessons.forEach(lesson => {
      const monthKey = `${lesson.date.getFullYear()}-${String(lesson.date.getMonth() + 1).padStart(2, '0')}`;
      monthlyBreakdown[monthKey] = (monthlyBreakdown[monthKey] || 0) + lesson.earnings;
    });

    return Object.entries(monthlyBreakdown)
      .map(([month, earnings]) => ({ month, earnings }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }, [lessons]);

  /**
   * Get lesson frequency by student
   */
  const studentFrequency = useMemo(() => {
    const completedLessons = lessons.filter(lesson => 
      lesson.status === 'completed' && lesson.studentName
    );
    const frequency: Record<string, number> = {};

    completedLessons.forEach(lesson => {
      if (lesson.studentName) {
        frequency[lesson.studentName] = (frequency[lesson.studentName] || 0) + 1;
      }
    });

    return Object.entries(frequency)
      .map(([student, count]) => ({ student, count }))
      .sort((a, b) => b.count - a.count);
  }, [lessons]);

  /**
   * Get average lesson duration
   */
  const averageLessonDuration = useMemo(() => {
    const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
    if (completedLessons.length === 0) return 0;
    
    const totalDuration = completedLessons.reduce((sum, lesson) => sum + lesson.duration, 0);
    return totalDuration / completedLessons.length;
  }, [lessons]);

  /**
   * Get busiest time slots
   */
  const busiestTimeSlots = useMemo(() => {
    const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
    const timeSlots: Record<string, number> = {};

    completedLessons.forEach(lesson => {
      const hour = lesson.startTime.split(':')[0];
      const timeSlot = `${hour}:00`;
      timeSlots[timeSlot] = (timeSlots[timeSlot] || 0) + 1;
    });

    return Object.entries(timeSlots)
      .map(([time, count]) => ({ time, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [lessons]);

  /**
   * Get earnings summary for display
   */
  const getEarningsSummary = (period: PeriodFilter) => {
    const earnings = getEarningsForPeriod(period);
    const lessonCount = getLessonCountForPeriod(period);
    const averagePerLesson = lessonCount > 0 ? earnings / lessonCount : 0;

    return {
      total: earnings,
      formatted: formatCurrency(earnings),
      lessonCount,
      averagePerLesson,
      averageFormatted: formatCurrency(averagePerLesson)
    };
  };

  return {
    // Period-based queries
    getEarningsForPeriod,
    getLessonCountForPeriod,
    getEarningsSummary,

    // Breakdown data
    earningsByDayOfWeek,
    earningsByLessonType,
    monthlyEarnings,
    topEarningDays,
    studentFrequency,
    busiestTimeSlots,

    // Calculated metrics
    potentialEarnings,
    averageLessonDuration
  };
} 