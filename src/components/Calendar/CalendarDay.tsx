import { formatCurrency } from '../../utils/earningsCalculator';
import { formatTime, sortLessonsChronologically } from '../../utils/dateUtils';
import type { Lesson } from '../../types';
import styles from './CalendarDay.module.css';

interface CalendarDayProps {
  date: Date;
  lessons: Lesson[];
  isCurrentMonth: boolean;
  isToday: boolean;
  onDayClick: (date: Date) => void;
  onLessonClick?: (lesson: Lesson) => void;
}

export function CalendarDay({ 
  date, 
  lessons, 
  isCurrentMonth, 
  isToday,
  onDayClick,
  onLessonClick 
}: CalendarDayProps) {
  const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
  const totalEarnings = completedLessons.reduce((sum, lesson) => sum + lesson.earnings, 0);

  // Sort lessons by time for display
  const sortedLessons = sortLessonsChronologically(lessons, 'asc');

  // Create sorted arrays by status for rendering
  const sortedCompletedLessons = sortedLessons.filter(lesson => lesson.status === 'completed');
  const sortedScheduledLessons = sortedLessons.filter(lesson => lesson.status === 'scheduled');

  const maxVisible = 2;
  const visibleLessons = sortedLessons.slice(0, maxVisible);
  const hiddenCount = Math.max(0, sortedLessons.length - maxVisible);

  const dayClasses = [
    styles.day,
    !isCurrentMonth && styles.otherMonth,
    isToday && styles.today,
    lessons.length > 0 && styles.hasLessons
  ].filter(Boolean).join(' ');

  const getLessonClasses = (lesson: Lesson) => {
    const baseClasses = [styles.lesson];
    
    if (lesson.status === 'completed') {
      baseClasses.push(styles.completed);
    } else {
      baseClasses.push(styles.scheduled);
    }
    
    // Add instructor-specific styling
    if (lesson.instructor === 'richard') {
      baseClasses.push(styles.richardClient);
    }
    
    return baseClasses.join(' ');
  };

  return (
    <div className={dayClasses} onClick={() => onDayClick(date)}>
      <div className={styles.dayNumber}>
        {date.getDate()}
      </div>
      
      {lessons.length > 0 && (
        <div className={styles.lessonsContainer}>
          {sortedCompletedLessons.slice(0, 2).map((lesson, index) => (
            <div
              key={lesson.id}
              className={getLessonClasses(lesson)}
              onClick={(e) => {
                e.stopPropagation();
                onLessonClick?.(lesson);
              }}
              title={`${lesson.instructor === 'me' ? 'My client' : 'Richard\'s client'}: ${lesson.studentName || 'Unnamed'}`}
            >
              <span className={styles.lessonTime}>
                {lesson.startTime}
                {lesson.instructor === 'richard' && (
                  <span className={styles.instructorIndicator}>R</span>
                )}
              </span>
              {lesson.studentName && (
                <span className={styles.studentName}>
                  {lesson.studentName}
                </span>
              )}
            </div>
          ))}
          
          {sortedScheduledLessons.slice(0, 2 - sortedCompletedLessons.slice(0, 2).length).map((lesson) => (
            <div
              key={lesson.id}
              className={getLessonClasses(lesson)}
              onClick={(e) => {
                e.stopPropagation();
                onLessonClick?.(lesson);
              }}
              title={`${lesson.instructor === 'me' ? 'My client' : 'Richard\'s client'}: ${lesson.studentName || 'Unnamed'}`}
            >
              <span className={styles.lessonTime}>
                {lesson.startTime}
                {lesson.instructor === 'richard' && (
                  <span className={styles.instructorIndicator}>R</span>
                )}
              </span>
              {lesson.studentName && (
                <span className={styles.studentName}>
                  {lesson.studentName}
                </span>
              )}
            </div>
          ))}
          
          {lessons.length > 2 && (
            <div className={styles.moreIndicator}>
              +{lessons.length - 2} more
            </div>
          )}
          
          {totalEarnings > 0 && (
            <div className={styles.earnings}>
              {formatCurrency(totalEarnings)}
            </div>
          )}
        </div>
      )}
    </div>
  );
} 