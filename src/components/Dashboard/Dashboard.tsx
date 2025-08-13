import { useState } from 'react';
import { Card } from '../UI/Card';
import { EarningsCard } from './EarningsCard';
import { SalaryBreakdownAnalysis } from './SalaryBreakdownAnalysis';
import { RichardRateComparison } from './RichardRateComparison';
import { formatCurrency, calculateSalaryComparison, getEnhancedClientBreakdown, filterLessonsByPeriod, calculateTotalEarnings, getClinicBreakdown, getManualEarningsBreakdown, calculateRichardRateComparison } from '../../utils/earningsCalculator';
import { formatDate } from '../../utils/dateUtils';
import { Users, PieChart, User, GraduationCap, Calendar, Clock, FileText } from 'lucide-react';
import type { Statistics, Lesson, Client, PeriodFilter } from '../../types';
import styles from './Dashboard.module.css';

interface DashboardProps {
  statistics: Statistics;
  lessons: Lesson[];
  clients: Client[];
}

export function Dashboard({ statistics, lessons, clients }: DashboardProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>('total');

  const handlePeriodChange = (period: PeriodFilter) => {
    setSelectedPeriod(period);
  };

  // Calculate period-specific earnings and lessons
  const filteredLessons = filterLessonsByPeriod(lessons, selectedPeriod);
  const completedFilteredLessons = filteredLessons.filter(lesson => lesson.status === 'completed');
  const periodEarnings = calculateTotalEarnings(completedFilteredLessons, clients);
  const periodLessonsCount = completedFilteredLessons.length;

  // Get enhanced breakdowns (use filtered lessons to match main total)
  const completeClientBreakdown = getEnhancedClientBreakdown(filteredLessons, clients);
  const salaryComparison = calculateSalaryComparison(lessons, clients);
  const richardRateComparison = calculateRichardRateComparison(lessons, clients);
  const myPrivateClients = completeClientBreakdown.filter(client => client.isMyClient);
  const richardsClients = completeClientBreakdown.filter(client => !client.isMyClient);
  const clinicBreakdown = getClinicBreakdown(filteredLessons, clients);
  const manualEarningsBreakdown = getManualEarningsBreakdown(filteredLessons, clients);

  // Calculate partnership metrics
  const partnershipMetrics = {
    totalGenerated: statistics.totalEarnings + statistics.totalEarningsForRichard,
    myShare: statistics.totalEarnings,
    richardShare: statistics.totalEarningsForRichard,
    myPercentage: statistics.totalEarnings > 0 
      ? (statistics.totalEarnings / (statistics.totalEarnings + statistics.totalEarningsForRichard)) * 100 
      : 0
  };

  return (
    <section className={styles.dashboard}>
      <div className={styles.header}>
        <h1>Tennis Earnings Tracker</h1>
        <p className={styles.subtitle}>Track your tennis instruction earnings & partnership with Richard</p>
      </div>

      {/* Main Earnings Card */}
      <div className={styles.mainCard}>
        <EarningsCard
          totalEarnings={periodEarnings}
          selectedPeriod={selectedPeriod}
          onPeriodChange={handlePeriodChange}
          totalLessons={periodLessonsCount}
          lessons={lessons}
          clients={clients}
        />
      </div>

      {/* Detailed Salary Breakdown Analysis */}
      <SalaryBreakdownAnalysis salaryComparison={salaryComparison} />

      {/* Richard Rate Comparison */}
      <RichardRateComparison comparison={richardRateComparison} />

      {/* Enhanced Client Breakdown */}
      <div className={styles.clientSections}>
        {/* My Private Clients */}
        {myPrivateClients.length > 0 && (
          <div className={styles.clientSection}>
            <Card className={styles.clientCard} padding="lg" shadow="md">
              <div className={styles.sectionTitle}>
                <User size={20} />
                <h3>My Private Clients ({myPrivateClients.length}) • {myPrivateClients.reduce((sum, c) => sum + c.totalHours, 0).toFixed(1)} hours</h3>
                <div className={styles.sectionSummary}>
                  Total Earned: {formatCurrency(myPrivateClients.reduce((sum, c) => sum + c.totalEarnings, 0))} | 
                  Richard's Cut: {formatCurrency(myPrivateClients.reduce((sum, c) => sum + c.totalForRichard, 0))}
                </div>
              </div>
              <div className={styles.clientList}>
                {myPrivateClients.map((client, index) => (
                  <div key={client.clientId} className={styles.clientItem}>
                    <div className={styles.clientHeader}>
                      <div className={styles.clientRank}>#{index + 1}</div>
                      <div className={styles.clientInfo}>
                        <div className={styles.clientName}>{client.clientName}</div>
                        <div className={styles.clientStats}>
                          {client.totalHours.toFixed(1)} hours • {formatCurrency(client.averageRate)}/hr • 
                          Client paid: {formatCurrency(client.totalClientPayments)}
                        </div>
                      </div>
                      <div className={styles.clientEarnings}>
                        <div className={styles.yourEarnings}>You: {formatCurrency(client.totalEarnings)}</div>
                        <div className={styles.richardEarnings}>Richard: {formatCurrency(client.totalForRichard)}</div>
                      </div>
                    </div>
                    
                    {/* Lesson Breakdown */}
                    <div className={styles.lessonBreakdown}>
                      <h4 className={styles.breakdownTitle}>Lesson Details</h4>
                      <div className={styles.lessonList}>
                        {client.lessons.map((lessonDetail, lessonIndex) => (
                          <div key={lessonDetail.lesson.id} className={styles.lessonItem}>
                            <div className={styles.lessonInfo}>
                              <div className={styles.lessonDate}>
                                <Calendar size={14} />
                                {formatDate(lessonDetail.lesson.date)}
                              </div>
                              <div className={styles.lessonTime}>
                                <Clock size={14} />
                                {lessonDetail.lesson.startTime} • {lessonDetail.lesson.duration}min
                              </div>
                            </div>
                            <div className={styles.lessonEarnings}>
                              <div className={styles.lessonPaid}>Client paid: {formatCurrency(lessonDetail.clientPaid)}</div>
                              <div className={styles.lessonYou}>You: {formatCurrency(lessonDetail.earnings)}</div>
                              <div className={styles.lessonRichard}>Richard: {formatCurrency(lessonDetail.richardEarnings)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* Richard's Clients */}
        {richardsClients.length > 0 && (
          <div className={styles.clientSection}>
            <Card className={styles.clientCard} padding="lg" shadow="md">
              <div className={styles.sectionTitle}>
                <Users size={20} />
                <h3>Richard's Clients ({richardsClients.length}) • {richardsClients.reduce((sum, c) => sum + c.totalHours, 0).toFixed(1)} hours</h3>
                <div className={styles.sectionSummary}>
                  Total Earned: {formatCurrency(richardsClients.reduce((sum, c) => sum + c.totalEarnings, 0))}
                </div>
              </div>
              <div className={styles.clientList}>
                {richardsClients.map((client, index) => (
                  <div key={client.clientId} className={styles.clientItem}>
                    <div className={styles.clientRank}>#{index + 1}</div>
                    <div className={styles.clientInfo}>
                      <div className={styles.clientName}>{client.clientName}</div>
                      <div className={styles.clientStats}>
                        {client.totalHours.toFixed(1)} hours • {formatCurrency(client.averageRate)}/hr
                      </div>
                    </div>
                    <div className={styles.clientEarnings}>
                      <div className={styles.yourEarnings}>You: {formatCurrency(client.totalEarnings)}</div>
                      <div className={styles.richardEarnings}>Richard: {formatCurrency(client.totalForRichard)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* Clinic Sessions */}
        {clinicBreakdown.length > 0 && (
          <div className={styles.clientSection}>
            <Card className={styles.clientCard} padding="lg" shadow="md">
              <div className={styles.sectionTitle}>
                <GraduationCap size={20} />
                <h3>Clinic Sessions ({clinicBreakdown.length}) • {clinicBreakdown.reduce((sum, c) => sum + c.hours, 0).toFixed(1)} hours</h3>
                <div className={styles.sectionSummary}>
                  Total Earned: {formatCurrency(clinicBreakdown.reduce((sum, c) => sum + c.totalEarnings, 0))} | 
                  Richard's Share: {formatCurrency(clinicBreakdown.reduce((sum, c) => sum + c.totalForRichard, 0))}
                </div>
              </div>
              <div className={styles.clientList}>
                {clinicBreakdown.map((clinic, index) => (
                  <div key={clinic.lessonId} className={styles.clientItem}>
                    <div className={styles.clientRank}>#{index + 1}</div>
                    <div className={styles.clientInfo}>
                      <div className={styles.clientName}>{clinic.studentName}</div>
                      <div className={styles.clientStats}>
                        {clinic.hours.toFixed(1)} hours • {formatCurrency(clinic.averageRate)}/hr • 
                        {clinic.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                    <div className={styles.clientEarnings}>
                      <div className={styles.yourEarnings}>You: {formatCurrency(clinic.totalEarnings)}</div>
                      <div className={styles.richardEarnings}>Richard: {formatCurrency(clinic.totalForRichard)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* Manual Earnings */}
        {manualEarningsBreakdown.length > 0 && (
          <div className={styles.clientSection}>
            <Card className={styles.clientCard} padding="lg" shadow="md">
              <div className={styles.sectionTitle}>
                <FileText size={20} />
                <h3>Manual Earnings ({manualEarningsBreakdown.length}) • {manualEarningsBreakdown.reduce((sum, entry) => sum + entry.hours, 0).toFixed(1)} hours</h3>
                <div className={styles.sectionSummary}>
                  Total Earned: {formatCurrency(manualEarningsBreakdown.reduce((sum, entry) => sum + entry.totalEarnings, 0))} | 
                  Richard's Share: {formatCurrency(manualEarningsBreakdown.reduce((sum, entry) => sum + entry.totalForRichard, 0))}
                </div>
              </div>
              <div className={styles.clientList}>
                {manualEarningsBreakdown.map((entry, index) => (
                  <div key={entry.lessonId} className={styles.clientItem}>
                    <div className={styles.clientHeader}>
                      <div className={styles.clientRank}>#{index + 1}</div>
                      <div className={styles.clientInfo}>
                        <div className={styles.clientName}>{entry.studentName}</div>
                        <div className={styles.clientStats}>
                          {entry.hours.toFixed(1)} hours • {formatCurrency(entry.averageRate)}/hr • 
                          {formatDate(entry.date)}
                        </div>
                      </div>
                      <div className={styles.clientEarnings}>
                        <div className={styles.yourEarnings}>You: {formatCurrency(entry.totalEarnings)}</div>
                        <div className={styles.richardEarnings}>Richard: {formatCurrency(entry.totalForRichard)}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Partnership Overview */}
      <div className={styles.partnershipSection}>
        <Card className={styles.partnershipCard} padding="lg" shadow="md">
          <div className={styles.partnershipHeader}>
            <div className={styles.sectionTitle}>
              <PieChart size={20} />
              <h3>Partnership Breakdown</h3>
            </div>
            <div className={styles.totalGenerated}>
              <span className={styles.label}>Total Revenue Generated</span>
              <span className={styles.amount}>{formatCurrency(partnershipMetrics.totalGenerated)}</span>
            </div>
          </div>
          
          <div className={styles.partnershipGrid}>
            <div className={styles.partnershipItem}>
              <div className={styles.partnershipBar}>
                <div 
                  className={styles.myShare} 
                  style={{ width: `${partnershipMetrics.myPercentage}%` }}
                />
                <div 
                  className={styles.richardShare} 
                  style={{ width: `${100 - partnershipMetrics.myPercentage}%` }}
                />
              </div>
              <div className={styles.partnershipLabels}>
                <div className={styles.shareLabel}>
                  <div className={styles.myIndicator} />
                  <span>Your Earnings: {formatCurrency(partnershipMetrics.myShare)} ({partnershipMetrics.myPercentage.toFixed(1)}%)</span>
                </div>
                <div className={styles.shareLabel}>
                  <div className={styles.richardIndicator} />
                  <span>Richard's Earnings: {formatCurrency(partnershipMetrics.richardShare)} ({(100 - partnershipMetrics.myPercentage).toFixed(1)}%)</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
} 