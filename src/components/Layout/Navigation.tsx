import { Button } from '../UI/Button';
import { BarChart3, Calendar, Users } from 'lucide-react';
import styles from './Navigation.module.css';

export type NavigationTab = 'dashboard' | 'calendar' | 'clients';

interface NavigationProps {
  activeTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
}

export function Navigation({ activeTab, onTabChange }: NavigationProps) {
  const tabs = [
    {
      id: 'dashboard' as const,
      label: 'Dashboard',
      icon: BarChart3,
      description: 'Earnings & Statistics'
    },
    {
      id: 'calendar' as const,
      label: 'Calendar',
      icon: Calendar,
      description: 'Lesson Management'
    },
    {
      id: 'clients' as const,
      label: 'Clients',
      icon: Users,
      description: 'Client Profiles'
    }
  ];

  return (
    <nav className={styles.navigation}>
      <div className={styles.navContainer}>
        <div className={styles.brand}>
          <h1 className={styles.title}>Tennis Earnings</h1>
          <p className={styles.subtitle}>Summer 2024</p>
        </div>
        
        <div className={styles.tabs}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                className={`${styles.tab} ${isActive ? styles.active : ''}`}
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={20} className={styles.tabIcon} />
                <div className={styles.tabContent}>
                  <span className={styles.tabLabel}>{tab.label}</span>
                  <span className={styles.tabDescription}>{tab.description}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
} 