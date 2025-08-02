import { useState } from 'react';
import { ClientList } from './ClientList';
import { ClientModal } from './ClientModal';
import type { Client, ClientFormData } from '../../types';

interface ClientManagerProps {
  clients: {
    clients: Client[];
    activeClients: Client[];
    addClient: (clientData: ClientFormData) => Promise<Client | null>;
    updateClient: (id: string, updates: Partial<ClientFormData>) => Promise<boolean>;
    deleteClient: (id: string) => Promise<boolean>;
    searchClients: (query: string) => Client[];
    isClientNameTaken: (name: string, excludeId?: string) => boolean;
  };
  lessons: any;
}

export function ClientManager({ clients }: ClientManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Get filtered clients based on search
  const filteredClients = clients.searchClients(searchQuery);

  const handleAddClient = () => {
    setEditingClient(null);
    setIsModalOpen(true);
  };

  const handleEditClient = (client: Client) => {
    setEditingClient(client);
    setIsModalOpen(true);
  };

  const handleSaveClient = async (clientData: ClientFormData) => {
    if (editingClient) {
      // Update existing client
      await clients.updateClient(editingClient.id, clientData);
    } else {
      // Add new client
      await clients.addClient(clientData);
    }
    
    setIsModalOpen(false);
    setEditingClient(null);
  };

  const handleDeleteClient = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this client? This action cannot be undone.')) {
      await clients.deleteClient(id);
      setIsModalOpen(false);
      setEditingClient(null);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingClient(null);
  };

  return (
    <>
      <ClientList
        clients={clients.activeClients}
        onAddClient={handleAddClient}
        onEditClient={handleEditClient}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filteredClients={filteredClients}
      />
      
      <ClientModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveClient}
        onDelete={handleDeleteClient}
        editingClient={editingClient}
        isNameTaken={clients.isClientNameTaken}
      />
    </>
  );
} 