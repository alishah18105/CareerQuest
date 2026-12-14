import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnalyticsActivityChart } from '../components/analytics/AnalyticsActivityChart';
import { AnalyticsConsistencyHeatmap } from '../components/analytics/AnalyticsConsistencyHeatmap';
import { AnalyticsDistributionsAndInsights } from '../components/analytics/AnalyticsDistributionsAndInsights';
import { AnalyticsFunnelAndSources } from '../components/analytics/AnalyticsFunnelAndSources';
import { AnalyticsKpiGrid } from '../components/analytics/AnalyticsKpiGrid';
import { AnalyticsResponseAndAging } from '../components/analytics/AnalyticsResponseAndAging';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/FormField';
import {
  APPLICATION_SOURCES,
  EMPLOYMENT_TYPES,
  PIPELINE_STAGES,
  WORK_ARRANGEMENTS,
} from '../data/mockApplications';
import { useCareerQuest } from '../hooks/useCareerQuest';
import {
  buildAnalyticsCoachPrompt,
  buildAnalyticsCsv,
  buildAnalyticsTrendSeries,
  buildConsistencyHeatmap,
  buildConversionFunnel,
  buildDeterministicInsights,
  buildDistributions,
  buildSourceEffectiveness,
  computeAdvancedKpis,
  computeApplicationAging,
  computeResponseTimeMetrics,
  filterAnalyticsApplications,
} from '../services/advancedAnalyticsService';
import { downloadAnalyticsPdfReport } from '../services/analyticsReportExport';
import { deriveSmartTasks } from '../services/followUpService';

const DATE_PRESETS = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'this-month', label: 'This month' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom range' },
];

export function AnalyticsPage() {
  const {
    applications,
    hasDemoData,
    demoCount,
    loadDemoData,
    demoActionLoading,
    openAddModal,
    setSelectedApplicationId,
    openFollowUpModal,
    openCoachWithPrompt,
    showToast,
  } = useCareerQuest();

  const [datePreset, setDatePreset] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [employmentFilter, setEmploymentFilter] = useState('all');
  const [arrangementFilter, setArrangementFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [includeDemo, setIncludeDemo] = useState(false);

  const [trendAggregation, setTrendAggregation] = useState('daily');
  const [heatmapPeriod, setHeatmapPeriod] = useState('12w');
  const [exportingPdf, setExportingPdf] = useState(false);

  const filters = useMemo(
    () => ({
      datePreset,
      customStart,
      customEnd,
      source: sourceFilter,
      employmentType: employmentFilter,
      arrangement: arrangementFilter,
      status: statusFilter,
      includeDemo,
    }),
    [
      arrangementFilter,
      customEnd,
      customStart,
      datePreset,
      employmentFilter,
      includeDemo,
      sourceFilter,
      statusFilter,
    ]
  );

  const availableSources = useMemo(() => {
    const set = new Set(APPLICATION_SOURCES);
    applications.forEach((a) => {
      if (a.source) set.add(a.source);
    });
    return Array.from(set);
  }, [applications]);

  const { bounds, dimensionMatched, periodApps, previousPeriodApps } = useMemo(
    () => filterAnalyticsApplications(applications, filters),
    [applications, filters]
  );

  const scopedTasks = useMemo(
    () => deriveSmartTasks(dimensionMatched),
    [dimensionMatched]
  );

  const kpis = useMemo(
    () => computeAdvancedKpis(periodApps, previousPeriodApps, dimensionMatched, scopedTasks),
    [dimensionMatched, periodApps, previousPeriodApps, scopedTasks]
  );

  const trendData = useMemo(
    () => buildAnalyticsTrendSeries(periodApps, trendAggregation, bounds),
    [bounds, periodApps, trendAggregation]
  );

  const funnel = useMemo(() => buildConversionFunnel(periodApps), [periodApps]);
  const sources = useMemo(() => buildSourceEffectiveness(periodApps), [periodApps]);
  const responseTime = useMemo(() => computeResponseTimeMetrics(periodApps), [periodApps]);

  const heatmap = useMemo(
    () => buildConsistencyHeatmap(dimensionMatched, heatmapPeriod),
    [dimensionMatched, heatmapPeriod]
  );

  const aging = useMemo(
    () => computeApplicationAging(dimensionMatched, scopedTasks),
    [dimensionMatched, scopedTasks]
  );

  const distributions = useMemo(() => buildDistributions(periodApps), [periodApps]);

  const insights = useMemo(
    () =>
      buildDeterministicInsights({
        kpis,
        sources,
        aging,
        smartTasks: scopedTasks,
        bounds,
      }),
    [aging, bounds, kpis, scopedTasks, sources]
  );

  const coachPromptPreview = useMemo(
    () =>
      buildAnalyticsCoachPrompt({
        bounds,
        filters,
        kpis,
        funnel,
        sources,
        aging,
      }),
    [aging, bounds, filters, funnel, kpis, sources]
  );

  const hasNonDefaultFilters =
    datePreset !== '30d' ||
    sourceFilter !== 'all' ||
    employmentFilter !== 'all' ||
    arrangementFilter !== 'all' ||
    statusFilter !== 'all' ||
    includeDemo;

  const resetFilters = () => {
    setDatePreset('30d');
    setCustomStart('');
    setCustomEnd('');
    setSourceFilter('all');
    setEmploymentFilter('all');
    setArrangementFilter('all');
    setStatusFilter('all');
    setIncludeDemo(false);
  };

  const handleExportCsv = () => {
    try {
      const csv = buildAnalyticsCsv(periodApps);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careerquest-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast({
        title: 'CSV exported',
        description: `${periodApps.length} filtered records exported safely.`,
        tone: 'emerald',
      });
    } catch (err) {
      showToast({
        title: 'CSV export failed',
        description: err?.message || 'Unable to export CSV.',
        tone: 'amber',
      });
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadAnalyticsPdfReport({
        bounds,
        filters,
        kpis,
        funnel,
        sources,
        responseTime,
        aging,
        insights,
      });
      showToast({
        title: 'PDF report downloaded',
        description: 'Career performance report generated locally.',
        tone: 'emerald',
      });
    } catch (err) {
      showToast({
        title: 'PDF export failed',
        description: err?.message || 'Unable to generate PDF report.',
        tone: 'amber',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const realCount = applications.filter((a) => !a.isDemo).length;
  const showEmptyWorkspace = applications.length === 0 || (!includeDemo && realCount === 0);

  return (
    <div className="min-w-0 space-y-4">
      {/* Compact Analytics Controls & Export Header */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--cq-text)]">
                {periodApps.length} in period · {dimensionMatched.length} total scope
              </span>
              {hasDemoData && !includeDemo && (
                <span className="text-[11px] font-medium text-[var(--cq-text-muted)]">
                  {demoCount} demo records excluded by default
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--cq-text-secondary)]">
              Track verified submission conversions, response times, source effectiveness, and
              pipeline aging.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={periodApps.length === 0}
              leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </Button>

            <Button
              variant="secondary"
              size="sm"
              loading={exportingPdf}
              disabled={dimensionMatched.length === 0}
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={handleExportPdf}
            >
              Export PDF
            </Button>
          </div>
        </div>

        {/* Global Filters Grid */}
        <div className="mt-3.5 grid grid-cols-1 gap-2.5 border-t border-[var(--cq-border)] pt-3.5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label
              htmlFor="analytics-date-preset"
              className="mb-1 block text-[11px] font-medium text-[var(--cq-text-secondary)]"
            >
              Date Range
            </label>
            <Select
              id="analytics-date-preset"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label
              htmlFor="analytics-source"
              className="mb-1 block text-[11px] font-medium text-[var(--cq-text-secondary)]"
            >
              Source
            </label>
            <Select
              id="analytics-source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
            >
              <option value="all">All sources</option>
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label
              htmlFor="analytics-employment"
              className="mb-1 block text-[11px] font-medium text-[var(--cq-text-secondary)]"
            >
              Employment Type
            </label>
            <Select
              id="analytics-employment"
              value={employmentFilter}
              onChange={(e) => setEmploymentFilter(e.target.value)}
            >
              <option value="all">All types</option>
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
              <option value="Unspecified">Unspecified</option>
            </Select>
          </div>

          <div>
            <label
              htmlFor="analytics-arrangement"
              className="mb-1 block text-[11px] font-medium text-[var(--cq-text-secondary)]"
            >
              Arrangement
            </label>
            <Select
              id="analytics-arrangement"
              value={arrangementFilter}
              onChange={(e) => setArrangementFilter(e.target.value)}
            >
              <option value="all">All arrangements</option>
              {WORK_ARRANGEMENTS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
              <option value="Unspecified">Unspecified</option>
            </Select>
          </div>

          <div>
            <label
              htmlFor="analytics-status"
              className="mb-1 block text-[11px] font-medium text-[var(--cq-text-secondary)]"
            >
              Status
            </label>
            <Select
              id="analytics-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col justify-end gap-1.5">
            <label className="flex h-9 cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-3 text-xs font-medium text-[var(--cq-text)]">
              <span className="truncate">Include demo</span>
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => setIncludeDemo(e.target.checked)}
                className="h-4 w-4 accent-[var(--cq-brand)]"
              />
            </label>
          </div>
        </div>

        {/* Optional Custom Date Range Inputs */}
        {(datePreset === 'custom' || hasNonDefaultFilters) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {datePreset === 'custom' ? (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  aria-label="Custom start date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-8 w-auto text-xs"
                />
                <span className="text-xs text-[var(--cq-text-muted)]">to</span>
                <Input
                  type="date"
                  aria-label="Custom end date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-8 w-auto text-xs"
                />
              </div>
            ) : (
              <span />
            )}

            {hasNonDefaultFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cq-brand)] hover:underline dark:text-[#C4B5FD]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset filters
              </button>
            )}
          </div>
        )}
      </Card>

      {showEmptyWorkspace ? (
        <EmptyState
          className="py-16"
          icon={<BarChart3 className="h-6 w-6" />}
          title={
            hasDemoData
              ? 'No personal applications tracked yet (demo data excluded)'
              : 'Analytics unlock once you log job applications'
          }
          description={
            hasDemoData
              ? `You currently have ${demoCount} sample demo records. Add a real job application or toggle "Include demo" to preview analytics.`
              : 'Add real job applications or load demo data to view conversion funnels, consistency heatmaps, and response times.'
          }
          actions={
            <>
              <Button
                variant="primary"
                size="md"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => openAddModal('applied')}
              >
                Add Application
              </Button>
              {hasDemoData ? (
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<Sparkles className="h-4 w-4 text-[var(--cq-brand)]" />}
                  onClick={() => setIncludeDemo(true)}
                >
                  Include Demo Data
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="md"
                  loading={demoActionLoading}
                  leftIcon={<Sparkles className="h-4 w-4 text-[var(--cq-brand)]" />}
                  onClick={loadDemoData}
                >
                  Load Demo Data
                </Button>
              )}
            </>
          }
        />
      ) : (
        <>
          <AnalyticsKpiGrid kpis={kpis} periodLabel={bounds.label} />

          <AnalyticsActivityChart
            data={trendData}
            aggregation={trendAggregation}
            onChangeAggregation={setTrendAggregation}
            periodLabel={bounds.label}
          />

          <AnalyticsFunnelAndSources funnel={funnel} sources={sources} />

          <AnalyticsConsistencyHeatmap
            heatmap={heatmap}
            periodKey={heatmapPeriod}
            onChangePeriod={setHeatmapPeriod}
          />

          <AnalyticsResponseAndAging
            responseTime={responseTime}
            aging={aging}
            onSelectApplication={setSelectedApplicationId}
            onScheduleFollowUp={openFollowUpModal}
          />

          <AnalyticsDistributionsAndInsights
            distributions={distributions}
            insights={insights}
            coachPromptPreview={coachPromptPreview}
            onSendToCoach={(prompt) => openCoachWithPrompt(prompt, { mode: 'pipeline', appId: '' })}
          />
        </>
      )}
    </div>
  );
}
