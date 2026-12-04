import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import RestaurantLoginForm from '../components/auth/RestaurantLoginForm';
import RestaurantRegistrationForm from '../components/auth/RestaurantRegistrationForm';
import AuthBrandPanel from '../components/auth/AuthBrandPanel';
import ThemeToggle from '../components/ui/ThemeToggle';

export default function RestaurantAuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'

  const toggleMode = () => {
    setMode((prev) => (prev === 'login' ? 'register' : 'login'));
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-[var(--color-bg)] text-[var(--color-text)] transition-colors duration-200">
      {/* Top Bar with Brand Badge & Theme Switcher */}
      <header className="w-full px-6 py-4 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full overflow-hidden p-0.5 border border-[var(--color-border)] shadow-xs">
            <img
              src="/assets/Bhargav_KB_Logo.png"
              alt="Gourmet Bistro Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight block">Gourmet Bistro</span>
            <span className="text-[10px] uppercase font-mono tracking-wider text-[var(--color-primary)]">
              Operations Cloud
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Demo Link */}
          <Link
            to="/demo"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--color-border)] hover:bg-[var(--color-surface-sunken)] transition-colors text-[var(--color-text)]"
            title="Try dining experience as a customer"
          >
            <span>🍽️</span>
            <span>Demo Restaurant</span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      {/* Main Authentication Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="w-full max-w-5xl rounded-3xl shadow-xl border border-[var(--color-border)] overflow-hidden bg-[var(--color-surface)] relative min-h-[620px] flex flex-col lg:flex-row">
          {/* Mobile Mode Switcher Tabs (Hidden on Desktop) */}
          <div className="lg:hidden p-3 bg-[var(--color-surface-sunken)] border-b border-[var(--color-border)] flex gap-2">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              Staff Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              Register Restaurant
            </button>
          </div>

          {/* Desktop Sliding Container Architecture */}
          {/* Panel 1: Brand / Info Panel */}
          <div
            className={`w-full lg:w-1/2 transition-all duration-500 ease-in-out order-1 ${
              mode === 'login'
                ? 'lg:order-1 lg:translate-x-0'
                : 'lg:order-2 lg:translate-x-0'
            } hidden lg:block`}
          >
            <AuthBrandPanel mode={mode} onToggleMode={toggleMode} />
          </div>

          {/* Panel 2: Form Panel (Login or Register) */}
          <div
            className={`w-full lg:w-1/2 flex items-center justify-center transition-all duration-500 ease-in-out order-2 ${
              mode === 'login'
                ? 'lg:order-2 lg:translate-x-0'
                : 'lg:order-1 lg:translate-x-0'
            }`}
          >
            {mode === 'login' ? (
              <RestaurantLoginForm onSwitchToRegister={() => setMode('register')} />
            ) : (
              <RestaurantRegistrationForm onSwitchToLogin={() => setMode('login')} />
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full px-6 py-4 text-center border-t border-[var(--color-border)] text-xs text-[var(--color-text-subtle)] bg-[var(--color-surface)]">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6">
          <span>© 2026 Gourmet Bistro Platform. Multi-Tenant Restaurant QR System.</span>
          <span className="hidden sm:inline">•</span>
          <Link to="/demo" className="hover:text-[var(--color-primary)] font-medium">
            Explore Demo Floor & Tables
          </Link>
          <span className="hidden sm:inline">•</span>
          <span>Role-Based Stations: Manager • Kitchen • Waiter</span>
        </div>
      </footer>
    </div>
  );
}
