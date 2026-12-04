import React from 'react';

export default function AuthBrandPanel({ mode, onToggleMode }) {
  const isLogin = mode === 'login';

  return (
    <div className="relative w-full h-full min-h-[480px] p-8 sm:p-12 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[var(--color-surface-sunken)] via-[var(--color-surface)] to-[var(--color-primary-container)]/30 border-r border-[var(--color-border)]">
      {/* Decorative background glow */}
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-25 pointer-events-none bg-[var(--color-primary)]" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none bg-[var(--color-secondary)]" />

      {/* Top: Brand Header with Circular Logo */}
      <div className="relative z-10 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-full p-0.5 shadow-md shrink-0 bg-[var(--color-surface)] border border-[var(--color-border)]">
          <img
            src="/assets/Bhargav_KB_Logo.png"
            alt="Gourmet Bistro Brand"
            className="w-full h-full object-cover rounded-full"
          />
        </div>
        <div>
          <span className="text-base font-bold tracking-tight text-[var(--color-text)] block">
            Gourmet Bistro
          </span>
          <span className="text-xs uppercase tracking-widest font-mono text-[var(--color-primary)]">
            Restaurant QR Operations
          </span>
        </div>
      </div>

      {/* Middle: Editorial Messaging based on Mode */}
      <div className="relative z-10 my-auto py-8">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-4 bg-[var(--color-surface)]/80 border border-[var(--color-border)] text-[var(--color-primary)] backdrop-blur-sm">
          <span>{isLogin ? '✨ Unified Operations Hub' : '🚀 Multi-Tenant Platform'}</span>
        </span>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-[var(--color-text)]">
          {isLogin
            ? 'Hospitality Management & Live Floor Control'
            : 'Transform Your Dining Service in 60 Seconds'}
        </h1>

        <p className="mt-4 text-sm sm:text-base leading-relaxed text-[var(--color-text-muted)] max-w-md">
          {isLogin
            ? 'A single unified station connecting dining floor tables, live kitchen tickets, waiter food delivery, and executive sales analytics.'
            : 'Register your restaurant to instantly provision contactless table QR codes, starter menu catalogs, and integrated staff dispatch systems.'}
        </p>

        {/* Feature Matrix Pills */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
          <div className="p-3 rounded-xl bg-[var(--color-surface)]/70 border border-[var(--color-border)]/80 backdrop-blur-sm flex items-start gap-2.5">
            <span className="text-base shrink-0">📱</span>
            <div>
              <div className="text-xs font-bold text-[var(--color-text)]">Instant QR Dining</div>
              <div className="text-[11px] text-[var(--color-text-muted)]">Zero app download required</div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--color-surface)]/70 border border-[var(--color-border)]/80 backdrop-blur-sm flex items-start gap-2.5">
            <span className="text-base shrink-0">🍳</span>
            <div>
              <div className="text-xs font-bold text-[var(--color-text)]">Live KDS Dispatch</div>
              <div className="text-[11px] text-[var(--color-text-muted)]">Real-time prep sync & chimes</div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--color-surface)]/70 border border-[var(--color-border)]/80 backdrop-blur-sm flex items-start gap-2.5">
            <span className="text-base shrink-0">🛎️</span>
            <div>
              <div className="text-xs font-bold text-[var(--color-text)]">Floor & Waiter Service</div>
              <div className="text-[11px] text-[var(--color-text-muted)]">Assistance & ready food alerts</div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--color-surface)]/70 border border-[var(--color-border)]/80 backdrop-blur-sm flex items-start gap-2.5">
            <span className="text-base shrink-0">📊</span>
            <div>
              <div className="text-xs font-bold text-[var(--color-text)]">Manager Analytics</div>
              <div className="text-[11px] text-[var(--color-text-muted)]">86ing, QR print & revenue KPIs</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Mode Switcher Bar */}
      <div className="relative z-10 pt-6 border-t border-[var(--color-border)] flex items-center justify-between">
        <span className="text-xs text-[var(--color-text-muted)]">
          {isLogin ? 'Setting up a new location?' : 'Already have staff credentials?'}
        </span>
        <button
          type="button"
          onClick={onToggleMode}
          className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary-container)] transition-colors cursor-pointer"
        >
          {isLogin ? 'Create New Venue →' : 'Staff Sign In →'}
        </button>
      </div>
    </div>
  );
}

