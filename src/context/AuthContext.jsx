import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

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

  const loginAsStudent = (customData = {}) => {
    setCurrentUser({ ...GUEST_STUDENT, ...customData, role: 'student' });
    setAuthError(null);
  };

  const logout = () => {
    setCurrentUser(GUEST_STUDENT);
    try {
      localStorage.removeItem('cu_auth_user');
      localStorage.removeItem('cu_auth_token');
      sessionStorage.removeItem('cu_auth_token');
    } catch { /* ignore */ }
    setAuthError(null);
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      user: currentUser,
      role: 'student',
      loginAsStudent,
      logout,
      authError,
      setAuthError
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
