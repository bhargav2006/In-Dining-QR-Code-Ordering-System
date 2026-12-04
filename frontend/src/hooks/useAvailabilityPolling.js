import { useEffect, useRef, useCallback } from 'react';

const DEFAULT_POLL_INTERVAL_MS = 5000;

export function formatAvailabilityApiError(err, fallback = 'An unexpected error occurred.') {
  if (!err) return fallback;
  switch (err.status) {
    case 400:
      return err.message || 'Invalid input. Please check your entries.';
    case 401:
      return 'Authentication expired or missing. Please sign in again.';
    case 403:
      return err.message || 'You are not authorized to perform this action.';
    case 404:
      return err.message || 'Dish or availability request not found.';
    case 409:
      return err.message || 'Conflict: a pending request already exists or the request was already reviewed.';
    default:
      if (err.status >= 500) {
        return 'A server error occurred. Please try again.';
      }
      return err.message || fallback;
  }
}

export function useAvailabilityPolling(fetchFn, enabled = true, intervalMs = DEFAULT_POLL_INTERVAL_MS) {
  const inFlightRef = useRef(false);
  const seqRef = useRef(0);
  const fetchFnRef = useRef(fetchFn);

  useEffect(() => {
    fetchFnRef.current = fetchFn;
  }, [fetchFn]);

  const nextSequence = useCallback(() => {
    seqRef.current += 1;
    return seqRef.current;
  }, []);

  const isLatestSequence = useCallback((seq) => seq >= seqRef.current, []);

  const executePoll = useCallback(async () => {
    if (!enabled || document.visibilityState === 'hidden' || inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    const seq = ++seqRef.current;
    try {
      await fetchFnRef.current({ isPoll: true, seq });
    } finally {
      inFlightRef.current = false;
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      inFlightRef.current = false;
      return;
    }

    const timer = setInterval(executePoll, intervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        executePoll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      inFlightRef.current = false;
    };
  }, [enabled, intervalMs, executePoll]);

  return {
    nextSequence,
    isLatestSequence,
  };
}

export default useAvailabilityPolling;
