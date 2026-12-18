export const REPORT_TTL_HOURS = 5;
export const REPORT_TTL_MS = REPORT_TTL_HOURS * 60 * 60 * 1000;

/**
 * Converts a Firestore Timestamp, Date, number, or ISO string into epoch milliseconds.
 */
export function parseReportTimeMs(rawValue) {
  if (rawValue == null) {
    return null;
  }

  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? rawValue : null;
  }

  if (typeof rawValue?.toMillis === 'function') {
    const ms = rawValue.toMillis();
    return Number.isFinite(ms) ? ms : null;
  }

  if (typeof rawValue?.toDate === 'function') {
    const ms = rawValue.toDate().getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  if (typeof rawValue?.seconds === 'number') {
    const nanos =
      typeof rawValue.nanoseconds === 'number' ? rawValue.nanoseconds : 0;
    return rawValue.seconds * 1000 + Math.floor(nanos / 1e6);
  }

  const parsed = new Date(rawValue).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Resolves the expiration timestamp (ms) for a flood report (5 hours after creation).
 */
export function getReportExpiresAtMs(report) {
  const explicitExpires = parseReportTimeMs(report?.expiresAt);
  if (explicitExpires !== null) {
    return explicitExpires;
  }

  const createdMs = parseReportTimeMs(report?.createdAt);
  if (createdMs !== null) {
    return createdMs + REPORT_TTL_MS;
  }

  return null;
}

/**
 * Returns true if the report has exceeded its 5-hour lifetime.
 */
export function isReportExpired(report, nowMs = Date.now()) {
  const expiresAtMs = getReportExpiresAtMs(report);
  return expiresAtMs !== null && nowMs >= expiresAtMs;
}

/**
 * Formats remaining lifetime before automatic deletion (e.g. "Tersisa 4j 35m").
 */
export function formatRemainingTime(report, nowMs = Date.now()) {
  const expiresAtMs = getReportExpiresAtMs(report);
  if (expiresAtMs === null) {
    return `Aktif ${REPORT_TTL_HOURS} jam`;
  }

  const diffMs = expiresAtMs - nowMs;
  if (diffMs <= 0) {
    return 'Kedaluwarsa';
  }

  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 1) {
    return 'Tersisa < 1m';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `Tersisa ${minutes}m`;
  }
  if (minutes === 0) {
    return `Tersisa ${hours}j`;
  }
  return `Tersisa ${hours}j ${minutes}m`;
}

/**
 * Formats a flood report's timestamp from timestampText or createdAt.
 */
export function formatReportTimestamp(report) {
  if (report?.timestampText && String(report.timestampText).trim()) {
    return String(report.timestampText).trim();
  }

  const rawDate = report?.createdAt;
  if (!rawDate) {
    return 'Baru saja';
  }

  const dateObj =
    typeof rawDate?.toDate === 'function' ? rawDate.toDate() : new Date(rawDate);

  if (Number.isNaN(dateObj.getTime())) {
    return 'Baru saja';
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dateObj);
}

/**
 * Resolves the photo URL field across supported report payload shapes.
 */
export function getReportPhotoUrl(report) {
  return report?.imageUrl || report?.photoUrl || report?.thumbnailUrl || '';
}

/**
 * Returns true if the current user is allowed to edit or delete the given report.
 */
export function canManageReport(report, currentUser, isAdmin = false) {
  return Boolean(
    currentUser &&
      (isAdmin || (report?.userId && currentUser.uid === report.userId))
  );
}
