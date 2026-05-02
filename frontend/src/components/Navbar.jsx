import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  HiCalendar, HiMenu, HiX, HiLogout, HiPlus, HiHome, HiViewGrid
} from 'react-icons/hi';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/dashboard" className="navbar-brand">
          <span className="navbar-logo"><HiCalendar /></span>
          <span className="navbar-title">MeetSync</span>
        </Link>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <Link
            to="/dashboard"
            className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            <HiHome /> Dashboard
          </Link>
          <Link
            to="/meetings"
            className={`nav-link ${isActive('/meetings') ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            <HiViewGrid /> Meetings
          </Link>
          <Link
            to="/meetings/create"
            className="btn btn-primary btn-sm"
            onClick={() => setMenuOpen(false)}
          >
            <HiPlus /> New Meeting
          </Link>
        </div>

        <div className="navbar-right">
          {user && (
            <>
              <div className="user-avatar">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <span className="user-name">{user.name}</span>
              <button className="btn btn-outline btn-sm" onClick={handleLogout} id="logout-btn">
                <HiLogout /> Logout
              </button>
            </>
          )}
          <button
            className="hamburger"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <HiX /> : <HiMenu />}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
