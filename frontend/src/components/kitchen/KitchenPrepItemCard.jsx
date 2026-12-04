import React from 'react';
import { Flame, CheckCircle2, Clock, User } from 'lucide-react';
import Button from '../ui/Button';

function formatTimestamp(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

const STATUS_BADGE_MAP = {
  PLACED: {
    label: 'PLACED',
    bg: 'rgba(245, 158, 11, 0.14)',
    color: '#d97706',
  },
  COOKING: {
    label: 'COOKING',
    bg: 'rgba(59, 130, 246, 0.14)',
    color: '#2563eb',
  },
  READY_FOR_DELIVERY: {
    label: 'READY FOR DELIVERY',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: 'var(--color-primary, #10b981)',
  },
};

export default function KitchenPrepItemCard({ item, isMutating, onStartCooking, onMarkReady }) {
  const badge = STATUS_BADGE_MAP[item.status] || {
    label: item.status || 'UNKNOWN',
    bg: 'var(--color-surface-sunken)',
    color: 'var(--color-text-muted)',
  };

  const canStartCooking = item.status === 'PLACED' && !item.assignedKitchenStaffId;
  const canMarkReady = item.status === 'COOKING' && item.assignedToMe === true;
  const isClaimedByOther = item.status === 'COOKING' && !item.assignedToMe;
  const isReady = item.status === 'READY_FOR_DELIVERY';

  const startedAtText = formatTimestamp(item.cookingStartedAt);
  const readyAtText = formatTimestamp(item.readyAt);

  return (
    <div
      className="rounded-xl border p-3.5 flex flex-col gap-2.5 transition-colors"
      style={{
        backgroundColor: 'var(--color-surface-sunken)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Top row: Dish name & quantity + status */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span
              className="font-mono text-sm font-extrabold shrink-0"
              style={{ color: 'var(--color-primary, #10b981)' }}
            >
              {item.quantity}×
            </span>
            <h4 className="text-sm font-bold leading-snug break-words" style={{ color: 'var(--color-text)' }}>
              {item.dishName}
            </h4>
          </div>
          <div className="text-[11px] font-mono mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Order #{item.orderId} • Item #{item.id}
          </div>
        </div>

        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide shrink-0"
          style={{ backgroundColor: badge.bg, color: badge.color }}
        >
          {badge.label}
        </span>
      </div>

      {/* Metadata: Assigned staff, start time, ready time */}
      {(item.assignedKitchenStaffName || startedAtText || readyAtText) && (
        <div
          className="flex flex-col gap-1 text-xs pt-2 border-t"
          style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          {item.assignedKitchenStaffName && (
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 shrink-0" />
              <span>
                Chef: <strong style={{ color: 'var(--color-text)' }}>{item.assignedKitchenStaffName}</strong>
                {item.assignedToMe ? ' (You)' : ''}
              </span>
            </div>
          )}
          {startedAtText && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Started: {startedAtText}</span>
            </div>
          )}
          {readyAtText && (
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-primary, #10b981)' }} />
              <span>Ready at: {readyAtText}</span>
            </div>
          )}
        </div>
      )}

      {/* Action Footer */}
      {canStartCooking && (
        <Button
          variant="primary"
          size="sm"
          icon={Flame}
          loading={isMutating}
          disabled={isMutating}
          onClick={() => onStartCooking(item.id)}
          className="w-full mt-1"
        >
          {isMutating ? 'Claiming...' : 'Start Cooking'}
        </Button>
      )}

      {canMarkReady && (
        <Button
          variant="primary"
          size="sm"
          icon={CheckCircle2}
          loading={isMutating}
          disabled={isMutating}
          onClick={() => onMarkReady(item.id)}
          className="w-full mt-1"
        >
          {isMutating ? 'Updating...' : 'Mark Ready'}
        </Button>
      )}

      {isClaimedByOther && (
        <div
          className="text-xs px-2.5 py-1.5 rounded-lg border text-center font-medium"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          Being prepared by {item.assignedKitchenStaffName || 'another chef'}
        </div>
      )}

      {isReady && (
        <div
          className="text-xs px-2.5 py-1.5 rounded-lg text-center font-semibold"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            color: 'var(--color-primary, #10b981)',
          }}
        >
          Waiting for waiter pickup
        </div>
      )}
    </div>
  );
}
