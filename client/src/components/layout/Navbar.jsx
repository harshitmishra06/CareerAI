import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logoutUser } from '../../store/slices/authSlice.js';
import { notificationApi } from '../../services/api.js';
import {
  Cpu,
  LogOut,
  LayoutDashboard,
  LogIn,
  UserPlus,
  Sparkles,
  Zap,
  Bell,
  ArrowRight,
  Menu,
  X
} from 'lucide-react';

export default function Navbar({ latency }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const apiStatus = useSelector((state) => state.ui.apiStatus);
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dropdownRef = useRef(null);
  const headerRef = useRef(null);
  const hamburgerRef = useRef(null);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    setShowDropdown(false);
    await dispatch(logoutUser());
    navigate('/login');
  };

  // Close mobile menu and notification dropdown on browser history navigation
  useEffect(() => {
    const handlePopState = () => {
      setMobileMenuOpen(false);
      setShowDropdown(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Poll / fetch unread count when user is authenticated
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchBadge = async () => {
      try {
        const res = await notificationApi.getUnreadCount();
        if (res.data && typeof res.data.unreadCount === 'number') {
          setUnreadCount(res.data.unreadCount);
        }
      } catch {
        // Silently catch background badge error
      }
    };

    fetchBadge();
    const interval = setInterval(fetchBadge, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // Click outside listener for notification dropdown & mobile menu
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showDropdown && dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (mobileMenuOpen && headerRef.current && !headerRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };

    if (showDropdown || mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showDropdown, mobileMenuOpen]);

  // Close open overlays on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showDropdown) setShowDropdown(false);
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          hamburgerRef.current?.focus();
        }
      }
    };

    if (showDropdown || mobileMenuOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showDropdown, mobileMenuOpen]);

  const toggleDropdown = async () => {
    const nextState = !showDropdown;
    setShowDropdown(nextState);
    if (nextState) {
      setMobileMenuOpen(false);
    }

    if (nextState) {
      setLoadingNotifs(true);
      try {
        const res = await notificationApi.getNotifications({ page: 1, limit: 5 });
        setRecentNotifs(res.data || []);
        if (res.meta) {
          setUnreadCount(res.meta.unreadCount || 0);
        }
      } catch (err) {
        console.error('Failed to load recent notifications:', err);
      } finally {
        setLoadingNotifs(false);
      }
    }
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen((prev) => {
      const next = !prev;
      if (next) setShowDropdown(false);
      return next;
    });
  };

  const handleMarkAsRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await notificationApi.markAsRead(id);
      setRecentNotifs((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: new Date() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setRecentNotifs((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date() }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const dashboardPath =
    user?.role === 'recruiter' ? '/employer/dashboard' : '/dashboard';

  const statusIndicatorClass =
    apiStatus === 'connected' ? 'online' : apiStatus === 'checking' ? 'checking' : 'offline';

  const apiStatusTextFull =
    apiStatus === 'connected'
      ? `API Online (${latency ?? 5}ms)`
      : apiStatus === 'checking'
      ? 'Connecting...'
      : 'API Offline';

  const apiStatusTextCompact =
    apiStatus === 'connected'
      ? `${latency ?? 5}ms`
      : apiStatus === 'checking'
      ? '...'
      : 'Offline';

  return (
    <header ref={headerRef} className="navbar-header">
      <div className="container navbar-inner">
        {/* Brand */}
        <Link to="/" className="navbar-brand" onClick={closeMobileMenu}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'var(--grad-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(124, 58, 237, 0.5)',
              flexShrink: 0
            }}
          >
            <Cpu size={22} color="#ffffff" />
          </div>
          <span style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Career<span className="text-gradient">AI</span>
          </span>
          <span className="badge badge-primary navbar-phase-badge">
            Phase 9
          </span>
        </Link>

        {/* Center Nav Links (Desktop >= 1024px) */}
        <nav className="navbar-desktop-nav" aria-label="Primary navigation">
          <Link
            to="/jobs"
            style={{
              color: 'var(--text-secondary)',
              fontSize: '0.9rem',
              fontWeight: 500,
              textDecoration: 'none',
              transition: 'color 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              whiteSpace: 'nowrap'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
          >
            Find Jobs
          </Link>

          {isAuthenticated && user?.role === 'candidate' && (
            <>
              <Link
                to="/resumes"
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                Resumes
              </Link>
              <Link
                to="/job-matches"
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                <Zap size={14} color="#a855f7" /> Matches
              </Link>
              <Link
                to="/applications"
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                My Applications
              </Link>
              <Link
                to="/resume-analysis"
                style={{
                  color: '#c4b5fd',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'rgba(124, 58, 237, 0.15)',
                  border: '1px solid rgba(124, 58, 237, 0.35)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '20px',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(124, 58, 237, 0.25)';
                  e.currentTarget.style.borderColor = 'rgba(124, 58, 237, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(124, 58, 237, 0.15)';
                  e.currentTarget.style.borderColor = 'rgba(124, 58, 237, 0.35)';
                }}
              >
                <Sparkles size={14} color="#a855f7" /> AI Analyzer
              </Link>
            </>
          )}

          {isAuthenticated && (user?.role === 'recruiter' || user?.role === 'admin') && (
            <>
              <Link
                to="/employer/dashboard"
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                Hiring Dashboard
              </Link>
              <Link
                to="/recruiter/jobs"
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                My Jobs
              </Link>
              <Link
                to="/recruiter/company"
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  transition: 'color 0.2s',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                Company
              </Link>
            </>
          )}
        </nav>

        {/* Right Nav: API Status (Desktop), Notification Bell (All sizes), Desktop Auth Controls, Mobile Hamburger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
          {/* Desktop API Health Pill */}
          <div className="navbar-desktop-actions">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.825rem',
                padding: '0.35rem 0.85rem',
                borderRadius: 'var(--radius-full)',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--glass-border)',
                whiteSpace: 'nowrap'
              }}
            >
              <span className={`status-indicator ${statusIndicatorClass}`} />
              <span className="navbar-api-text-full" style={{ color: 'var(--text-secondary)' }}>
                {apiStatusTextFull}
              </span>
              <span className="navbar-api-text-compact" style={{ color: 'var(--text-secondary)' }}>
                {apiStatusTextCompact}
              </span>
            </div>
          </div>

          {/* Notification Bell with Responsive Dropdown (Always visible when authenticated) */}
          {isAuthenticated && user && (
            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={toggleDropdown}
                className="btn btn-glass btn-icon"
                style={{
                  padding: '0.45rem',
                  borderRadius: '8px',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title="Notifications"
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={showDropdown}
                aria-haspopup="true"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      background: '#ef4444',
                      color: '#ffffff',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 8px rgba(239, 68, 68, 0.6)'
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showDropdown && (
                <div className="card navbar-notif-dropdown" role="region" aria-label="Recent notifications">
                  {/* Dropdown Header */}
                  <div
                    className="flex-between-wrap"
                    style={{
                      padding: '0.85rem 1rem',
                      borderBottom: '1px solid var(--glass-border)',
                      gap: '0.5rem'
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      Notifications {unreadCount > 0 && `(${unreadCount})`}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary-400)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* Notification List */}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {loadingNotifs && (
                      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        Loading...
                      </div>
                    )}

                    {!loadingNotifs && recentNotifs.length === 0 && (
                      <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <Bell size={24} style={{ opacity: 0.4, margin: '0 auto 0.5rem auto' }} />
                        <div style={{ fontSize: '0.85rem' }}>No notifications</div>
                      </div>
                    )}

                    {!loadingNotifs &&
                      recentNotifs.map((n) => {
                        const isRead = n.isRead || Boolean(n.readAt);
                        return (
                          <div
                            key={n._id}
                            style={{
                              padding: '0.85rem 1rem',
                              borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                              background: isRead ? 'transparent' : 'rgba(124, 58, 237, 0.08)',
                              transition: 'background 0.2s',
                              cursor: 'pointer',
                              minWidth: 0
                            }}
                            onClick={() => {
                              if (!isRead) handleMarkAsRead(n._id);
                              setShowDropdown(false);
                              navigate('/notifications');
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                              <span
                                className="wrap-anywhere"
                                style={{
                                  fontSize: '0.85rem',
                                  fontWeight: isRead ? 500 : 700,
                                  color: isRead ? 'var(--text-secondary)' : 'var(--text-primary)',
                                  minWidth: 0
                                }}
                              >
                                {n.title}
                              </span>
                              {!isRead && (
                                <span
                                  style={{
                                    width: '7px',
                                    height: '7px',
                                    borderRadius: '50%',
                                    background: 'var(--primary-400)',
                                    flexShrink: 0
                                  }}
                                />
                              )}
                            </div>
                            <p
                              className="wrap-anywhere"
                              style={{
                                fontSize: '0.775rem',
                                color: 'var(--text-muted)',
                                marginTop: '0.2rem',
                                lineHeight: '1.35'
                              }}
                            >
                              {n.message}
                            </p>
                          </div>
                        );
                      })}
                  </div>

                  {/* Dropdown Footer */}
                  <div
                    style={{
                      padding: '0.75rem',
                      textAlign: 'center',
                      borderTop: '1px solid var(--glass-border)'
                    }}
                  >
                    <Link
                      to="/notifications"
                      onClick={() => setShowDropdown(false)}
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--primary-400)',
                        textDecoration: 'none',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      View all notifications <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Desktop Authenticated / Guest Actions (>= 1024px) */}
          {isAuthenticated && user ? (
            <div className="navbar-desktop-actions">
              {(user.role === 'recruiter' || user.role === 'admin') && (
                <Link
                  to="/recruiter/jobs/new"
                  className="btn btn-primary"
                  style={{
                    padding: '0.42rem 0.85rem',
                    fontSize: '0.825rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <span>+ Post Job</span>
                </Link>
              )}

              <Link
                to={dashboardPath}
                className="btn btn-secondary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.45rem 0.9rem',
                  fontSize: '0.85rem',
                  whiteSpace: 'nowrap'
                }}
              >
                <LayoutDashboard size={15} />
                <span>{user.name?.split(' ')[0] || 'Dashboard'}</span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    textTransform: 'uppercase',
                    color: 'var(--primary-400)',
                    fontWeight: 700
                  }}
                >
                  [{user.role}]
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-glass"
                style={{ padding: '0.45rem 0.75rem', fontSize: '0.85rem' }}
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="navbar-desktop-actions">
              <Link
                to="/login"
                className="btn btn-glass"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.45rem 0.95rem',
                  fontSize: '0.85rem',
                  whiteSpace: 'nowrap'
                }}
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.45rem 0.95rem',
                  fontSize: '0.85rem',
                  whiteSpace: 'nowrap'
                }}
              >
                <UserPlus size={15} />
                <span>Get Started</span>
              </Link>
            </div>
          )}

          {/* Mobile & Tablet Hamburger Toggle (< 1024px) */}
          <div className="navbar-mobile-controls">
            <button
              ref={hamburgerRef}
              type="button"
              onClick={toggleMobileMenu}
              className="btn-icon navbar-hamburger"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Backdrop & Drawer (< 1024px) */}
      {mobileMenuOpen && (
        <>
          <div
            className="navbar-mobile-backdrop"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
          <div
            id="mobile-nav-drawer"
            className="navbar-mobile-drawer"
            role="dialog"
            aria-label="Mobile navigation menu"
          >
            <div className="container">
              {/* Role-Based Navigation Links */}
              <nav className="navbar-mobile-section" aria-label="Mobile navigation">
                <Link to="/jobs" className="navbar-mobile-link" onClick={closeMobileMenu}>
                  Find Jobs
                </Link>

                {isAuthenticated && user?.role === 'candidate' && (
                  <>
                    <Link to="/resumes" className="navbar-mobile-link" onClick={closeMobileMenu}>
                      Resumes
                    </Link>
                    <Link to="/job-matches" className="navbar-mobile-link" onClick={closeMobileMenu}>
                      <Zap size={16} color="#a855f7" />
                      <span>Matches</span>
                    </Link>
                    <Link to="/applications" className="navbar-mobile-link" onClick={closeMobileMenu}>
                      My Applications
                    </Link>
                    <Link
                      to="/resume-analysis"
                      className="navbar-mobile-link navbar-mobile-link-ai"
                      onClick={closeMobileMenu}
                    >
                      <Sparkles size={16} color="#a855f7" />
                      <span>AI Analyzer</span>
                    </Link>
                  </>
                )}

                {isAuthenticated && (user?.role === 'recruiter' || user?.role === 'admin') && (
                  <>
                    <Link to="/employer/dashboard" className="navbar-mobile-link" onClick={closeMobileMenu}>
                      Hiring Dashboard
                    </Link>
                    <Link to="/recruiter/jobs" className="navbar-mobile-link" onClick={closeMobileMenu}>
                      My Jobs
                    </Link>
                    <Link to="/recruiter/company" className="navbar-mobile-link" onClick={closeMobileMenu}>
                      Company
                    </Link>
                  </>
                )}
              </nav>

              <div className="navbar-mobile-divider" />

              {/* Role-Based Actions */}
              {isAuthenticated && user ? (
                <div className="navbar-mobile-section" style={{ gap: '0.6rem' }}>
                  {(user.role === 'recruiter' || user.role === 'admin') && (
                    <Link
                      to="/recruiter/jobs/new"
                      className="btn btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={closeMobileMenu}
                    >
                      + Post Job
                    </Link>
                  )}

                  <Link
                    to={dashboardPath}
                    className="btn btn-secondary"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={closeMobileMenu}
                  >
                    <LayoutDashboard size={16} />
                    <span>{user.name?.split(' ')[0] || 'Dashboard'}</span>
                    <span
                      style={{
                        fontSize: '0.725rem',
                        textTransform: 'uppercase',
                        color: 'var(--primary-400)',
                        fontWeight: 700
                      }}
                    >
                      [{user.role}]
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn btn-glass"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <LogOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="navbar-mobile-section" style={{ gap: '0.6rem' }}>
                  <Link
                    to="/login"
                    className="btn btn-glass"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={closeMobileMenu}
                  >
                    <LogIn size={16} />
                    <span>Sign In</span>
                  </Link>
                  <Link
                    to="/register"
                    className="btn btn-primary"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={closeMobileMenu}
                  >
                    <UserPlus size={16} />
                    <span>Get Started</span>
                  </Link>
                </div>
              )}

              <div className="navbar-mobile-divider" />

              {/* API Status inside Mobile Drawer */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  fontSize: '0.825rem',
                  padding: '0.5rem 0.85rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--glass-border)'
                }}
              >
                <span className={`status-indicator ${statusIndicatorClass}`} />
                <span style={{ color: 'var(--text-secondary)' }}>
                  {apiStatusTextFull}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
