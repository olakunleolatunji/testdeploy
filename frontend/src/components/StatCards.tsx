import { Thermometer, Droplets, Activity, Lightbulb, Sun, CloudSun } from 'lucide-react';

interface StatCardsProps {
  current: {
    temp: number;
    humidity: number;
    co2: number;
    lights: string;
    outsideTemp: number; // New
    solarRad: number;    // New
    tempTrend?: string;
    humTrend?: string;
  };
}

export function StatCards({ current }: StatCardsProps) {
  return (
    // Changed grid-cols-4 to grid-cols-3 for better layout of 6 items
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      {/* --- ROW 1: INDOOR CLIMATE --- */}
      <Card
        title="Indoor Temp"
        value={`${current.temp}°C`}
        icon={Thermometer}
        color="blue"
        trend={current.tempTrend}
      />
      <Card
        title="Humidity"
        value={`${current.humidity}%`}
        icon={Droplets}
        color="blue"
        trend={current.humTrend}
      />
      <Card
        title="CO2 Level"
        value={`${current.co2} ppm`}
        icon={Activity}
        color="purple"
        trend="Normal"
      />

      {/* --- ROW 2: EXTERNAL & SYSTEMS --- */}
      <Card
        title="Outside Temp"
        value={`${current.outsideTemp}°C`}
        icon={CloudSun}
        color="orange" // Orange for heat
        trend="External"
      />
      <Card
        title="Sunlight (Solar Rad)"
        value={`${current.solarRad} W/m²`}
        icon={Sun}
        color="yellow" // Yellow for sun
        trend={current.solarRad > 300 ? "High" : "Low"}
      />
      <Card
        title="Grow Lights"
        value={current.lights}
        icon={Lightbulb}
        color={current.lights === 'ON' ? 'green' : 'gray'}
        trend="Auto"
      />
    </div>
  );
}

// (Keep the existing Card component below unchanged)
function Card({ title, value, icon: Icon, color, trend }: any) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    gray: 'bg-gray-50 text-gray-600',
    orange: 'bg-orange-50 text-orange-600' // Added orange support
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${colors[color as keyof typeof colors] || colors.gray}`}>
          <Icon className="w-6 h-6" />
        </div>
        {trend && (
          <span className="text-xs font-medium px-2 py-1 bg-gray-100 rounded-full text-gray-600">
            {trend}
          </span>
        )}
      </div>
      <h3 className="text-gray-500 text-sm font-medium">{title}</h3>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}