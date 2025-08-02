import type { Lesson, Client } from '../types';
import { calculateLessonEarnings, calculateEarningsBreakdown } from './earningsCalculator';

/**
 * Migration interface for tracking schema versions
 */
export interface DataMigration {
  version: string;
  description: string;
  migrate: (data: any) => any;
}

/**
 * Current data schema version
 */
export const CURRENT_SCHEMA_VERSION = '1.1.0';

/**
 * Check if lessons data needs migration
 */
export const needsMigration = (lessons: Lesson[]): boolean => {
  // Check for lessons without clientId or earningsBreakdown
  return lessons.some(lesson => 
    !lesson.clientId || 
    !lesson.earningsBreakdown ||
    !lesson.hasOwnProperty('instructor')
  );
};

/**
 * Migrate legacy lessons to new schema
 */
export const migrateLessons = (lessons: Lesson[], clients: Client[] = []): Lesson[] => {
  return lessons.map(lesson => {
    // Create a copy to avoid mutation
    const migratedLesson = { ...lesson };

    // Add missing instructor field (default to 'me' for backwards compatibility)
    if (!migratedLesson.instructor) {
      migratedLesson.instructor = 'me';
    }

    // If lesson has clientId, get the client and recalculate earnings
    if (migratedLesson.clientId) {
      const client = clients.find(c => c.id === migratedLesson.clientId);
      if (client) {
        // Update lesson details from client profile
        migratedLesson.rate = client.hourlyRate;
        migratedLesson.instructor = client.instructor;
        migratedLesson.studentName = client.name;
        migratedLesson.lessonType = client.defaultLessonType;
      }
    }

    // Recalculate earnings with new formula
    migratedLesson.earnings = calculateLessonEarnings(migratedLesson, 
      migratedLesson.clientId ? clients.find(c => c.id === migratedLesson.clientId) : undefined
    );

    // Add earnings breakdown
    migratedLesson.earningsBreakdown = calculateEarningsBreakdown(migratedLesson,
      migratedLesson.clientId ? clients.find(c => c.id === migratedLesson.clientId) : undefined
    );

    // Update timestamps if missing
    if (!migratedLesson.createdAt) {
      migratedLesson.createdAt = new Date(migratedLesson.date);
    }
    if (!migratedLesson.updatedAt) {
      migratedLesson.updatedAt = new Date();
    }

    // Add actualEarnings field if missing (backward compatibility)
    if (!migratedLesson.hasOwnProperty('actualEarnings')) {
      migratedLesson.actualEarnings = undefined;
    }

    return migratedLesson;
  });
};

/**
 * Create a default client from lesson data for migration purposes
 */
export const createClientFromLesson = (lesson: Lesson): Partial<Client> => {
  const studentName = lesson.studentName || `Client ${new Date(lesson.date).toLocaleDateString()}`;
  
  return {
    name: studentName,
    hourlyRate: lesson.rate,
    instructor: lesson.instructor || 'me',
    defaultLessonType: lesson.lessonType,
    defaultDuration: lesson.duration,
    isActive: true
  };
};

/**
 * Suggest client creation from existing lessons
 */
export const suggestClientsFromLessons = (lessons: Lesson[]): Array<{
  suggestedName: string;
  rate: number;
  instructor: 'me' | 'richard';
  lessonCount: number;
  lastLessonDate: Date;
}> => {
  const clientMap = new Map<string, {
    name: string;
    rate: number;
    instructor: 'me' | 'richard';
    lessons: Lesson[];
  }>();

  // Group lessons by student name or create generic names
  lessons.forEach(lesson => {
    const key = lesson.studentName || `${lesson.instructor}-client-${lesson.rate}`;
    const existing = clientMap.get(key);
    
    if (existing) {
      existing.lessons.push(lesson);
      // Use most recent rate
      if (lesson.date > existing.lessons[existing.lessons.length - 2]?.date) {
        existing.rate = lesson.rate;
      }
    } else {
      clientMap.set(key, {
        name: lesson.studentName || `Client (${lesson.instructor === 'me' ? 'My' : 'Richard\'s'})`,
        rate: lesson.rate,
        instructor: lesson.instructor || 'me',
        lessons: [lesson]
      });
    }
  });

  return Array.from(clientMap.entries()).map(([key, data]) => ({
    suggestedName: data.name,
    rate: data.rate,
    instructor: data.instructor,
    lessonCount: data.lessons.length,
    lastLessonDate: new Date(Math.max(...data.lessons.map(l => new Date(l.date).getTime())))
  })).sort((a, b) => b.lessonCount - a.lessonCount);
};

/**
 * Migration history for tracking applied migrations
 */
export const migrations: DataMigration[] = [
  {
    version: '1.0.0',
    description: 'Initial schema with basic lesson tracking',
    migrate: (data) => data
  },
  {
    version: '1.1.0',
    description: 'Add client profiles, instructor field, and advanced earnings breakdown',
    migrate: (data) => {
      if (data.lessons) {
        data.lessons = migrateLessons(data.lessons, data.clients || []);
      }
      data.schemaVersion = '1.1.0';
      return data;
    }
  }
];

/**
 * Apply all necessary migrations to data
 */
export const applyMigrations = (data: any): any => {
  let currentData = { ...data };
  const currentVersion = currentData.schemaVersion || '1.0.0';
  
  // Find migrations to apply
  const migrationsToApply = migrations.filter(m => 
    compareVersions(m.version, currentVersion) > 0
  );

  // Apply migrations in order
  migrationsToApply.forEach(migration => {
    console.log(`Applying migration: ${migration.description}`);
    currentData = migration.migrate(currentData);
  });

  return currentData;
};

/**
 * Compare semantic versions
 */
const compareVersions = (a: string, b: string): number => {
  const aParts = a.split('.').map(Number);
  const bParts = b.split('.').map(Number);
  
  for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
    const aPart = aParts[i] || 0;
    const bPart = bParts[i] || 0;
    
    if (aPart > bPart) return 1;
    if (aPart < bPart) return -1;
  }
  
  return 0;
};

/**
 * Get migration status and suggestions
 */
export const getMigrationStatus = (lessons: Lesson[], clients: Client[]) => {
  const needsUpdate = needsMigration(lessons);
  const suggestions = needsUpdate ? suggestClientsFromLessons(lessons) : [];
  
  return {
    needsMigration: needsUpdate,
    lessonsCount: lessons.length,
    lessonsWithoutClients: lessons.filter(l => !l.clientId).length,
    suggestedClients: suggestions,
    canAutoMigrate: lessons.length > 0 && clients.length > 0
  };
};

/**
 * Backup data before migration
 */
export const createBackup = (data: any): string => {
  const backup = {
    ...data,
    backupDate: new Date().toISOString(),
    backupVersion: CURRENT_SCHEMA_VERSION
  };
  
  return JSON.stringify(backup, null, 2);
};

/**
 * Restore data from backup
 */
export const restoreFromBackup = (backupData: string): any => {
  try {
    const data = JSON.parse(backupData);
    delete data.backupDate;
    delete data.backupVersion;
    return data;
  } catch (error) {
    throw new Error('Invalid backup data format');
  }
}; 