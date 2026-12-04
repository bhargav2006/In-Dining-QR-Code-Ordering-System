import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, UserPlus, ChefHat } from 'lucide-react';
import staffService from '../../services/staffService';
import { useToast } from '../../context/ToastContext';
import Button from '../ui/Button';
import AddKitchenStaffModal from './AddKitchenStaffModal';

export default function KitchenStaffManagement({ onCountChange }) {
  const { toast } = useToast();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const fetchKitchenStaff = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const data = await staffService.getKitchenStaff();
        setStaffList(data);
        if (onCountChange) {
          onCountChange(data.length);
        }
      } catch (err) {
        const msg = err?.message || 'Failed to load kitchen staff accounts.';
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onCountChange]
  );

  useEffect(() => {
    fetchKitchenStaff(false);
  }, [fetchKitchenStaff]);

  const handleCreateStaff = async (dto) => {
    const created = await staffService.createKitchenStaff(dto);
    toast.success(`Kitchen staff account "${created?.username || dto.username}" created.`);
    await fetchKitchenStaff(true);
    return created;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header / Action Bar */}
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
          <h2
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              margin: '0 0 4px',
              color: 'var(--color-text)',
            }}
          >
            Kitchen Staff Management
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Manage kitchen staff login accounts assigned to your restaurant.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Button
            variant="outline"
            size="md"
            icon={RefreshCw}
            loading={refreshing}
            disabled={loading || refreshing}
            onClick={() => fetchKitchenStaff(true)}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={UserPlus}
            onClick={() => setModalOpen(true)}
          >
            Add Kitchen Staff
          </Button>
        </div>
      </div>

      {/* API Error Banner */}
      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md, 8px)',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#ef4444',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span>{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchKitchenStaff(true)}
            style={{ color: '#ef4444', borderColor: '#ef4444' }}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg, 12px)',
            color: 'var(--color-text-muted)',
          }}
        >
          <div className="w-7 h-7 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin mx-auto mb-3" />
          <p style={{ margin: 0, fontSize: '0.88rem' }}>Loading kitchen staff accounts...</p>
        </div>
      ) : staffList.length === 0 ? (
        /* Empty State */
        <div
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            background: 'var(--color-surface)',
            border: '1px dashed var(--color-border)',
            borderRadius: 'var(--radius-lg, 12px)',
          }}
        >
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              background: 'var(--color-surface-sunken)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 12px',
            }}
          >
            <ChefHat className="w-6 h-6" />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 6px', color: 'var(--color-text)' }}>
            No Kitchen Staff Accounts Yet
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Create a kitchen staff account so kitchen team members can sign in.
          </p>
          <Button variant="primary" size="sm" icon={UserPlus} onClick={() => setModalOpen(true)}>
            Add Kitchen Staff
          </Button>
        </div>
      ) : (
        /* Kitchen Staff Listing Table */
        <div
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg, 12px)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr
                  style={{
                    background: 'var(--color-surface-sunken)',
                    borderBottom: '1px solid var(--color-border)',
                    color: 'var(--color-text-muted)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  <th style={{ padding: '12px 16px' }}>ID</th>
                  <th style={{ padding: '12px 16px' }}>Username</th>
                  <th style={{ padding: '12px 16px' }}>Full Name</th>
                  <th style={{ padding: '12px 16px' }}>Email</th>
                  <th style={{ padding: '12px 16px' }}>Phone Number</th>
                  <th style={{ padding: '12px 16px' }}>Role</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((staff) => (
                  <tr
                    key={staff.id}
                    style={{
                      borderBottom: '1px solid var(--color-border)',
                    }}
                  >
                    <td
                      style={{
                        padding: '14px 16px',
                        fontFamily: 'var(--gds-font-mono, monospace)',
                        fontWeight: 700,
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      #{staff.id}
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--color-text)' }}>
                      {staff.username}
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--color-text)' }}>
                      {staff.fullName}
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--color-text-muted)' }}>
                      {staff.email}
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--color-text-muted)' }}>
                      {staff.phoneNumber || '—'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: 'var(--gds-radius-full, 9999px)',
                          background: 'rgba(16, 185, 129, 0.12)',
                          color: 'var(--color-primary, #10b981)',
                          fontSize: '0.725rem',
                          fontWeight: 700,
                        }}
                      >
                        {staff.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AddKitchenStaffModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreateStaff={handleCreateStaff}
      />
    </div>
  );
}
