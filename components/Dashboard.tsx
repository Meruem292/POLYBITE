import React, { useState, useEffect, useRef, useMemo } from 'react';
import { RecyclingStats, DateMeta, HistoryEntry } from '../types';
import { ActivityChart } from './ActivityChart';

interface DashboardProps {
  stats: RecyclingStats;
  onDump: () => Promise<void>;
  onDumpComplete: () => Promise<void>;
  onDockingChange: (status: boolean) => Promise<void>;
  onReset: () => void;
}

const CountUp: React.FC<{ value: number, className?: string }> = ({ value, className }) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    setBump(true);
    const timeout = setTimeout(() => setBump(false), 200);
    
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 500;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // Cubic ease out

      const current = Math.floor(start + (end - start) * ease);
      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
    return () => clearTimeout(timeout);
  }, [value]);

  return <span className={`${className} ${bump ? 'scale-110 text-white' : ''} transition-all duration-200 inline-block origin-center`}>{displayValue.toLocaleString()}</span>;
};

export const Dashboard: React.FC<DashboardProps> = ({ stats, onDump, onDumpComplete, onDockingChange, onReset }) => {
  const [isPressing, setIsPressing] = useState(false);
  const [isDumping, setIsDumping] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  
  // New state for selected day breakdown
  const [selectedDate, setSelectedDate] = useState<DateMeta | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<{x: number, y: number, vx: number, vy: number, color: string, life: number}[]>([]);
  const animationFrameId = useRef<number>(0);

  // Cooldown Timer
  useEffect(() => {
    let timer: number;
    if (cooldown > 0) {
      timer = window.setInterval(() => {
        setCooldown(prev => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [cooldown]);

  const initParticles = () => {
     if(!canvasRef.current) return;
     const rect = canvasRef.current.getBoundingClientRect();
     const centerX = rect.width / 2;
     const centerY = rect.height / 2;
     
     for(let i=0; i<60; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 3;
        particles.current.push({
           x: centerX,
           y: centerY,
           vx: Math.cos(angle) * speed,
           vy: Math.sin(angle) * speed,
           color: Math.random() > 0.4 ? '#2dd4bf' : (Math.random() > 0.5 ? '#a855f7' : '#ffffff'), 
           life: 1.0 + Math.random() * 0.5
        });
     }
  };

  const updateParticles = () => {
     if (!canvasRef.current) return;
     const ctx = canvasRef.current.getContext('2d');
     if (!ctx) return;
     
     ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
     
     particles.current.forEach((p) => {
         p.x += p.vx;
         p.y += p.vy;
         p.vx *= 0.95; 
         p.vy += 0.2; 
         p.life -= 0.02; 
         
         ctx.globalAlpha = Math.max(0, p.life);
         ctx.fillStyle = p.color;
         ctx.beginPath();
         ctx.arc(p.x, p.y, Math.random() * 3 + 1, 0, Math.PI * 2);
         ctx.fill();
     });
     
     particles.current = particles.current.filter(p => p.life > 0);
     
     if (particles.current.length > 0) {
         animationFrameId.current = requestAnimationFrame(updateParticles);
     } else {
         ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
     }
  };

  const handlePress = () => {
    if (isDumping || cooldown > 0) return;
    setShowConfirm(true);
  };

  const handleConfirmDump = async () => {
    setShowConfirm(false);
    setCooldown(30);
    setIsPressing(true);
    setIsDumping(true);
    
    initParticles();
    cancelAnimationFrame(animationFrameId.current);
    updateParticles();
    setTimeout(() => setIsPressing(false), 150);

    try {
      await onDump();
      
      // Reset trash status after 30s cooldown
      setTimeout(async () => {
        await onDumpComplete();
      }, 30000);
      
    } catch (e) {
      console.error("Dump failed:", e);
    } finally {
      setIsDumping(false);
    }
  };

  const toggleDocking = async () => {
     await onDockingChange(!stats.docking);
  };
  
  useEffect(() => {
     const handleResize = () => {
        if (canvasRef.current && canvasRef.current.parentElement) {
            canvasRef.current.width = canvasRef.current.parentElement.clientWidth;
            canvasRef.current.height = canvasRef.current.parentElement.clientHeight;
        }
     };
     handleResize();
     window.addEventListener('resize', handleResize);
     return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Filter history based on selected date
  const dayHistory = useMemo(() => {
    if (!selectedDate) return [];
    
    // Explicitly cast Object.values result to HistoryEntry[] because it can be inferred as unknown[]
    const historyEntries = Object.values(stats.history) as HistoryEntry[];

    return historyEntries
      .filter((entry) => 
        entry.dateMeta.day === selectedDate.day &&
        entry.dateMeta.month === selectedDate.month &&
        entry.dateMeta.year === selectedDate.year
      )
      .sort((a, b) => b.timestamp - a.timestamp); // Sort newest first
  }, [stats.history, selectedDate]);

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto relative p-6 space-y-6">
       
       {/* Confirmation Modal */}
       {showConfirm && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-sm animate-fade-in-down">
            <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-sm shadow-2xl relative overflow-hidden ring-1 ring-white/10">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500"></div>
               <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-orange-400">
                   <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                 </svg>
                 Confirm Dump
               </h3>
               <p className="text-slate-300 text-sm mb-6 leading-relaxed">
                 Are you sure? The prototype will go back to the docking station and dump the collected trash and bottles.
               </p>
               <div className="flex gap-3">
                 <button 
                   onClick={() => setShowConfirm(false)} 
                   className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold text-sm hover:bg-slate-700 transition active:scale-95"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={handleConfirmDump} 
                   className="flex-1 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 text-white font-bold text-sm hover:from-teal-500 hover:to-teal-400 shadow-lg shadow-teal-900/50 transition active:scale-95"
                 >
                   Confirm
                 </button>
               </div>
            </div>
         </div>
       )}

       {/* Breakdown Modal */}
       {selectedDate && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-sm animate-fade-in-down" onClick={() => setSelectedDate(null)}>
            <div className="bg-slate-900 border border-slate-700 p-5 rounded-2xl w-full max-w-sm shadow-2xl relative overflow-hidden ring-1 ring-white/10 max-h-[60vh] flex flex-col" onClick={e => e.stopPropagation()}>
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-blue-500"></div>
               
               <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-bold text-white">
                   History <span className="text-slate-500 text-sm font-normal ml-2">{selectedDate.month}/{selectedDate.day}/{selectedDate.year}</span>
                 </h3>
                 <button onClick={() => setSelectedDate(null)} className="text-slate-400 hover:text-white">
                   <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                     <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                   </svg>
                 </button>
               </div>
               
               <div className="overflow-y-auto space-y-2 flex-1 pr-1 custom-scrollbar">
                 {dayHistory.length > 0 ? (
                   dayHistory.map((entry, idx) => (
                     <div key={idx} className="flex justify-between items-center p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:bg-slate-800 transition-colors">
                        <div className="flex flex-col">
                           <span className="text-slate-200 font-medium">Dump Session</span>
                           <span className="text-xs text-slate-500">
                             {new Date(entry.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                           </span>
                        </div>
                        <div className="flex items-center gap-2">
                           <span className="text-teal-400 font-bold text-lg">{entry.plasticBottle}</span>
                           <span className="text-xs text-slate-500 uppercase tracking-wider">Bottles</span>
                        </div>
                     </div>
                   ))
                 ) : (
                   <div className="text-center py-8 text-slate-500 text-sm">
                     No recycling data for this day.
                   </div>
                 )}
               </div>
            </div>
         </div>
       )}
       
       {/* Trash Status Indicator */}
       <div className={`w-full p-3 rounded-xl border flex items-center justify-center gap-2 backdrop-blur-md transition-all duration-300 ${stats.trashIsFull ? 'bg-red-500/10 border-red-500/20 text-red-200 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'bg-teal-500/10 border-teal-500/20 text-teal-200'}`}>
          <div className={`w-2 h-2 rounded-full ${stats.trashIsFull ? 'bg-red-500 animate-pulse' : 'bg-teal-500'}`}></div>
          <span className="text-xs font-bold uppercase tracking-widest">
            {stats.trashIsFull ? "Trash is Full" : "Trash is Not Full"}
          </span>
       </div>

       {/* Stats Grid */}
       <div className="grid grid-cols-2 gap-4 animate-fade-in-down z-10">
          <div className="bg-slate-800/40 border border-slate-700/50 p-4 rounded-2xl flex flex-col items-center justify-center backdrop-blur-md shadow-xl relative overflow-hidden group hover:bg-slate-800/60 transition-colors">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-blue-500 opacity-80"></div>
              <h2 className="text-slate-400 text-[10px] font-bold tracking-widest uppercase mb-2">Total Recycled</h2>
              <CountUp value={stats.total} className="text-3xl sm:text-4xl font-black text-teal-50" />
              <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-teal-500/10 rounded-full blur-xl group-hover:bg-teal-500/20 transition-colors"></div>
          </div>

          <div className="bg-slate-800/40 border border-slate-700/50 p-4 rounded-2xl flex flex-col items-center justify-center backdrop-blur-md shadow-xl relative overflow-hidden group hover:bg-slate-800/60 transition-colors">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-pink-500 opacity-80"></div>
              <h2 className="text-slate-400 text-[10px] font-bold tracking-widest uppercase mb-2">In Bin Now</h2>
              <CountUp value={stats.session} className="text-3xl sm:text-4xl font-black text-purple-50" />
              <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-purple-500/10 rounded-full blur-xl group-hover:bg-purple-500/20 transition-colors"></div>
          </div>
       </div>

       {/* Chart Section */}
       <div className="animate-fade-in-down delay-100 z-10">
         <ActivityChart history={stats.history} onDayClick={setSelectedDate} />
       </div>

       {/* Button Container */}
       <div className="flex-1 flex flex-col items-center justify-center relative min-h-[250px] gap-8">
          <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-30" />
          
          <div className="relative">
             {/* Decorative rings */}
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none -m-10">
                <div className={`w-56 h-56 border border-teal-500/10 rounded-full animate-[spin_10s_linear_infinite] ${isPressing ? 'scale-90 duration-75' : 'scale-100 duration-500'} transition-transform`}></div>
                <div className={`absolute w-44 h-44 border border-purple-500/10 rounded-full animate-[spin_15s_linear_infinite_reverse] ${isPressing ? 'scale-90 duration-75' : 'scale-100 duration-500'} transition-transform`}></div>
             </div>

             {/* Main Button */}
             <button
               onClick={handlePress}
               disabled={isDumping || cooldown > 0}
               className={`
                 relative w-40 h-40 rounded-full 
                 flex flex-col items-center justify-center
                 transition-all duration-100 ease-out
                 group z-20
                 ${cooldown > 0
                   ? 'bg-slate-800 border-4 border-slate-700 opacity-70 cursor-not-allowed grayscale' 
                   : `bg-gradient-to-br from-teal-500 via-teal-600 to-teal-800 shadow-[0_0_50px_rgba(20,184,166,0.3)] border-[6px] border-slate-900/50 hover:scale-105 hover:shadow-[0_0_80px_rgba(20,184,166,0.5)]`
                 }
                 ${isPressing ? 'scale-95 shadow-none ring-4 ring-teal-500/50 translate-y-1' : ''}
               `}
             >
               {/* Inner Glow */}
               <div className="absolute inset-0 rounded-full bg-gradient-to-t from-black/20 to-transparent opacity-100 pointer-events-none"></div>
               
               {isDumping ? (
                 <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                 </svg>
               ) : cooldown > 0 ? (
                 <>
                   <span className="text-2xl font-black text-slate-400 uppercase tracking-tighter leading-none relative z-10">
                     {cooldown}s
                   </span>
                   <p className="text-[9px] text-slate-500 mt-1 font-bold tracking-widest uppercase relative z-10">
                     Cooling Down
                   </p>
                 </>
               ) : (
                 <>
                   <span className="text-2xl font-black text-white uppercase tracking-tighter leading-none drop-shadow-lg pointer-events-none select-none relative z-10">
                     Dump<br/>Now
                   </span>
                   {stats.session > 0 && (
                     <p className="text-[9px] text-teal-200 mt-1 font-bold tracking-widest opacity-60 group-hover:opacity-100 transition-opacity uppercase relative z-10">
                       Press Me
                     </p>
                   )}
                 </>
               )}
             </button>
          </div>

          {/* Docking Toggle Switch */}
          <div className="z-20 flex flex-col items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {stats.docking ? 'Pulling' : 'Released'}
            </span>
            <button 
               onClick={toggleDocking}
               className={`w-16 h-9 rounded-full p-1 transition-all duration-300 ease-out shadow-inner ${stats.docking ? 'bg-teal-500/20 border-teal-500/50' : 'bg-slate-800 border-slate-700'} border flex items-center relative overflow-hidden group`}
            >
               <div className={`w-7 h-7 rounded-full shadow-lg transform transition-all duration-300 ease-out flex items-center justify-center ${stats.docking ? 'translate-x-7 bg-teal-500 text-white' : 'translate-x-0 bg-slate-500 text-slate-300'}`}>
                   {stats.docking ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                      </svg>
                   ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9" />
                      </svg>
                   )}
               </div>
               {/* Background highlight for active state */}
               <div className={`absolute inset-0 bg-teal-500/20 -z-10 transition-opacity duration-300 ${stats.docking ? 'opacity-100' : 'opacity-0'}`}></div>
            </button>
          </div>
       </div>
    </div>
  );
};