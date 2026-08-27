import React from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { ShieldCheck, Lock, LogIn, Sparkles } from 'lucide-react';

interface AuthBannerProps {
  onSignInClick?: () => void;
}

export const AuthBanner: React.FC<AuthBannerProps> = () => {
  const [isSigningIn, setIsSigningIn] = React.useState(false);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user') {
        alert('Authentication failed: ' + (err.message || 'Please try again.'));
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 text-white shadow-sm mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="p-2.5 bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded-2xl shrink-0 mt-0.5">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold tracking-tight text-white">
              Connect Your Isolated Firestore Vault
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              Zero-Trust Isolated
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
            Sign in with your Google Account to encrypt and synchronize your personal reflection journal across all your devices securely under your private UID.
          </p>
        </div>
      </div>

      <button
        id="auth-banner-signin-btn"
        onClick={handleGoogleSignIn}
        disabled={isSigningIn}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-900 hover:bg-slate-100 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 shrink-0 whitespace-nowrap"
      >
        <LogIn className="w-4 h-4 text-indigo-600" />
        <span>{isSigningIn ? 'Connecting...' : 'Sign In with Google'}</span>
      </button>
    </div>
  );
};
