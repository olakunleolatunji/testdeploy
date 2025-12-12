import { Zap } from 'lucide-react';

interface HeaderProps {
  ecoMode: boolean;
  onToggleEcoMode: () => void;
}

export function Header({ ecoMode, onToggleEcoMode }: HeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl text-gray-900">Farm Control Center</h2>
          <p className="text-sm text-gray-600">Real-time monitoring and optimization</p>
        </div>

        {/* ECO MODE Status Badge */}
        <button
          onClick={onToggleEcoMode}
          className={`flex items-center gap-2 px-6 py-3 rounded-full transition-all ${
            ecoMode
              ? 'bg-green-500 text-white shadow-lg shadow-green-200'
              : 'bg-white border-2 border-gray-300 text-gray-600 hover:border-gray-400'
          }`}
        >
          {ecoMode ? (
            <>
              <Zap className="w-5 h-5" fill="currentColor" />
              <span>Eco Mode Active</span>
            </>
          ) : (
            <>
              <Zap className="w-5 h-5" />
              <span>Standard Mode</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
