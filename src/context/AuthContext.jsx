import React, { createContext, useContext, useState, useEffect } from 'react';
import { sha256Hex, ROLE_HASHES } from '../utils/security';

const AuthContext = createContext(null);

const CREDENTIALS = {
  manager: {
    validIds: ['01-manager', 'staff-902', 'manager@cu-store.in', 'gurpreet', 'mayank', 'manager'],
    userData: {
      id: "usr_manager_01",
      name: "Hostel Manager",
      uid: "01-MANAGER",
      email: "manager@cu-store.in",
      role: "manager",
      phone: "+91 98123 45678",
      assignedHostels: ["Zakir A", "Zakir B", "Zakir C", "Zakir D", "NC 1", "NC 2", "NC 3", "NC 4", "NC 5", "NC 6", "NC 11"],
      hubLocation: "Block 1 Ground Floor Hub"
    }
  },
  admin: {
    validIds: ['superadmin', 'admin-001', 'admin@cu-store.in', 'sandeep', 'admin'],
    userData: {
      id: "usr_admin_01",
      name: "Super Administrator",
      uid: "GODMODE",
      email: "admin@cu-store.in",
      role: "admin",
      phone: "+91 99880 01122",
      department: "Central University Operations"
    }
  }
};

const GUEST_STUDENT = {
  id: null,
  name: "",
  uid: "",
  email: "",
  role: "student",
  phone: "",
  hostel: "",
  room: "",
  department: ""
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('cu_auth_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          // If legacy dummy student data was saved, reset to guest
          if (parsed.uid === '21BCS10452' && parsed.role === 'student') {
            localStorage.removeItem('cu_auth_user');
            return GUEST_STUDENT;
          }
          return parsed;
        }
      } catch {
        /* ignore */
      }
    }
    return GUEST_STUDENT;
  });

  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (currentUser && currentUser.id) {
      localStorage.setItem('cu_auth_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('cu_auth_user');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cu-auth-user-changed', { detail: { user: currentUser } }));
    }
  }, [currentUser]);

  // Unified cryptographic login verification using server-side HMAC tokens & SHA-256 hashes
  const login = async (username, password) => {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    const isManagerId = cleanUser === '01-manager' || CREDENTIALS.manager.validIds.includes(cleanUser);
    const isAdminId = cleanUser === 'superadmin' || CREDENTIALS.admin.validIds.includes(cleanUser);

    if (isManagerId || isAdminId) {
      const targetRole = isAdminId ? 'admin' : 'manager';

      // 1. Try server-side cryptographic authentication first
      try {
        const baseUrl = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
        const res = await fetch(`${baseUrl}/api/auth/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: targetRole, password: cleanPass, username: cleanUser }),
          signal: AbortSignal.timeout(3500)
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.token) {
            try {
              sessionStorage.setItem('cu_auth_token', data.token);
              localStorage.setItem('cu_auth_token', data.token);
            } catch { /* ignore */ }

            if (targetRole === 'admin') {
              setCurrentUser({ ...CREDENTIALS.admin.userData, name: "Super Administrator", uid: "GODMODE" });
              setAuthError(null);
              return { success: true, role: 'admin', redirect: '/admin' };
            } else {
              setCurrentUser({
                ...CREDENTIALS.manager.userData,
                name: cleanUser === '01-manager' ? "Hostel Manager" : "Mayank (Hostel Manager)",
                uid: cleanUser.toUpperCase()
              });
              setAuthError(null);
              return { success: true, role: 'manager', redirect: '/manager' };
            }
          }
        } else if (res.status === 401) {
          const err = "Invalid user name or password.";
          setAuthError(err);
          return { success: false, error: err };
        } else if (res.status === 429) {
          const err = "Too many login attempts. Please wait 1 minute.";
          setAuthError(err);
          return { success: false, error: err };
        }
      } catch {
        // Backend offline or unreachable, fall back to Web Crypto SHA-256 verification
      }

      // 2. Client-side Web Crypto SHA-256 fallback (Preview mode)
      const passHash = await sha256Hex(cleanPass);
      const expectedHash = ROLE_HASHES[targetRole];

      if (passHash === expectedHash) {
        try {
          sessionStorage.setItem('cu_auth_token', expectedHash);
          localStorage.setItem('cu_auth_token', expectedHash);
        } catch { /* ignore */ }

        if (targetRole === 'admin') {
          setCurrentUser({ ...CREDENTIALS.admin.userData, name: "Super Administrator", uid: "GODMODE" });
          setAuthError(null);
          return { success: true, role: 'admin', redirect: '/admin' };
        } else {
          setCurrentUser({
            ...CREDENTIALS.manager.userData,
            name: cleanUser === '01-manager' ? "Hostel Manager" : "Mayank (Hostel Manager)",
            uid: cleanUser.toUpperCase()
          });
          setAuthError(null);
          return { success: true, role: 'manager', redirect: '/manager' };
        }
      }

      const err = "Invalid user name or password.";
      setAuthError(err);
      return { success: false, error: err };
    }

    // Student Login for any student UID / username
    if (cleanUser) {
      const isPhone = cleanUser.replace(/\D/g, '').length === 10;
      const studentPhone = isPhone ? cleanUser.replace(/\D/g, '').slice(-10) : '';
      const studentUid = isPhone ? '' : cleanUser.toUpperCase();

      loginAsStudent({
        id: `usr_${cleanUser.replace(/[^a-zA-Z0-9]/g, '')}`,
        uid: studentUid || cleanUser.toUpperCase(),
        name: username.trim(),
        phone: studentPhone
      });
      setAuthError(null);
      return { success: true, role: 'student', redirect: '/orders' };
    }

    const err = "Please enter user name and password.";
    setAuthError(err);
    return { success: false, error: err };
  };

  // Authenticate Manager cryptographically
  const authenticateManager = async (identifier, password) => {
    return login(identifier || '01-manager', password);
  };

  // Authenticate Super Admin cryptographically
  const authenticateAdmin = async (identifier, password) => {
    return login(identifier || 'superadmin', password);
  };

  // Switch to student view or logout privileged sessions
  const logout = () => {
    setCurrentUser(GUEST_STUDENT);
    try {
      localStorage.removeItem('cu_auth_user');
      localStorage.removeItem('cu_auth_token');
      sessionStorage.removeItem('cu_auth_token');
    } catch { /* ignore */ }
    setAuthError(null);
  };

  const loginAsStudent = (customData = {}) => {
    setCurrentUser({ ...GUEST_STUDENT, ...customData, role: 'student' });
    setAuthError(null);
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      user: currentUser,
      role: currentUser?.role || 'student',
      isManagerAuthenticated: currentUser?.role === 'manager' || currentUser?.role === 'admin',
      isAdminAuthenticated: currentUser?.role === 'admin',
      login,
      authenticateManager,
      authenticateAdmin,
      loginAsStudent,
      logout,
      authError,
      setAuthError,
      CREDENTIALS
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
