import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { Card, Button } from '@monorepo/ui';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: string;
}

export interface AuthContextProps {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => void;
}

const SESSION_TOKEN_KEY = 'session_token';
const SESSION_USER_KEY = 'session_user';

function getApiHost(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8787';
}

const AuthContext = createContext<AuthContextProps>({
  user: null,
  loading: false,
  login: async () => false,
  register: async () => false,
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>({
    id: 'demo-user-id',
    email: 'demo@enterprise.com',
    name: 'Demo Administrator',
    role: 'admin',
    avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=demo@enterprise.com'
  });
  const [loading, setLoading] = useState(false);

  const restoreSession = useCallback(async () => {
    const storedToken = localStorage.getItem(SESSION_TOKEN_KEY);
    const storedUser = localStorage.getItem(SESSION_USER_KEY);

    if (storedToken && storedUser) {
      try {
        const res = await fetch(`${getApiHost()}/api/auth/me`, {
          headers: { Authorization: `Bearer ${storedToken}` },
        });
        if (res.ok) {
          const data = await res.json() as { user: UserProfile };
          const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${data.user.email}`;
          setUser({ ...data.user, avatarUrl });
        } else {
          localStorage.removeItem(SESSION_TOKEN_KEY);
          localStorage.removeItem(SESSION_USER_KEY);
        }
      } catch {
        try {
          setUser(JSON.parse(storedUser));
        } catch {
          localStorage.removeItem(SESSION_USER_KEY);
        }
      }
    } else {
      setUser({
        id: 'demo-user-id',
        email: 'demo@enterprise.com',
        name: 'Demo Administrator',
        role: 'admin',
        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=demo@enterprise.com'
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    try {
      const res = await fetch(`${getApiHost()}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        setLoading(false);
        return false;
      }

      const data = await res.json() as { token: string; user: { id: string; email: string; name: string; role: string } };
      const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${data.user.email}`;
      const profile: UserProfile = { ...data.user, avatarUrl };

      localStorage.setItem(SESSION_TOKEN_KEY, data.token);
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(profile));
      setUser(profile);
      setLoading(false);
      return true;
    } catch {
      setLoading(false);
      return false;
    }
  };

  const register = async (email: string, password: string, name: string): Promise<boolean> => {
    setLoading(true);
    try {
      const res = await fetch(`${getApiHost()}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });

      if (!res.ok) {
        setLoading(false);
        return false;
      }

      const data = await res.json() as { token: string; user: { id: string; email: string; name: string; role: string } };
      const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${data.user.email}`;
      const profile: UserProfile = { ...data.user, avatarUrl };

      localStorage.setItem(SESSION_TOKEN_KEY, data.token);
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(profile));
      setUser(profile);
      setLoading(false);
      return true;
    } catch {
      setLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(SESSION_TOKEN_KEY);
    localStorage.removeItem(SESSION_USER_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

export const SignInScreen: React.FC<{ onLoginSuccess: () => void }> = ({ onLoginSuccess }) => {
  const { login, register } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');

    if (!email || !password) {
      setErr('Please fill in all required fields.');
      return;
    }

    if (isRegistering && !name) {
      setErr('Please enter your full name.');
      return;
    }

    if (password.length < 8) {
      setErr('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      let success: boolean;
      if (isRegistering) {
        success = await register(email, password, name);
      } else {
        success = await login(email, password);
      }

      if (success) {
        onLoginSuccess();
      } else {
        setErr(isRegistering ? 'Registration failed. Email may already be in use.' : 'Invalid email or password.');
      }
    } catch {
      setErr('An unexpected server error occurred. Please ensure the API is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[80vh] p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-black tracking-tight">
            {isRegistering ? 'Create Account' : 'Enterprise Access Portal'}
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            {isRegistering ? 'Register a new account to get started' : 'Sign in to your application dashboard'}
          </p>
        </div>

        {err && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold text-center" role="alert">
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegistering && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5" htmlFor="name">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={e => setName(e.target.value)}
                autoComplete="name"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5" htmlFor="email">
              Work Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5" htmlFor="password">
              Secure Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <Button type="submit" variant="primary" className="w-full py-3" disabled={submitting}>
            {submitting
              ? (isRegistering ? 'Creating Account...' : 'Authenticating...')
              : (isRegistering ? 'Create Account' : 'Sign In')}
          </Button>

          <button
            type="button"
            onClick={() => { setIsRegistering(!isRegistering); setErr(''); }}
            className="w-full text-center text-xs text-indigo-400 hover:text-indigo-300 font-semibold mt-2"
          >
            {isRegistering ? 'Already have an account? Sign in' : 'Need an account? Register'}
          </button>
        </form>
      </Card>
    </div>
  );
};
