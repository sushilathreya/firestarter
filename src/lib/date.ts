const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

export function getTodayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateKey: string): string {
  return dateFormatter.format(new Date(`${dateKey}T12:00:00`));
}

export function formatShortDate(dateKey: string): string {
  return shortDateFormatter.format(new Date(`${dateKey}T12:00:00`));
}

export function daysBetween(from: string, to: string): number {
  const fromDate = new Date(`${from}T12:00:00`);
  const toDate = new Date(`${to}T12:00:00`);
  const diff = toDate.getTime() - fromDate.getTime();
  return Math.round(diff / 86_400_000);
}
