import { useState } from 'react';
import { Card } from '../UI/Card';
import { formatCurrency } from '../../utils/earningsCalculator';
import { sortLessonBreakdownItemsChronologically } from '../../utils/dateUtils';
import { ChevronDown, ChevronUp, Calendar, User, Clock, TrendingUp, TrendingDown } from 'lucide-react';
import type { SalaryComparisonAnalysis } from '../../types';
import styles from './SalaryBreakdownAnalysis.module.css';

interface SalaryBreakdownAnalysisProps {
  salaryComparison: SalaryComparisonAnalysis;
}

export function SalaryBreakdownAnalysis({ salaryComparison }: SalaryBreakdownAnalysisProps) {
  const [expandedSections, setExpandedSections] = useState<{
    unified: boolean;
  }>({
    unified: false
  });

  const toggleSection = (section: 'unified') => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}min`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}min`;
  };

  const { splitPatternLessons, fullPatternLessons } = salaryComparison.lessonBreakdowns;

  // Combine all lessons into one unified list and sort chronologically (oldest first) for calculation
  const allLessonsChronological = sortLessonBreakdownItemsChronologically(
    splitPatternLessons.concat(fullPatternLessons), 
    'asc'
  ); // Oldest first with proper time ordering

  // Calculate running totals chronologically
  let runningTotal = 0;
  const allLessonsWithRunningTotal = allLessonsChronological.map(item => {
    runningTotal += item.difference;
    return {
      ...item,
      runningTotal: runningTotal
    };
  });

  // Sort by date and time for display (newest first) while preserving running totals
  const allLessonsComparison = sortLessonBreakdownItemsChronologically(
    allLessonsWithRunningTotal, 
    'desc'
  ); // Newest first with proper time ordering

  // Calculate totals for the unified view
  const totalSummary = {
    totalLessons: allLessonsComparison.length,
    currentTotal: allLessonsComparison.reduce((sum, item) => sum + item.currentEarnings, 0),
    alternativeTotal: allLessonsComparison.reduce((sum, item) => sum + item.alternativeEarnings, 0),
    totalDifference: allLessonsComparison.reduce((sum, item) => sum + item.difference, 0),
    finalRunningTotal: allLessonsComparison.length > 0 ? 
      Math.max(...allLessonsComparison.map(item => Math.abs(item.runningTotal || 0))) : 0 // Peak difference reached
  };

  return (
    <div className={styles.breakdownContainer}>
      <Card className={styles.breakdownCard} padding="lg" shadow="md">
        <div 
          className={styles.sectionHeader}
          onClick={() => toggleSection('unified')}
        >
          <div className={styles.headerContent}>
            <h3 className={styles.sectionTitle}>
              Lesson-by-Lesson Salary Deal Comparison
            </h3>
            <div className={styles.sectionSummary}>
              <span className={styles.lessonCount}>{totalSummary.totalLessons} lessons total</span>
              <span className={styles.summaryDifference}>
                <span className={`${styles.differenceValue} ${totalSummary.totalDifference >= 0 ? styles.positive : styles.negative}`}>
                  {totalSummary.totalDifference >= 0 ? '+' : ''}{formatCurrency(totalSummary.totalDifference)}
                </span>
                net gain with alternative deal
              </span>
            </div>
          </div>
          <button className={styles.expandButton}>
            {expandedSections.unified ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>

        {expandedSections.unified && (
          <div className={styles.lessonList}>
            <div className={styles.lessonHeader}>
              <span className={styles.headerCol}>Date</span>
              <span className={styles.headerCol}>Client</span>
              <span className={styles.headerCol}>Duration</span>
              <span className={styles.headerCol}>Current Deal</span>
              <span className={styles.headerCol}>Alternative Deal</span>
              <span className={styles.headerCol}>Difference (Alt - Current)</span>
              <span className={styles.headerCol}>Running Total</span>
            </div>
            {allLessonsComparison.map((item) => (
              <div key={item.lesson.id} className={styles.lessonRow}>
                <div className={styles.lessonCol} data-label="Date">
                  <Calendar size={14} />
                  {formatDate(item.lesson.date)}
                </div>
                <div className={styles.lessonCol} data-label="Client">
                  <User size={14} />
                  {item.client?.name || item.lesson.studentName || 'Unknown'}
                  <span className={styles.instructorBadge}>
                    {item.lesson.instructor === 'me' ? 'Your Client' : "Richard's Client"}
                  </span>
                </div>
                <div className={styles.lessonCol} data-label="Duration">
                  <Clock size={14} />
                  {formatDuration(item.lesson.duration)}
                </div>
                <div className={styles.lessonCol} data-label="Current Deal">
                  {formatCurrency(item.currentEarnings)}
                </div>
                <div className={styles.lessonCol} data-label="Alternative Deal">
                  {formatCurrency(item.alternativeEarnings)}
                </div>
                <div className={`${styles.lessonCol} ${styles.differenceCol}`} data-label="Difference">
                  {item.lesson.lessonType === 'clinic' ? (
                    <span className={styles.clinicIndicator}>
                      <span className={styles.clinicText}>Clinic</span>
                      <span className={styles.noDifference}>No difference</span>
                    </span>
                  ) : (
                    <span className={`${styles.differenceValue} ${item.difference >= 0 ? styles.positive : styles.negative}`}>
                      {item.difference >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                      {item.difference >= 0 ? '+' : ''}{formatCurrency(item.difference)}
                    </span>
                  )}
                </div>
                <div className={`${styles.lessonCol} ${styles.totalDifferenceCol}`} data-label="Total Difference">
                  <span className={`${styles.differenceValue} ${(item.runningTotal || 0) >= 0 ? styles.positive : styles.negative}`}>
                    {(item.runningTotal || 0) >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {(item.runningTotal || 0) >= 0 ? '+' : ''}{formatCurrency(item.runningTotal || 0)}
                  </span>
                </div>
              </div>
            ))}
            {allLessonsComparison.length === 0 && (
              <div className={styles.noLessons}>
                No completed lessons found
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}