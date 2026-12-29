import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/api.js';
import { useLanguage } from './LanguageContext.jsx';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setLanguage } = useLanguage();

  useEffect(() => {
    const token = localStorage.getItem('yi_token');
    if (!token) {
      setLoading(false);
      return;
    }

    authService
      .me()
      .then((u) => {
        setUser(u);
        if (u?.preferredLanguage) {
          setLanguage(u.preferredLanguage, false);
        }
      })
      .catch(() => {
        localStorage.removeItem('yi_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const data = await authService.login({ email, password });
    localStorage.setItem('yi_token', data.token);
    setUser(data.user);
    if (data.user?.preferredLanguage) {
      await setLanguage(data.user.preferredLanguage, false);
    }
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('yi_token', data.token);
    setUser(data.user);
    if (data.user?.preferredLanguage) {
      await setLanguage(data.user.preferredLanguage, false);
    }
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('yi_token');
    setUser(null);
  };

  const refreshUser = async () => {
    const u = await authService.me();
    setUser(u);
    return u;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
