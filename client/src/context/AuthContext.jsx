import { createContext, useContext, useState } from 'react';
import api from '../api/axios';

/**
 * Auth state for the whole app: who is logged in, plus login,
 * register and logout functions. The user (with JWT) is saved in
 * localStorage so a page refresh does not log the student out.
 */
const AuthContext = createContext(null);

function loadSavedUser() {
  try {
    return JSON.parse(localStorage.getItem('studytrack-user'));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadSavedUser);

  function saveUser(data) {
    localStorage.setItem('studytrack-user', JSON.stringify(data));
    setUser(data);
  }

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    saveUser(data);
    return data;
  }

  async function register(name, email, password) {
    const { data } = await api.post('/auth/register', { name, email, password });
    saveUser(data);
    return data;
  }

  function logout() {
    localStorage.removeItem('studytrack-user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Small hook so components can write: const { user, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
