import { useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { Client, ClientFormData } from '../types';

const LOCAL_STORAGE_KEY = 'tennis-tracker-clients';

/**
 * Custom hook for managing client profiles and operations
 */
export function useClients() {
  const [clients, setClients] = useLocalStorage<Client[]>(LOCAL_STORAGE_KEY, []);

  /**
   * Add a new client
   */
  const addClient = (clientData: ClientFormData) => {
    const now = new Date();
    const newClient: Client = {
      id: crypto.randomUUID(),
      name: clientData.name,
      hourlyRate: clientData.hourlyRate,
      instructor: clientData.instructor,
      defaultLessonType: clientData.defaultLessonType,
      defaultDuration: clientData.defaultDuration,
      email: clientData.email || undefined,
      phone: clientData.phone || undefined,
      notes: clientData.notes || undefined,
      isActive: clientData.isActive,
      createdAt: now,
      updatedAt: now
    };

    setClients(prevClients => [...prevClients, newClient]);
    return newClient;
  };

  /**
   * Update an existing client
   */
  const updateClient = (id: string, updates: Partial<ClientFormData>) => {
    setClients(prevClients =>
      prevClients.map(client => {
        if (client.id === id) {
          return {
            ...client,
            ...updates,
            updatedAt: new Date()
          };
        }
        return client;
      })
    );
  };

  /**
   * Soft delete a client (mark as inactive)
   */
  const deactivateClient = (id: string) => {
    updateClient(id, { isActive: false });
  };

  /**
   * Permanently delete a client (use with caution)
   */
  const deleteClient = (id: string) => {
    setClients(prevClients => prevClients.filter(client => client.id !== id));
  };

  /**
   * Get a specific client by ID
   */
  const getClientById = (id: string): Client | undefined => {
    return clients.find(client => client.id === id);
  };

  /**
   * Get all active clients
   */
  const activeClients = useMemo(() => {
    return clients.filter(client => client.isActive);
  }, [clients]);

  /**
   * Get clients by instructor
   */
  const getClientsByInstructor = (instructor: 'me' | 'richard') => {
    return activeClients.filter(client => client.instructor === instructor);
  };

  /**
   * Search clients by name or email
   */
  const searchClients = (query: string): Client[] => {
    if (!query.trim()) return activeClients;
    
    const lowercaseQuery = query.toLowerCase();
    return activeClients.filter(client =>
      client.name.toLowerCase().includes(lowercaseQuery) ||
      client.email?.toLowerCase().includes(lowercaseQuery) ||
      client.phone?.includes(query)
    );
  };

  /**
   * Get clients sorted by name
   */
  const sortedClients = useMemo(() => {
    return [...clients].sort((a, b) => a.name.localeCompare(b.name));
  }, [clients]);

  /**
   * Get recently added clients
   */
  const recentClients = useMemo(() => {
    return [...activeClients]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [activeClients]);

  /**
   * Get client statistics
   */
  const clientStats = useMemo(() => {
    const active = activeClients.length;
    const inactive = clients.filter(c => !c.isActive).length;
    const myClients = activeClients.filter(c => c.instructor === 'me').length;
    const richardClients = activeClients.filter(c => c.instructor === 'richard').length;
    const averageRate = active > 0 
      ? activeClients.reduce((sum, c) => sum + c.hourlyRate, 0) / active 
      : 0;

    return {
      totalActive: active,
      totalInactive: inactive,
      myClientsCount: myClients,
      richardClientsCount: richardClients,
      averageHourlyRate: averageRate
    };
  }, [clients, activeClients]);

  /**
   * Import clients from JSON data (for backup/restore)
   */
  const importClients = (clientsData: Client[]) => {
    try {
      // Validate and convert dates
      const validatedClients = clientsData.map(client => ({
        ...client,
        createdAt: new Date(client.createdAt),
        updatedAt: new Date(client.updatedAt)
      }));
      
      setClients(validatedClients);
    } catch (error) {
      console.error('Error importing clients:', error);
      throw new Error('Invalid client data format');
    }
  };

  /**
   * Export clients as JSON (for backup)
   */
  const exportClients = (): string => {
    return JSON.stringify(clients, null, 2);
  };

  /**
   * Clear all clients (with confirmation in UI)
   */
  const clearAllClients = () => {
    setClients([]);
  };

  /**
   * Check if client name already exists
   */
  const isClientNameTaken = (name: string, excludeId?: string): boolean => {
    return clients.some(client => 
      client.name.toLowerCase() === name.toLowerCase() && 
      client.id !== excludeId
    );
  };

  /**
   * Get default values for new lesson based on client
   */
  const getClientDefaults = (clientId: string) => {
    const client = getClientById(clientId);
    if (!client) return null;

    return {
      duration: client.defaultDuration,
      lessonType: client.defaultLessonType,
      instructor: client.instructor,
      rate: client.hourlyRate,
      studentName: client.name
    };
  };

  return {
    // Data
    clients,
    activeClients,
    sortedClients,
    recentClients,
    clientStats,
    
    // Operations
    addClient,
    updateClient,
    deactivateClient,
    deleteClient,
    getClientById,
    getClientsByInstructor,
    searchClients,
    getClientDefaults,
    
    // Validation
    isClientNameTaken,
    
    // Import/Export
    importClients,
    exportClients,
    clearAllClients
  };
} 