import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useStaffAuth } from '../../context/StaffAuthContext';
import { useToast } from '../../context/ToastContext';

export default function RestaurantLoginForm({ onSwitchToRegister }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { login } = useStaffAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMsg('Please enter both your username and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const authData = await login(username.trim(), password.trim());
      const role = authData?.role?.startsWith('ROLE_') ? authData.role : `ROLE_${authData?.role}`;

      toast.success(`Welcome back, ${authData.fullName || authData.username}!`);

      if (role === 'ROLE_ADMIN') {
        navigate('/manager');
      } else if (role === 'ROLE_KITCHEN') {
        navigate('/kitchen/dashboard');
      } else if (role === 'ROLE_WAITER') {
        navigate('/waiter');
      } else {
        navigate('/manager');
      }
    } catch (err) {
      console.error('Login error:', err);
      setErrorMsg(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 sm:p-8 flex flex-col justify-center">
      {/* Header */}
      <div className="mb-8">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase mb-3 bg-[var(--color-primary-container)] text-[var(--color-primary)]">
          Staff & Operations Portal
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)]">
          Sign In to Your Station
        </h2>
        <p className="mt-2 text-sm text-[var(--color-text-muted)]">
          Access your restaurant's Floor, Kitchen, or Management dashboard.
        </p>
      </div>

      {/* Inline Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl text-sm flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400"
        >
          <span className="text-base shrink-0">⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="auth-username"
            className="block text-xs font-semibold uppercase tracking-wider mb-2 text-[var(--color-text)]"
          >
            Staff Username
          </label>
          <input
            id="auth-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="e.g. manager_alex"
            disabled={loading}
            className="w-full px-4 py-3 rounded-xl text-sm font-medium transition-all bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent disabled:opacity-50"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="auth-password"
              className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text)]"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-xs font-medium text-[var(--color-primary)] hover:underline focus:outline-none cursor-pointer"
            >
              {showPassword ? 'Hide password' : 'Show password'}
            </button>
          </div>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="••••••••••••"
              disabled={loading}
              className="w-full px-4 py-3 rounded-xl text-sm font-medium transition-all bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent disabled:opacity-50"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm tracking-wide transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2 bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
              <span>Authenticating...</span>
            </>
          ) : (
            <span>Sign In to Station →</span>
          )}
        </button>
      </form>

      {/* Switcher to Registration */}
      <div className="mt-8 pt-6 border-t border-[var(--color-border)] flex flex-col gap-3">
        <p className="text-center text-xs sm:text-sm text-[var(--color-text-muted)]">
          Opening a new dining venue?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-semibold text-[var(--color-primary)] hover:underline cursor-pointer focus:outline-none"
          >
            Register Your Restaurant
          </button>
        </p>

        {/* Secondary link: Explore Demo Restaurant */}
        <div className="text-center">
          <Link
            to="/demo"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-subtle)] hover:text-[var(--color-text)] transition-colors"
          >
            <span>🍽️</span>
            <span>Explore Demo Restaurant & Tables</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

