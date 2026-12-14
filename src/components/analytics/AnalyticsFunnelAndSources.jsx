import { ArrowUpDown, Filter, GitFork } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

function SourceBarTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3 text-xs shadow-[var(--cq-shadow-overlay)]">
      <p className="font-semibold text-[var(--cq-text)]">{row.source}</p>
      <p className="mt-1 text-[var(--cq-text-secondary)]">
        Submitted: <strong className="text-[var(--cq-text)]">{row.submitted}</strong> · Responses:{' '}
        <strong className="text-[var(--cq-text)]">{row.responses}</strong> ({row.responseRate ?? 0}%)
      </p>
      <p className="mt-0.5 text-[var(--cq-text-secondary)]">
        Interviews: <strong className="text-[var(--cq-text)]">{row.interviews}</strong> · Offers:{' '}
        <strong className="text-[var(--cq-text)]">{row.offers}</strong>
      </p>
      {row.isLowSample && (
        <p className="mt-1 text-[10px] font-medium text-[var(--cq-warning)]">
          Low sample size (n &lt; 3) — interpret carefully
        </p>
      )}
    </div>
  );
}

export function AnalyticsFunnelAndSources({ funnel, sources }) {
  const { theme } = useTheme();
  const [sourceSort, setSourceSort] = useState('submitted');

  const sortedSources = useMemo(() => {
    const list = [...sources];
    list.sort((a, b) => {
      if (sourceSort === 'responseRate') return (b.responseRate ?? -1) - (a.responseRate ?? -1);
      if (sourceSort === 'interviewRate') return (b.interviewRate ?? -1) - (a.interviewRate ?? -1);
      return b.submitted - a.submitted;
    });
    return list;
  }, [sourceSort, sources]);

  const gridStroke = theme === 'dark' ? '#2C3144' : '#E5E7EF';
  const tickColor = theme === 'dark' ? '#A1A8BA' : '#64748B';
  const brandFill = theme === 'dark' ? '#9678FF' : '#6D4AFF';

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Conversion Funnel OR Current Stage Distribution Fallback */}
      <Card className="p-5 xl:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="cq-section-title">
              {funnel.hasReliableHistory
                ? 'Application Conversion Funnel'
                : 'Current Stage Distribution'}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              {funnel.hasReliableHistory
                ? 'Distinct applications reaching each milestone (stage-skipping supported)'
                : 'Insufficient status-history transitions — showing live stage distribution'}
            </p>
          </div>
          <GitFork className="h-4 w-4 shrink-0 text-[var(--cq-brand)]" />
        </div>

        {funnel.submittedCount === 0 && !funnel.currentStageDistribution.some((s) => s.count > 0) ? (
          <EmptyState
            className="mt-4 py-10"
            icon={<Filter className="h-5 w-5" />}
            title="No applications in scope"
            description="Adjust date or dimension filters to view funnel progression."
          />
        ) : funnel.hasReliableHistory ? (
          <div className="mt-4 space-y-3">
            {funnel.stages.map((stage) => {
              const widthPct = stage.pctOfSubmitted !== null ? Math.max(6, stage.pctOfSubmitted) : 0;
              return (
                <div key={stage.id} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--cq-text)]">{stage.label}</span>
                    <span className="tabular-nums text-[var(--cq-text-secondary)]">
                      <strong className="text-[var(--cq-text)]">{stage.count}</strong>
                      {stage.pctOfSubmitted !== null ? ` (${stage.pctOfSubmitted}% of submitted)` : ''}
                      {stage.stepConversionPct !== null && stage.id !== 'responded'
                        ? ` · ${stage.stepConversionPct}% step`
                        : ''}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${stage.count > 0 ? widthPct : 0}%`, backgroundColor: stage.color }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 px-3 py-2 text-xs">
                <span className="text-[var(--cq-text-secondary)]">
                  Closed / Rejected Outcomes (separate from funnel)
                </span>
                <span className="font-bold tabular-nums text-[var(--cq-error)]">
                  {funnel.rejectedCount}
                </span>
              </div>
              {(funnel.proxyRespondedCount > 0 || funnel.unsubmittedRejectedCount > 0) && (
                <p className="text-[11px] text-[var(--cq-text-muted)]">
                  {funnel.proxyRespondedCount > 0
                    ? `${funnel.recordedRespondedCount} response(s) from recorded history, ${funnel.proxyRespondedCount} inferred from current status. `
                    : ''}
                  {funnel.unsubmittedRejectedCount > 0
                    ? `${funnel.unsubmittedRejectedCount} rejected item(s) without submission evidence excluded from funnel.`
                    : ''}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {funnel.currentStageDistribution.map((st) => (
              <div key={st.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--cq-text)]">{st.label}</span>
                  <span className="tabular-nums text-[var(--cq-text-secondary)]">
                    {st.count} ({st.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${st.count > 0 ? Math.max(4, st.pct) : 0}%`, backgroundColor: st.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Source Effectiveness */}
      <Card className="p-5 xl:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="cq-section-title">Application Source Effectiveness</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Response and interview yield across recorded channels
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setSourceSort((prev) =>
                prev === 'submitted'
                  ? 'responseRate'
                  : prev === 'responseRate'
                    ? 'interviewRate'
                    : 'submitted'
              )
            }
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cq-text)] hover:bg-[var(--cq-surface)]"
          >
            <ArrowUpDown className="h-3 w-3 text-[var(--cq-text-muted)]" />
            Sort:{' '}
            {sourceSort === 'submitted'
              ? 'Submitted'
              : sourceSort === 'responseRate'
                ? 'Response %'
                : 'Interview %'}
          </button>
        </div>

        {sortedSources.length === 0 ? (
          <EmptyState
            className="mt-4 py-10"
            icon={<Filter className="h-5 w-5" />}
            title="No submitted source data"
            description="Submit applications beyond Saved to compare channel effectiveness."
          />
        ) : (
          <div className="mt-4 space-y-4">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sortedSources}
                  layout="vertical"
                  margin={{ top: 0, right: 18, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    unit="%"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <YAxis
                    type="category"
                    dataKey="source"
                    width={108}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <Tooltip content={<SourceBarTooltip />} />
                  <Bar dataKey="responseRate" name="Response Rate" radius={[0, 6, 6, 0]} maxBarSize={20}>
                    {sortedSources.map((entry) => (
                      <Cell
                        key={entry.source}
                        fill={entry.isLowSample ? '#94A3B8' : brandFill}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--cq-border)] text-[11px] font-semibold uppercase text-[var(--cq-text-muted)]">
                    <th className="py-2 pr-3">Source</th>
                    <th className="px-2 py-2 text-right">Submitted</th>
                    <th className="px-2 py-2 text-right">Responses</th>
                    <th className="px-2 py-2 text-right">Interviews</th>
                    <th className="px-2 py-2 text-right">Offers</th>
                    <th className="px-2 py-2 text-right">Resp %</th>
                    <th className="py-2 pl-2 text-right">Int %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cq-border)]">
                  {sortedSources.map((row) => (
                    <tr key={row.source}>
                      <td className="py-2 pr-3 font-semibold text-[var(--cq-text)]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{row.source}</span>
                          {row.isLowSample && (
                            <span className="rounded bg-[var(--cq-warning-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cq-warning)]">
                              n&lt;3
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-[var(--cq-text)]">
                        {row.submitted}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-[var(--cq-text-secondary)]">
                        {row.responses}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-[var(--cq-text-secondary)]">
                        {row.interviews}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-[var(--cq-text-secondary)]">
                        {row.offers}
                      </td>
                      <td className="px-2 py-2 text-right font-semibold tabular-nums text-[var(--cq-text)]">
                        {row.responseRate !== null ? `${row.responseRate}%` : '—'}
                      </td>
                      <td className="py-2 pl-2 text-right font-semibold tabular-nums text-[var(--cq-text)]">
                        {row.interviewRate !== null ? `${row.interviewRate}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
