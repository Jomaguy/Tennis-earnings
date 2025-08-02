import { useState } from 'react';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';
import { CalendarDay } from './CalendarDay';
import { LessonModal } from './LessonModal';
import { DayDetailModal } from './DayDetailModal';
import { generateCalendarDays, formatDate } from '../../utils/dateUtils';
import { CALENDAR_CONFIG } from '../../utils/constants';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Lesson, LessonFormData, Client } from '../../types';
import styles from './Calendar.module.css';

interface CalendarProps {
  lessons: Lesson[];
  clients: Client[];
  getLessonsForDate: (date: Date) => Lesson[];
  addLesson: (lesson: LessonFormData) => void;
  updateLesson: (id: string, lesson: Partial<LessonFormData>) => void;
  deleteLesson: (id: string) => void;
}

export function Calendar({ 
  lessons, 
  clients,
  getLessonsForDate, 
  addLesson, 
  updateLesson, 
  deleteLesson 
}: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [isDayDetailModalOpen, setIsDayDetailModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const calendarDays = generateCalendarDays(year, month);

  const handlePreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleDayClick = (date: Date) => {
    // Create a new date using local timezone to avoid shifts
    const localDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    setSelectedDate(localDate);
    setIsDayDetailModalOpen(true);
  };

  const handleLessonClick = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setSelectedDate(lesson.date);
    setIsLessonModalOpen(true);
  };

  const handleAddLesson = () => {
    setSelectedDate(new Date());
    setEditingLesson(null);
    setIsLessonModalOpen(true);
  };

  const handleAddLessonFromDay = () => {
    setIsDayDetailModalOpen(false);
    setEditingLesson(null);
    setIsLessonModalOpen(true);
  };

  const handleEditLessonFromDay = (lesson: Lesson) => {
    setIsDayDetailModalOpen(false);
    setEditingLesson(lesson);
    setIsLessonModalOpen(true);
  };

  const handleCloseLessonModal = () => {
    setIsLessonModalOpen(false);
    setSelectedDate(null);
    setEditingLesson(null);
  };

  const handleCloseDayDetailModal = () => {
    setIsDayDetailModalOpen(false);
  };

  const handleSaveLesson = (lessonData: LessonFormData) => {
    if (editingLesson) {
      updateLesson(editingLesson.id, lessonData);
    } else {
      addLesson(lessonData);
    }
    handleCloseLessonModal();
  };

  const handleDeleteLesson = (id: string) => {
    deleteLesson(id);
    handleCloseLessonModal();
  };

  return (
    <section className={styles.calendar}>
      <Card className={styles.calendarCard} padding="lg" shadow="md">
        <div className={styles.header}>
          <h2>Lesson Calendar</h2>
          <div className={styles.controls}>
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={handleAddLesson}
            >
              <Plus size={16} />
              Add Lesson
            </Button>
          </div>
        </div>

        <div className={styles.navigation}>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handlePreviousMonth}
          >
            <ChevronLeft size={16} />
          </Button>
          <h3 className={styles.monthTitle}>
            {formatDate(currentDate, 'MMMM yyyy')}
          </h3>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleNextMonth}
          >
            <ChevronRight size={16} />
          </Button>
        </div>

        <div className={styles.weekDays}>
          {CALENDAR_CONFIG.DAY_NAMES_SHORT.map((day) => (
            <div key={day} className={styles.weekDay}>
              {day}
            </div>
          ))}
        </div>

        <div className={styles.days}>
          {calendarDays.map((date, index) => (
            <CalendarDay
              key={index}
              date={date}
              lessons={getLessonsForDate(date)}
              isCurrentMonth={date.getMonth() === month}
              isToday={
                date.toDateString() === new Date().toDateString()
              }
              onDayClick={handleDayClick}
              onLessonClick={handleLessonClick}
            />
          ))}
        </div>
      </Card>

      {/* Day Detail Modal */}
      <DayDetailModal
        isOpen={isDayDetailModalOpen}
        onClose={handleCloseDayDetailModal}
        selectedDate={selectedDate}
        lessons={lessons}
        clients={clients}
        onEditLesson={handleEditLessonFromDay}
        onDeleteLesson={deleteLesson}
        onAddLesson={handleAddLessonFromDay}
      />

      {/* Lesson Modal */}
      <LessonModal
        isOpen={isLessonModalOpen}
        onClose={handleCloseLessonModal}
        onSave={handleSaveLesson}
        onDelete={handleDeleteLesson}
        initialDate={selectedDate}
        editingLesson={editingLesson}
        clients={clients}
      />
    </section>
  );
} 