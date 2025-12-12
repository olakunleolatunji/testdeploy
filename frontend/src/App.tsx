import { useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { AuthPage } from './components/AuthPage';
import { loginUser, registerUser } from './api';

// Simple user type
interface User {
  email: string;
  role: 'primary' | 'secondary';
}

function App() {
  const [user, setUser] = useState<User | null>(null);

  // 1. This handles Login
  const handleLogin = async (email: string, pass: string) => {
    const result = await loginUser(email, pass);
    if (result.status === 'success') {
      setUser(result.user);
    } else {
      alert("Error: " + result.message);
    }
  };

  // 2. This handle Signup
  const handleSignup = async (email: string, pass: string, role: 'primary' | 'secondary') => {
    const result = await registerUser(email, pass, role);
    if (result.status === 'success') {
      // If signup works, auto-login
      handleLogin(email, pass);
    } else {
      alert("Error: " + result.message);
    }
  };

  // 3. Render
  if (!user) {
    // No user? Show Auth Page
    return <AuthPage onLogin={handleLogin} onSignup={handleSignup} />;
  }

  // User exists? Show Dashboard
  return (
    <Dashboard 
      user={user} 
      onLogout={() => setUser(null)} 
    />
  );
}

export default App;
