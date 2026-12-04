import { useState, useEffect, useCallback, useRef } from 'react';
import kitchenPreparationService from '../services/kitchenPreparationService';

const POLL_INTERVAL_MS = 5000;

export function formatKitchenApiError(err, fallback = 'An unexpected error occurred.') {
  if (!err) return fallback;
  switch (err.status) {
    case 400:
      return err.message || 'Invalid request.';
    case 401:
      return 'Your session has expired or is invalid. Please sign in again.';
    case 403:
      return err.message || 'You are not authorized to perform this action on this item.';
    case 404:
      return err.message || 'Order item not found.';
    case 409:
      return err.message || 'This item was already claimed or is no longer eligible.';
    default:
      if (err.status >= 500) {
        return 'A server error occurred. Please try again.';
      }
      return err.message || fallback;
  }
}

export function useKitchenPreparation(enabled = true, toast = null) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [mutatingIds, setMutatingIds] = useState(() => new Set());
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const inFlightPollRef = useRef(false);
  const requestSeqRef = useRef(0);
  const authErrorNotifiedRef = useRef(false);
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const fetchItems = useCallback(async ({ isManual = false, isPoll = false } = {}) => {
    if (!enabled) return;
    if (isPoll && (document.visibilityState === 'hidden' || inFlightPollRef.current)) {
      return;
    }

    const seq = ++requestSeqRef.current;
    if (isPoll) {
      inFlightPollRef.current = true;
    } else if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const data = await kitchenPreparationService.getPreparationItems();
      // Prevent stale polling responses from overwriting newer mutation responses
      if (seq < requestSeqRef.current) {
        return;
      }
      setItems(data);
      setError('');
      authErrorNotifiedRef.current = false;
      setLastUpdatedAt(new Date());
    } catch (err) {
      if (seq < requestSeqRef.current) {
        return;
      }
      const message = formatKitchenApiError(err, 'Failed to load kitchen items.');
      setError(message);

      if (err?.status === 401 || err?.status === 403) {
        if (!authErrorNotifiedRef.current) {
          authErrorNotifiedRef.current = true;
          toastRef.current?.error(message);
        }
      } else if (!isPoll) {
        toastRef.current?.error(message);
      }
    } finally {
      if (isPoll) {
        inFlightPollRef.current = false;
      }
      setLoading(false);
      setRefreshing(false);
    }
  }, [enabled]);

  // Initial load + 5s polling + visibility pause/resume
  useEffect(() => {
    if (!enabled) {
      setItems([]);
      setLoading(false);
      setError('');
      authErrorNotifiedRef.current = false;
      return;
    }

    fetchItems({ isManual: false, isPoll: false });

    const intervalId = setInterval(() => {
      fetchItems({ isPoll: true });
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchItems({ isPoll: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      inFlightPollRef.current = false;
    };
  }, [enabled, fetchItems]);

  const setMutating = (itemId, active) => {
    setMutatingIds((prev) => {
      const next = new Set(prev);
      if (active) {
        next.add(itemId);
      } else {
        next.delete(itemId);
      }
      return next;
    });
  };

  const startCooking = useCallback(
    async (itemId) => {
      if (!enabled) return null;
      setMutating(itemId, true);
      requestSeqRef.current += 1;

      try {
        const updated = await kitchenPreparationService.startCooking(itemId);
        requestSeqRef.current += 1;
        setItems((prev) => prev.map((it) => (it.id === itemId ? updated : it)));
        toastRef.current?.success(`Started cooking "${updated.dishName}".`);
        await fetchItems({ isManual: true });
        return updated;
      } catch (err) {
        const message =
          err?.status === 409
            ? err.message || 'This item was already claimed or is no longer eligible for cooking.'
            : formatKitchenApiError(err, 'Unable to start cooking this item.');
        toastRef.current?.error(message);
        if (err?.status === 409 || err?.status === 404) {
          await fetchItems({ isManual: true });
        }
        return null;
      } finally {
        setMutating(itemId, false);
      }
    },
    [enabled, fetchItems]
  );

  const markReady = useCallback(
    async (itemId) => {
      if (!enabled) return null;
      setMutating(itemId, true);
      requestSeqRef.current += 1;

      try {
        const updated = await kitchenPreparationService.markReady(itemId);
        requestSeqRef.current += 1;
        setItems((prev) => prev.map((it) => (it.id === itemId ? updated : it)));
        toastRef.current?.success(`"${updated.dishName}" marked Ready for Delivery.`);
        await fetchItems({ isManual: true });
        return updated;
      } catch (err) {
        const message = formatKitchenApiError(err, 'Unable to mark item as ready.');
        toastRef.current?.error(message);
        if (err?.status === 409 || err?.status === 404 || err?.status === 403) {
          await fetchItems({ isManual: true });
        }
        return null;
      } finally {
        setMutating(itemId, false);
      }
    },
    [enabled, fetchItems]
  );

  const refresh = useCallback(() => fetchItems({ isManual: true }), [fetchItems]);

  return {
    items,
    loading,
    refreshing,
    error,
    mutatingIds,
    lastUpdatedAt,
    refresh,
    startCooking,
    markReady,
  };
}

export default useKitchenPreparation;
