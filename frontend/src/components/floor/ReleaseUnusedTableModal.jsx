import React, { useState, useEffect } from 'react';
import waiterService from '../../services/waiterService';
import { useToast } from '../../context/ToastContext';

export default function ReleaseUnusedTableModal({ table, isOpen, onClose, onSuccess }) {
  const [sessionOrders, setSessionOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [isReleasing, setIsReleasing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { toast } = useToast();

  useEffect(() => {
    if (!isOpen || !table) return;

    let isMounted = true;
    setLoadingOrders(true);
    setErrorMsg('');
    setSessionOrders([]);

    const fetchSessionData = async () => {
      try {
        if (table.activeSessionToken) {
          const orders = await waiterService.getSessionOrders(table.activeSessionToken);
          if (isMounted) setSessionOrders(orders || []);
        } else {
          if (isMounted) setSessionOrders([]);
        }
      } catch (err) {
        console.warn('Error checking table session orders:', err);
        if (isMounted) setSessionOrders([]);
      } finally {
        if (isMounted) setLoadingOrders(false);
      }
    };

    fetchSessionData();

    return () => {
      isMounted = false;
    };
  }, [isOpen, table]);

  if (!isOpen || !table) return null;

  const activeOrders = sessionOrders.filter((o) => o.status !== 'CANCELLED');
  const hasOrders = activeOrders.length > 0;

  const handleConfirmRelease = async () => {
    if (hasOrders) return; // Guard against releasing active orders
    setIsReleasing(true);
    setErrorMsg('');

    try {
      // Calls authorized POST /api/waiter/tables/{id}/checkout
      // which safely closes active sessions in DB and resets table status to AVAILABLE
      await waiterService.checkoutTable(table.id);

      toast.success(`Table #${table.tableNumber} released and reset to AVAILABLE.`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to release table:', err);
      setErrorMsg(err.message || 'Failed to release table. Please try again.');
    } finally {
      setIsReleasing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl shadow-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="release-modal-title"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[var(--color-border)] flex items-center justify-between bg-[var(--color-surface-sunken)]">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🔓</span>
            <div>
              <h3 id="release-modal-title" className="text-base font-bold">
                Release Table #{table.tableNumber}
              </h3>
              <span className="text-xs text-[var(--color-text-muted)] font-mono">
                Capacity: {table.capacity} Guests • Status: {table.status}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isReleasing}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3.5 rounded-xl text-xs sm:text-sm bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400">
              {errorMsg}
            </div>
          )}

          {loadingOrders ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3">
              <div className="w-7 h-7 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
              <span className="text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                Auditing Table Session & Kitchen Orders...
              </span>
            </div>
          ) : (
            <>
              {/* Situation Evaluation */}
              {!hasOrders ? (
                /* SITUATION A: Safe Unused / Accidental Session */
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
                    <span className="text-xl shrink-0">✅</span>
                    <div>
                      <h4 className="text-sm font-bold">Eligible for Immediate Release</h4>
                      <p className="mt-1 text-xs opacity-90">
                        This table has an active session but <strong>zero food orders</strong> have been placed.
                        It was likely scanned accidentally or abandoned by a guest.
                      </p>
                    </div>
                  </div>

                  {/* Session Metadata Card */}
                  <div className="p-4 rounded-xl bg-[var(--color-surface-sunken)] border border-[var(--color-border)] space-y-2 text-xs">
                    <div className="flex justify-between items-center py-1 border-b border-[var(--color-border)]/60">
                      <span className="text-[var(--color-text-muted)]">Active Session Token:</span>
                      <span className="font-mono font-semibold text-[var(--color-text)]">
                        {table.activeSessionToken || 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-[var(--color-border)]/60">
                      <span className="text-[var(--color-text-muted)]">Associated Orders:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        0 Placed Orders
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-[var(--color-text-muted)]">Operational Impact:</span>
                      <span className="text-[var(--color-text)]">
                        Session will be closed and table reset to <strong>AVAILABLE</strong>.
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--color-text-subtle)] leading-relaxed">
                    Once released, new diners can immediately scan Table #{table.tableNumber} to start a fresh dining session.
                  </p>
                </div>
              ) : (
                /* SITUATION B: Unsafe to release (Active Orders Exist) */
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-start gap-3">
                    <span className="text-xl shrink-0">⚠️</span>
                    <div>
                      <h4 className="text-sm font-bold">Casual Table Release Blocked</h4>
                      <p className="mt-1 text-xs opacity-90">
                        This table cannot be released as an unused table because it contains{' '}
                        <strong>{activeOrders.length} active order(s)</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text)]">
                      Current Kitchen & Floor Tickets:
                    </span>
                    <div className="space-y-2">
                      {activeOrders.map((ord) => (
                        <div
                          key={ord.orderId || ord.id}
                          className="p-3 rounded-xl bg-[var(--color-surface-sunken)] border border-[var(--color-border)] flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-[var(--color-text)]">
                              {ord.orderNumber || `Order #${ord.orderId || ord.id}`}
                            </span>
                            <div className="text-[var(--color-text-muted)] mt-0.5">
                              {ord.items?.length || 0} item(s) • Total: ₹{ord.totalAmount?.toFixed(2)}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full font-bold text-[10px] tracking-wider uppercase bg-[var(--color-primary-container)] text-[var(--color-primary)]">
                            {ord.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--color-surface-sunken)] border border-[var(--color-border)] text-xs text-[var(--color-text-muted)] leading-relaxed">
                    ℹ️ <strong>Safety Rule:</strong> Releasing this table directly would prematurely mark food orders as completed or abandon active kitchen tickets. To finalize this table, serve any prepared food and proceed with standard <strong>Bill & Checkout</strong>.
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-[var(--color-border)] flex items-center justify-end gap-3 bg-[var(--color-surface-sunken)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isReleasing}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
          >
            Cancel
          </button>

          {!hasOrders && !loadingOrders && (
            <button
              type="button"
              onClick={handleConfirmRelease}
              disabled={isReleasing}
              className="px-5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all shadow-sm flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isReleasing ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Releasing Table...</span>
                </>
              ) : (
                <span>Confirm & Release Unused Table</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

