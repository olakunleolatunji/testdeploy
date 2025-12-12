import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { StatCards } from './StatCards';
import { ForecastGraph } from './ForecastGraph';
import { OptimizationLog } from './OptimizationLog';
import { Analytics } from './Analytics';
import { fetchDashboardData, toggleEcoMode, BackendResponse } from '../api'; // Import the API

interface DashboardProps {
  user: { email: string; role: 'primary' | 'secondary' };
  onLogout: () => void;
}

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [data, setData] = useState<BackendResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'dashboard' | 'analytics'>('dashboard');
  const [ecoMode, setEcoMode] = useState(false);

  // 1. Fetch Real Data
  useEffect(() => {
    const load = async () => {
      const result = await fetchDashboardData();
      setData(result);
      if (result) {
        setEcoMode(result.aiInsight.peakShaving);
      }
      setLoading(false);
    };
    load();
    const interval = setInterval(load, 5000); // Refresh every 5s
    return () => clearInterval(interval);
  }, []);

  const handleToggleEcoMode = async () => {
    const newState = !ecoMode;
    setEcoMode(newState); // Optimistic update
    const success = await toggleEcoMode(newState);
    if (!success) {
      setEcoMode(!newState); // Revert if failed
      alert("Failed to update Eco Mode settings.");
    }
  };

  if (loading) return <div className="flex h-screen items-center justify-center text-green-600">Connecting to Farm...</div>;
  if (!data) return <div className="flex h-screen items-center justify-center text-red-500">Error: Start the Backend!</div>;

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar 
        user={user} 
        onLogout={onLogout} 
        currentView={currentView}
        onNavigate={setCurrentView}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Pass Real Data to Header */}
        <Header 
          ecoMode={ecoMode} 
          onToggleEcoMode={handleToggleEcoMode} 
        />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            
            {currentView === 'dashboard' ? (
              <>
                {/* Pass Real Data to Cards */}
                <StatCards current={data.current} />

                {/* Pass Real Data to Graph */}
                <ForecastGraph data={data.chartData} />

                {/* Pass Real Data to Logs */}
                <OptimizationLog 
                  insight={data.aiInsight} 
                  costs={data.costsToday} 
                />
              </>
            ) : (
              <Analytics 
                costs={data.costsToday} 
                weeklyStats={data.weeklyStats}
                efficiency={data.current.efficiency}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}