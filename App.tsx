import React, { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { RecyclingStats } from './types';
import { fetchSystemState, dumpBin, setTrashFullStatus } from './services/firebaseService';

const App: React.FC = () => {
  const [stats, setStats] = useState<RecyclingStats>({
    total: 0,
    session: 0,
    history: {}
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
        history: data.history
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
    await setTrashFullStatus(false);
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
                 <path fillRule="evenodd" d="M4.755 10.059a7.5 7.5 0 0112.548-3.364l1.903 1.903h-3.183a.75.75 0 100 1.5h4.992a.75.75 0 00.75-.75V4.356a.75.75 0 00-1.5 0v3.18l-1.9-1.9A9 9 0 003.306 9.67a.75.75 0 101.45.388zm15.408 3.352a.75.75 0 00-.919.53 7.5 7.5 0 01-12.548 3.364l-1.902-1.903h3.183a.75.75 0 000-1.5H2.984a.75.75 0 00-.75.75v4.992a.75.75 0 001.5 0v-3.18l1.9 1.9a9 9 0 0015.059-4.035.75.75 0 00-.53-.918z" clipRule="evenodd" />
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
            onReset={handleReset} 
          />
        </main>
      </div>
    </div>
  );
};

export default App;