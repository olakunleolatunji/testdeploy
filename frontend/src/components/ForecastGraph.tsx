import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface ForecastGraphProps {
  data: Array<{ time: string; temp: number; energy: number }>;
}

export function ForecastGraph({ data }: ForecastGraphProps) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900">24h Forecast: Temp & Energy</h2>
          <p className="text-sm text-gray-500">AI Prediction vs Critical Thresholds</p>
        </div>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-3 h-3 bg-blue-500 rounded-full" />
            Temp (°C)
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-3 h-3 bg-purple-500 rounded-full" />
            Energy (kWh)
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-3 h-3 bg-red-500 rounded-full" />
            Limits
          </div>
        </div>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis 
              dataKey="time" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#6B7280', fontSize: 12 }}
              tickFormatter={(t) => {
                if (typeof t === 'string' && t.includes('T')) {
                  return t.split('T')[1].slice(0, 5);
                }
                return t;
              }} 
            />
            <YAxis 
              yAxisId="left"
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#6B7280', fontSize: 12 }} 
              domain={['auto', 'auto']}
            />
            <YAxis 
              yAxisId="right"
              orientation="right"
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#A855F7', fontSize: 12 }} 
              domain={['auto', 'auto']}
            />
            <Tooltip 
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              labelFormatter={(label) => {
                if (!label) return '';
                // Handle both ISO strings and simple time strings
                if (label.includes('T')) {
                  return new Date(label).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                }
                return label;
              }}
              formatter={(value: number, name: string) => {
                if (name === 'temp') return [`${value.toFixed(1)}°C`, 'Temperature'];
                if (name === 'energy') return [`${value.toFixed(2)} kWh`, 'Energy'];
                return [value, name];
              }}
            />
            
            {/* Temperature Line */}
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="temp" 
              stroke="#3B82F6" 
              strokeWidth={3} 
              dot={false} 
              activeDot={{ r: 6, strokeWidth: 0 }}
            />
            
            {/* Energy Line */}
            <Line 
              yAxisId="right"
              type="monotone" 
              dataKey="energy" 
              stroke="#A855F7" 
              strokeWidth={2} 
              strokeDasharray="5 5"
              dot={false} 
            />
            
            <ReferenceLine yAxisId="left" y={28} stroke="#EF4444" strokeDasharray="3 3" label={{ value: "Max Temp (28°C)", fill: "#EF4444", fontSize: 12 }} />
            <ReferenceLine yAxisId="left" y={18} stroke="#EF4444" strokeDasharray="3 3" label={{ value: "Min Temp (18°C)", fill: "#EF4444", fontSize: 12 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}