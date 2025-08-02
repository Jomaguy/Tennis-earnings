import { useState, useMemo } from 'react';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';
import { formatCurrency } from '../../utils/earningsCalculator';
import { Search, Plus, Edit3, Users, DollarSign } from 'lucide-react';
import type { Client } from '../../types';
import styles from './ClientList.module.css';

interface ClientListProps {
  clients: Client[];
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filteredClients: Client[];
}

export function ClientList({
  clients,
  onAddClient,
  onEditClient,
  searchQuery,
  onSearchChange,
  filteredClients
}: ClientListProps) {
  const [filterInstructor, setFilterInstructor] = useState<'all' | 'me' | 'richard'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'rate' | 'recent'>('name');

  // Apply additional filters and sorting
  const processedClients = useMemo(() => {
    let result = [...filteredClients];

    // Filter by instructor
    if (filterInstructor !== 'all') {
      result = result.filter(client => client.instructor === filterInstructor);
    }

    // Sort clients
    result.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'rate':
          return b.hourlyRate - a.hourlyRate;
        case 'recent':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return 0;
      }
    });

    return result;
  }, [filteredClients, filterInstructor, sortBy]);

  // Statistics
  const stats = useMemo(() => {
    const active = clients.filter(c => c.isActive);
    const myClients = active.filter(c => c.instructor === 'me');
    const richardClients = active.filter(c => c.instructor === 'richard');
    const avgRate = active.length > 0 
      ? active.reduce((sum, c) => sum + c.hourlyRate, 0) / active.length 
      : 0;

    return {
      total: active.length,
      myClients: myClients.length,
      richardClients: richardClients.length,
      averageRate: avgRate
    };
  }, [clients]);

  const getInstructorLabel = (instructor: 'me' | 'richard') => {
    return instructor === 'me' ? 'My Client' : 'Richard\'s Client';
  };

  const getInstructorColor = (instructor: 'me' | 'richard') => {
    return instructor === 'me' ? styles.myClient : styles.richardClient;
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h2 className={styles.title}>
            <Users size={24} />
            Client Management
          </h2>
          <p className={styles.subtitle}>
            Manage your tennis students and their rates
          </p>
        </div>
        <Button onClick={onAddClient} variant="primary">
          <Plus size={16} />
          Add Client
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className={styles.statsGrid}>
        <Card className={styles.statCard} padding="md" shadow="sm">
          <div className={styles.statContent}>
            <div className={styles.statNumber}>{stats.total}</div>
            <div className={styles.statLabel}>Total Clients</div>
          </div>
        </Card>
        
        <Card className={styles.statCard} padding="md" shadow="sm">
          <div className={styles.statContent}>
            <div className={styles.statNumber}>{stats.myClients}</div>
            <div className={styles.statLabel}>My Clients</div>
          </div>
        </Card>
        
        <Card className={styles.statCard} padding="md" shadow="sm">
          <div className={styles.statContent}>
            <div className={styles.statNumber}>{stats.richardClients}</div>
            <div className={styles.statLabel}>Richard's Clients</div>
          </div>
        </Card>
        
        <Card className={styles.statCard} padding="md" shadow="sm">
          <div className={styles.statContent}>
            <div className={styles.statNumber}>{formatCurrency(stats.averageRate)}</div>
            <div className={styles.statLabel}>Avg Rate</div>
          </div>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className={styles.filterCard} padding="md" shadow="sm">
        <div className={styles.searchSection}>
          <div className={styles.searchInput}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search clients by name, email, or phone..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          
          <div className={styles.filters}>
            <select
              value={filterInstructor}
              onChange={(e) => setFilterInstructor(e.target.value as 'all' | 'me' | 'richard')}
              className={styles.filterSelect}
            >
              <option value="all">All Instructors</option>
              <option value="me">My Clients</option>
              <option value="richard">Richard's Clients</option>
            </select>
            
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'rate' | 'recent')}
              className={styles.filterSelect}
            >
              <option value="name">Sort by Name</option>
              <option value="rate">Sort by Rate</option>
              <option value="recent">Sort by Recent</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Client List */}
      <div className={styles.clientGrid}>
        {processedClients.length === 0 ? (
          <Card className={styles.emptyState} padding="lg" shadow="sm">
            <div className={styles.emptyContent}>
              <Users size={48} className={styles.emptyIcon} />
              <h3>No clients found</h3>
              <p>
                {searchQuery 
                  ? 'Try adjusting your search criteria' 
                  : 'Add your first client to get started'}
              </p>
              {!searchQuery && (
                <Button onClick={onAddClient} variant="primary">
                  <Plus size={16} />
                  Add Your First Client
                </Button>
              )}
            </div>
          </Card>
        ) : (
          processedClients.map((client) => (
            <Card 
              key={client.id} 
              className={styles.clientCard} 
              padding="md" 
              shadow="sm" 
              hover
            >
              <div className={styles.clientHeader}>
                <div className={styles.clientInfo}>
                  <h3 className={styles.clientName}>{client.name}</h3>
                  <div className={`${styles.instructorBadge} ${getInstructorColor(client.instructor)}`}>
                    {getInstructorLabel(client.instructor)}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEditClient(client)}
                  className={styles.editButton}
                >
                  <Edit3 size={16} />
                </Button>
              </div>

              <div className={styles.clientDetails}>
                <div className={styles.rateSection}>
                  <DollarSign size={16} className={styles.rateIcon} />
                  <span className={styles.rate}>{formatCurrency(client.hourlyRate)}/hour</span>
                </div>
                
                <div className={styles.lessonInfo}>
                  <span className={styles.lessonType}>
                    {client.defaultLessonType} • {client.defaultDuration}min
                  </span>
                </div>

                {(client.email || client.phone) && (
                  <div className={styles.contactInfo}>
                    {client.email && (
                      <a href={`mailto:${client.email}`} className={styles.contactLink}>
                        {client.email}
                      </a>
                    )}
                    {client.phone && (
                      <a href={`tel:${client.phone}`} className={styles.contactLink}>
                        {client.phone}
                      </a>
                    )}
                  </div>
                )}

                {client.notes && (
                  <div className={styles.notes}>
                    {client.notes}
                  </div>
                )}
              </div>

              {!client.isActive && (
                <div className={styles.inactiveBadge}>
                  Inactive
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
} 