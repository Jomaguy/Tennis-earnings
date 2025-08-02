export const LESSON_TYPES = {
  PRIVATE: 'private',
  GROUP: 'group',
  CLINIC: 'clinic'
} as const;

export const LESSON_STATUS = {
  SCHEDULED: 'scheduled',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
} as const;

export const RATE_TYPES = {
  HOURLY: 'hourly',
  FLAT: 'flat'
} as const;

export const INSTRUCTORS = {
  ME: 'me',
  RICHARD: 'richard'
} as const;

export const INSTRUCTOR_LABELS = {
  me: 'My Client',
  richard: 'Richard Sipala\'s Client'
} as const;

export const PERIOD_FILTERS = {
  JUNE: 'june',
  JULY: 'july',
  AUGUST: 'august',
  SEPTEMBER: 'september',
  TOTAL: 'total'
} as const;

export const DEFAULT_LESSON_DURATION = 60; // minutes

export const DEFAULT_HOURLY_RATE = 50; // dollars

export const LOCAL_STORAGE_KEYS = {
  LESSONS: 'tennis-tracker-lessons'
} as const;

export const CALENDAR_CONFIG = {
  WEEK_STARTS_ON: 1, // Monday
  DAYS_PER_WEEK: 7,
  MONTH_NAMES: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ],
  DAY_NAMES: [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ],
  DAY_NAMES_SHORT: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
} as const;

export const BREAKPOINTS = {
  MOBILE: 768,
  TABLET: 1024,
  DESKTOP: 1200
} as const; 