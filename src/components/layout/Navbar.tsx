import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  Moon,
  Sun,
  Users,
  Layers,
  RotateCcw,
  UserCheck,
  LogIn,
  LogOut,
  Database,
  HardDrive,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    isDarkMode,
    toggleDarkMode,
    resetDemoData,
    groups,
    currentUserId,
    setCurrentUser,
    isSupabase,
    authUser,
    openAuthModal,
    signOut,
  } = useApp();
  const location = useLocation();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Collect all unique members across groups for profile switcher in local mode
  const allMembers = Array.from(
    new Map(
      groups.flatMap((g) => g.members).map((m) => [m.id, m])
    ).values()
  );

  const currentUser = allMembers.find((m) => m.id === currentUserId) || {
    id: currentUserId,
    name: authUser?.user_metadata?.full_name || authUser?.email?.split('@')[0] || 'You (Rahul)',
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo & Navigation */}
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-bold text-xl text-slate-900 dark:text-white tracking-tight group"
          >
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-indigo-400 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
              <span className="text-lg">💸</span>
            </div>
            <span className="font-extrabold bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
              Crewcash
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                location.pathname === '/' || location.pathname.startsWith('/groups')
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Layers className="h-4 w-4" />
              Groups
            </Link>
            <Link
              to="/friends"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                location.pathname === '/friends'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Users className="h-4 w-4" />
              Friends View
            </Link>
          </nav>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Backend Mode Indicator Badge */}
          <div
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
              isSupabase
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
            }`}
            title={
              isSupabase
                ? 'Connected to Supabase PostgreSQL Database'
                : 'Running in LocalStorage Mode (No Supabase keys detected)'
            }
          >
            {isSupabase ? (
              <>
                <Database className="h-3 w-3" />
                <span>Supabase Live</span>
              </>
            ) : (
              <>
                <HardDrive className="h-3 w-3" />
                <span>Local Mode</span>
              </>
            )}
          </div>

          {/* User Profile / Auth Area */}
          {isSupabase ? (
            authUser ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
                >
                  <div className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">
                    {(authUser.user_metadata?.full_name || authUser.email || 'U')[0].toUpperCase()}
                  </div>
                  <span className="max-w-[110px] truncate">
                    {authUser.user_metadata?.full_name || authUser.email?.split('@')[0]}
                  </span>
                </button>

                {showUserDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowUserDropdown(false)}
                    />
                    <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50 text-xs">
                      <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                        <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {authUser.user_metadata?.full_name || 'Crew Member'}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">{authUser.email}</p>
                      </div>
                      <button
                        onClick={async () => {
                          setShowUserDropdown(false);
                          await signOut();
                        }}
                        className="w-full text-left px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 mt-1"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                onClick={() => openAuthModal('login')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )
          ) : (
            /* Local Mode: Persona Switcher */
            <div className="relative">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
                title="Switch active user persona"
              >
                <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                <span className="max-w-[100px] truncate">{currentUser.name}</span>
              </button>

              {showUserDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowUserDropdown(false)}
                  />
                  <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50 text-xs">
                    <div className="px-3 py-1.5 font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-[10px]">
                      Viewing app as:
                    </div>
                    {allMembers.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setCurrentUser(m.id);
                          setShowUserDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
                          m.id === currentUserId
                            ? 'font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="truncate">{m.name}</span>
                        {m.id === currentUserId && (
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Reset Demo Data (Local mode only) */}
          {!isSupabase && (
            <button
              onClick={() => {
                if (window.confirm('Reset all data back to the original demo state?')) {
                  resetDemoData();
                }
              }}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              title="Reset Demo Data"
              aria-label="Reset demo data"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}

          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle dark mode"
          >
            {isDarkMode ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
