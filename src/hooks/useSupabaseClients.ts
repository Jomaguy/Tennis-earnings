import { useState, useEffect, useMemo } from 'react'
import { supabase, TABLES } from '../lib/supabase'
import { dbClientToAppClient, appClientToDbInsert, getSupabaseErrorMessage } from '../lib/supabaseHelpers'
import type { Client, ClientFormData } from '../types'

/**
 * Custom hook for managing client profiles with Supabase
 */
export function useSupabaseClients() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load clients from Supabase
  const loadClients = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const { data, error: supabaseError } = await supabase
        .from(TABLES.CLIENTS)
        .select('*')
        .order('name')

      if (supabaseError) {
        throw supabaseError
      }

      const appClients = data?.map(dbClientToAppClient) || []
      console.log('👥 Loaded clients from Supabase:', {
        count: appClients.length,
        rawData: data?.slice(0, 2), // First 2 raw records
        processedData: appClients.slice(0, 2) // First 2 processed records
      });
      setClients(appClients)
    } catch (err) {
      console.error('Error loading clients:', err)
      setError(getSupabaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Load clients on mount
  useEffect(() => {
    loadClients()
  }, [])

  /**
   * Add a new client
   */
  const addClient = async (clientData: ClientFormData): Promise<Client | null> => {
    try {
      setError(null)
      const now = new Date()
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
      }

      const dbClient = appClientToDbInsert(newClient)
      
      const { error: supabaseError } = await supabase
        .from(TABLES.CLIENTS)
        .insert([dbClient])

      if (supabaseError) {
        throw supabaseError
      }

      setClients(prevClients => [...prevClients, newClient])
      return newClient
    } catch (err) {
      console.error('Error adding client:', err)
      setError(getSupabaseErrorMessage(err))
      return null
    }
  }

  /**
   * Update an existing client
   */
  const updateClient = async (id: string, updates: Partial<ClientFormData>): Promise<boolean> => {
    try {
      setError(null)
      const updatedData = {
        ...updates,
        updated_at: new Date().toISOString()
      }

      // Convert field names to database format
      const dbUpdates: any = {}
      if (updates.hourlyRate !== undefined) dbUpdates.hourly_rate = updates.hourlyRate
      if (updates.defaultLessonType !== undefined) dbUpdates.default_lesson_type = updates.defaultLessonType
      if (updates.defaultDuration !== undefined) dbUpdates.default_duration = updates.defaultDuration
      if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive
      if (updates.name !== undefined) dbUpdates.name = updates.name
      if (updates.instructor !== undefined) dbUpdates.instructor = updates.instructor
      if (updates.email !== undefined) dbUpdates.email = updates.email
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes
      dbUpdates.updated_at = new Date().toISOString()

      const { error: supabaseError } = await supabase
        .from(TABLES.CLIENTS)
        .update(dbUpdates)
        .eq('id', id)

      if (supabaseError) {
        throw supabaseError
      }

      setClients(prevClients =>
        prevClients.map(client => {
          if (client.id === id) {
            return {
              ...client,
              ...updates,
              updatedAt: new Date()
            }
          }
          return client
        })
      )
      return true
    } catch (err) {
      console.error('Error updating client:', err)
      setError(getSupabaseErrorMessage(err))
      return false
    }
  }

  /**
   * Soft delete a client (mark as inactive)
   */
  const deactivateClient = async (id: string): Promise<boolean> => {
    return updateClient(id, { isActive: false })
  }

  /**
   * Permanently delete a client
   */
  const deleteClient = async (id: string): Promise<boolean> => {
    try {
      setError(null)
      
      const { error: supabaseError } = await supabase
        .from(TABLES.CLIENTS)
        .delete()
        .eq('id', id)

      if (supabaseError) {
        throw supabaseError
      }

      setClients(prevClients => prevClients.filter(client => client.id !== id))
      return true
    } catch (err) {
      console.error('Error deleting client:', err)
      setError(getSupabaseErrorMessage(err))
      return false
    }
  }

  /**
   * Get a specific client by ID
   */
  const getClientById = (id: string): Client | undefined => {
    return clients.find(client => client.id === id)
  }

  /**
   * Get all active clients
   */
  const activeClients = useMemo(() => {
    return clients.filter(client => client.isActive)
  }, [clients])

  /**
   * Get clients by instructor
   */
  const getClientsByInstructor = (instructor: 'me' | 'richard') => {
    return activeClients.filter(client => client.instructor === instructor)
  }

  /**
   * Search clients by name or email
   */
  const searchClients = (query: string): Client[] => {
    if (!query.trim()) return activeClients
    
    const lowercaseQuery = query.toLowerCase()
    return activeClients.filter(client =>
      client.name.toLowerCase().includes(lowercaseQuery) ||
      client.email?.toLowerCase().includes(lowercaseQuery) ||
      client.phone?.includes(query)
    )
  }

  /**
   * Get clients sorted by name
   */
  const sortedClients = useMemo(() => {
    return [...clients].sort((a, b) => a.name.localeCompare(b.name))
  }, [clients])

  /**
   * Get recently added clients
   */
  const recentClients = useMemo(() => {
    return [...activeClients]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  }, [activeClients])

  /**
   * Get client statistics
   */
  const clientStats = useMemo(() => {
    const active = activeClients.length
    const inactive = clients.filter(c => !c.isActive).length
    const myClients = activeClients.filter(c => c.instructor === 'me').length
    const richardClients = activeClients.filter(c => c.instructor === 'richard').length
    const averageRate = active > 0 
      ? activeClients.reduce((sum, c) => sum + c.hourlyRate, 0) / active 
      : 0

    return {
      totalActive: active,
      totalInactive: inactive,
      myClientsCount: myClients,
      richardClientsCount: richardClients,
      averageHourlyRate: averageRate
    }
  }, [clients, activeClients])

  /**
   * Check if client name already exists
   */
  const isClientNameTaken = (name: string, excludeId?: string): boolean => {
    return clients.some(client => 
      client.name.toLowerCase() === name.toLowerCase() && 
      client.id !== excludeId
    )
  }

  /**
   * Get default values for new lesson based on client
   */
  const getClientDefaults = (clientId: string) => {
    const client = getClientById(clientId)
    if (!client) return null

    return {
      duration: client.defaultDuration,
      lessonType: client.defaultLessonType,
      instructor: client.instructor,
      rate: client.hourlyRate,
      studentName: client.name
    }
  }

  return {
    // Data
    clients,
    activeClients,
    sortedClients,
    recentClients,
    clientStats,
    loading,
    error,
    
    // Operations
    addClient,
    updateClient,
    deactivateClient,
    deleteClient,
    getClientById,
    getClientsByInstructor,
    searchClients,
    getClientDefaults,
    loadClients,
    
    // Validation
    isClientNameTaken
  }
} 