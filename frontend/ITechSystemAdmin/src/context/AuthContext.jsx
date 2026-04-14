import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

const API_BASE = `${import.meta.env.VITE_API_URL}/admin`;

const getStoredAdmin = () => {
  try {
    const admin = localStorage.getItem('admin');
    return admin ? JSON.parse(admin) : null;
  } catch {
    return null;
  }
};

const saveAdmin = (adminData) => {
  localStorage.setItem('admin', JSON.stringify(adminData));
};

const clearAdmin = () => {
  localStorage.removeItem('admin');
};

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const storedAdmin = getStoredAdmin();
    if (storedAdmin) {
      setAdmin(storedAdmin);
    }
    setLoading(false);
  }, []);

  // Listen for logout events from other tabs or API errors
  useEffect(() => {
    const handleLogout = () => {
      setAdmin(null);
      clearAdmin();
    };

    window.addEventListener('auth-logout', handleLogout);
    return () => window.removeEventListener('auth-logout', handleLogout);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_BASE}/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Invalid response from server');
      }

      if (response.status === 401) {
        throw new Error('Invalid email or password');
      }

      if (!response.ok || data.status === 0 || data.success === false) {
        throw new Error(data.message || 'Login failed');
      }

      if (data.status === 1 || data.success === true) {
        const userData = data.data || data.user || data;
        const adminId = userData.user_id || userData.id || userData.admin_id || 'admin';

        const adminData = {
          id: adminId,
          name: userData.fullName || userData.name || userData.username || 'Admin',
          email: userData.email || email,
          token: userData.token || 'session-token',
          avatar: '👤',
        };

        setAdmin(adminData);
        saveAdmin(adminData);
        return { success: true };
      } else {
        throw new Error(data.message || 'Login failed');
      }
    } catch (error) {
      return { success: false, message: error.message || 'Server error' };
    }
  };

  const logout = () => {
    setAdmin(null);
    clearAdmin();
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
