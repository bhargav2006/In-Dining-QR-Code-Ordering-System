import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useStaffAuth } from '../../context/StaffAuthContext';
import { useToast } from '../../context/ToastContext';

export default function RestaurantRegistrationForm({ onSwitchToLogin }) {
  const [formData, setFormData] = useState({
    restaurantName: '',
    fullName: '',
    username: '',
    password: '',
    email: '',
    phone: '',
    address: '',
    description: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { registerRestaurant } = useStaffAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Client-side validation
    if (!formData.restaurantName.trim()) {
      setErrorMsg('Please enter your restaurant name.');
      return;
    }
    if (!formData.fullName.trim()) {
      setErrorMsg('Please enter the owner or general manager name.');
      return;
    }
    if (!formData.username.trim()) {
      setErrorMsg('Please choose an administrative username.');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const authData = await registerRestaurant({
        restaurantName: formData.restaurantName.trim(),
        fullName: formData.fullName.trim(),
        username: formData.username.trim(),
        password: formData.password,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim() || null,
        description: formData.description.trim() || null,
      });

      toast.success(`🎉 ${authData.restaurantName} registered successfully! Starter menu & tables ready.`);
      navigate('/manager');
    } catch (err) {
      console.error('Registration failed:', err);
      setErrorMsg(err.message || 'Registration failed. A restaurant or user with this name may already exist.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto p-6 sm:p-8 flex flex-col justify-center">
      {/* Header */}
      <div className="mb-6">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase mb-2 bg-[var(--color-primary-container)] text-[var(--color-primary)]">
          Instant Restaurant Onboarding
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)]">
          Register Your Restaurant
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[var(--color-text-muted)]">
          Launch in 60 seconds with automatically provisioned QR dining tables, digital menu, and KDS.
        </p>
      </div>

      {/* Inline Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-xl text-sm flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400"
        >
          <span className="text-base shrink-0">⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Section: Venue Details */}
        <div className="p-4 rounded-xl bg-[var(--color-surface-sunken)] border border-[var(--color-border)] space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            1. Restaurant Profile
          </div>

          <div>
            <label
              htmlFor="reg-restaurantName"
              className="block text-xs font-semibold mb-1 text-[var(--color-text)]"
            >
              Restaurant Name *
            </label>
            <input
              id="reg-restaurantName"
              name="restaurantName"
              type="text"
              value={formData.restaurantName}
              onChange={handleChange}
              placeholder="e.g. Trattoria Bella Vista"
              disabled={loading}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-semibold mb-1 text-[var(--color-text)]"
              >
                Phone Number
              </label>
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g. +1 (555) 234-5678"
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
              />
            </div>
            <div>
              <label
                htmlFor="reg-address"
                className="block text-xs font-semibold mb-1 text-[var(--color-text)]"
              >
                Physical Address
              </label>
              <input
                id="reg-address"
                name="address"
                type="text"
                value={formData.address}
                onChange={handleChange}
                placeholder="e.g. 100 Culinary Blvd"
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        {/* Section: Owner/Admin Credentials */}
        <div className="p-4 rounded-xl bg-[var(--color-surface-sunken)] border border-[var(--color-border)] space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
            2. Owner / Administrator Account
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="reg-fullName"
                className="block text-xs font-semibold mb-1 text-[var(--color-text)]"
              >
                Manager Full Name *
              </label>
              <input
                id="reg-fullName"
                name="fullName"
                type="text"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="e.g. Maria Rossi"
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
              />
            </div>
            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold mb-1 text-[var(--color-text)]"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="manager@restaurant.com"
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="reg-username"
                className="block text-xs font-semibold mb-1 text-[var(--color-text)]"
              >
                Admin Username *
              </label>
              <input
                id="reg-username"
                name="username"
                type="text"
                autoComplete="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="e.g. rossi_admin"
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="reg-password"
                  className="text-xs font-semibold text-[var(--color-text)]"
                >
                  Password *
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] font-medium text-[var(--color-primary)] hover:underline focus:outline-none cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min. 6 characters"
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm tracking-wide transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2 bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed mt-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
              <span>Provisioning Restaurant & QR Standees...</span>
            </>
          ) : (
            <span>🚀 Complete Registration & Open Manager Console →</span>
          )}
        </button>
      </form>

      {/* Switcher to Login */}
      <div className="mt-6 pt-5 border-t border-[var(--color-border)] flex flex-col gap-2">
        <p className="text-center text-xs sm:text-sm text-[var(--color-text-muted)]">
          Already registered your venue?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-semibold text-[var(--color-primary)] hover:underline cursor-pointer focus:outline-none"
          >
            Sign in with Staff Credentials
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

