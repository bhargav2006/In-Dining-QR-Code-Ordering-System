import React, { useState, useCallback } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { formatAvailabilityApiError } from '../../hooks/useAvailabilityPolling';

export default function ReviewAvailabilityModal({
  isOpen,
  request,
  decision, // 'APPROVED' | 'REJECTED'
  onClose,
  onConfirmReview,
}) {
  const [adminRemarks, setAdminRemarks] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isApprove = decision === 'APPROVED';

  const handleClose = useCallback(() => {
    if (submitting) return;
    setAdminRemarks('');
    setFieldError('');
    setSubmitError('');
    onClose();
  }, [submitting, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !request) return;

    const trimmed = adminRemarks.trim();
    if (trimmed.length > 500) {
      setFieldError('Admin remarks must not exceed 500 characters.');
      return;
    }

    setSubmitting(true);
    setFieldError('');
    setSubmitError('');

    try {
      await onConfirmReview(request.id, decision, trimmed);
      setAdminRemarks('');
      onClose();
    } catch (err) {
      setSubmitError(formatAvailabilityApiError(err, 'Unable to submit review decision.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen && Boolean(request)}
      onClose={handleClose}
      title={isApprove ? 'Approve Availability Request' : 'Reject Availability Request'}
      subtitle={`Request #${request?.id ?? ''}`}
      maxWidth="max-w-lg"
    >
      {request && (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-xl text-sm border"
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                color: '#ef4444',
              }}
            >
              {submitError}
            </div>
          )}

          {/* Request Summary */}
          <div
            className="rounded-xl border p-3.5 space-y-2 text-sm"
            style={{
              backgroundColor: 'var(--color-surface-sunken)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Dish
              </span>
              <span className="font-bold" style={{ color: 'var(--color-text)' }}>
                {request.dishName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Requested By
              </span>
              <span className="font-medium" style={{ color: 'var(--color-text)' }}>
                {request.requestedByName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Current Availability
              </span>
              <span className="font-semibold">
                {request.currentAvailability ? 'Available' : 'Unavailable'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Requested Availability
              </span>
              <span
                className="font-bold"
                style={{
                  color: request.requestedAvailability ? 'var(--color-primary, #10b981)' : '#d97706',
                }}
              >
                {request.requestedAvailability ? 'Available' : 'Unavailable'}
              </span>
            </div>

            <div className="pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <div className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--color-text-muted)' }}>
                Reason
              </div>
              <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--color-text)' }}>
                {request.reason}
              </p>
            </div>
          </div>

          {/* Impact notice */}
          <div
            className="p-3 rounded-xl border text-xs leading-relaxed"
            style={{
              backgroundColor: isApprove ? 'rgba(16, 185, 129, 0.08)' : 'var(--color-surface-sunken)',
              borderColor: isApprove ? 'rgba(16, 185, 129, 0.25)' : 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            {isApprove ? (
              <>
                Approving this request will update <strong style={{ color: 'var(--color-text)' }}>{request.dishName}</strong>{' '}
                to <strong style={{ color: 'var(--color-text)' }}>{request.requestedAvailability ? 'Available' : 'Unavailable'}</strong>{' '}
                on the customer menu.
              </>
            ) : (
              <>
                Rejecting this request will keep <strong style={{ color: 'var(--color-text)' }}>{request.dishName}</strong>{' '}
                at its current availability ({request.currentAvailability ? 'Available' : 'Unavailable'}).
              </>
            )}
          </div>

          {/* Optional Admin Remarks */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="admin-review-remarks"
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--color-text)' }}
              >
                Admin Remarks (Optional)
              </label>
              <span className="text-[11px] font-mono" style={{ color: 'var(--color-text-muted)' }}>
                {adminRemarks.length}/500
              </span>
            </div>
            <textarea
              id="admin-review-remarks"
              rows={3}
              maxLength={500}
              value={adminRemarks}
              onChange={(e) => {
                setAdminRemarks(e.target.value);
                if (fieldError) setFieldError('');
                if (submitError) setSubmitError('');
              }}
              placeholder={
                isApprove
                  ? 'e.g. Approved. Restocking is in progress.'
                  : 'e.g. Stock verification is still pending.'
              }
              disabled={submitting}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm border transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-60"
              style={{
                backgroundColor: 'var(--color-surface-sunken)',
                borderColor: fieldError ? '#ef4444' : 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            />
            {fieldError && (
              <p className="mt-1 text-xs" style={{ color: '#ef4444' }}>
                {fieldError}
              </p>
            )}
          </div>

          <div
            className="flex items-center justify-end gap-3 pt-4 border-t"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <Button variant="outline" size="md" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isApprove ? 'primary' : 'danger'}
              size="md"
              loading={submitting}
              disabled={submitting}
            >
              {submitting
                ? isApprove
                  ? 'Approving...'
                  : 'Rejecting...'
                : isApprove
                  ? 'Confirm Approve'
                  : 'Confirm Reject'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
