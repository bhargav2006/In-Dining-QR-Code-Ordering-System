import React, { useState, useCallback } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { formatAvailabilityApiError } from '../../hooks/useAvailabilityPolling';

export default function AvailabilityRequestModal({ isOpen, dish, onClose, onSubmitRequest }) {
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const requestedAvailability = dish ? !dish.available : false;

  const handleClose = useCallback(() => {
    if (submitting) return;
    setReason('');
    setFieldError('');
    setSubmitError('');
    onClose();
  }, [submitting, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !dish) return;

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setFieldError('Reason is required.');
      return;
    }
    if (trimmedReason.length > 500) {
      setFieldError('Reason must not exceed 500 characters.');
      return;
    }

    setSubmitting(true);
    setFieldError('');
    setSubmitError('');

    try {
      await onSubmitRequest({
        dishId: dish.id,
        requestedAvailability,
        reason: trimmedReason,
      });
      setReason('');
      onClose();
    } catch (err) {
      setSubmitError(formatAvailabilityApiError(err, 'Unable to submit availability request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen && Boolean(dish)}
      onClose={handleClose}
      title={requestedAvailability ? 'Request Food Availability' : 'Request Food Unavailability'}
      subtitle="Submit a request for admin review. Actual menu availability updates only after admin approval."
      maxWidth="max-w-lg"
    >
      {dish && (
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

          {/* Dish & Availability Summary */}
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
                {dish.name}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Current Availability
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                style={{
                  backgroundColor: dish.available ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                  color: dish.available ? 'var(--color-primary, #10b981)' : '#ef4444',
                }}
              >
                {dish.available ? 'Available' : 'Unavailable'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Requested Availability
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                style={{
                  backgroundColor: requestedAvailability ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)',
                  color: requestedAvailability ? 'var(--color-primary, #10b981)' : '#d97706',
                }}
              >
                {requestedAvailability ? 'Available' : 'Unavailable'}
              </span>
            </div>
          </div>

          {/* Reason */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="availability-reason"
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--color-text)' }}
              >
                Reason <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <span className="text-[11px] font-mono" style={{ color: 'var(--color-text-muted)' }}>
                {reason.length}/500
              </span>
            </div>
            <textarea
              id="availability-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (fieldError) setFieldError('');
                if (submitError) setSubmitError('');
              }}
              placeholder={
                requestedAvailability
                  ? 'e.g. Ingredients have been replenished'
                  : 'e.g. Insufficient chicken stock'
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
            <Button type="submit" variant="primary" size="md" loading={submitting} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
