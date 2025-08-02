import { formatCurrency } from '../../utils/earningsCalculator';
import { formatDate, formatTime, isSameDate, sortLessonsChronologically } from '../../utils/dateUtils';
import { Button } from '../UI/Button';
import { X, Edit3, Trash2, Plus } from 'lucide-react';
import type { Lesson, Client } from '../../types';
import styles from './DayDetailModal.module.css';

interface DayDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date | null;
  lessons: Lesson[];
  clients: Client[];
  onEditLesson: (lesson: Lesson) => void;
  onDeleteLesson: (id: string) => void;
  onAddLesson: () => void;
}

export function DayDetailModal({ 
  isOpen, 
  onClose, 
  selectedDate, 
  lessons, 
  clients,
  onEditLesson,
  onDeleteLesson,
  onAddLesson 
}: DayDetailModalProps) {
  if (!isOpen || !selectedDate) return null;

  const dayLessons = sortLessonsChronologically(
    lessons.filter(lesson => isSameDate(lesson.date, selectedDate)), 
    'asc'
  );

  const handleDeleteClick = async (lessonId: string) => {
    if (window.confirm('Are you sure you want to delete this lesson?')) {
      await onDeleteLesson(lessonId);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#10b981';
      case 'scheduled': return '#3b82f6';
      case 'cancelled': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getInstructorLabel = (instructor: string) => {
    return instructor === 'me' ? 'My Client' : "Richard's Client";
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h3>{formatDate(selectedDate, 'EEEE, MMMM d, yyyy')}</h3>
          <button onClick={onClose} className={styles.closeButton}>
            <X size={20} />
          </button>
        </div>
        
        <div className={styles.lessonsList}>
          {dayLessons.length === 0 ? (
            <div className={styles.noLessons}>
              <p>No lessons scheduled for this day</p>
              <p className={styles.noLessonsHint}>Click "Add Lesson" to schedule one</p>
            </div>
          ) : (
            dayLessons.map(lesson => (
              <div key={lesson.id} className={styles.lessonItem}>
                <div className={styles.lessonTime}>
                  {formatTime(lesson.startTime)}
                </div>
                <div className={styles.lessonDetails}>
                  <div className={styles.lessonTitle}>
                    {lesson.studentName || 'Unnamed Student'}
                  </div>
                  <div className={styles.lessonMeta}>
                    {lesson.duration}min • {formatCurrency(lesson.rate)}/hr • {lesson.lessonType}
                  </div>
                  <div className={styles.lessonInfo}>
                    <span 
                      className={styles.statusBadge}
                      style={{ backgroundColor: getStatusColor(lesson.status) }}
                    >
                      {lesson.status}
                    </span>
                    <span className={styles.instructor}>
                      {getInstructorLabel(lesson.instructor)}
                    </span>
                    <span className={styles.earnings}>
                      Earnings: {formatCurrency(lesson.earnings)}
                    </span>
                  </div>
                </div>
                <div className={styles.lessonActions}>
                  <button 
                    onClick={() => onEditLesson(lesson)}
                    className={styles.editButton}
                    title="Edit lesson"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button 
                    onClick={() => handleDeleteClick(lesson.id)}
                    className={styles.deleteButton}
                    title="Delete lesson"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        
        <div className={styles.footer}>
          <div className={styles.summaryInfo}>
            {dayLessons.length > 0 && (
              <span className={styles.dayStats}>
                {dayLessons.length} lesson{dayLessons.length !== 1 ? 's' : ''} • 
                Total: {formatCurrency(dayLessons.reduce((sum, lesson) => sum + lesson.earnings, 0))}
              </span>
            )}
          </div>
          <Button onClick={onAddLesson} variant="primary">
            <Plus size={16} />
            Add Lesson
          </Button>
        </div>
      </div>
    </div>
  );
} 