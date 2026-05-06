import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const NAV_LINKS = [
  { path: '/dashboard', label: 'Dashboard', icon: 'grid-outline' },
  { path: '/upload', label: 'Resume', icon: 'document-text-outline' },
  { path: '/jobs', label: 'Jobs', icon: 'briefcase-outline' },
  { path: '/insights', label: 'Insights', icon: 'bar-chart-outline' },
];

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
  };

  // Don't show navbar on auth pages
  if (!user) return null;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {/* Logo */}
        <Link to="/dashboard" className="navbar-logo">
          <ion-icon name="locate-outline" class="logo-icon" />
          <span className="logo-text">Job<span className="logo-accent">Scope</span></span>
        </Link>

        {/* Desktop nav links */}
        <nav className="navbar-links">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              <ion-icon name={link.icon} class="nav-icon" />
              {link.label}
            </Link>
          ))}
        </nav>

        {/* User menu */}
        <div className="navbar-user">
          <div className="user-avatar" title={user.name}>
            {user.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="user-info">
            <span className="user-name">{user.name}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout} id="logout-btn">
            Sign Out
          </button>
        </div>

        {/* Mobile hamburger */}
        <button
          className="hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          id="mobile-menu-btn"
        >
          <span className={`ham-line ${menuOpen ? 'open' : ''}`} />
          <span className={`ham-line ${menuOpen ? 'open' : ''}`} />
          <span className={`ham-line ${menuOpen ? 'open' : ''}`} />
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="mobile-menu animate-slide-up">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`mobile-nav-link ${location.pathname === link.path ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <ion-icon name={link.icon} class="nav-icon" /> {link.label}
            </Link>
          ))}
          <button className="btn btn-danger btn-full" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
