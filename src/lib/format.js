/** 150 -> "2h 30m", 45 -> "45m", 120 -> "2h" */
export function formatDuration(minutes) {
  if (!minutes) return '–';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** 5790 -> "96.5" */
export function formatHours(minutes) {
  const hours = Math.round((minutes / 60) * 10) / 10;
  return hours.toLocaleString('en-GB', { maximumFractionDigits: 1 });
}

export function firstName(name = '') {
  return name.trim().split(/\s+/)[0] || name;
}

export function initials(name = '') {
  return name.trim().charAt(0).toUpperCase() || '?';
}
