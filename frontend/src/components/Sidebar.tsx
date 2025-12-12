import { Leaf, LayoutDashboard, Settings, BarChart3, Users, LogOut, Shield } from 'lucide-react';

interface SidebarProps {
  user: { email: string; role: 'primary' | 'secondary' };
  onLogout: () => void;
  currentView: 'dashboard' | 'analytics';
  onNavigate: (view: 'dashboard' | 'analytics') => void;
}

export function Sidebar({ user, onLogout, currentView, onNavigate }: SidebarProps) {
  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center">
            <Leaf className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg text-green-900">Vertical Farm</h1>
            <p className="text-xs text-gray-500">Optimizer</p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1">
        <button 
          onClick={() => onNavigate('dashboard')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
            currentView === 'dashboard' 
              ? 'bg-green-50 text-green-700' 
              : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </button>
        
        <button 
          onClick={() => onNavigate('analytics')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
            currentView === 'analytics' 
              ? 'bg-green-50 text-green-700' 
              : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span>Analytics</span>
        </button>
        
        {user.role === 'primary' && (
          <>
            <button 
              onClick={() => alert("User Management is a premium feature coming soon!")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <Users className="w-5 h-5" />
              <span>User Management</span>
            </button>
            
            <button 
              onClick={() => alert("Settings are locked by administrator.")}
              className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <Settings className="w-5 h-5" />
              <span>Settings</span>
            </button>
          </>
        )}
      </nav>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-gray-200">
        <div className="mb-3 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-gray-600" />
            <span className="text-sm text-gray-900">{user.role === 'primary' ? 'Primary' : 'Secondary'} User</span>
          </div>
          <p className="text-xs text-gray-600 truncate">{user.email}</p>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
