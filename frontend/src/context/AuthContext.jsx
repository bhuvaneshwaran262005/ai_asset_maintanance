import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('am_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('am_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('am_token')));

  const saveSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('am_token', nextToken);
    localStorage.setItem('am_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('am_token');
    localStorage.removeItem('am_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('am_token')) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data.success) {
        localStorage.setItem('am_user', JSON.stringify(data.data));
        setUser(data.data);
        return data.data;
      }
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
    return null;
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    saveSession(data.data.token, data.data.user);
    return data.data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    saveSession(data.data.token, data.data.user);
    return data.data.user;
  };

  const updateUserLocal = (updatedUser) => {
    localStorage.setItem('am_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>

  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
