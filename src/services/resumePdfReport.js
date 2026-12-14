import { formatDisplayDate } from './followUpService.js';

const AI_DISCLAIMER =
  'AI-generated assessment for career guidance only — not an actual employer ATS score or hiring guarantee.';

function formatReportDate(isoOrMs) {
  if (!isoOrMs) return formatDisplayDate(new Date().toISOString().slice(0, 10));
  if (typeof isoOrMs === 'number') {
    return formatDisplayDate(new Date(isoOrMs).toISOString().slice(0, 10));
  }
  const str = String(isoOrMs);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return formatDisplayDate(str.slice(0, 10));
  }
  return str;
}

/**
 * Normalizes a Resume Lab analysis or saved Firestore report into a predictable PDF/text model.
 */
export function buildResumeReportContent(report) {
  const results = report?.results || report || {};
  const analysisType =
    report?.analysisType === 'general-review' || results?.compatibilityScore === null
      ? 'general-review'
      : 'job-match';

  const company = String(report?.targetCompany || '').trim();
  const role = String(report?.targetRole || '').trim();
  const targetOpportunity =
    analysisType === 'general-review'
      ? role
        ? `General Resume Review (${role})`
        : 'General Resume Review'
      : company && role
        ? `${company} — ${role}`
        : company || role || 'Target Job Description';

  const compatibilityScore =
    analysisType === 'job-match' && Number.isFinite(Number(results.compatibilityScore))
      ? Math.round(Number(results.compatibilityScore))
      : null;

  return {
    brandTitle: 'CareerQuest · AI Resume Lab',
    reportTitle: String(report?.title || '').trim() || `Resume Evaluation — ${targetOpportunity}`,
    resumeDisplayName: String(report?.resumeDisplayName || report?.fileName || 'Resume').trim(),
    targetOpportunity,
    targetCompany: company,
    targetRole: role,
    analysisType,
    analysisDateLabel: formatReportDate(report?.createdAtMs || report?.analyzedAtIso || report?.analyzedAt),
    modelUsed: String(report?.modelUsed || 'Gemini AI').trim(),
    compatibilityScore,
    disclaimer: AI_DISCLAIMER,
    readabilityAssessment: String(results.readabilityAssessment || '').trim(),
    experienceAlignment: String(results.experienceAlignment || '').trim(),
    keywordRelevance: String(results.keywordRelevance || '').trim(),
    summary: String(results.summary || '').trim(),
    matchingSkills: Array.isArray(results.matchingSkills) ? results.matchingSkills : [],
    inferredSkills: Array.isArray(results.inferredSkills) ? results.inferredSkills : [],
    missingSkills: Array.isArray(results.missingSkills) ? results.missingSkills : [],
    relevantKeywords: Array.isArray(results.relevantKeywords) ? results.relevantKeywords : [],
    priorityLearningAreas: Array.isArray(results.priorityLearningAreas)
      ? results.priorityLearningAreas
      : [],
    improvementSuggestions: Array.isArray(results.improvementSuggestions)
      ? results.improvementSuggestions
      : [],
    personalizedRecommendations: Array.isArray(results.personalizedRecommendations)
      ? results.personalizedRecommendations
      : [],
  };
}

/**
 * Generates a clean plain-text summary for clipboard sharing.
 */
export function formatReportPlainTextSummary(report) {
  const data = buildResumeReportContent(report);
  const lines = [
    data.brandTitle,
    data.reportTitle,
    `Resume: ${data.resumeDisplayName}`,
    `Target: ${data.targetOpportunity}`,
    `Date: ${data.analysisDateLabel} | Model: ${data.modelUsed}`,
    data.compatibilityScore !== null
      ? `AI-Estimated Compatibility: ${data.compatibilityScore}% (estimate only — not an employer ATS score)`
      : 'Analysis Mode: General Resume Review (no job-match score)',
    '',
    'Executive Summary:',
    data.summary,
    '',
    'Resume Readability:',
    data.readabilityAssessment,
    '',
    `Documented Skills (${data.matchingSkills.length}): ${data.matchingSkills.join(', ') || 'None listed'}`,
    `Missing or Weakly Demonstrated (${data.missingSkills.length}): ${data.missingSkills.join(', ') || 'None noted'}`,
  ];

  if (data.improvementSuggestions.length > 0) {
    lines.push('', 'Prioritized Improvements:');
    data.improvementSuggestions.forEach((item, i) => {
      lines.push(`${i + 1}. [${item.impact}] ${item.title} — ${item.detail}`);
    });
  }

  if (data.personalizedRecommendations.length > 0) {
    lines.push('', 'Recommendations:');
    data.personalizedRecommendations.forEach((rec, i) => {
      lines.push(`${i + 1}. ${rec}`);
    });
  }

  lines.push('', `Disclaimer: ${data.disclaimer}`);
  return lines.join('\n');
}

/**
 * Generates and downloads a multi-page PDF report locally in the browser using jsPDF.
 */
export async function downloadResumePdfReport(report) {
  const data = buildResumeReportContent(report);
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

  const drawWrappedText = (text, { fontSize = 10, color = [51, 65, 85], bold = false, lineHeight = 14, indent = 0 } = {}) => {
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

  const drawSectionHeading = (title) => {
    ensureSpace(30);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(67, 37, 184); // #4325B8
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(229, 231, 239);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  // Vector CareerQuest Logo Mark
  doc.setFillColor(109, 74, 255); // #6D4AFF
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
  doc.text('AI Resume Lab · Evaluation Report', margin + 38, y + 25);

  y += 44;

  // Report Metadata Card
  doc.setFillColor(247, 248, 252);
  doc.setDrawColor(229, 231, 239);
  doc.roundedRect(margin, y, contentWidth, 68, 8, 8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(23, 28, 46);
  const titleLine = doc.splitTextToSize(data.reportTitle, contentWidth - 110)[0] || data.reportTitle;
  doc.text(titleLine, margin + 12, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Resume: ${data.resumeDisplayName}`, margin + 12, y + 35);
  doc.text(`Target: ${data.targetOpportunity}`, margin + 12, y + 48);
  doc.text(`Analyzed: ${data.analysisDateLabel} · Model: ${data.modelUsed}`, margin + 12, y + 61);

  if (data.compatibilityScore !== null) {
    doc.setFillColor(238, 233, 255);
    doc.roundedRect(pageWidth - margin - 92, y + 12, 80, 44, 6, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(67, 37, 184);
    doc.text(`${data.compatibilityScore}%`, pageWidth - margin - 52, y + 33, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('AI Estimate', pageWidth - margin - 52, y + 47, { align: 'center' });
  }

  y += 82;

  // AI Disclaimer Banner
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(253, 230, 138);
  const disclaimerLines = doc.splitTextToSize(data.disclaimer, contentWidth - 20);
  const disclaimerH = disclaimerLines.length * 12 + 14;
  doc.roundedRect(margin, y, contentWidth, disclaimerH, 6, 6, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(180, 83, 9);
  disclaimerLines.forEach((line, idx) => {
    doc.text(line, margin + 10, y + 15 + idx * 12);
  });
  y += disclaimerH + 10;

  drawSectionHeading('Executive Summary');
  drawWrappedText(data.summary);

  drawSectionHeading('Resume Readability, Experience & Keywords');
  drawWrappedText(`Readability: ${data.readabilityAssessment}`, { indent: 0 });
  y += 4;
  drawWrappedText(`Experience Alignment: ${data.experienceAlignment}`, { indent: 0 });
  y += 4;
  drawWrappedText(`Keyword Relevance: ${data.keywordRelevance}`, { indent: 0 });

  drawSectionHeading('Skills & Evidence Breakdown');
  drawWrappedText(
    `Documented Skills (${data.matchingSkills.length}): ${data.matchingSkills.join(', ') || 'None specified'}`
  );
  if (data.inferredSkills.length > 0) {
    y += 4;
    drawWrappedText(`AI-Inferred Competencies: ${data.inferredSkills.join(', ')}`);
  }
  y += 4;
  drawWrappedText(
    `Missing or Weakly Demonstrated (${data.missingSkills.length}): ${data.missingSkills.join(', ') || 'None identified'}`
  );
  if (data.relevantKeywords.length > 0) {
    y += 4;
    drawWrappedText(`Relevant Keywords: ${data.relevantKeywords.join(', ')}`);
  }
  if (data.priorityLearningAreas.length > 0) {
    y += 4;
    drawWrappedText(`Priority Learning Areas: ${data.priorityLearningAreas.join(', ')}`);
  }

  if (data.improvementSuggestions.length > 0) {
    drawSectionHeading('Prioritized Resume Improvements');
    data.improvementSuggestions.forEach((item, idx) => {
      ensureSpace(36);
      drawWrappedText(`${idx + 1}. [${item.impact} Impact] ${item.title}`, {
        bold: true,
        color: [23, 28, 46],
      });
      drawWrappedText(item.detail, { indent: 12 });
      y += 4;
    });
  }

  if (data.personalizedRecommendations.length > 0) {
    drawSectionHeading('Personalized Recommendations');
    data.personalizedRecommendations.forEach((rec, idx) => {
      drawWrappedText(`${idx + 1}. ${rec}`);
      y += 2;
    });
  }

  // Page numbers & footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(229, 231, 239);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(124, 133, 153);
    doc.text('CareerQuest · Generated locally in your browser', margin, pageHeight - 22);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
  }

  const safeSlug = data.targetOpportunity
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);

  doc.save(`careerquest-resume-report-${safeSlug || 'analysis'}.pdf`);
}
