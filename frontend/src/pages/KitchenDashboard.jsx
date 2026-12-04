import React, { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ChefHat, LogOut, RefreshCw, ShieldAlert, Flame, CheckCircle2, Inbox } from 'lucide-react';
import { useStaffAuth } from '../context/StaffAuthContext';
import { useToast } from '../context/ToastContext';
import useKitchenPreparation from '../hooks/useKitchenPreparation';
import KitchenPrepItemCard from '../components/kitchen/KitchenPrepItemCard';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';

const SECTIONS = [
  {
    id: 'PLACED',
    title: 'Incoming Orders',
    emptyText: 'No incoming items waiting to be claimed.',
    icon: Inbox,
  },
  {
    id: 'COOKING',
    title: 'Cooking',
    emptyText: 'No items currently being cooked.',
    icon: Flame,
  },
  {
    id: 'READY_FOR_DELIVERY',
    title: 'Ready for Delivery',
    emptyText: 'No items waiting for waiter pickup.',
    icon: CheckCircle2,
  },
];

function groupItemsByOrderId(items) {
  const groups = new Map();
  for (const item of items) {
    const key = item.orderId;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(item);
  }
  return Array.from(groups.entries());
}

export default function KitchenDashboard() {
  const { staffUser, isAuthenticated, role, logout } = useStaffAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mobileTab, setMobileTab] = useState('PLACED');

  const isKitchenRole = isAuthenticated && role === 'ROLE_KITCHEN';

  const {
    items,
    loading,
    refreshing,
    error,
    mutatingIds,
    lastUpdatedAt,
    refresh,
    startCooking,
    markReady,
  } = useKitchenPreparation(isKitchenRole, toast);

  const groupedBySection = useMemo(() => {
    const placed = [];
    const cooking = [];
    const ready = [];

    for (const item of items) {
      if (item.status === 'PLACED') {
        placed.push(item);
      } else if (item.status === 'COOKING') {
        cooking.push(item);
      } else if (item.status === 'READY_FOR_DELIVERY') {
        ready.push(item);
      }
    }

    return {
      PLACED: placed,
      COOKING: cooking,
      READY_FOR_DELIVERY: ready,
    };
  }, [items]);

  // Redirect unauthenticated users to the unified staff login page
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Strictly allow only KITCHEN role on /kitchen/dashboard
  if (role !== 'ROLE_KITCHEN') {
    const portalPath = role === 'ROLE_ADMIN' ? '/manager' : role === 'ROLE_WAITER' ? '/waiter' : '/';
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ background: 'var(--color-bg)' }}
      >
        <div
          className="max-w-md w-full rounded-2xl border p-8 text-center shadow-lg"
          style={{
            background: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 border"
            style={{
              background: 'rgba(239, 68, 68, 0.12)',
              color: '#ef4444',
              borderColor: 'rgba(239, 68, 68, 0.3)',
            }}
          >
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold mb-2" style={{ color: 'var(--color-text)' }}>
            Access Denied
          </h1>
          <p className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
            This dashboard is restricted to <strong>KITCHEN</strong> staff accounts. You are currently signed in as{' '}
            <strong>{staffUser?.username}</strong> ({staffUser?.role || role}).
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" size="md" onClick={() => navigate(portalPath)}>
              Go to My Portal
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                logout();
                navigate('/', { replace: true });
              }}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const displayName = staffUser?.fullName || staffUser?.username || 'Kitchen Staff';
  const displayRole = staffUser?.role || 'KITCHEN';
  const restaurantName = staffUser?.restaurantName;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}
    >
      {/* Top Bar */}
      <header
        className="border-b px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 flex-wrap"
        style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
            style={{
              background: 'rgba(16, 185, 129, 0.12)',
              color: 'var(--color-primary, #10b981)',
              borderColor: 'rgba(16, 185, 129, 0.25)',
            }}
          >
            <ChefHat className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-extrabold truncate" style={{ color: 'var(--color-text)' }}>
              {restaurantName || 'Kitchen Station'}
            </div>
            <div className="text-xs flex items-center gap-2 flex-wrap" style={{ color: 'var(--color-text-muted)' }}>
              <span>{displayName}</span>
              <span>•</span>
              <span className="font-semibold" style={{ color: 'var(--color-primary, #10b981)' }}>
                {displayRole}
              </span>
              {lastUpdatedAt && (
                <>
                  <span>•</span>
                  <span>
                    Updated {lastUpdatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span
            className="px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              borderColor: 'var(--color-primary, #10b981)',
              color: 'var(--color-primary, #10b981)',
            }}
          >
            Kitchen Orders
          </span>
          <Link
            to="/kitchen/food-availability"
            className="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors"
            style={{
              backgroundColor: 'var(--color-surface-sunken)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            Food Availability
          </Link>
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border"
            style={{
              backgroundColor: 'var(--color-surface-sunken)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live 5s sync</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={refreshing}
            disabled={loading || refreshing}
            onClick={refresh}
          >
            Refresh
          </Button>
          <ThemeToggle />
          <Button variant="outline" size="sm" icon={LogOut} onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 flex flex-col gap-5">
        {/* Status Counts Strip */}
        <div className="grid grid-cols-3 gap-3">
          {SECTIONS.map((sec) => {
            const count = groupedBySection[sec.id].length;
            const Icon = sec.icon;
            const isSelected = mobileTab === sec.id;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setMobileTab(sec.id)}
                className="rounded-xl border p-3 sm:p-4 text-left transition-colors cursor-pointer lg:cursor-default"
                style={{
                  backgroundColor: isSelected ? 'var(--color-surface)' : 'var(--color-surface)',
                  borderColor: isSelected ? 'var(--color-primary, #10b981)' : 'var(--color-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider truncate" style={{ color: 'var(--color-text-muted)' }}>
                    {sec.title}
                  </span>
                  <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary, #10b981)' }} />
                </div>
                <div className="text-2xl font-extrabold font-mono mt-1" style={{ color: 'var(--color-text)' }}>
                  {count}
                </div>
              </button>
            );
          })}
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 flex-wrap"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderColor: 'rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
            }}
          >
            <span>{error}</span>
            <Button
              variant="outline"
              size="xs"
              onClick={refresh}
              style={{ color: '#ef4444', borderColor: '#ef4444' }}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div
            className="rounded-2xl border p-12 text-center"
            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            <div className="w-8 h-8 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin mx-auto mb-3" />
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Loading kitchen preparation queue...
            </p>
          </div>
        ) : (
          /* 3-Column Kitchen Board on Desktop, Tabbed on Mobile/Tablet */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 flex-1">
            {SECTIONS.map((sec) => {
              const sectionItems = groupedBySection[sec.id];
              const orderGroups = groupItemsByOrderId(sectionItems);
              const Icon = sec.icon;
              const hiddenOnMobile = mobileTab !== sec.id ? 'hidden lg:flex' : 'flex';

              return (
                <section
                  key={sec.id}
                  className={`${hiddenOnMobile} flex-col rounded-2xl border overflow-hidden`}
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  {/* Column Header */}
                  <div
                    className="px-4 py-3.5 border-b flex items-center justify-between gap-2"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4" style={{ color: 'var(--color-primary, #10b981)' }} />
                      <h2 className="text-sm font-extrabold" style={{ color: 'var(--color-text)' }}>
                        {sec.title}
                      </h2>
                    </div>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold"
                      style={{
                        backgroundColor: 'var(--color-surface-sunken)',
                        color: 'var(--color-text)',
                      }}
                    >
                      {sectionItems.length}
                    </span>
                  </div>

                  {/* Column Body */}
                  <div className="p-3.5 flex flex-col gap-3 flex-1">
                    {orderGroups.length === 0 ? (
                      <div
                        className="rounded-xl border border-dashed p-8 text-center text-xs my-auto"
                        style={{
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-text-muted)',
                        }}
                      >
                        {sec.emptyText}
                      </div>
                    ) : (
                      orderGroups.map(([orderId, orderItems]) => (
                        <div key={orderId} className="flex flex-col gap-2">
                          <div
                            className="text-[11px] font-mono font-bold uppercase tracking-wider px-1"
                            style={{ color: 'var(--color-text-muted)' }}
                          >
                            Order #{orderId} ({orderItems.length})
                          </div>
                          {orderItems.map((item) => (
                            <KitchenPrepItemCard
                              key={item.id}
                              item={item}
                              isMutating={mutatingIds.has(item.id)}
                              onStartCooking={startCooking}
                              onMarkReady={markReady}
                            />
                          ))}
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
