import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatINR, type TaxReportRecord } from '../types/tax';

export function downloadTaxReportPdf(report: TaxReportRecord) {
  const { summary } = report;
  const calc = summary.calculation;
  const opt = summary.optimization;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 595, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Tax Saving Assistant — Income Tax Planning Report', 40, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Taxpayer: ${summary.taxpayerName}  |  ${summary.fyLabel}  |  Generated: ${new Date(
      report.created_at
    ).toLocaleDateString('en-IN')}`,
    40,
    58
  );

  let y = 108;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Executive Recommendation', 40, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const recText = doc.splitTextToSize(
    `Recommended Regime: ${
      calc.recommended_regime === 'old' ? 'Old Tax Regime' : 'New Tax Regime (Section 115BAC)'
    } (Estimated Savings: ${formatINR(calc.estimated_savings)}). ${calc.recommendation_reason}`,
    515
  );
  doc.text(recText, 40, y);
  y += recText.length * 13 + 12;

  // Comparison Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. Old vs New Tax Regime Comparison', 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Old Tax Regime', 'New Tax Regime']],
    body: [
      ['Gross Annual Income', formatINR(calc.old_regime.gross_total_income), formatINR(calc.new_regime.gross_total_income)],
      ['Total Eligible Deductions', formatINR(calc.old_regime.total_deductions), formatINR(calc.new_regime.total_deductions)],
      ['Net Taxable Income', formatINR(calc.old_regime.taxable_income), formatINR(calc.new_regime.taxable_income)],
      ['Slab + Capital Gains Tax', formatINR(calc.old_regime.slab_tax + calc.old_regime.capital_gains_tax.total_special_cg_tax), formatINR(calc.new_regime.slab_tax + calc.new_regime.capital_gains_tax.total_special_cg_tax)],
      ['Rebate u/s 87A & Marginal Relief', formatINR(calc.old_regime.rebate_87a + calc.old_regime.marginal_relief_87a), formatINR(calc.new_regime.rebate_87a + calc.new_regime.marginal_relief_87a)],
      ['Surcharge (Net)', formatINR(calc.old_regime.surcharge), formatINR(calc.new_regime.surcharge)],
      ['Health & Education Cess (4%)', formatINR(calc.old_regime.cess), formatINR(calc.new_regime.cess)],
      ['Final Tax Payable', formatINR(calc.old_regime.final_tax_payable), formatINR(calc.new_regime.final_tax_payable)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [67, 56, 202] },
    styles: { fontSize: 9, cellPadding: 5 },
  });

  y = (doc as any).lastAutoTable.finalY + 22;

  // Income Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('3. Income Summary', 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [['Income Head', 'Amount (INR)']],
    body: [
      ['Salary Income', formatINR(calc.income_summary.salary_income)],
      ['House Property (Net)', formatINR(calc.income_summary.house_property_income)],
      ['Business / Profession', formatINR(calc.income_summary.business_income)],
      ['Capital Gains (Total)', formatINR(calc.income_summary.capital_gains.total)],
      ['Interest Income (Savings + FD)', formatINR(calc.income_summary.interest_income.total)],
      ['Other Taxable Income', formatINR(calc.income_summary.other_income)],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 9, cellPadding: 5 },
  });

  y = (doc as any).lastAutoTable.finalY + 22;
  if (y > 680) {
    doc.addPage();
    y = 48;
  }

  // Optimization Opportunities
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('4. Unused Tax-Saving Opportunities', 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [['Section', 'Current', 'Statutory Limit', 'Unused Headroom', 'Old Regime Saving']],
    body:
      opt.opportunities.length > 0
        ? opt.opportunities.map((o) => [
            o.section,
            formatINR(o.current_amount),
            formatINR(o.statutory_limit),
            formatINR(o.unused_headroom),
            formatINR(o.estimated_old_regime_tax_saved),
          ])
        : [['No unused capped deductions detected', '-', '-', '-', '-']],
    theme: 'grid',
    headStyles: { fillColor: [8, 145, 178] },
    styles: { fontSize: 9, cellPadding: 5 },
  });

  y = (doc as any).lastAutoTable.finalY + 20;
  if (y > 740) {
    doc.addPage();
    y = 48;
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const disclaimerLines = doc.splitTextToSize(
    'Disclaimer: Figures are planning estimates computed using Indian Income Tax rules for ' +
      summary.fyLabel +
      '. This report does not constitute an official ITR filing or statutory tax assessment. Never make financial investments solely for tax reduction.',
    515
  );
  doc.text(disclaimerLines, 40, y);

  const safeTitle = report.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase();
  doc.save(`${safeTitle || 'tax_report'}.pdf`);
}
