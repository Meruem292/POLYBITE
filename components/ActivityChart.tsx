import React, { useMemo } from 'react';
import { HistoryEntry, DateMeta } from '../types';

interface ActivityChartProps {
  history: Record<string, HistoryEntry>;
  onDayClick?: (date: DateMeta) => void;
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ history, onDayClick }) => {
  const chartData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const data = [];
    let maxVal = 0;
    
    // Convert history to array once
    const historyValues = Object.values(history || {}) as HistoryEntry[];
  
    // Generate last 7 days
    for(let i=6; i>=0; i--) {
       const d = new Date(today);
       d.setDate(today.getDate() - i);
       
       const dayNum = d.getDate();
       const monthNum = d.getMonth() + 1;
       const yearNum = d.getFullYear();

       const total = historyValues.reduce((acc, curr) => {
          if (curr.dateMeta && 
              curr.dateMeta.day === dayNum && 
              curr.dateMeta.month === monthNum && 
              curr.dateMeta.year === yearNum) {
               return acc + curr.plasticBottle;
          }
          return acc;
       }, 0);
       
       if (total > maxVal) maxVal = total;

       data.push({
          label: days[d.getDay()],
          value: total,
          isToday: i === 0,
          dateMeta: {
              day: dayNum,
              month: monthNum,
              year: yearNum,
              weekDay: d.getDay()
          }
       });
    }

    return { data, max: Math.max(maxVal, 5) }; // Ensure at least some height
  }, [history]);

  return (
    <div className="w-full h-48 bg-slate-900/30 rounded-2xl border border-slate-700/50 p-4 relative backdrop-blur-sm overflow-hidden flex flex-col">
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Last 7 Days Activity</h3>
      
      <div className="flex-1 flex items-end justify-between gap-2 z-10">
        {chartData.data.map((d, i) => {
          const heightPercent = (d.value / chartData.max) * 100;
          return (
            <div 
              key={i} 
              onClick={() => onDayClick && onDayClick(d.dateMeta)}
              className="flex flex-col items-center justify-end h-full flex-1 group relative cursor-pointer"
            >
               {/* Tooltip */}
               <div className="absolute -top-8 bg-slate-800 text-teal-300 text-[10px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-slate-700 pointer-events-none z-20">
                 {d.value} Bottles
               </div>

               {/* Bar */}
               <div 
                 className={`w-full max-w-[24px] rounded-t-sm transition-all duration-500 ease-out relative overflow-hidden ${d.isToday ? 'bg-teal-500 shadow-[0_0_15px_rgba(20,184,166,0.4)]' : 'bg-slate-700 group-hover:bg-slate-500'}`}
                 style={{ height: `${Math.max(heightPercent, 4)}%` }}
               >
                 {d.isToday && <div className="absolute inset-0 bg-gradient-to-t from-teal-900 to-transparent"></div>}
               </div>
               
               {/* Label */}
               <span className={`text-[10px] mt-2 font-medium ${d.isToday ? 'text-teal-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                 {d.label}
               </span>
            </div>
          )
        })}
      </div>

      {/* Background Grid Lines */}
      <div className="absolute inset-0 w-full h-full pointer-events-none p-4 pt-10 pb-8 flex flex-col justify-between opacity-10">
         <div className="w-full h-px bg-white"></div>
         <div className="w-full h-px bg-white"></div>
         <div className="w-full h-px bg-white"></div>
         <div className="w-full h-px bg-white"></div>
      </div>
    </div>
  );
};