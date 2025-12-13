import React, { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { RecyclingStats } from './types';
import { fetchSystemState, dumpBin, setTrashFullStatus, setDockingStatus, setDumpNowStatus } from './services/firebaseService';

const App: React.FC = () => {
  const [stats, setStats] = useState<RecyclingStats>({
    total: 0,
    session: 0,
    history: {},
    trashIsFull: false,
    docking: false
  });

  // Poll database for real-time updates
  useEffect(() => {
    const fetchData = async () => {
      const data = await fetchSystemState();
      
      // Calculate Total Recycled from History
      const totalRecycled = Object.values(data.history).reduce((acc, curr) => acc + curr.plasticBottle, 0);

      setStats({
        total: totalRecycled,
        session: data.plasticBottleCount,
        history: data.history,
        trashIsFull: data.trashIsFull,
        docking: data.docking
      });
    };

    fetchData(); // Initial fetch
    const interval = setInterval(fetchData, 3000); // Poll every 3 seconds

    return () => clearInterval(interval);
  }, []);

  const handleDump = async () => {
    await dumpBin(stats.session);
  };

  const handleDumpComplete = async () => {
    // Reset dump command and trash status
    await setDumpNowStatus(false);
    await setTrashFullStatus(false);
  };

  const handleDockingChange = async (newStatus: boolean) => {
    // Optimistic update locally could be added here, but relying on polling for now is safer
    await setDockingStatus(newStatus);
  };

  const handleReset = () => {
    alert("Reset is now managed via the database.");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-teal-500/30 overflow-hidden relative">
      {/* Background Gradient Mesh */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] bg-teal-600/10 rounded-full blur-[120px] animate-float-slow mix-blend-screen"></div>
        <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-purple-600/10 rounded-full blur-[120px] animate-float-delayed mix-blend-screen"></div>
        <div className="absolute top-[40%] left-[50%] transform -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,transparent_70%)]"></div>
      </div>

      <div className="relative z-10 flex flex-col h-screen">
        {/* Header */}
        <header className="flex items-center justify-between p-6 backdrop-blur-sm bg-slate-900/20 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-tr from-teal-400 to-teal-700 rounded-xl flex items-center justify-center shadow-lg shadow-teal-900/50">
               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-white">
                 <path d="M12.378 1.602a.75.75 0 00-.756 0L3 6.632l9 5.25 9-5.25-8.622-5.03zM21.75 7.93l-9 5.25v9l8.628-5.032a.75.75 0 00.372-.648V7.93zM11.25 22.18v-9l-9-5.25v8.57a.75.75 0 00.372.648l8.628 5.033z" className="hidden" /> 
                 {/* Ship Icon */}
                 <path d="M16.5 6a3 3 0 00-3-3H10.5a3 3 0 00-3 3v2.25h9V6zM3 14.25h18l-1.5 4.5h-15l-1.5-4.5zM5.25 12.75h13.5v-3h-13.5v3z" />
               </svg>
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              PolyBite
            </span>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto">
          <Dashboard 
            stats={stats} 
            onDump={handleDump} 
            onDumpComplete={handleDumpComplete}
            onDockingChange={handleDockingChange}
            onReset={handleReset} 
          />
        </main>
      </div>
    </div>
  );
};

export default App;