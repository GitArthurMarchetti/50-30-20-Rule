/**
 * A transaction date is a calendar day, stored as midnight UTC. Months are cut in UTC too, so the
 * time zone of the server or of the browser never moves a transaction to another day or month.
 */
export function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function startOfNextMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}

/** The day picked in a date input ("2026-12-05") as a stored date. */
export function dayToDate(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

/** The day suggested for a new transaction: today, or the first day when another month is open. */
export function suggestedDay(selectedMonth: Date, today = new Date()): string {
  const isCurrentMonth =
    selectedMonth.getFullYear() === today.getFullYear() && selectedMonth.getMonth() === today.getMonth();
  const day = isCurrentMonth ? today.getDate() : 1;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${selectedMonth.getFullYear()}-${pad(selectedMonth.getMonth() + 1)}-${pad(day)}`;
}
