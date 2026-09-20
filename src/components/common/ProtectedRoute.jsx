import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { isManagerAuthenticated, isAdminAuthenticated, login } = useAuth();
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const requiresAdmin = allowedRoles.includes('admin') && allowedRoles.length === 1;
  const requiresManager = allowedRoles.includes('manager') || allowedRoles.includes('admin');

  const isAuthorized = requiresAdmin ? isAdminAuthenticated : requiresManager ? isManagerAuthenticated : false;

  if (!isAuthorized) {
    const handleUnlock = async (e) => {
      e.preventDefault();
      setError('');
      setIsSubmitting(true);

      try {
        const res = await login(usernameInput, passwordInput);
        setIsSubmitting(false);

        if (!res.success) {
          setError(res.error || 'Invalid user name or password.');
          return;
        }

        // Check if role is sufficient
        if (requiresAdmin && res.role !== 'admin') {
          setError('Super Administrator privileges required.');
        } else if (requiresManager && res.role !== 'manager' && res.role !== 'admin') {
          setError('Manager privileges required.');
        }
      } catch (err) {
        setIsSubmitting(false);
        setError('Authentication service error. Please try again.');
      }
    };

    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-8 relative">
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-900/95 border border-slate-800 text-center space-y-5 shadow-2xl backdrop-blur-xl">
          <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto shadow-lg ${
            requiresAdmin
              ? 'bg-purple-500/10 text-purple-400 border-purple-500/30 shadow-purple-500/10'
              : 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-blue-500/10'
          }`}>
            <Lock className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-black text-white">
              {requiresAdmin ? 'Master Administrator Access Gate' : 'Hostel Manager Console Access'}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {requiresAdmin 
                ? 'Strictly restricted. Enter Master Admin credentials to access operations, pricing, and system controls.'
                : 'Enter your staff user name and password to unlock this console.'
              }
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-400 text-left">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Clean User Name & Password Form */}
          <form onSubmit={handleUnlock} className="space-y-3.5 pt-1 text-left">
            <div>
              <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                User Name
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder={requiresAdmin ? "Enter admin user name (e.g. superadmin)" : "Enter user name"}
                className={`w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none ${
                  requiresAdmin ? 'focus:border-purple-500 focus:ring-1 focus:ring-purple-500' : 'focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
                }`}
                autoFocus
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                className={`w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none font-mono ${
                  requiresAdmin ? 'focus:border-purple-500 focus:ring-1 focus:ring-purple-500' : 'focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer mt-1 ${
                requiresAdmin
                  ? 'bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-slate-950 shadow-purple-500/25'
                  : 'bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-slate-950 shadow-blue-500/20'
              }`}
            >
              <span>{isSubmitting ? 'Verifying...' : requiresAdmin ? 'Authorize Admin Vault' : 'Unlock & Proceed'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Return link */}
          <div className="pt-2 border-t border-slate-800/80">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Student Store</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
