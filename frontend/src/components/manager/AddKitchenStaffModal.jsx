import React, { useState, useCallback } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

const INITIAL_FORM = {
  username: '',
  fullName: '',
  email: '',
  phoneNumber: '',
  password: '',
  confirmPassword: '',
};

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function formatApiError(err) {
  if (!err) return 'Unable to create kitchen staff account.';
  if (err.status === 401) {
    return 'Your session has expired or is unauthorized. Please sign in again.';
  }
  if (err.status === 403) {
    return err.message || 'Only restaurant admins can create kitchen staff accounts.';
  }
  if (err.status === 409) {
    return err.message || 'Username or email already exists.';
  }
  if (err.status === 400) {
    return err.message || 'Please review the highlighted fields and try again.';
  }
  if (err.status >= 500) {
    return 'A server error occurred while creating the account. Please try again.';
  }
  return err.message || 'Unable to create kitchen staff account.';
}

export default function AddKitchenStaffModal({ isOpen, onClose, onCreateStaff }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = useCallback(() => {
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setSubmitError('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, []);

  const handleClose = useCallback(() => {
    if (submitting) return;
    resetForm();
    onClose();
  }, [submitting, resetForm, onClose]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (submitError) {
      setSubmitError('');
    }
  };

  const validate = () => {
    const errors = {};
    const trimmedUsername = form.username.trim();
    const trimmedFullName = form.fullName.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPhone = form.phoneNumber.trim();

    if (!trimmedUsername) {
      errors.username = 'Username is required.';
    } else if (trimmedUsername.length < 4 || trimmedUsername.length > 50) {
      errors.username = 'Username must be between 4 and 50 characters.';
    } else if (!USERNAME_PATTERN.test(trimmedUsername)) {
      errors.username = 'Use only letters, numbers, periods, underscores, or hyphens.';
    }

    if (!trimmedFullName) {
      errors.fullName = 'Full name is required.';
    } else if (trimmedFullName.length > 100) {
      errors.fullName = 'Full name must not exceed 100 characters.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email is required.';
    } else if (trimmedEmail.length > 180) {
      errors.email = 'Email must not exceed 180 characters.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (trimmedPhone.length > 20) {
      errors.phoneNumber = 'Phone number must not exceed 20 characters.';
    }

    if (!form.password) {
      errors.password = 'Password is required.';
    } else if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    } else if (getUtf8ByteLength(form.password) > 72) {
      errors.password = 'Password must not exceed 72 UTF-8 bytes.';
    }

    if (!form.confirmPassword) {
      errors.confirmPassword = 'Confirm password is required.';
    } else if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      await onCreateStaff({
        username: form.username.trim(),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        password: form.password,
      });
      resetForm();
      onClose();
    } catch (err) {
      if (err?.details && typeof err.details === 'object') {
        setFieldErrors((prev) => ({ ...prev, ...err.details }));
      }
      setSubmitError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClassName =
    'w-full px-3.5 py-2.5 rounded-xl text-sm border transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-60';

  const inputStyle = (hasError) => ({
    backgroundColor: 'var(--color-surface-sunken)',
    borderColor: hasError ? '#ef4444' : 'var(--color-border)',
    color: 'var(--color-text)',
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add Kitchen Staff"
      subtitle="Create a new kitchen account for your restaurant branch."
      maxWidth="max-w-lg"
    >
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

        <div>
          <label
            htmlFor="kitchen-staff-username"
            className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: 'var(--color-text)' }}
          >
            Username <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="kitchen-staff-username"
            type="text"
            autoComplete="off"
            value={form.username}
            onChange={handleChange('username')}
            placeholder="e.g. kitchen01"
            disabled={submitting}
            className={inputClassName}
            style={inputStyle(fieldErrors.username)}
          />
          {fieldErrors.username ? (
            <p className="mt-1 text-xs" style={{ color: '#ef4444' }}>
              {fieldErrors.username}
            </p>
          ) : (
            <p className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              4–50 characters: letters, numbers, periods, underscores, or hyphens.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="kitchen-staff-fullname"
            className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: 'var(--color-text)' }}
          >
            Full Name <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id="kitchen-staff-fullname"
            type="text"
            value={form.fullName}
            onChange={handleChange('fullName')}
            placeholder="e.g. Kitchen Staff 01"
            disabled={submitting}
            className={inputClassName}
            style={inputStyle(fieldErrors.fullName)}
          />
          {fieldErrors.fullName && (
            <p className="mt-1 text-xs" style={{ color: '#ef4444' }}>
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="kitchen-staff-email"
              className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--color-text)' }}
            >
              Email <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              id="kitchen-staff-email"
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={handleChange('email')}
              placeholder="kitchen01@example.com"
              disabled={submitting}
              className={inputClassName}
              style={inputStyle(fieldErrors.email)}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs" style={{ color: '#ef4444' }}>
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="kitchen-staff-phone"
              className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--color-text)' }}
            >
              Phone Number
            </label>
            <input
              id="kitchen-staff-phone"
              type="tel"
              value={form.phoneNumber}
              onChange={handleChange('phoneNumber')}
              placeholder="Optional"
              disabled={submitting}
              className={inputClassName}
              style={inputStyle(fieldErrors.phoneNumber)}
            />
            {fieldErrors.phoneNumber && (
              <p className="mt-1 text-xs" style={{ color: '#ef4444' }}>
                {fieldErrors.phoneNumber}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="kitchen-staff-password"
            className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: 'var(--color-text)' }}
          >
            Password <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <div className="relative">
            <input
              id="kitchen-staff-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange('password')}
              placeholder="Minimum 8 characters"
              disabled={submitting}
              className={`${inputClassName} pr-10`}
              style={inputStyle(fieldErrors.password)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={submitting}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer"
              style={{ color: 'var(--color-text-muted)' }}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1 text-xs" style={{ color: '#ef4444' }}>
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="kitchen-staff-confirm-password"
            className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: 'var(--color-text)' }}
          >
            Confirm Password <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <div className="relative">
            <input
              id="kitchen-staff-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              placeholder="Re-enter password"
              disabled={submitting}
              className={`${inputClassName} pr-10`}
              style={inputStyle(fieldErrors.confirmPassword)}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              disabled={submitting}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer"
              style={{ color: 'var(--color-text-muted)' }}
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="mt-1 text-xs" style={{ color: '#ef4444' }}>
              {fieldErrors.confirmPassword}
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
            {submitting ? 'Creating...' : 'Create Kitchen Staff'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
