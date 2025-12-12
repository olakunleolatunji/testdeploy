import { Zap, Droplets, AlertTriangle, CheckCircle } from 'lucide-react';

interface OptimizationLogProps {
  insight: {
    recommendation: string;
    hints: string[];
  };
  costs: {
    water: number;
    elecPeak: number;
    totalCost: number;
  };
}

export function OptimizationLog({ insight, costs }: OptimizationLogProps) {
  const isAlert = !insight.recommendation.includes('Normal') && !insight.recommendation.includes('Eco Mode');
  const hasSuggestions = insight.hints.length > 0;

  // Determine the state
  let status = 'optimized';
  if (isAlert) status = 'alert';
  else if (hasSuggestions) status = 'suggestion';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* 1. AI Insights Panel */}
      <div className={`lg:col-span-2 p-6 rounded-2xl border ${
        status === 'alert' ? 'bg-red-50 border-red-100' : 
        status === 'suggestion' ? 'bg-blue-50 border-blue-100' :
        'bg-green-50 border-green-100'
      }`}>
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-2 rounded-lg ${
            status === 'alert' ? 'bg-red-100 text-red-600' : 
            status === 'suggestion' ? 'bg-blue-100 text-blue-600' :
            'bg-green-100 text-green-600'
          }`}>
            {status === 'alert' ? <AlertTriangle className="w-5 h-5" /> : 
             status === 'suggestion' ? <Zap className="w-5 h-5" /> :
             <CheckCircle className="w-5 h-5" />}
          </div>
          <div>
            <h3 className={`font-bold ${
              status === 'alert' ? 'text-red-900' : 
              status === 'suggestion' ? 'text-blue-900' :
              'text-green-900'
            }`}>
              {status === 'alert' ? 'Optimization Action Required' : 
               status === 'suggestion' ? 'Optimization Suggestions' :
               'System Optimized'}
            </h3>
            <p className={`text-sm ${
              status === 'alert' ? 'text-red-700' : 
              status === 'suggestion' ? 'text-blue-700' :
              'text-green-700'
            }`}>
              {insight.recommendation}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {insight.hints.map((hint, index) => (
            <div key={index} className="flex items-center gap-3 bg-white/60 p-3 rounded-xl">
              <Zap className="w-4 h-4 text-blue-500" />
              <span className="text-sm text-gray-700">{hint}</span>
            </div>
          ))}
          {insight.hints.length === 0 && (
            <div className="text-sm text-gray-500 italic">No actions needed at this time.</div>
          )}
        </div>
      </div>

      {/* 2. Resource Usage Panel */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-900 mb-4">Resource Usage Today</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-xl">
            <div className="flex items-center gap-3">
              <Droplets className="w-4 h-4 text-blue-500" />
              <span className="text-sm text-gray-600">Water</span>
            </div>
            <span className="font-bold text-blue-700">{costs.water} L</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-xl">
            <div className="flex items-center gap-3">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span className="text-sm text-gray-600">Peak Elec</span>
            </div>
            <span className="font-bold text-yellow-700">{costs.elecPeak} kWh</span>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100">
             <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Est. Daily Cost</span>
                <span className="text-xl font-bold text-green-600">${costs.totalCost}</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}