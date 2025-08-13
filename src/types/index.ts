export interface Client {
  id: string;
  name: string;
  hourlyRate: number; // what the client pays
  instructor: 'me' | 'richard'; // whose client it is
  defaultLessonType: 'private' | 'group' | 'clinic';
  defaultDuration: number; // in minutes
  email?: string;
  phone?: string;
  notes?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClientFormData {
  name: string;
  hourlyRate: number;
  instructor: 'me' | 'richard';
  defaultLessonType: 'private' | 'group' | 'clinic';
  defaultDuration: number;
  email: string;
  phone: string;
  notes: string;
  isActive: boolean;
}

export interface EarningsBreakdown {
  myEarnings: number; // what I actually earn
  richardEarnings: number; // what Richard earns
  clientPaid: number; // total paid by client
  hourlyRate: number; // client's rate
}

export interface LessonBreakdownItem {
  lesson: Lesson;
  client: Client | null;
  currentEarnings: number;
  alternativeEarnings: number;
  difference: number;
  runningTotal?: number; // NEW: Cumulative difference total
}

export interface SalaryComparisonAnalysis {
  currentDeal: {
    baseRate: number; // 80
    totalEarnings: number;
    richardShare: number;
    privateClientRichardShare: number; // NEW: Richard's share from YOUR private clients
  };
  alternativeDeal: {
    baseRate: number; // 60  
    totalEarnings: number;
    richardShare: number; // 0
    privateClientRichardShare: number; // 0
    userPrivateClientEarnings: number; // NEW: What user would earn from their private clients
  };
  difference: {
    myEarningsDifference: number; // positive if current is better
    richardLoss: number; // how much Richard loses in alternative
  };
  lessonBreakdowns: {
    splitPatternLessons: LessonBreakdownItem[]; // Your private clients ($80 + split)
    fullPatternLessons: LessonBreakdownItem[]; // Richard's clients ($80 vs $60)
  };
}

export interface EnhancedClientBreakdown {
  clientId: string;
  clientName: string;
  isMyClient: boolean; // true if instructor === 'me'
  totalEarnings: number; // your earnings
  totalForRichard: number; // Richard's earnings  
  totalLessons: number;
  totalHours: number;
  averageRate: number;
  totalClientPayments: number; // what client actually paid
  lessons: Array<{
    lesson: Lesson;
    earnings: number;
    richardEarnings: number;
    clientPaid: number;
  }>; // individual lesson details
}

export interface ManualEarningsBreakdown {
  lessonId: string;
  date: Date;
  studentName: string;
  hours: number;
  totalEarnings: number;
  totalForRichard: number;
  clientPaid: number;
  averageRate: number;
  lessonType: string;
}

export interface Lesson {
  id: string;
  clientId?: string; // reference to client profile
  date: Date;
  startTime: string; // HH:MM format
  duration: number; // in minutes
  rate: number; // hourly rate or flat fee (kept for backwards compatibility)
  rateType: 'hourly' | 'flat';
  actualEarnings?: number; // manual entry for actual earnings (when not using client profile)
  studentName?: string; // kept for backwards compatibility
  lessonType: 'private' | 'group' | 'clinic';
  status: 'scheduled' | 'completed' | 'cancelled';
  instructor: 'me' | 'richard'; // whose client it is
  notes?: string;
  earnings: number; // my actual earnings (calculated field)
  earningsBreakdown?: EarningsBreakdown; // detailed breakdown
  createdAt: Date;
  updatedAt: Date;
}

export interface Statistics {
  totalEarnings: number; // my actual earnings
  totalLessons: number;
  averageEarningsPerLesson: number;
  currentWeekEarnings: number;
  currentMonthEarnings: number;
  allTimeEarnings: number; // NEW: replace summerEarnings
  mostProductiveDay: string;
  upcomingLessons: number;
  // Advanced earnings breakdown
  myClientsEarnings: number; // my earnings from my clients
  richardClientsEarnings: number; // my earnings from Richard's clients
  totalEarningsForRichard: number; // total money I generated for Richard
  richardEarningsFromMyClients: number; // NEW: Richard's cut from YOUR private clients
  myClientsLessons: number;
  myClientsHours: number;
  richardClientsLessons: number;
  // Client statistics
  totalActiveClients: number;
  mostProfitableClient?: string;
  averageClientRate: number;
}

export interface LessonFormData {
  clientId?: string; // new primary way to create lessons
  date: string;
  startTime: string;
  duration: number;
  rate: number; // fallback for manual entry
  rateType: 'hourly' | 'flat';
  actualEarnings?: number; // manual entry for actual earnings (when not using client profile)
  studentName: string; // fallback for manual entry
  lessonType: 'private' | 'group' | 'clinic';
  status: 'scheduled' | 'completed' | 'cancelled';
  instructor: 'me' | 'richard';
  notes: string;
}

export type PeriodFilter = 'june' | 'july' | 'august' | 'september' | 'total';

export interface LessonContextType {
  lessons: Lesson[];
  addLesson: (lesson: LessonFormData) => void;
  updateLesson: (id: string, lesson: Partial<LessonFormData>) => void;
  deleteLesson: (id: string) => void;
  getLessonsForDate: (date: Date) => Lesson[];
  statistics: Statistics;
}

export interface ClientContextType {
  clients: Client[];
  addClient: (client: ClientFormData) => void;
  updateClient: (id: string, client: Partial<ClientFormData>) => void;
  deleteClient: (id: string) => void;
  getClientById: (id: string) => Client | undefined;
  activeClients: Client[];
  searchClients: (query: string) => Client[];
}

export interface RichardRateComparison {
  current80Rate: {
    totalEarnings: number;
    totalHours: number;
    lessonCount: number;
    lessons: Array<{
      lesson: Lesson;
      client: Client | null;
      currentEarnings: number;
      alternativeEarnings: number;
      difference: number;
      clientPaid: number;
    }>;
  };
  alternative60Rate: {
    totalEarnings: number;
    totalHours: number;
    lessonCount: number;
  };
  totalDifference: number;
  hasData: boolean;
} 