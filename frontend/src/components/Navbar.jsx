import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, CheckSquare, FolderGit2, LogOut, User as UserIcon } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  if (!user) return null;

  return (
    <header className="navbar-container glass-panel">
      <div className="navbar-inner flex-between">
        <Link to="/" className="navbar-brand">
          <div className="brand-logo">TM</div>
          <span className="brand-name">TaskSphere</span>
        </Link>

        <nav className="navbar-nav">
          <Link
            to="/"
            className={`nav-link ${isActive('/') ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </Link>
          <Link
            to="/my-tasks"
            className={`nav-link ${isActive('/my-tasks') ? 'active' : ''}`}
          >
            <CheckSquare size={18} />
            <span>My Tasks</span>
          </Link>
          <Link
            to="/projects"
            className={`nav-link ${isActive('/projects') ? 'active' : ''}`}
          >
            <FolderGit2 size={18} />
            <span>Projects</span>
          </Link>
        </nav>

        <div className="navbar-profile flex-center">
          <div className="profile-info">
            <span className="profile-name">{user.name}</span>
            <span className="profile-email">{user.email}</span>
          </div>
          <div className="profile-avatar flex-center">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} />
            ) : (
              <UserIcon size={18} />
            )}
          </div>
          <button onClick={handleLogout} className="btn-logout" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
