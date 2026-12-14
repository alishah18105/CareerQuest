import { formatDisplayDate } from './followUpService.js';

/**
 * Normalizes analytics data into a printable report model (pure, testable in Node).
 */
export function buildAnalyticsPdfModel({
  bounds,
  filters,
  kpis,
  funnel,
  sources,
  responseTime,
  aging,
  insights,
  generatedAtIso = new Date().toISOString().slice(0, 10),
}) {
  const activeFilters = [];
  if (filters?.source && filters.source !== 'all') activeFilters.push(`Source: ${filters.source}`);
  if (filters?.employmentType && filters.employmentType !== 'all') {
    activeFilters.push(`Type: ${filters.employmentType}`);
  }
  if (filters?.arrangement && filters.arrangement !== 'all') {
    activeFilters.push(`Arrangement: ${filters.arrangement}`);
  }
  if (filters?.status && filters.status !== 'all') activeFilters.push(`Status: ${filters.status}`);
  activeFilters.push(filters?.includeDemo ? 'Demo data included' : 'Demo data excluded');

  return {
    brandTitle: 'CareerQuest · Career Performance Analytics',
    generatedDateLabel: formatDisplayDate(generatedAtIso),
    dateRangeLabel: bounds?.label || 'Selected period',
    filtersSummary: activeFilters.join(' · '),
    kpis,
    funnel,
    sources,
    responseTime,
    aging,
    insights,
    definitionsAndLimitations: [
      'Denominator: Submission-based conversion metrics use submitted applications (excluding Saved-only opportunities).',
      'Employer Response Rate: Distinct submitted applications with status or recorded history reaching Screening, Interview, or Offer.',
      'Response Time: Calculated only when both appliedDate and an explicit statusHistory response timestamp exist; unresponded roles are never treated as 0 days.',
      'Low-sample channels (< 3 submitted applications) are flagged as insufficient for statistical conclusions.',
    ],
  };
}

/**
 * Generates and downloads a multi-page Career Performance PDF locally using jsPDF.
 */
export async function downloadAnalyticsPdfReport(bundle) {
  const model = buildAnalyticsPdfModel(bundle);
  const { jsPDF } = await import('jspdf');

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 54;
  let y = 44;

  const ensureSpace = (needed = 24) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 48;
    }
  };

  const drawWrapped = (text, { fontSize = 9.5, color = [51, 65, 85], bold = false, lineHeight = 13.5, indent = 0 } = {}) => {
    if (!text) return;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text), contentWidth - indent);
    lines.forEach((line) => {
      ensureSpace(lineHeight + 2);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    });
  };

  const drawHeading = (title) => {
    ensureSpace(30);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(67, 37, 184);
    doc.text(title, margin, y);
    y += 5;
    doc.setDrawColor(229, 231, 239);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  // CareerQuest Logo Mark
  doc.setFillColor(109, 74, 255);
  doc.roundedRect(margin, y, 28, 28, 7, 7, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(2);
  doc.line(margin + 7, y + 18, margin + 12, y + 13);
  doc.line(margin + 12, y + 13, margin + 15, y + 16);
  doc.line(margin + 15, y + 16, margin + 21, y + 9);
  doc.line(margin + 17, y + 9, margin + 21, y + 9);
  doc.line(margin + 21, y + 9, margin + 21, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(23, 28, 46);
  doc.text('CareerQuest', margin + 38, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Career Performance & Pipeline Analytics Report', margin + 38, y + 25);

  y += 42;

  // Scope Summary Box
  doc.setFillColor(247, 248, 252);
  doc.setDrawColor(229, 231, 239);
  doc.roundedRect(margin, y, contentWidth, 52, 8, 8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(23, 28, 46);
  doc.text(`Period: ${model.dateRangeLabel}   |   Generated: ${model.generatedDateLabel}`, margin + 12, y + 19);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const filterLine = doc.splitTextToSize(`Filters: ${model.filtersSummary}`, contentWidth - 24)[0] || '';
  doc.text(filterLine, margin + 12, y + 36);
  y += 66;

  drawHeading('Key Performance Indicators');
  const k = model.kpis;
  drawWrapped(
    `Submitted Applications: ${k.totalSubmitted}   |   Active Pipeline (Snapshot): ${k.activeApplications}   |   Requiring Follow-up: ${k.requiringFollowUp}`,
    { bold: true, color: [23, 28, 46] }
  );
  drawWrapped(
    `Employer Response Rate: ${
      k.responseRate !== null ? `${k.responseRate}%` : 'Insufficient data'
    }   |   Interview Conversion: ${
      k.interviewConversionRate !== null ? `${k.interviewConversionRate}%` : 'Insufficient data'
    }   |   Offer Conversion: ${
      k.offerConversionRate !== null ? `${k.offerConversionRate}%` : 'Insufficient data'
    }`
  );
  drawWrapped(
    `Response Time: ${
      k.averageResponseDays !== null
        ? `Avg ${k.averageResponseDays}d / Median ${k.medianResponseDays}d (${k.responseTimeSampleCount} records)`
        : 'Insufficient historical timestamp data'
    }`
  );

  drawHeading('Conversion Funnel & Stage Summary');
  if (model.funnel?.hasReliableHistory) {
    model.funnel.stages.forEach((st) => {
      drawWrapped(
        `${st.label}: ${st.count}${st.pctOfSubmitted !== null ? ` (${st.pctOfSubmitted}% of submitted)` : ''}`,
        { indent: 8 }
      );
    });
    drawWrapped(`Closed / Rejected Outcomes: ${model.funnel.rejectedCount}`, { indent: 8 });
  } else {
    drawWrapped('Insufficient historical status transitions — showing current stage distribution:', {
      bold: true,
    });
    (model.funnel?.currentStageDistribution || []).forEach((st) => {
      drawWrapped(`${st.label}: ${st.count} (${st.pct}%)`, { indent: 8 });
    });
  }

  drawHeading('Application Source Comparison');
  if (!model.sources || model.sources.length === 0) {
    drawWrapped('No submitted applications in the selected filter scope.');
  } else {
    model.sources.forEach((src) => {
      drawWrapped(
        `${src.source}: ${src.submitted} submitted · ${src.responses} responses (${
          src.responseRate ?? 0
        }%) · ${src.interviews} interviews (${src.interviewRate ?? 0}%) · ${src.offers} offers${
          src.isLowSample ? ' [Low sample < 3]' : ''
        }`,
        { indent: 6 }
      );
    });
  }

  drawHeading('Application Aging Summary (Active Pipeline)');
  drawWrapped(
    (model.aging?.buckets || []).map((b) => `${b.label}: ${b.count}`).join('   |   ') ||
      'No dated active applications.'
  );

  if (model.insights?.length > 0) {
    drawHeading('Computed Actionable Insights');
    model.insights.forEach((item, idx) => {
      drawWrapped(`${idx + 1}. ${item.title} — ${item.detail}`);
      y += 2;
    });
  }

  drawHeading('Metric Definitions & Data Limitations');
  model.definitionsAndLimitations.forEach((line) => {
    drawWrapped(`• ${line}`, { fontSize: 8.5, color: [100, 116, 139], lineHeight: 12 });
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(229, 231, 239);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(124, 133, 153);
    doc.text('CareerQuest · Generated locally in your browser (PII & notes excluded)', margin, pageHeight - 22);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
  }

  doc.save(`careerquest-analytics-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
