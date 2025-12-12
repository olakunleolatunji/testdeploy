import { useState } from 'react';
import { Leaf, Droplets, Zap } from 'lucide-react';

interface AuthPageProps {
  onLogin: (email: string, password: string) => void;
  onSignup: (email: string, password: string, role: 'primary' | 'secondary') => void;
}

export function AuthPage({ onLogin, onSignup }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'primary' | 'secondary'>('primary');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLogin) {
      onLogin(email, password);
    } else {
      onSignup(email, password, role);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center">
              <Leaf className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl text-green-900">Vertical Farm Optimizer</h1>
          </div>
          <p className="text-gray-600">Optimize Energy, Water, and Risk</p>
          
          {/* 3 Pillars Badges */}
          <div className="flex justify-center gap-3 mt-4">
            <div className="flex items-center gap-1 px-3 py-1 bg-yellow-100 rounded-full text-sm">
              <Zap className="w-4 h-4 text-yellow-600" />
              <span className="text-yellow-800">Energy</span>
            </div>
            <div className="flex items-center gap-1 px-3 py-1 bg-blue-100 rounded-full text-sm">
              <Droplets className="w-4 h-4 text-blue-600" />
              <span className="text-blue-800">Water</span>
            </div>
            <div className="flex items-center gap-1 px-3 py-1 bg-purple-100 rounded-full text-sm">
              <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-purple-800">Risk</span>
            </div>
          </div>
        </div>

        {/* Auth Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex gap-2 mb-6 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2 rounded-md transition-colors ${
                isLogin ? 'bg-white shadow-sm' : 'text-gray-600'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2 rounded-md transition-colors ${
                !isLogin ? 'bg-white shadow-sm' : 'text-gray-600'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm mb-2 text-gray-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm mb-2 text-gray-700">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="••••••••"
                required
              />
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm mb-2 text-gray-700">
                  Account Type
                </label>
                <div className="flex gap-3">
                  <label className="flex-1 relative">
                    <input
                      type="radio"
                      name="role"
                      value="primary"
                      checked={role === 'primary'}
                      onChange={(e) => setRole(e.target.value as 'primary')}
                      className="peer sr-only"
                    />
                    <div className="p-3 border-2 border-gray-200 rounded-lg cursor-pointer peer-checked:border-green-600 peer-checked:bg-green-50 transition-all">
                      <div className="text-sm text-center">Primary User</div>
                      <div className="text-xs text-gray-500 text-center mt-1">Full Access</div>
                    </div>
                  </label>
                  <label className="flex-1 relative">
                    <input
                      type="radio"
                      name="role"
                      value="secondary"
                      checked={role === 'secondary'}
                      onChange={(e) => setRole(e.target.value as 'secondary')}
                      className="peer sr-only"
                    />
                    <div className="p-3 border-2 border-gray-200 rounded-lg cursor-pointer peer-checked:border-blue-600 peer-checked:bg-blue-50 transition-all">
                      <div className="text-sm text-center">Secondary User</div>
                      <div className="text-xs text-gray-500 text-center mt-1">View Only</div>
                    </div>
                  </label>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors"
            >
              {isLogin ? 'Login' : 'Sign Up'}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-gray-500">
            Demo credentials: any email/password works
          </div>
        </div>
      </div>
    </div>
  );
}
