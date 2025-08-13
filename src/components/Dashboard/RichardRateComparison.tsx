import { useState } from 'react';
import { Card } from '../UI/Card';
import { formatCurrency } from '../../utils/earningsCalculator';
import { ChevronDown, ChevronUp, Calendar, User, Clock, TrendingDown, DollarSign } from 'lucide-react';
import type { RichardRateComparison } from '../../types';
import styles from './RichardRateComparison.module.css';

interface RichardRateComparisonProps {
  comparison: RichardRateComparison;
}

export function RichardRateComparison({ comparison }: RichardRateComparisonProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!comparison.hasData) {
    return null; // Don't render if no Richard lessons
  }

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

  const { current80Rate, alternative60Rate, totalDifference } = comparison;
  
  // Sort lessons by date (newest first) for display
  const sortedLessons = [...current80Rate.lessons].sort((a, b) => 
    b.lesson.date.getTime() - a.lesson.date.getTime()
  );

  return (
    <div className={styles.comparisonContainer}>
      <Card className={styles.comparisonCard} padding="lg" shadow="md">
        <div 
          className={styles.sectionHeader}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className={styles.headerContent}>
            <h3 className={styles.sectionTitle}>
              <DollarSign size={20} />
              Richard's Rate Comparison: $60/hr vs $80/hr
            </h3>
            <div className={styles.sectionSummary}>
              <span className={styles.lessonCount}>
                {current80Rate.lessonCount} lessons • {current80Rate.totalHours.toFixed(1)} hours
              </span>
              <span className={`${styles.summaryDifference} ${styles.negative}`}>
                <TrendingDown size={16} />
                {formatCurrency(totalDifference)} potential loss at $60/hr
              </span>
            </div>
          </div>
          <button className={styles.expandButton}>
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>

        {/* Summary Stats */}
        <div className={styles.summaryStats}>
          <div className={styles.statItem}>
            <div className={styles.statLabel}>Current Rate ($80/hr)</div>
            <div className={styles.statValue}>{formatCurrency(current80Rate.totalEarnings)}</div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statLabel}>Alternative Rate ($60/hr)</div>
            <div className={`${styles.statValue} ${styles.alternative}`}>
              {formatCurrency(alternative60Rate.totalEarnings)}
            </div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statLabel}>Difference</div>
            <div className={`${styles.statValue} ${styles.negative}`}>
              {formatCurrency(totalDifference)}
            </div>
          </div>
        </div>

        {isExpanded && (
          <div className={styles.lessonList}>
            <div className={styles.lessonHeader}>
              <span className={styles.headerCol}>Date</span>
              <span className={styles.headerCol}>Client</span>
              <span className={styles.headerCol}>Duration</span>
              <span className={styles.headerCol}>Client Paid</span>
              <span className={styles.headerCol}>Current ($80/hr)</span>
              <span className={styles.headerCol}>Alternative ($60/hr)</span>
              <span className={styles.headerCol}>Difference</span>
            </div>
            {sortedLessons.map((item) => (
              <div key={item.lesson.id} className={styles.lessonRow}>
                <div className={styles.lessonCol} data-label="Date">
                  <Calendar size={14} />
                  {formatDate(item.lesson.date)}
                </div>
                <div className={styles.lessonCol} data-label="Client">
                  <User size={14} />
                  {item.client?.name || item.lesson.studentName || 'Unknown'}
                </div>
                <div className={styles.lessonCol} data-label="Duration">
                  <Clock size={14} />
                  {formatDuration(item.lesson.duration)}
                </div>
                <div className={styles.lessonCol} data-label="Client Paid">
                  {formatCurrency(item.clientPaid)}
                </div>
                <div className={styles.lessonCol} data-label="Current">
                  {formatCurrency(item.currentEarnings)}
                </div>
                <div className={styles.lessonCol} data-label="Alternative">
                  {formatCurrency(item.alternativeEarnings)}
                </div>
                <div className={`${styles.lessonCol} ${styles.differenceCol}`} data-label="Difference">
                  <span className={`${styles.differenceValue} ${styles.negative}`}>
                    <TrendingDown size={14} />
                    {formatCurrency(item.difference)}
                  </span>
                </div>
              </div>
            ))}
            {sortedLessons.length === 0 && (
              <div className={styles.noLessons}>
                No Richard's lessons found
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
