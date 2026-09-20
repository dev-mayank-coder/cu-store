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
  }, [currentUser]);

  // Unified cryptographic login verification using SHA-256 hashes
  const login = async (username, password) => {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();
    const passHash = await sha256Hex(cleanPass);

    // Manager Login: checks SHA-256 hash
    if (
      (cleanUser === '01-manager' || CREDENTIALS.manager.validIds.includes(cleanUser)) &&
      passHash === ROLE_HASHES.manager
    ) {
      setCurrentUser({
        ...CREDENTIALS.manager.userData,
        name: cleanUser === '01-manager' ? "Hostel Manager" : "Mayank (Hostel Manager)",
        uid: cleanUser.toUpperCase()
      });
      setAuthError(null);
      return { success: true, role: 'manager', redirect: '/manager' };
    }

    // Super Admin Login: checks SHA-256 hash
    if (
      (cleanUser === 'superadmin' || CREDENTIALS.admin.validIds.includes(cleanUser)) &&
      passHash === ROLE_HASHES.admin
    ) {
      setCurrentUser({
        ...CREDENTIALS.admin.userData,
        name: "Super Administrator",
        uid: "GODMODE"
      });
      setAuthError(null);
      return { success: true, role: 'admin', redirect: '/admin' };
    }

    // If attempting manager/admin credentials with incorrect password
    if (cleanUser === '01-manager' || cleanUser === 'superadmin' || cleanUser === 'manager' || cleanUser === 'admin') {
      const err = "Invalid user name or password.";
      setAuthError(err);
      return { success: false, error: err };
    }

    // Student Login for any student UID / username
    if (cleanUser) {
      loginAsStudent({ uid: username.trim().toUpperCase(), name: username.trim() });
      setAuthError(null);
      return { success: true, role: 'student', redirect: '/' };
    }

    const err = "Please enter user name and password.";
    setAuthError(err);
    return { success: false, error: err };
  };

  // Authenticate Manager cryptographically
  const authenticateManager = async (identifier, password) => {
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();
    const passHash = await sha256Hex(cleanPass);

    if (passHash === ROLE_HASHES.manager) {
      setCurrentUser({
        ...CREDENTIALS.manager.userData,
        name: "Hostel Manager",
        uid: cleanId ? cleanId.toUpperCase() : "01-MANAGER"
      });
      setAuthError(null);
      return { success: true };
    } else {
      const err = "Invalid Manager credentials.";
      setAuthError(err);
      return { success: false, error: err };
    }
  };

  // Authenticate Super Admin cryptographically
  const authenticateAdmin = async (identifier, password) => {
    const cleanPass = (password || '').trim();
    const passHash = await sha256Hex(cleanPass);

    if (passHash === ROLE_HASHES.admin) {
      setCurrentUser(CREDENTIALS.admin.userData);
      setAuthError(null);
      return { success: true };
    } else {
      const err = "Invalid SuperAdmin credentials.";
      setAuthError(err);
      return { success: false, error: err };
    }
  };

  // Switch to student view or logout privileged sessions
  const logout = () => {
    setCurrentUser(GUEST_STUDENT);
    localStorage.removeItem('cu_auth_user');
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
