import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Dark mode: the chosen theme is saved in localStorage and applied
 * as data-theme="dark" on the <html> element. The CSS file defines
 * colour variables for light mode and overrides them for dark mode.
 */
function initialTheme() {
  return localStorage.getItem('studytrack-theme') === 'dark' ? 'dark' : 'light';
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('studytrack-theme', theme);
  }, [theme]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        StudyTrack
      </Link>
      <nav>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
        </button>
        {user ? (
          <>
            <span className="nav-user">Hi, {user.name}</span>
            <button type="button" className="btn btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="nav-link">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
