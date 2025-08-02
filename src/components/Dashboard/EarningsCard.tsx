import { Card } from '../UI/Card';
import { formatCurrency, getWeeklyBreakdownForPeriod, filterLessonsByPeriod } from '../../utils/earningsCalculator';
import { PERIOD_FILTERS } from '../../utils/constants';
import type { PeriodFilter, Lesson, Client } from '../../types';
import styles from './EarningsCard.module.css';

interface EarningsCardProps {
  totalEarnings: number;
  selectedPeriod: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
  totalLessons: number;
  lessons: Lesson[];
  clients: Client[];
}

const periodLabels: Record<PeriodFilter, string> = {
  june: 'June',
  july: 'July',
  august: 'August',
  september: 'September',
  total: 'Total'
};

export function EarningsCard({ 
  totalEarnings, 
  selectedPeriod, 
  onPeriodChange,
  totalLessons,
  lessons,
  clients
}: EarningsCardProps) {
  // Get weekly breakdown for the selected period
  const weeklyBreakdown = getWeeklyBreakdownForPeriod(lessons, clients, selectedPeriod);
  
  // Calculate total hours for the selected period
  const filteredLessons = filterLessonsByPeriod(lessons, selectedPeriod);
  const completedFilteredLessons = filteredLessons.filter(lesson => lesson.status === 'completed');
  const totalHours = completedFilteredLessons.reduce((sum, lesson) => sum + (lesson.duration / 60), 0);
  return (
    <Card className={styles.earningsCard} padding="lg" shadow="md">
      <div className={styles.header}>
        <h2 className={styles.title}>Total Earnings</h2>
        <div className={styles.periodSelector}>
          {Object.values(PERIOD_FILTERS).map((period) => (
            <button
              key={period}
              className={`${styles.periodButton} ${
                selectedPeriod === period ? styles.active : ''
              }`}
              onClick={() => onPeriodChange(period)}
            >
              {periodLabels[period]}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.earningsDisplay}>
        <div className={styles.amount}>
          {formatCurrency(totalEarnings)}
        </div>
        <div className={styles.subtitle}>
          From {totalLessons} lesson{totalLessons !== 1 ? 's' : ''} • {totalHours.toFixed(1)} hours
        </div>
      </div>

      {totalEarnings > 0 && (
        <div className={styles.summary}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Average per lesson</span>
            <span className={styles.statValue}>
              {formatCurrency(totalLessons > 0 ? totalEarnings / totalLessons : 0)}
            </span>
          </div>
        </div>
      )}

      {/* Weekly Breakdown */}
      {weeklyBreakdown.length > 0 && (
        <div className={styles.weeklyBreakdown}>
          <h4 className={styles.breakdownTitle}>Weekly Breakdown</h4>
          <div className={styles.weekList}>
            {weeklyBreakdown.map((week, index) => (
              <div key={week.weekStart.toISOString()} className={styles.weekItem}>
                <div className={styles.weekInfo}>
                  <span className={styles.weekLabel}>{week.weekLabel}</span>
                  <span className={styles.weekDetails}>
                    {week.lessons} lesson{week.lessons !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className={styles.weekEarnings}>
                  {formatCurrency(week.earnings)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
} 