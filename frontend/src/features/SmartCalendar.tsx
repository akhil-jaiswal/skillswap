import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Coins } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Booking, Member } from '../types/skillswap.ts';
import { getMemberName } from './formatters.ts';

interface SmartCalendarProps {
  bookings: Booking[];
  members: Member[];
  activeMemberId: string;
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function getMondayOfWeek(date: Date): Date {
  const dayStart = startOfLocalDay(date);
  const day = dayStart.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(dayStart);
  monday.setDate(dayStart.getDate() + diff);
  return monday;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(date.getDate() + days);
  return next;
}

function toLocalDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatTimeShort(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function SmartCalendar({ bookings, members, activeMemberId }: SmartCalendarProps) {
  const [weekOffset, setWeekOffset] = useState(0);

  // Exclude CANCELLED sessions from upcoming/active calendar commitments
  const commitmentBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.status !== 'CANCELLED')
        .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime)),
    [bookings]
  );

  const today = startOfLocalDay(new Date());
  const todayKey = toLocalDateKey(today);
  const weekStart = addDays(getMondayOfWeek(today), weekOffset * 7);

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const dt = addDays(weekStart, i);
        return {
          date: dt,
          key: toLocalDateKey(dt),
          weekday: dt.toLocaleDateString(undefined, { weekday: 'short' }),
          dayLabel: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          isToday: toLocalDateKey(dt) === todayKey
        };
      }),
    [todayKey, weekStart]
  );

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const day of weekDays) {
      map.set(day.key, []);
    }
    for (const booking of commitmentBookings) {
      const key = toLocalDateKey(new Date(booking.startTime));
      if (map.has(key)) {
        map.get(key)!.push(booking);
      }
    }
    return map;
  }, [commitmentBookings, weekDays]);

  const weekRangeLabel = `${weekDays[0]!.dayLabel} – ${weekDays[6]!.dayLabel}`;

  return (
    <div
      data-testid="smart-calendar-view"
      className="ss-glass-elevated rounded-2xl p-4 sm:p-6 space-y-4"
    >
      {/* Calendar Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[var(--ss-border-subtle)]">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-[var(--ss-brand-primary)]" />
          <h2 className="text-base font-bold text-[var(--ss-ink-primary)]">
            7-Day Commitment Schedule ({weekRangeLabel})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            aria-label="Previous week"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] hover:border-[var(--ss-border-strong)] text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition ${
              weekOffset === 0
                ? 'ss-cta-glow border-transparent'
                : 'border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] hover:border-[var(--ss-border-strong)]'
            }`}
          >
            Today
          </button>

          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            aria-label="Next week"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] hover:border-[var(--ss-border-strong)] text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer transition"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Desktop 7-Day Grid + Mobile Stacked Agenda */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {weekDays.map((day) => {
          const dayItems = bookingsByDay.get(day.key) ?? [];
          return (
            <div
              key={day.key}
              className={`rounded-xl border p-3 flex flex-col gap-2 min-h-[140px] transition ${
                day.isToday
                  ? 'border-[var(--ss-border-strong)] bg-[var(--ss-bg-accent-soft)] shadow-[0_0_20px_rgba(77,226,230,0.08)]'
                  : 'border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--ss-border-subtle)] pb-1.5">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ss-ink-secondary)]">
                    {day.weekday}
                  </div>
                  <div className="text-xs font-bold text-[var(--ss-ink-primary)]">
                    {day.dayLabel}
                  </div>
                </div>
                {day.isToday && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[var(--ss-brand-primary)]">
                    Today
                  </span>
                )}
              </div>

              {dayItems.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-[11px] text-[var(--ss-ink-muted)] text-center py-2">
                  No sessions
                </div>
              ) : (
                <div className="space-y-2">
                  {dayItems.map((booking) => {
                    const isLearner = booking.learnerId === activeMemberId;
                    const peerName = getMemberName(
                      members,
                      isLearner ? booking.mentorId : booking.learnerId
                    );
                    const isCompleted = booking.status === 'COMPLETED';
                    return (
                      <div
                        key={booking.id}
                        className={`rounded-lg border p-2 text-xs space-y-1 ${
                          isCompleted
                            ? 'bg-[var(--ss-completed-bg)] border-[var(--ss-completed-border)]'
                            : isLearner
                              ? 'bg-[var(--ss-pending-bg)] border-[var(--ss-pending-border)]'
                              : 'bg-[var(--ss-bg-surface)] border-[var(--ss-border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded border ${
                              isLearner
                                ? 'bg-[var(--ss-pending-bg)] text-[var(--ss-pending)] border-[var(--ss-pending-border)]'
                                : 'bg-[var(--ss-bg-accent-soft)] text-[var(--ss-brand-primary)] border-[var(--ss-border-strong)]'
                            }`}
                          >
                            {isLearner ? 'Learning' : 'Teaching'}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--ss-ink-secondary)]">
                            {booking.status}
                          </span>
                        </div>
                        <div className="font-bold text-[var(--ss-ink-primary)] leading-tight line-clamp-2">
                          {booking.skillTitle}
                        </div>
                        <div className="text-[11px] text-[var(--ss-ink-secondary)] tabular-nums">
                          {formatTimeShort(booking.startTime)} – {formatTimeShort(booking.endTime)}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[var(--ss-ink-secondary)]">
                          <span className="truncate">{peerName}</span>
                          <span className="inline-flex items-center gap-0.5 font-bold text-[var(--ss-credit-gold-ink)] shrink-0">
                            <Coins className="w-3 h-3" />
                            {booking.creditCost}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
