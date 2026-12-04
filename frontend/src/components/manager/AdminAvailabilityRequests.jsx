import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { RefreshCw, CheckCircle2, XCircle, ClipboardCheck } from 'lucide-react';
import availabilityService from '../../services/availabilityService';
import { useToast } from '../../context/ToastContext';
import { useAvailabilityPolling, formatAvailabilityApiError } from '../../hooks/useAvailabilityPolling';
import Button from '../ui/Button';
import ReviewAvailabilityModal from './ReviewAvailabilityModal';

const FILTER_OPTIONS = [
  { id: 'ALL', label: 'All' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
];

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

export default function AdminAvailabilityRequests({ onPendingCountChange, onMenuDataInvalidated }) {
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [requests, setRequests] = useState([]);
  const [allRequestsForCounts, setAllRequestsForCounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null); // { request, decision }
  const [processingRequestId, setProcessingRequestId] = useState(null);

  const authErrorNotifiedRef = useRef(false);
  const toastRef = useRef(toast);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const fetchRequests = useCallback(
    async ({ isManual = false, isPoll = false, seq = null } = {}) => {
      if (isManual) setRefreshing(true);

      try {
        const activeFilterParam = statusFilter === 'ALL' ? null : statusFilter;
        let filteredList;
        let fullList;

        if (activeFilterParam) {
          [filteredList, fullList] = await Promise.all([
            availabilityService.getAdminRequests(activeFilterParam),
            availabilityService.getAdminRequests(null),
          ]);
        } else {
          fullList = await availabilityService.getAdminRequests(null);
          filteredList = fullList;
        }

        if (seq != null && !isLatestSequence(seq)) {
          return;
        }

        setRequests(filteredList);
        setAllRequestsForCounts(fullList);
        setError('');
        authErrorNotifiedRef.current = false;

        if (onPendingCountChange) {
          const pendingCount = fullList.filter((r) => r.status === 'PENDING').length;
          onPendingCountChange(pendingCount);
        }
      } catch (err) {
        if (seq != null && !isLatestSequence(seq)) {
          return;
        }
        const msg = formatAvailabilityApiError(err, 'Failed to load availability requests.');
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
    },
    [statusFilter, onPendingCountChange]
  );

  const { nextSequence, isLatestSequence } = useAvailabilityPolling(fetchRequests, true, 5000);

  useEffect(() => {
    const seq = nextSequence();
    fetchRequests({ seq });
  }, [fetchRequests, nextSequence]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const req of allRequestsForCounts) {
      if (req.status === 'PENDING') pending += 1;
      else if (req.status === 'APPROVED') approved += 1;
      else if (req.status === 'REJECTED') rejected += 1;
    }
    return {
      total: allRequestsForCounts.length,
      pending,
      approved,
      rejected,
    };
  }, [allRequestsForCounts]);

  const handleConfirmReview = async (requestId, decision, adminRemarks) => {
    setProcessingRequestId(requestId);
    nextSequence();

    try {
      const updated =
        decision === 'APPROVED'
          ? await availabilityService.approveRequest(requestId, adminRemarks)
          : await availabilityService.rejectRequest(requestId, adminRemarks);

      toast.success(
        decision === 'APPROVED'
          ? `Approved request #${updated.id}: "${updated.dishName}" is now ${updated.currentAvailability ? 'Available' : 'Unavailable'}.`
          : `Rejected request #${updated.id} for "${updated.dishName}".`
      );

      await fetchRequests({ isManual: true, seq: nextSequence() });

      if (decision === 'APPROVED' && onMenuDataInvalidated) {
        onMenuDataInvalidated();
      }
    } catch (err) {
      if (err?.status === 409) {
        toast.error(err.message || 'This request has already been reviewed.');
        await fetchRequests({ isManual: true, seq: nextSequence() });
      }
      throw err;
    } finally {
      setProcessingRequestId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 4px', color: 'var(--color-text)' }}>
            Availability Requests
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Review kitchen staff requests to mark dishes unavailable or available again.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          icon={RefreshCw}
          loading={refreshing}
          disabled={loading || refreshing}
          onClick={() => fetchRequests({ isManual: true, seq: nextSequence() })}
        >
          Refresh
        </Button>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Requests', value: counts.total, color: 'var(--color-text)' },
          { label: 'Pending', value: counts.pending, color: '#d97706' },
          { label: 'Approved', value: counts.approved, color: 'var(--color-primary, #10b981)' },
          { label: 'Rejected', value: counts.rejected, color: '#ef4444' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border p-3.5"
            style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
              {card.label}
            </div>
            <div className="text-2xl font-extrabold font-mono mt-1" style={{ color: card.color }}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {FILTER_OPTIONS.map((opt) => {
          const active = statusFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? 'rgba(16, 185, 129, 0.12)' : 'var(--color-surface)',
                borderColor: active ? 'var(--color-primary, #10b981)' : 'var(--color-border)',
                color: active ? 'var(--color-primary, #10b981)' : 'var(--color-text)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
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
            onClick={() => fetchRequests({ isManual: true, seq: nextSequence() })}
            style={{ color: '#ef4444', borderColor: '#ef4444' }}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Loading / Empty / Table */}
      {loading ? (
        <div
          className="rounded-2xl border p-12 text-center"
          style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="w-7 h-7 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin mx-auto mb-3" />
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Loading availability requests...
          </p>
        </div>
      ) : requests.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-12 text-center"
          style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <ClipboardCheck className="w-8 h-8 mx-auto mb-2 opacity-50" style={{ color: 'var(--color-primary)' }} />
          <h3 className="text-base font-bold mb-1" style={{ color: 'var(--color-text)' }}>
            No {statusFilter === 'ALL' ? '' : `${statusFilter.toLowerCase()} `}availability requests
          </h3>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Requests submitted by kitchen staff will appear here for approval or rejection.
          </p>
        </div>
      ) : (
        <div
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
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
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Dish</th>
                  <th className="px-4 py-3">Current</th>
                  <th className="px-4 py-3">Requested</th>
                  <th className="px-4 py-3">Kitchen Staff</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Requested At</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Admin Remarks</th>
                  <th className="px-4 py-3">Reviewed By</th>
                  <th className="px-4 py-3">Reviewed At</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => {
                  const statusStyle = STATUS_STYLES[req.status] || {
                    bg: 'var(--color-surface-sunken)',
                    color: 'var(--color-text-muted)',
                  };
                  const isPending = req.status === 'PENDING';
                  const isRowProcessing = processingRequestId === req.id;

                  return (
                    <tr key={req.id} className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                      <td className="px-4 py-3 font-mono font-bold" style={{ color: 'var(--color-text-muted)' }}>
                        #{req.id}
                      </td>
                      <td className="px-4 py-3 font-bold" style={{ color: 'var(--color-text)' }}>
                        {req.dishName}
                      </td>
                      <td className="px-4 py-3">{req.currentAvailability ? 'Available' : 'Unavailable'}</td>
                      <td className="px-4 py-3 font-medium">
                        {req.requestedAvailability ? 'Available' : 'Unavailable'}
                      </td>
                      <td className="px-4 py-3">{req.requestedByName}</td>
                      <td className="px-4 py-3 max-w-xs break-words" style={{ color: 'var(--color-text-muted)' }}>
                        {req.reason}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                        {formatDateTime(req.requestedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                          style={{ backgroundColor: statusStyle.bg, color: statusStyle.color }}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-xs break-words" style={{ color: 'var(--color-text-muted)' }}>
                        {req.adminRemarks || '—'}
                      </td>
                      <td className="px-4 py-3" style={{ color: 'var(--color-text-muted)' }}>
                        {req.reviewedByName || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                        {formatDateTime(req.reviewedAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {isPending ? (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="primary"
                              size="xs"
                              icon={CheckCircle2}
                              disabled={isRowProcessing}
                              onClick={() => setReviewTarget({ request: req, decision: 'APPROVED' })}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="xs"
                              icon={XCircle}
                              disabled={isRowProcessing}
                              onClick={() => setReviewTarget({ request: req, decision: 'REJECTED' })}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                            Reviewed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ReviewAvailabilityModal
        isOpen={Boolean(reviewTarget)}
        request={reviewTarget?.request}
        decision={reviewTarget?.decision}
        onClose={() => setReviewTarget(null)}
        onConfirmReview={handleConfirmReview}
      />
    </div>
  );
}
