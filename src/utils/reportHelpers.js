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
