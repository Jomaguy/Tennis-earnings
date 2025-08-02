import { Card } from '../UI/Card';
import { formatCurrency } from '../../utils/earningsCalculator';
import { useStatistics } from '../../hooks/useStatistics';
import type { Statistics, Lesson, PeriodFilter } from '../../types';
import styles from './StatisticsGrid.module.css';

interface StatisticsGridProps {
  statistics: Statistics;
  lessons: Lesson[];
  selectedPeriod: PeriodFilter;
}

export function StatisticsGrid({ statistics, lessons, selectedPeriod }: StatisticsGridProps) {
  const statsHook = useStatistics(lessons);

  const statCards = [
    {
      title: 'Total Lessons',
      value: statistics.totalLessons.toString(),
      subtitle: 'Completed'
    },
    {
      title: 'Avg Per Lesson',
      value: formatCurrency(statistics.averageEarningsPerLesson),
      subtitle: 'All time average'
    },
    {
      title: 'Best Day',
      value: statistics.mostProductiveDay,
      subtitle: 'Highest earnings'
    },
    {
      title: 'Upcoming',
      value: statistics.upcomingLessons.toString(),
      subtitle: 'Scheduled lessons'
    },
    {
      title: 'My Clients',
      value: formatCurrency(statistics.myClientsEarnings),
      subtitle: `Hours: ${statistics.myClientsHours.toFixed(1)}`
    },
    {
      title: 'Richard\'s Clients',
      value: formatCurrency(statistics.richardClientsEarnings),
      subtitle: `${statistics.richardClientsLessons} lessons`
    },
    {
      title: 'This Week',
      value: formatCurrency(statistics.currentWeekEarnings),
      subtitle: 'Week to date'
    },
    {
      title: 'This Month',
      value: formatCurrency(statistics.currentMonthEarnings),
      subtitle: 'Month to date'
    }
  ];

  return (
    <div className={styles.grid}>
      {statCards.map((stat, index) => (
        <Card key={index} className={styles.statCard} padding="md" shadow="sm" hover>
          <div className={styles.statContent}>
            <h3 className={styles.statTitle}>{stat.title}</h3>
            <div className={styles.statValue}>{stat.value}</div>
            <div className={styles.statSubtitle}>{stat.subtitle}</div>
          </div>
        </Card>
      ))}
    </div>
  );
} 