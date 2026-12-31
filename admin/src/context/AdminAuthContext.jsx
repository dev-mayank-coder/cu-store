import React, { createContext, useContext, useState, useEffect } from 'react';
import { sha256Hex, ROLE_HASHES } from '../utils/security';

const AdminAuthContext = createContext(null);

const ADMIN_CREDENTIALS = {
  validIds: ['admin', 'admin@cu-store.in', 'manager', 'manager@cu-store.in', 'cu-manager'],
  userData: {
    id: "usr_admin_01",
    name: "CU Store Admin",
    uid: "ADMIN",
    email: "admin@example.com",
    role: "admin",
    phone: "",
    department: "Central University Operations"
  }
};

export function AdminAuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cu_admin_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.role === 'admin') return parsed;
      }
    } catch { /* ignore */ }
    return null;
  });

  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('cu_admin_session', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('cu_admin_session');
    }
  }, [currentUser]);

  const login = async (username, password) => {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    const isAdminId = ADMIN_CREDENTIALS.validIds.includes(cleanUser);

    if (!isAdminId) {
      const err = "Invalid administrator user name.";
      setAuthError(err);
      return { success: false, error: err };
    }

    // 1. Try server-side cryptographic authentication first
    try {
      const baseUrl = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
      const res = await fetch(`${baseUrl}/api/auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'admin', password: cleanPass, username: cleanUser }),
        signal: AbortSignal.timeout(3500)
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.token) {
          try {
            sessionStorage.setItem('cu_auth_token', data.token);
            localStorage.setItem('cu_auth_token', data.token);
          } catch { /* ignore */ }

          const adminUser = { ...ADMIN_CREDENTIALS.userData, token: data.token };
          setCurrentUser(adminUser);
          setAuthError(null);
          return { success: true };
        }
      } else if (res.status === 401) {
        const err = "Invalid password for administrator.";
        setAuthError(err);
        return { success: false, error: err };
      }
    } catch {
      // Backend offline: fallback to optional VITE_ADMIN_PASSWORD_HASH check
    }

    // 2. Optional client-side hash fallback (only when VITE_ADMIN_PASSWORD_HASH is configured)
    const passHash = await sha256Hex(cleanPass);
    const isPasswordValid = Boolean(ROLE_HASHES.admin) && passHash === ROLE_HASHES.admin;

    if (isPasswordValid) {
      try {
        sessionStorage.setItem('cu_auth_token', ROLE_HASHES.admin);
        localStorage.setItem('cu_auth_token', ROLE_HASHES.admin);
      } catch { /* ignore */ }

      const adminUser = { ...ADMIN_CREDENTIALS.userData, token: ROLE_HASHES.admin };
      setCurrentUser(adminUser);
      setAuthError(null);
      return { success: true };
    }

    const err = ROLE_HASHES.admin
      ? "Invalid manager / administrator password."
      : "Authentication server unavailable and VITE_ADMIN_PASSWORD_HASH is not configured.";
    setAuthError(err);
    return { success: false, error: err };
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('cu_admin_session');
      localStorage.removeItem('cu_auth_token');
      sessionStorage.removeItem('cu_auth_token');
    } catch { /* ignore */ }
    setAuthError(null);
  };

  return (
    <AdminAuthContext.Provider value={{
      isAuthenticated: Boolean(currentUser && currentUser.role === 'admin'),
      currentUser,
      login,
      logout,
      authError,
      setAuthError
    }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
