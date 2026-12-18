import ReportCard from './ReportCard';
import StatusState from './StatusState';

/**
 * Renders the flood reports panel across loading, error, empty, and populated states.
 */
export default function ReportList({
  reports = [],
  isLoading = false,
  error = '',
  onRetry,
  onSelectReport,
  onEditReport,
  onDeleteReport,
  onPreviewPhoto,
  deletingReportId = null,
  nowMs,
  selectedReport = null,
  currentUser = null,
  isAdmin = false,
  emptyMessage,
}) {
  if (isLoading) {
    return <StatusState type="loading" />;
  }

  if (error) {
    const errorMessage =
      typeof error === 'string'
        ? error
        : error?.message || 'Gagal memuat data laporan banjir.';

    return (
      <StatusState type="error" message={errorMessage} onRetry={onRetry} />
    );
  }

  if (!reports || reports.length === 0) {
    return (
      <StatusState type="empty" message={emptyMessage} onRetry={onRetry} />
    );
  }

  return (
    <ul
      aria-label="Daftar laporan banjir terkini"
      className="space-y-3.5 overflow-y-auto pr-1"
    >
      {reports.map((report, index) => (
        <li
          key={report.id ?? `${report.lat}-${report.lng}-${index}`}
          className="animate-fade-up"
          style={{ animationDelay: `${Math.min(index, 6) * 80}ms` }}
        >
          <ReportCard
            report={report}
            isSelected={Boolean(
              selectedReport?.id && selectedReport.id === report.id
            )}
            isDeleting={Boolean(
              deletingReportId && deletingReportId === report.id
            )}
            nowMs={nowMs}
            currentUser={currentUser}
            isAdmin={isAdmin}
            onSelect={onSelectReport}
            onEdit={onEditReport}
            onDelete={onDeleteReport}
            onPreviewPhoto={onPreviewPhoto}
          />
        </li>
      ))}
    </ul>
  );
}
