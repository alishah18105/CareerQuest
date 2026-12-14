import { PIPELINE_STAGES } from '../../data/mockApplications';

export function StatusBadge({ status, size = 'md' }) {
  const stage = PIPELINE_STAGES.find((s) => s.id === status) || PIPELINE_STAGES[0];
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${sizeClass} ${stage.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${stage.dotClass}`} />
      {stage.label}
    </span>
  );
}
