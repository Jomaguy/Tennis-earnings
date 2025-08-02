import { useState } from 'react';
import { Navigation, type NavigationTab } from './components/Layout/Navigation';
import { Dashboard } from './components/Dashboard/Dashboard';
import { Calendar } from './components/Calendar/Calendar';
import { ClientManager } from './components/Clients/ClientManager';
import { useSupabaseClients } from './hooks/useSupabaseClients';
import { useSupabaseLessons } from './hooks/useSupabaseLessons';
import './styles/globals.css';
import './styles/variables.css';

function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');

  // Use Supabase directly - no localStorage fallback
  const clients = useSupabaseClients();
  const lessons = useSupabaseLessons(clients.activeClients);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            statistics={lessons.statistics}
            lessons={lessons.lessons}
            clients={clients.activeClients}
          />
        );
      case 'calendar':
        return (
          <Calendar
            lessons={lessons.lessons}
            clients={clients.activeClients}
            addLesson={lessons.addLesson}
            updateLesson={lessons.updateLesson}
            deleteLesson={lessons.deleteLesson}
            getLessonsForDate={lessons.getLessonsForDate}
          />
        );
      case 'clients':
        return <ClientManager clients={clients} lessons={lessons} />;
      default:
        return (
          <Dashboard 
            statistics={lessons.statistics}
            lessons={lessons.lessons}
            clients={clients.activeClients}
          />
        );
    }
  };

  return (
    <div className="app-container">
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="app-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
