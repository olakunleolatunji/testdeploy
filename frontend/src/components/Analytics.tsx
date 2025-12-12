import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingDown, Zap, Calendar, Leaf, Activity, PieChart } from 'lucide-react';

interface AnalyticsProps {
  costs?: {
    water: number;
    elecPeak: number;
    totalCost: number;
    savings: number;     // Backend provides this
    projected: number;   // Backend provides this
  };
  weeklyStats?: Array<{
    name: string;
    usage: number;
    cost: number;
  }>;
  efficiency?: number;
}

export function Analytics({ costs, weeklyStats, efficiency }: AnalyticsProps) {
  
  // 1. Safety Checks
  const safeWeekly = weeklyStats && weeklyStats.length > 0 ? weeklyStats : [
    { name: 'Mon', usage: 0, cost: 0 }, { name: 'Tue', usage: 0, cost: 0 }, 
    { name: 'Wed', usage: 0, cost: 0 }, { name: 'Thu', usage: 0, cost: 0 }, 
    { name: 'Fri', usage: 0, cost: 0 }, { name: 'Sat', usage: 0, cost: 0 }, 
    { name: 'Sun', usage: 0, cost: 0 },
  ];
  
  const c = costs || { water: 0, elecPeak: 0, totalCost: 0, savings: 0, projected: 0 };
  const safeEff = efficiency !== undefined ? efficiency : 0;

  // 2. Calculate Extra Metrics on Frontend
  // Approx 0.4kg CO2 per kWh (Average grid intensity)
  const carbonEmissions = (c.elecPeak * 0.4).toFixed(1);

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: MAIN GRAPH (Unchanged) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-900">Weekly Energy & Cost Analysis</h2>
            <div className="text-sm text-gray-500">7-Day Performance</div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={safeWeekly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280'}} />
              <YAxis yAxisId="left" orientation="left" stroke="#10B981" axisLine={false} tickLine={false} tickFormatter={(val) => `${val}kWh`} />
              <YAxis yAxisId="right" orientation="right" stroke="#3B82F6" axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
              <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
              <Legend />
              <Bar yAxisId="left" dataKey="usage" fill="#10B981" name="Energy (kWh)" radius={[4, 4, 0, 0]} barSize={30} />
              <Bar yAxisId="right" dataKey="cost" fill="#3B82F6" name="Cost ($)" radius={[4, 4, 0, 0]} barSize={30} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SECTION 2: METRICS GRID (3 Columns x 2 Rows) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* --- ROW 1: EXISTING METRICS (Restored) --- */}
        
        {/* 1. Today's Energy */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
             <div>
               <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Today's Energy</h3>
               <p className="text-2xl font-bold text-gray-900 mt-2">{c.elecPeak} kWh</p>
               <span className="text-green-600 text-xs font-medium">Real-time Peak Load</span>
             </div>
             <div className="p-3 bg-green-50 text-green-600 rounded-xl">
               <Zap className="w-5 h-5" />
             </div>
          </div>
        </div>

        {/* 2. Today's Cost */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <div className="flex justify-between items-start">
             <div>
               <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Today's Cost</h3>
               <p className="text-2xl font-bold text-gray-900 mt-2">${c.totalCost.toFixed(2)}</p>
               <span className="text-blue-600 text-xs font-medium">Daily OpEx</span>
             </div>
             <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
               <DollarSign className="w-5 h-5" />
             </div>
          </div>
        </div>

        {/* 3. Efficiency Score */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <div className="flex justify-between items-start">
             <div>
               <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Efficiency Score</h3>
               <p className="text-2xl font-bold text-gray-900 mt-2">{safeEff}/100</p>
               <span className={`text-xs font-medium ${safeEff > 90 ? 'text-green-600' : 'text-orange-500'}`}>
                 {safeEff > 90 ? 'Excellent' : 'Optimization Needed'}
               </span>
             </div>
             <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
               <Activity className="w-5 h-5" />
             </div>
          </div>
        </div>

        {/* --- ROW 2: NEW ADDED METRICS --- */}

        {/* 4. Net Eco Savings (NEW) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 ring-1 ring-green-100">
           <div className="flex justify-between items-start">
             <div>
               <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Net Savings</h3>
               <p className="text-2xl font-bold text-green-600 mt-2">${c.savings.toFixed(2)}</p>
               <span className="text-green-600 text-xs font-medium">Avoided Cost Today</span>
             </div>
             <div className="p-3 bg-green-100 text-green-700 rounded-xl">
               <TrendingDown className="w-5 h-5" />
             </div>
          </div>
        </div>

        {/* 5. Projected Bill (NEW) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <div className="flex justify-between items-start">
             <div>
               <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Est. Monthly Bill</h3>
               <p className="text-2xl font-bold text-gray-900 mt-2">${c.projected.toFixed(0)}</p>
               <span className="text-purple-600 text-xs font-medium">30-Day Projection</span>
             </div>
             <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
               <Calendar className="w-5 h-5" />
             </div>
          </div>
        </div>

        {/* 6. Carbon Footprint (NEW) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <div className="flex justify-between items-start">
             <div>
               <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Carbon Footprint</h3>
               <p className="text-2xl font-bold text-gray-900 mt-2">{carbonEmissions} kg</p>
               <span className="text-emerald-600 text-xs font-medium">CO₂ Emissions Today</span>
             </div>
             <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
               <Leaf className="w-5 h-5" />
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}