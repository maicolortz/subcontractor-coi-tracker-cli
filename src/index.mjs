/**
 * Subcontractor COI (Certificate of Insurance) & W-9 Compliance Auditor.
 * Checks GL/WC policy expirations, minimum GL per-occurrence limits, endorsements,
 * missing W-9s, and calculates 24% IRS backup withholding exposure and payment holds.
 * Zero external dependencies. Runs locally.
 */

export const DEFAULT_ROSTER = Object.freeze({
  asOfDate: "2026-12-27",
  warningWindowDays: 30,
  requiredGlEachOccurrenceUsd: 1000000,
  backupWithholdingPct: 24,
  subcontractors: [
    { name: "Apex Electrical LLC", trade: "Electrical", glLimitUsd: 2000000, glExpiry: "2027-04-15", wcExpiry: "2027-03-20", additionalInsured: true, waiverOfSubrogation: true, w9OnFile: true, tinVerified: true, pendingInvoiceUsd: 18500 },
    { name: "BlueRidge Roofing Co", trade: "Roofing", glLimitUsd: 1000000, glExpiry: "2026-12-18", wcExpiry: "2027-02-01", additionalInsured: true, waiverOfSubrogation: true, w9OnFile: true, tinVerified: true, pendingInvoiceUsd: 12400 },
    { name: "Cedar HVAC Services", trade: "HVAC", glLimitUsd: 1000000, glExpiry: "2027-01-12", wcExpiry: "2027-01-10", additionalInsured: true, waiverOfSubrogation: false, w9OnFile: true, tinVerified: true, pendingInvoiceUsd: 9200 },
    { name: "Delta Concrete & Slab", trade: "Concrete", glLimitUsd: 500000, glExpiry: "2027-05-01", wcExpiry: "2027-05-01", additionalInsured: false, waiverOfSubrogation: false, w9OnFile: false, tinVerified: false, pendingInvoiceUsd: 15000 },
    { name: "Evergreen Plumbing Inc", trade: "Plumbing", glLimitUsd: 1000000, glExpiry: "2027-06-30", wcExpiry: "2027-06-30", additionalInsured: true, waiverOfSubrogation: true, w9OnFile: true, tinVerified: false, pendingInvoiceUsd: 6800 },
  ],
});

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function parseIsoDay(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || "").trim());
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function daysBetween(asOfMs, targetStr) {
  const targetMs = parseIsoDay(targetStr);
  if (targetMs === null) return null;
  return Math.round((targetMs - asOfMs) / 86400000);
}

export function auditSubcontractors(rawInput = {}) {
  const input = {
    ...DEFAULT_ROSTER,
    ...rawInput,
    subcontractors: Array.isArray(rawInput.subcontractors)
      ? rawInput.subcontractors
      : DEFAULT_ROSTER.subcontractors,
  };

  const asOfMs = parseIsoDay(input.asOfDate) ?? parseIsoDay("2026-12-27");
  const warnDays = Math.max(1, Number(input.warningWindowDays) || 30);
  const minGlUsd = Math.max(0, Number(input.requiredGlEachOccurrenceUsd) || 1000000);
  const backupPct = Math.max(0, Math.min(40, Number(input.backupWithholdingPct) || 24));

  let totalPendingUsd = 0;
  let heldPaymentUsd = 0;
  let totalBackupWithholdingUsd = 0;

  const vendors = input.subcontractors.map((sub) => {
    const glDays = daysBetween(asOfMs, sub.glExpiry);
    const wcDays = daysBetween(asOfMs, sub.wcExpiry);
    const pendingUsd = round2(Math.max(0, Number(sub.pendingInvoiceUsd) || 0));
    const glLimitUsd = Math.max(0, Number(sub.glLimitUsd) || 0);

    const blockers = [];
    const warnings = [];

    if (glDays === null) blockers.push("MISSING_GL_DATE");
    else if (glDays < 0) blockers.push("GL_EXPIRED");
    else if (glDays <= warnDays) warnings.push(`GL_EXPIRING_${glDays}D`);

    if (wcDays === null) blockers.push("MISSING_WC_DATE");
    else if (wcDays < 0) blockers.push("WC_EXPIRED");
    else if (wcDays <= warnDays) warnings.push(`WC_EXPIRING_${wcDays}D`);

    if (glLimitUsd < minGlUsd) blockers.push("GL_LIMIT_BELOW_REQ");
    if (!sub.additionalInsured) blockers.push("MISSING_ADDL_INSURED");
    if (!sub.waiverOfSubrogation) warnings.push("MISSING_WAIVER_SUBROGATION");

    let backupWithholdingUsd = 0;
    if (!sub.w9OnFile) {
      blockers.push("MISSING_W9");
      backupWithholdingUsd = round2(pendingUsd * (backupPct / 100));
    } else if (!sub.tinVerified) {
      warnings.push("TIN_UNVERIFIED");
      backupWithholdingUsd = round2(pendingUsd * (backupPct / 100));
    }

    const status = blockers.length > 0 ? "HOLD_PAYMENT" : warnings.length > 0 ? "WARNING" : "CLEARED";

    totalPendingUsd += pendingUsd;
    if (status === "HOLD_PAYMENT") heldPaymentUsd += pendingUsd;
    totalBackupWithholdingUsd += backupWithholdingUsd;

    return {
      name: String(sub.name || "Unnamed Vendor"),
      trade: String(sub.trade || "General"),
      status,
      glExpiry: sub.glExpiry || null,
      glDaysRemaining: glDays,
      wcExpiry: sub.wcExpiry || null,
      wcDaysRemaining: wcDays,
      glLimitUsd,
      w9OnFile: Boolean(sub.w9OnFile),
      tinVerified: Boolean(sub.tinVerified),
      pendingInvoiceUsd: pendingUsd,
      backupWithholdingExposureUsd: backupWithholdingUsd,
      blockers,
      warnings,
    };
  });

  return {
    asOfDate: new Date(asOfMs).toISOString().slice(0, 10),
    warningWindowDays: warnDays,
    requiredGlEachOccurrenceUsd: minGlUsd,
    summary: {
      vendorCount: vendors.length,
      clearedCount: vendors.filter((v) => v.status === "CLEARED").length,
      warningCount: vendors.filter((v) => v.status === "WARNING").length,
      holdPaymentCount: vendors.filter((v) => v.status === "HOLD_PAYMENT").length,
      totalPendingUsd: round2(totalPendingUsd),
      heldPaymentUsd: round2(heldPaymentUsd),
      totalBackupWithholdingExposureUsd: round2(totalBackupWithholdingUsd),
    },
    vendors,
  };
}

export function formatCoiReport(res) {
  const lines = [
    `Subcontractor COI & W-9 Compliance Audit (as of ${res.asOfDate})`,
    `Vendors: ${res.summary.vendorCount} | Cleared: ${res.summary.clearedCount} | Warning: ${res.summary.warningCount} | HOLD: ${res.summary.holdPaymentCount}`,
    "=".repeat(84),
    `${"Vendor".padEnd(24)} ${"Status".padEnd(13)} ${"GL Days".padStart(8)} ${"Pending".padStart(14)} ${"Issues"}`,
    "-".repeat(84),
  ];
  for (const v of res.vendors) {
    const issues = [...v.blockers, ...v.warnings].join(", ") || "OK";
    lines.push(
      `${v.name.slice(0, 23).padEnd(24)} ${v.status.padEnd(13)} ${String(v.glDaysRemaining ?? "n/a").padStart(8)} ${`${v.pendingInvoiceUsd.toFixed(2)} USD`.padStart(14)} ${issues}`
    );
  }
  lines.push("-".repeat(84));
  lines.push(`Pending Invoices Total:         $${res.summary.totalPendingUsd.toFixed(2)} USD`);
  lines.push(`Payments Placed on HOLD:        $${res.summary.heldPaymentUsd.toFixed(2)} USD`);
  lines.push(`24% Backup Withholding Exposure:$${res.summary.totalBackupWithholdingExposureUsd.toFixed(2)} USD`);
  lines.push(
    "",
    "Browser Tracker & Offline Pack ($0.00 USD / $49.00 USD): https://tools.universomaoai.com/tools/subcontractor-coi-tracker/"
  );
  return lines.join("\n");
}
