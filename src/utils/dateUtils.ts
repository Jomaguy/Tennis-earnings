import { 
  format, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  isSameDay, 
  isWithinInterval,
  getDaysInMonth,
  getDay,
  addDays,
  parseISO
} from 'date-fns';
import type { LessonBreakdownItem } from '../types';

// New local date utility functions for timezone handling
/**
 * Create a local date without timezone conversion
 */
export const createLocalDate = (year: number, month: number, day: number): Date => {
  return new Date(year, month - 1, day); // month is 0-indexed
};

/**
 * Parse YYYY-MM-DD string as local date
 */
export const parseLocalDateString = (dateString: string): Date => {
  const [year, month, day] = dateString.split('-').map(Number);
  return createLocalDate(year, month, day);
};

/**
 * Format date as YYYY-MM-DD in local timezone
 */
export const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Format a date for display
 */
export const formatDate = (date: Date, pattern: string = 'MMM d, yyyy'): string => {
  return format(date, pattern);
};

/**
 * Format time for display
 */
export const formatTime = (time: string): string => {
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
};

/**
 * Get the start and end of the current week
 */
export const getCurrentWeekRange = (): { start: Date; end: Date } => {
  const now = new Date();
  return {
    start: startOfWeek(now, { weekStartsOn: 1 }), // Monday
    end: endOfWeek(now, { weekStartsOn: 1 })
  };
};

/**
 * Get the start and end of the current month
 */
export const getCurrentMonthRange = (): { start: Date; end: Date } => {
  const now = new Date();
  return {
    start: startOfMonth(now),
    end: endOfMonth(now)
  };
};

/**
 * Get the summer range (June 1 - August 31 of current year)
 */
export const getSummerRange = (): { start: Date; end: Date } => {
  const currentYear = new Date().getFullYear();
  return {
    start: new Date(currentYear, 5, 1), // June 1
    end: new Date(currentYear, 7, 31)   // August 31
  };
};

/**
 * Check if a date is in the current week
 */
export const isInCurrentWeek = (date: Date): boolean => {
  const { start, end } = getCurrentWeekRange();
  return isWithinInterval(date, { start, end });
};

/**
 * Check if a date is in the current month
 */
export const isInCurrentMonth = (date: Date): boolean => {
  const { start, end } = getCurrentMonthRange();
  return isWithinInterval(date, { start, end });
};

/**
 * Check if a date is in the summer period
 */
export const isInSummer = (date: Date): boolean => {
  const { start, end } = getSummerRange();
  return isWithinInterval(date, { start, end });
};

/**
 * Generate calendar days for a given month
 */
export const generateCalendarDays = (year: number, month: number): Date[] => {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month, getDaysInMonth(firstDay));
  const startDate = startOfWeek(firstDay, { weekStartsOn: 1 });
  const endDate = endOfWeek(lastDay, { weekStartsOn: 1 });
  
  const days: Date[] = [];
  let currentDate = startDate;
  
  while (currentDate <= endDate) {
    days.push(new Date(currentDate));
    currentDate = addDays(currentDate, 1);
  }
  
  return days;
};

/**
 * Get day name from date
 */
export const getDayName = (date: Date): string => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[getDay(date)];
};

/**
 * Convert date string to Date object
 */
export const parseDate = (dateString: string): Date => {
  return parseISO(dateString);
};

/**
 * Check if two dates are the same day - updated for local date handling
 */
export const isSameDate = (date1: Date, date2: Date): boolean => {
  return date1.getFullYear() === date2.getFullYear() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getDate() === date2.getDate();
};

/**
 * Get today's date
 */
export const getToday = (): Date => {
  return new Date();
};

/**
 * Format date for input field (YYYY-MM-DD) - updated to use local formatting
 */
export const formatDateForInput = (date: Date): string => {
  return formatLocalDate(date);
};

/**
 * Sort lessons chronologically by date and time
 * @param lessons Array of lessons to sort
 * @param direction 'asc' for oldest first, 'desc' for newest first
 * @returns Sorted lessons array
 */
export const sortLessonsChronologically = <T extends { date: Date; startTime: string }>(
  lessons: T[], 
  direction: 'asc' | 'desc' = 'asc'
): T[] => {
  return [...lessons].sort((a, b) => {
    // First sort by date
    const dateComparison = a.date.getTime() - b.date.getTime();
    
    // If dates are the same, sort by start time
    if (dateComparison === 0) {
      const timeComparison = a.startTime.localeCompare(b.startTime);
      return direction === 'asc' ? timeComparison : -timeComparison;
    }
    
    return direction === 'asc' ? dateComparison : -dateComparison;
  });
};

/**
 * Sort lesson breakdown items chronologically
 * @param items Array of lesson breakdown items to sort
 * @param direction 'asc' for oldest first, 'desc' for newest first
 * @returns Sorted lesson breakdown items array
 */
export const sortLessonBreakdownItemsChronologically = (
  items: LessonBreakdownItem[], 
  direction: 'asc' | 'desc' = 'asc'
): LessonBreakdownItem[] => {
  return [...items].sort((a, b) => {
    // First sort by date
    const dateComparison = a.lesson.date.getTime() - b.lesson.date.getTime();
    
    // If dates are the same, sort by start time
    if (dateComparison === 0) {
      const timeComparison = a.lesson.startTime.localeCompare(b.lesson.startTime);
      return direction === 'asc' ? timeComparison : -timeComparison;
    }
    
    return direction === 'asc' ? dateComparison : -dateComparison;
  });
}; 