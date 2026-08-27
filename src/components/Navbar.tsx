import React from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { ViewMode } from '../types';
import {
  BookOpen,
  Sparkles,
  BarChart3,
  Lightbulb,
  Flame,
  Plus,
  LogIn,
  LogOut,
  ShieldCheck,
  Compass,
} from 'lucide-react';

interface NavbarProps {
  user: User | null;
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  onNewEntry: () => void;
  streakCount: number;
  entryCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  currentView,
  onViewChange,
  onNewEntry,
  streakCount,
  entryCount,
}) => {
  const [isSigningIn, setIsSigningIn] = React.useState(false);
  const [showProfileMenu, setShowProfileMenu] = React.useState(false);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error('Google Sign-In failed:', error);
      if (error.code !== 'auth/popup-closed-by-user') {
        alert('Authentication failed: ' + (error.message || 'Please try again.'));
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setShowProfileMenu(false);
    } catch (error) {
      console.error('Sign-Out error:', error);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-3">
            <button
              id="brand-logo-btn"
              onClick={() => onViewChange('journal')}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-slate-900 via-indigo-950 to-slate-800 flex items-center justify-center text-white shadow-sm ring-1 ring-slate-900/10 group-hover:scale-105 transition-transform">
                <Compass className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-900 tracking-tight text-lg">
                    Reflection Journal
                  </span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                    AI Powered
                  </span>
                </div>
                <p className="text-xs text-slate-500 hidden sm:block">
                  Personal Mindful Journal &amp; Socratic AI Insights
                </p>
              </div>
            </button>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              id="nav-tab-journal"
              onClick={() => onViewChange('journal')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                currentView === 'journal'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Entries</span>
              {entryCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-xs bg-slate-100 text-slate-700 border border-slate-300">
                  {entryCount}
                </span>
              )}
            </button>

            <button
              id="nav-tab-analytics"
              onClick={() => onViewChange('analytics')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                currentView === 'analytics'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <span>Mood &amp; Trends</span>
            </button>

            <button
              id="nav-tab-digest"
              onClick={() => onViewChange('digest')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                currentView === 'digest'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>AI Digest</span>
            </button>

            <button
              id="nav-tab-prompts"
              onClick={() => onViewChange('prompts')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                currentView === 'prompts'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lightbulb className="w-4 h-4 text-emerald-600" />
              <span>Inspiration</span>
            </button>
          </nav>

          {/* Right Action Tools & Auth */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Reflection Streak Indicator */}
            <div
              id="streak-indicator-pill"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-xl text-xs font-semibold"
              title={`${streakCount} day active reflection streak`}
            >
              <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
              <span>{streakCount} {streakCount === 1 ? 'Day' : 'Days'}</span>
            </div>

            {/* Write Reflection CTA */}
            <button
              id="header-new-reflection-btn"
              onClick={onNewEntry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-medium shadow-sm transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Write Entry</span>
              <span className="sm:hidden">Write</span>
            </button>

            {/* Auth Button / Profile Menu */}
            {user ? (
              <div className="relative">
                <button
                  id="user-profile-menu-btn"
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 transition-colors border border-transparent hover:border-slate-200"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-lg object-cover ring-1 ring-slate-300"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                      {(user.displayName || user.email || 'U')[0].toUpperCase()}
                    </div>
                  )}
                </button>

                {showProfileMenu && (
                  <div
                    id="user-profile-dropdown"
                    className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-3 px-3 z-50 animate-in fade-in zoom-in-95"
                  >
                    <div className="px-2 py-2 border-b border-slate-100 mb-2">
                      <p className="font-semibold text-slate-900 text-sm truncate">
                        {user.displayName || 'Journal Author'}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Isolated Cloud Firestore Vault</span>
                      </div>
                    </div>

                    <button
                      id="profile-signout-btn"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                id="header-google-signin-btn"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs sm:text-sm font-medium transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isSigningIn ? 'Connecting...' : 'Google Sign In'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-slate-100 text-xs">
          <button
            onClick={() => onViewChange('journal')}
            className={`flex flex-col items-center gap-1 py-1 px-2 ${
              currentView === 'journal' ? 'text-indigo-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Entries</span>
          </button>
          <button
            onClick={() => onViewChange('analytics')}
            className={`flex flex-col items-center gap-1 py-1 px-2 ${
              currentView === 'analytics' ? 'text-indigo-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Trends</span>
          </button>
          <button
            onClick={() => onViewChange('digest')}
            className={`flex flex-col items-center gap-1 py-1 px-2 ${
              currentView === 'digest' ? 'text-indigo-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Digest</span>
          </button>
          <button
            onClick={() => onViewChange('prompts')}
            className={`flex flex-col items-center gap-1 py-1 px-2 ${
              currentView === 'prompts' ? 'text-indigo-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>Prompts</span>
          </button>
        </div>
      </div>
    </header>
  );
};
