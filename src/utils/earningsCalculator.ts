import type { Lesson, Statistics, PeriodFilter, EarningsBreakdown, Client, SalaryComparisonAnalysis, EnhancedClientBreakdown, LessonBreakdownItem, ManualEarningsBreakdown } from '../types';
import { 
  isInCurrentWeek, 
  isInCurrentMonth, 
  isInSummer, 
  getDayName 
} from './dateUtils';
import { LESSON_TYPES } from './constants';

// Constants for earnings calculations
const MY_BASE_RATE = 80; // I always earn $80/hour minimum

/**
 * Calculate detailed earnings breakdown for a lesson
 */
export const calculateEarningsBreakdown = (
  lesson: Lesson, 
  client?: Client
): EarningsBreakdown => {
  if (lesson.status === 'cancelled') {
    return {
      myEarnings: 0,
      richardEarnings: 0,
      clientPaid: 0,
      hourlyRate: lesson.rate
    };
  }

  // If manual earnings are specified (no client profile), use them directly
  if (lesson.actualEarnings !== undefined && !lesson.clientId) {
    return {
      myEarnings: lesson.actualEarnings,
      richardEarnings: 0, // Manual entries don't split with Richard
      clientPaid: lesson.actualEarnings, // Assume client paid at least what you earned
      hourlyRate: lesson.rate
    };
  }

  // Get the actual rate (from client profile or lesson fallback)
  const hourlyRate = client?.hourlyRate || lesson.rate;
  const hours = lesson.duration / 60;
  const totalPaid = lesson.rateType === 'flat' ? lesson.rate : hourlyRate * hours;

  let myEarnings: number;
  let richardEarnings: number;

  if (lesson.instructor === 'richard') {
    // Richard's clients: I earn $80/hour, Richard gets the rest
    myEarnings = MY_BASE_RATE * hours;
    richardEarnings = Math.max(0, totalPaid - myEarnings);
  } else {
    // My clients: I earn $80/hour + 50% of remaining, Richard gets 50% of remaining
    const baseEarnings = MY_BASE_RATE * hours;
    const remaining = Math.max(0, totalPaid - baseEarnings);
    const splitAmount = remaining * 0.5;
    
    myEarnings = baseEarnings + splitAmount;
    richardEarnings = splitAmount;
  }

  return {
    myEarnings,
    richardEarnings,
    clientPaid: totalPaid,
    hourlyRate
  };
};

/**
 * Calculate earnings for a single lesson (my actual earnings)
 */
export const calculateLessonEarnings = (lesson: Lesson, client?: Client): number => {
  const breakdown = calculateEarningsBreakdown(lesson, client);
  return breakdown.myEarnings;
};

/**
 * Calculate total earnings from an array of lessons
 */
export const calculateTotalEarnings = (lessons: Lesson[], clients?: Client[]): number => {
  return lessons.reduce((total, lesson) => {
    const client = clients?.find(c => c.id === lesson.clientId);
    return total + calculateLessonEarnings(lesson, client);
  }, 0);
};

/**
 * Calculate total earnings generated for Richard
 */
export const calculateTotalEarningsForRichard = (lessons: Lesson[], clients?: Client[]): number => {
  return lessons.reduce((total, lesson) => {
    if (lesson.status === 'cancelled') return total;
    const client = clients?.find(c => c.id === lesson.clientId);
    const breakdown = calculateEarningsBreakdown(lesson, client);
    return total + breakdown.richardEarnings;
  }, 0);
};

/**
 * Calculate how much Richard earned specifically from YOUR private clients
 */
export const calculateRichardEarningsFromMyClients = (lessons: Lesson[], clients: Client[] = []): number => {
  return lessons
    .filter(lesson => lesson.status === 'completed' && lesson.instructor === 'me')
    .reduce((total, lesson) => {
      const client = clients.find(c => c.id === lesson.clientId);
      const breakdown = calculateEarningsBreakdown(lesson, client);
      return total + breakdown.richardEarnings;
    }, 0);
};

/**
 * Calculate salary comparison analysis with detailed lesson breakdowns
 */
export const calculateSalaryComparison = (lessons: Lesson[], clients: Client[] = []): SalaryComparisonAnalysis => {
  const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
  
  // Current deal calculations (already implemented)
  const currentTotalEarnings = calculateTotalEarnings(completedLessons, clients);
  const currentRichardTotal = calculateTotalEarningsForRichard(completedLessons, clients);
  const currentRichardFromMyClients = calculateRichardEarningsFromMyClients(completedLessons, clients);
  
  // Initialize breakdown arrays
  const splitPatternLessons: LessonBreakdownItem[] = [];
  const fullPatternLessons: LessonBreakdownItem[] = [];
  
  // Alternative deal calculations with detailed breakdowns
  let alternativeTotalEarnings = 0;
  let alternativePrivateClientEarnings = 0;
  
  completedLessons.forEach(lesson => {
    const client = clients.find(c => c.id === lesson.clientId);
    const hours = lesson.duration / 60;
    
    // Calculate current earnings using existing breakdown
    const currentBreakdown = calculateEarningsBreakdown(lesson, client);
    const currentEarnings = currentBreakdown.myEarnings;
    
    let alternativeEarnings = 0;
    let difference = 0;
    
    // Special handling for clinics: no difference calculation
    const isClinic = lesson.lessonType === LESSON_TYPES.CLINIC;
    
    // Special handling for manual earnings without client profiles
    const hasManualEarnings = lesson.actualEarnings !== undefined && !lesson.clientId;
    
    if (hasManualEarnings) {
      // For manual earnings, show current earnings but no meaningful alternative
      const currentEarnings = lesson.actualEarnings || 0;
      
      if (lesson.instructor === 'richard') {
        fullPatternLessons.push({
          lesson,
          client: null,
          currentEarnings,
          alternativeEarnings: currentEarnings, // Same as current
          difference: 0 // No difference for manual entries
        });
      } else {
        splitPatternLessons.push({
          lesson,
          client: null,
          currentEarnings,
          alternativeEarnings: currentEarnings, // Same as current  
          difference: 0 // No difference for manual entries
        });
      }
      return; // Skip the rest of the calculation for this lesson
    }
    
    if (lesson.instructor === 'richard') {
      // Richard's clients: I would earn $60/hour (instead of $80)
      alternativeEarnings = 60 * hours;
      
      // Only add to total earnings if not a clinic
      if (!isClinic) {
        alternativeTotalEarnings += alternativeEarnings;
        difference = alternativeEarnings - currentEarnings;
      } else {
        // For clinics, alternative earnings = current earnings (no change in deal)
        alternativeEarnings = currentEarnings;
        difference = 0;
      }
      
      fullPatternLessons.push({
        lesson,
        client: client || null,
        currentEarnings,
        alternativeEarnings,
        difference: difference
      });
    } else {
      // My clients: I would earn the full rate (instead of $80 + 50% split)
      const hourlyRate = client?.hourlyRate || lesson.rate;
      const totalPaid = lesson.rateType === 'flat' ? lesson.rate : hourlyRate * hours;
      
      if (!isClinic) {
        alternativeEarnings = totalPaid;
        alternativeTotalEarnings += alternativeEarnings;
        alternativePrivateClientEarnings += totalPaid;
        difference = alternativeEarnings - currentEarnings;
      } else {
        // For clinics, alternative earnings = current earnings (no change in deal)
        alternativeEarnings = currentEarnings;
        difference = 0;
      }
      
      splitPatternLessons.push({
        lesson,
        client: client || null,
        currentEarnings,
        alternativeEarnings,
        difference: difference
      });
    }
  });
  
  // Sort lessons by difference (highest potential gain first)
  splitPatternLessons.sort((a, b) => b.difference - a.difference);
  fullPatternLessons.sort((a, b) => b.difference - a.difference);
  
  return {
    currentDeal: {
      baseRate: 80,
      totalEarnings: currentTotalEarnings,
      richardShare: currentRichardTotal,
      privateClientRichardShare: currentRichardFromMyClients
    },
    alternativeDeal: {
      baseRate: 60,
      totalEarnings: alternativeTotalEarnings,
      richardShare: 0, // Richard gets nothing from my clients
      privateClientRichardShare: 0,
      userPrivateClientEarnings: alternativePrivateClientEarnings // NEW
    },
    difference: {
      myEarningsDifference: currentTotalEarnings - alternativeTotalEarnings,
      richardLoss: currentRichardTotal
    },
    lessonBreakdowns: {
      splitPatternLessons,
      fullPatternLessons
    }
  };
};

/**
 * Get complete client breakdown (all clients, not just top 3)
 */
export const getEnhancedClientBreakdown = (lessons: Lesson[], clients: Client[]): EnhancedClientBreakdown[] => {
  const clientMap = new Map<string, {
    name: string;
    isMyClient: boolean;
    earnings: number;
    forRichard: number;
    lessons: number;
    hours: number;
    totalPaid: number;
    lessonDetails: Array<{
      lesson: Lesson;
      earnings: number;
      richardEarnings: number;
      clientPaid: number;
    }>;
  }>();

  // Initialize with all active clients
  clients.filter(c => c.isActive).forEach(client => {
    clientMap.set(client.id, {
      name: client.name,
      isMyClient: client.instructor === 'me',
      earnings: 0,
      forRichard: 0,
      lessons: 0,
      hours: 0,
      totalPaid: 0,
      lessonDetails: []
    });
  });

  // Calculate earnings per client
  lessons.filter(lesson => lesson.status === 'completed').forEach(lesson => {
    if (!lesson.clientId) return;
    
    const client = clients.find(c => c.id === lesson.clientId);
    if (!client) return;

    const breakdown = calculateEarningsBreakdown(lesson, client);
    const existing = clientMap.get(lesson.clientId);
    
    if (existing) {
      existing.earnings += breakdown.myEarnings;
      existing.forRichard += breakdown.richardEarnings;
      existing.lessons += 1;
      existing.hours += lesson.duration / 60;
      existing.totalPaid += breakdown.clientPaid;
      existing.lessonDetails.push({
        lesson,
        earnings: breakdown.myEarnings,
        richardEarnings: breakdown.richardEarnings,
        clientPaid: breakdown.clientPaid
      });
    }
  });

  return Array.from(clientMap.entries())
    .map(([clientId, data]) => ({
      clientId,
      clientName: data.name,
      isMyClient: data.isMyClient,
      totalEarnings: data.earnings,
      totalForRichard: data.forRichard,
      totalLessons: data.lessons,
      totalHours: data.hours,
      averageRate: data.hours > 0 ? data.totalPaid / data.hours : 0,
      totalClientPayments: data.totalPaid,
      lessons: data.lessonDetails.sort((a, b) => b.lesson.date.getTime() - a.lesson.date.getTime()) // Sort lessons by date (newest first)
    }))
    .sort((a, b) => b.totalEarnings - a.totalEarnings); // Sort by earnings
};

/**
 * Get clinic lessons breakdown
 */
export const getClinicBreakdown = (lessons: Lesson[], clients: Client[]) => {
  const clinicLessons = lessons.filter(lesson => 
    lesson.status === 'completed' && lesson.lessonType === LESSON_TYPES.CLINIC
  );

  return clinicLessons.map(lesson => {
    const client = lesson.clientId ? clients.find(c => c.id === lesson.clientId) : undefined;
    const breakdown = calculateEarningsBreakdown(lesson, client);
    
    return {
      lessonId: lesson.id,
      date: lesson.date,
      hours: lesson.duration / 60,
      totalEarnings: breakdown.myEarnings,
      totalForRichard: breakdown.richardEarnings,
      clientPaid: breakdown.clientPaid,
      averageRate: breakdown.clientPaid / (lesson.duration / 60),
      studentName: lesson.studentName || 'Clinic Session'
    };
  }).sort((a, b) => b.date.getTime() - a.date.getTime()); // Sort by date (newest first)
};

/**
 * Filter lessons by period
 */
export const filterLessonsByPeriod = (lessons: Lesson[], period: PeriodFilter): Lesson[] => {
  const currentYear = new Date().getFullYear();
  
  switch (period) {
    case 'june':
      return lessons.filter(lesson => {
        const lessonDate = new Date(lesson.date);
        return lessonDate.getFullYear() === currentYear && lessonDate.getMonth() === 5; // June is month 5 (0-indexed)
      });
    case 'july':
      return lessons.filter(lesson => {
        const lessonDate = new Date(lesson.date);
        return lessonDate.getFullYear() === currentYear && lessonDate.getMonth() === 6; // July is month 6
      });
    case 'august':
      return lessons.filter(lesson => {
        const lessonDate = new Date(lesson.date);
        return lessonDate.getFullYear() === currentYear && lessonDate.getMonth() === 7; // August is month 7
      });
    case 'september':
      return lessons.filter(lesson => {
        const lessonDate = new Date(lesson.date);
        return lessonDate.getFullYear() === currentYear && lessonDate.getMonth() === 8; // September is month 8
      });
    case 'total':
    default:
      return lessons;
  }
};

/**
 * Get weekly breakdown for a specific month
 */
export const getWeeklyBreakdownForPeriod = (lessons: Lesson[], clients: Client[], period: PeriodFilter) => {
  if (period === 'total') {
    return []; // No weekly breakdown for total view
  }
  
  const monthLessons = filterLessonsByPeriod(lessons, period);
  const completedLessons = monthLessons.filter(lesson => lesson.status === 'completed');
  
  // Group lessons by week
  const weeklyMap = new Map<string, Lesson[]>();
  
  completedLessons.forEach(lesson => {
    const lessonDate = new Date(lesson.date);
    
    // Get the start of the week (Monday)
    const startOfWeek = new Date(lessonDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);
    
    // Create week key (start date)
    const weekKey = startOfWeek.toISOString().split('T')[0];
    
    if (!weeklyMap.has(weekKey)) {
      weeklyMap.set(weekKey, []);
    }
    weeklyMap.get(weekKey)!.push(lesson);
  });
  
  // Calculate earnings for each week
  return Array.from(weeklyMap.entries())
    .map(([weekStart, weekLessons]) => {
      const weekEarnings = calculateTotalEarnings(weekLessons, clients);
      const weekStartDate = new Date(weekStart);
      const weekEndDate = new Date(weekStartDate);
      weekEndDate.setDate(weekEndDate.getDate() + 6);
      
      return {
        weekStart: weekStartDate,
        weekEnd: weekEndDate,
        lessons: weekLessons.length,
        earnings: weekEarnings,
        weekLabel: `${weekStartDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEndDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      };
    })
    .sort((a, b) => a.weekStart.getTime() - b.weekStart.getTime());
};

/**
 * Get earnings breakdown by client
 */
export const getClientEarningsBreakdown = (
  lessons: Lesson[], 
  clients: Client[]
): Array<{
  clientId: string;
  clientName: string;
  totalEarnings: number;
  totalForRichard: number;
  totalLessons: number;
  averageRate: number;
}> => {
  const clientMap = new Map<string, {
    name: string;
    earnings: number;
    forRichard: number;
    lessons: number;
    hours: number;
    totalPaid: number;
  }>();

  // Initialize map with all active clients
  clients.filter(c => c.isActive).forEach(client => {
    clientMap.set(client.id, {
      name: client.name,
      earnings: 0,
      forRichard: 0,
      lessons: 0,
      hours: 0,
      totalPaid: 0
    });
  });

  // Calculate earnings per client
  lessons.filter(lesson => lesson.status === 'completed').forEach(lesson => {
    if (!lesson.clientId) return;
    
    const client = clients.find(c => c.id === lesson.clientId);
    if (!client) return;

    const breakdown = calculateEarningsBreakdown(lesson, client);
    const existing = clientMap.get(lesson.clientId);
    
    if (existing) {
      existing.earnings += breakdown.myEarnings;
      existing.forRichard += breakdown.richardEarnings;
      existing.lessons += 1;
      existing.hours += lesson.duration / 60;
      existing.totalPaid += breakdown.clientPaid;
      clientMap.set(lesson.clientId, existing);
    }
  });

  return Array.from(clientMap.entries()).map(([clientId, data]) => ({
    clientId,
    clientName: data.name,
    totalEarnings: data.earnings,
    totalForRichard: data.forRichard,
    totalLessons: data.lessons,
    averageRate: data.hours > 0 ? data.totalPaid / data.hours : 0
  }));
};

/**
 * Calculate comprehensive statistics from lessons
 */
export const calculateStatistics = (lessons: Lesson[], clients: Client[] = []): Statistics => {
  const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
  const scheduledLessons = lessons.filter(lesson => lesson.status === 'scheduled');
  
  // Total earnings (my actual earnings)
  const totalEarnings = calculateTotalEarnings(completedLessons, clients);
  
  // Total earnings generated for Richard
  const totalEarningsForRichard = calculateTotalEarningsForRichard(completedLessons, clients);
  
  // Richard's earnings specifically from my private clients
  const richardEarningsFromMyClients = calculateRichardEarningsFromMyClients(completedLessons, clients);
  
  // Current week earnings
  const currentWeekLessons = completedLessons.filter(lesson => isInCurrentWeek(lesson.date));
  const currentWeekEarnings = calculateTotalEarnings(currentWeekLessons, clients);
  
  // Current month earnings
  const currentMonthLessons = completedLessons.filter(lesson => isInCurrentMonth(lesson.date));
  const currentMonthEarnings = calculateTotalEarnings(currentMonthLessons, clients);
  
  // All time earnings (same as total earnings for completed lessons)
  const allTimeEarnings = totalEarnings;
  
  // Average earnings per lesson
  const averageEarningsPerLesson = completedLessons.length > 0 
    ? totalEarnings / completedLessons.length 
    : 0;
  
  // Most productive day
  const dayEarnings: Record<string, number> = {};
  completedLessons.forEach(lesson => {
    const dayName = getDayName(lesson.date);
    const client = clients.find(c => c.id === lesson.clientId);
    const earnings = calculateLessonEarnings(lesson, client);
    dayEarnings[dayName] = (dayEarnings[dayName] || 0) + earnings;
  });
  
  const mostProductiveDay = Object.entries(dayEarnings).reduce(
    (max, [day, earnings]) => earnings > max.earnings ? { day, earnings } : max,
    { day: 'N/A', earnings: 0 }
  ).day;
  
  // Upcoming lessons (scheduled lessons in the future)
  const today = new Date();
  const upcomingLessons = scheduledLessons.filter(lesson => lesson.date >= today).length;
  
  // Instructor breakdown
  const myClientsLessons = completedLessons.filter(lesson => lesson.instructor === 'me');
  const richardClientsLessons = completedLessons.filter(lesson => lesson.instructor === 'richard');
  
  const myClientsEarnings = calculateTotalEarnings(myClientsLessons, clients);
  const richardClientsEarnings = calculateTotalEarnings(richardClientsLessons, clients);
  
  // Calculate total hours for my clients
  const myClientsHours = myClientsLessons.reduce((total, lesson) => total + (lesson.duration / 60), 0);
  
  // Client statistics
  const activeClients = clients.filter(c => c.isActive);
  const clientEarningsBreakdown = getClientEarningsBreakdown(lessons, clients);
  const mostProfitableClient = clientEarningsBreakdown.length > 0 
    ? clientEarningsBreakdown.reduce((max, client) => 
        client.totalEarnings > max.totalEarnings ? client : max
      ).clientName
    : undefined;
  
  const averageClientRate = activeClients.length > 0
    ? activeClients.reduce((sum, client) => sum + client.hourlyRate, 0) / activeClients.length
    : 0;
  
  return {
    totalEarnings,
    totalLessons: completedLessons.length,
    averageEarningsPerLesson,
    currentWeekEarnings,
    currentMonthEarnings,
    allTimeEarnings,
    mostProductiveDay,
    upcomingLessons,
    myClientsEarnings,
    richardClientsEarnings,
    totalEarningsForRichard,
    richardEarningsFromMyClients,
    myClientsLessons: myClientsLessons.length,
    myClientsHours: myClientsHours,
    richardClientsLessons: richardClientsLessons.length,
    totalActiveClients: activeClients.length,
    mostProfitableClient,
    averageClientRate
  };
};

/**
 * Format currency for display
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Calculate earnings growth compared to previous period
 */
export const calculateEarningsGrowth = (
  currentPeriodEarnings: number, 
  previousPeriodEarnings: number
): { amount: number; percentage: number } => {
  const amount = currentPeriodEarnings - previousPeriodEarnings;
  const percentage = previousPeriodEarnings > 0 
    ? ((currentPeriodEarnings - previousPeriodEarnings) / previousPeriodEarnings) * 100 
    : 0;
  
  return { amount, percentage };
};

/**
 * Get earnings by day of week
 */
export const getEarningsByDayOfWeek = (lessons: Lesson[], clients: Client[] = []): Record<string, number> => {
  const completedLessons = lessons.filter(lesson => lesson.status === 'completed');
  const dayEarnings: Record<string, number> = {
    'Monday': 0,
    'Tuesday': 0,
    'Wednesday': 0,
    'Thursday': 0,
    'Friday': 0,
    'Saturday': 0,
    'Sunday': 0
  };
  
  completedLessons.forEach(lesson => {
    const dayName = getDayName(lesson.date);
    const client = clients.find(c => c.id === lesson.clientId);
    const earnings = calculateLessonEarnings(lesson, client);
    dayEarnings[dayName] += earnings;
  });
  
  return dayEarnings;
};

/**
 * Calculate potential earnings from scheduled lessons
 */
export const calculatePotentialEarnings = (lessons: Lesson[], clients: Client[] = []): number => {
  const scheduledLessons = lessons.filter(lesson => lesson.status === 'scheduled');
  return calculateTotalEarnings(scheduledLessons, clients);
};

/**
 * Get manual earnings breakdown (lessons without client profiles)
 */
export const getManualEarningsBreakdown = (lessons: Lesson[], _clients: Client[]): ManualEarningsBreakdown[] => {
  const manualLessons = lessons.filter(lesson => 
    lesson.status === 'completed' && 
    !lesson.clientId && 
    lesson.actualEarnings !== undefined &&
    lesson.lessonType !== LESSON_TYPES.CLINIC
  );

  return manualLessons.map(lesson => {
    const breakdown = calculateEarningsBreakdown(lesson);
    
    return {
      lessonId: lesson.id,
      date: lesson.date,
      studentName: lesson.studentName || 'Manual Entry',
      hours: lesson.duration / 60,
      totalEarnings: breakdown.myEarnings,
      totalForRichard: breakdown.richardEarnings,
      clientPaid: breakdown.clientPaid,
      averageRate: breakdown.clientPaid / (lesson.duration / 60),
      lessonType: lesson.lessonType || 'Private'
    };
  }).sort((a, b) => b.date.getTime() - a.date.getTime()); // Sort by date (newest first)
};

/**
 * Calculate Richard's rate comparison analysis (60 vs 80)
 */
export const calculateRichardRateComparison = (lessons: Lesson[], clients: Client[] = []) => {
  const richardLessons = lessons.filter(lesson => 
    lesson.status === 'completed' && lesson.instructor === 'richard'
  );

  let current80Rate = {
    totalEarnings: 0,
    totalHours: 0,
    lessonCount: 0,
    lessons: [] as Array<{
      lesson: Lesson;
      client: Client | null;
      currentEarnings: number;
      alternativeEarnings: number;
      difference: number;
      clientPaid: number;
    }>
  };

  let alternative60Rate = {
    totalEarnings: 0,
    totalHours: 0,
    lessonCount: 0
  };

  richardLessons.forEach(lesson => {
    const client = clients.find(c => c.id === lesson.clientId);
    const hours = lesson.duration / 60;
    const hourlyRate = client?.hourlyRate || lesson.rate;
    const totalPaid = lesson.rateType === 'flat' ? lesson.rate : hourlyRate * hours;

    // Current deal (80/hour)
    const currentEarnings = 80 * hours;
    
    // Alternative deal (60/hour)
    const alternativeEarnings = 60 * hours;
    
    const difference = alternativeEarnings - currentEarnings; // negative value

    current80Rate.totalEarnings += currentEarnings;
    current80Rate.totalHours += hours;
    current80Rate.lessonCount += 1;
    current80Rate.lessons.push({
      lesson,
      client: client || null,
      currentEarnings,
      alternativeEarnings,
      difference,
      clientPaid: totalPaid
    });

    alternative60Rate.totalEarnings += alternativeEarnings;
    alternative60Rate.totalHours += hours;
    alternative60Rate.lessonCount += 1;
  });

  const totalDifference = alternative60Rate.totalEarnings - current80Rate.totalEarnings;

  return {
    current80Rate,
    alternative60Rate,
    totalDifference, // Will be negative
    hasData: richardLessons.length > 0
  };
}; 