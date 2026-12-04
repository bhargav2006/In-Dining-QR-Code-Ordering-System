import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ChefHat, LogOut, RefreshCw, ShieldAlert, UtensilsCrossed, ClipboardList } from 'lucide-react';
import { useStaffAuth } from '../context/StaffAuthContext';
import { useToast } from '../context/ToastContext';
import availabilityService from '../services/availabilityService';
import { useAvailabilityPolling, formatAvailabilityApiError } from '../hooks/useAvailabilityPolling';
import AvailabilityRequestModal from '../components/kitchen/AvailabilityRequestModal';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';

const STATUS_STYLES = {
  PENDING: { bg: 'rgba(245, 158, 11, 0.14)', color: '#d97706' },
  APPROVED: { bg: 'rgba(16, 185, 129, 0.14)', color: 'var(--color-primary, #10b981)' },
  REJECTED: { bg: 'rgba(239, 68, 68, 0.14)', color: '#ef4444' },
};

function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function KitchenFoodAvailability() {
  const { staffUser, isAuthenticated, role, logout } = useStaffAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const isKitchenRole = isAuthenticated && role === 'ROLE_KITCHEN';

  const [dishes, setDishes] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedDish, setSelectedDish] = useState(null);

  const authErrorNotifiedRef = useRef(false);
  const toastRef = useRef(toast);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const loadData = useCallback(async ({ isManual = false, isPoll = false, seq = null } = {}) => {
    if (!isKitchenRole) return;
    if (isManual) setRefreshing(true);

    try {
      const [dishesData, requestsData] = await Promise.all([
        availabilityService.getKitchenDishes(),
        availabilityService.getMyRequests(),
      ]);

      if (seq != null && !isLatestSequence(seq)) {
        return;
      }

      setDishes(dishesData);
      setRequests(requestsData);
      setError('');
      authErrorNotifiedRef.current = false;
    } catch (err) {
      if (seq != null && !isLatestSequence(seq)) {
        return;
      }
      const msg = formatAvailabilityApiError(err, 'Failed to load food availability data.');
      setError(msg);
      if (err?.status === 401 || err?.status === 403) {
        if (!authErrorNotifiedRef.current) {
          authErrorNotifiedRef.current = true;
          toastRef.current?.error(msg);
        }
      } else if (!isPoll) {
        toastRef.current?.error(msg);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isKitchenRole]);

  const { nextSequence, isLatestSequence } = useAvailabilityPolling(loadData, isKitchenRole, 5000);

  useEffect(() => {
    if (!isKitchenRole) {
      setDishes([]);
      setRequests([]);
      setLoading(false);
      return;
    }
    const seq = nextSequence();
    loadData({ seq });
  }, [isKitchenRole, loadData, nextSequence]);

  const pendingDishIds = useMemo(() => {
    const ids = new Set();
    for (const req of requests) {
      if (req.status === 'PENDING') {
        ids.add(req.dishId);
      }
    }
    return ids;
  }, [requests]);

  const handleSubmitRequest = async (dto) => {
    const created = await availabilityService.createRequest(dto);
    toast.success(`Availability request for "${created.dishName}" submitted (pending admin approval).`);
    const seq = nextSequence();
    await loadData({ isManual: true, seq });
    return created;
  };

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (role !== 'ROLE_KITCHEN') {
    const portalPath = role === 'ROLE_ADMIN' ? '/manager' : role === 'ROLE_WAITER' ? '/waiter' : '/';
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--color-bg)' }}>
        <div
          className="max-w-md w-full rounded-2xl border p-8 text-center shadow-lg"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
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
            This page is restricted to <strong>KITCHEN</strong> staff accounts.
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

  const displayName = staffUser?.fullName || staffUser?.username || 'Kitchen Staff';
  const restaurantName = staffUser?.restaurantName;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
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
                {staffUser?.role || 'KITCHEN'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/kitchen/dashboard"
            className="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors"
            style={{
              backgroundColor: 'var(--color-surface-sunken)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            Kitchen Orders
          </Link>
          <span
            className="px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              borderColor: 'var(--color-primary, #10b981)',
              color: 'var(--color-primary, #10b981)',
            }}
          >
            Food Availability
          </span>
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={refreshing}
            disabled={loading || refreshing}
            onClick={() => loadData({ isManual: true, seq: nextSequence() })}
          >
            Refresh
          </Button>
          <ThemeToggle />
          <Button
            variant="outline"
            size="sm"
            icon={LogOut}
            onClick={() => {
              logout();
              navigate('/', { replace: true });
            }}
          >
            Logout
          </Button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1360px] mx-auto p-4 sm:p-6 flex flex-col gap-6">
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
              onClick={() => loadData({ isManual: true, seq: nextSequence() })}
              style={{ color: '#ef4444', borderColor: '#ef4444' }}
            >
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <div
            className="rounded-2xl border p-12 text-center"
            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            <div className="w-8 h-8 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin mx-auto mb-3" />
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Loading dishes and availability requests...
            </p>
          </div>
        ) : (
          <>
            {/* Section 1: Restaurant Dishes */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4" style={{ color: 'var(--color-primary, #10b981)' }} />
                <h1 className="text-lg font-extrabold" style={{ color: 'var(--color-text)' }}>
                  Food Availability ({dishes.length})
                </h1>
              </div>

              {dishes.length === 0 ? (
                <div
                  className="rounded-2xl border border-dashed p-10 text-center text-sm"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-muted)',
                  }}
                >
                  No dishes found for your restaurant.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {dishes.map((dish) => {
                    const hasPending = pendingDishIds.has(dish.id);
                    return (
                      <div
                        key={dish.id}
                        className="rounded-xl border p-4 flex flex-col justify-between gap-3"
                        style={{
                          backgroundColor: 'var(--color-surface)',
                          borderColor: 'var(--color-border)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>
                            {dish.name}
                          </h2>
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0"
                            style={{
                              backgroundColor: dish.available
                                ? 'rgba(16, 185, 129, 0.14)'
                                : 'rgba(239, 68, 68, 0.14)',
                              color: dish.available ? 'var(--color-primary, #10b981)' : '#ef4444',
                            }}
                          >
                            {dish.available ? 'Available' : 'Unavailable'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
                          {hasPending ? (
                            <span className="text-xs font-semibold" style={{ color: '#d97706' }}>
                              Pending admin approval
                            </span>
                          ) : (
                            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                              {dish.available ? 'Currently orderable' : 'Currently hidden'}
                            </span>
                          )}

                          <Button
                            variant={dish.available ? 'outline' : 'primary'}
                            size="xs"
                            disabled={hasPending}
                            onClick={() => setSelectedDish(dish)}
                          >
                            {dish.available ? 'Request Unavailability' : 'Request Availability'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 2: My Availability Requests */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4" style={{ color: 'var(--color-primary, #10b981)' }} />
                <h2 className="text-lg font-extrabold" style={{ color: 'var(--color-text)' }}>
                  My Availability Requests ({requests.length})
                </h2>
              </div>

              {requests.length === 0 ? (
                <div
                  className="rounded-2xl border border-dashed p-10 text-center text-sm"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-muted)',
                  }}
                >
                  You have not submitted any food availability requests yet.
                </div>
              ) : (
                <div
                  className="rounded-2xl border overflow-hidden"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr
                          className="border-b text-[11px] uppercase tracking-wider font-bold"
                          style={{
                            backgroundColor: 'var(--color-surface-sunken)',
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          <th className="px-4 py-3">Dish</th>
                          <th className="px-4 py-3">Current</th>
                          <th className="px-4 py-3">Requested</th>
                          <th className="px-4 py-3">Reason</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Requested At</th>
                          <th className="px-4 py-3">Reviewed By</th>
                          <th className="px-4 py-3">Reviewed At</th>
                          <th className="px-4 py-3">Admin Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {requests.map((req) => {
                          const statusStyle = STATUS_STYLES[req.status] || {
                            bg: 'var(--color-surface-sunken)',
                            color: 'var(--color-text-muted)',
                          };

                          return (
                            <tr key={req.id} className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                              <td className="px-4 py-3 font-bold" style={{ color: 'var(--color-text)' }}>
                                {req.dishName}
                              </td>
                              <td className="px-4 py-3">
                                {req.currentAvailability ? 'Available' : 'Unavailable'}
                              </td>
                              <td className="px-4 py-3 font-medium">
                                {req.requestedAvailability ? 'Available' : 'Unavailable'}
                              </td>
                              <td className="px-4 py-3 max-w-xs break-words" style={{ color: 'var(--color-text-muted)' }}>
                                {req.reason}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                                  style={{ backgroundColor: statusStyle.bg, color: statusStyle.color }}
                                >
                                  {req.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                                {formatDateTime(req.requestedAt)}
                              </td>
                              <td className="px-4 py-3" style={{ color: 'var(--color-text-muted)' }}>
                                {req.reviewedByName || '—'}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                                {formatDateTime(req.reviewedAt)}
                              </td>
                              <td className="px-4 py-3 max-w-xs break-words" style={{ color: 'var(--color-text-muted)' }}>
                                {req.adminRemarks || '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <AvailabilityRequestModal
        isOpen={Boolean(selectedDish)}
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onSubmitRequest={handleSubmitRequest}
      />
    </div>
  );
}
