export type DateRange = { startDate: string; endDate: string };

export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Mutations read the clock with todayUtc(). Queries take `today` from the client instead, so they stay
// deterministic and cacheable; a client-supplied date only changes the overdue and on-loan labels.
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

// Inclusive on both ends: ranges that share a single day overlap.
export function overlaps(a: DateRange, b: DateRange): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

export function isOverdue(loan: { status: string; endDate: string }, today: string): boolean {
  return loan.status === "approved" && loan.endDate < today;
}

// An approved loan holds the tool until it is marked returned, so an overdue loan blocks every day through today.
// Later days stay approvable: the tool may be back by then, and the owner decides when approving.
export function heldRange(loan: DateRange, today: string): DateRange {
  return { startDate: loan.startDate, endDate: loan.endDate < today ? today : loan.endDate };
}
