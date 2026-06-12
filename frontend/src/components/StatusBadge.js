const STATUS_ICONS = {
  Applied: '📤',
  Interview: '🗓',
  Selected: '✅',
  Rejected: '✕',
};

export default function StatusBadge({ status }) {
  const cls = `badge badge-${status?.toLowerCase()}`;
  return (
    <span className={cls}>
      {STATUS_ICONS[status]} {status}
    </span>
  );
}
