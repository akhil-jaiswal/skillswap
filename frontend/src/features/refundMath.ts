import type { Booking } from '../types/skillswap.ts';

export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export interface RefundBreakdown {
  fullRefundDeadlineIso: string;
  msUntilFullRefundDeadline: number;
  msUntilStart: number;
  isFullRefundWindow: boolean;
  fullRefundAmount: number;
  lateRefundAmount: number;
  currentEstimatedRefund: number;
  nonRefundableAmount: number;
  countdownLabel: string;
}

function formatDurationMs(ms: number): string {
  const absSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(absSeconds / 86400);
  const hours = Math.floor((absSeconds % 86400) / 3600);
  const minutes = Math.floor((absSeconds % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function computeRefundBreakdown(
  booking: Pick<Booking, 'startTime' | 'creditCost'>,
  nowMs: number = Date.now()
): RefundBreakdown {
  const startMs = Date.parse(booking.startTime);
  const fullRefundDeadlineMs = startMs - TWO_HOURS_MS;
  const msUntilStart = startMs - nowMs;
  const msUntilFullRefundDeadline = fullRefundDeadlineMs - nowMs;
  const isFullRefundWindow = msUntilStart >= TWO_HOURS_MS;

  const fullRefundAmount = booking.creditCost;
  const lateRefundAmount = Math.floor(booking.creditCost / 2);
  const currentEstimatedRefund = isFullRefundWindow ? fullRefundAmount : lateRefundAmount;
  const nonRefundableAmount = booking.creditCost - currentEstimatedRefund;

  let countdownLabel: string;
  if (isFullRefundWindow) {
    countdownLabel = `${formatDurationMs(msUntilFullRefundDeadline)} left for full refund`;
  } else if (msUntilStart > 0) {
    countdownLabel = `Late window · ${formatDurationMs(msUntilStart)} until session starts`;
  } else {
    countdownLabel = 'Session start has passed · Late refund policy applies';
  }

  return {
    fullRefundDeadlineIso: new Date(fullRefundDeadlineMs).toISOString(),
    msUntilFullRefundDeadline,
    msUntilStart,
    isFullRefundWindow,
    fullRefundAmount,
    lateRefundAmount,
    currentEstimatedRefund,
    nonRefundableAmount,
    countdownLabel
  };
}
