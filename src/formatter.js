/**
 * formatter.js — Formats the daily status report in the exact team format
 */

/**
 * Format date as DD.MM.YY
 */
function formatDate(date) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = String(date.getFullYear()).slice(2);
  return `${dd}.${mm}.${yy}`;
}

/**
 * Build the full status report message
 * @param {Array} reports - Array of report objects per developer
 * @param {Date}  date    - The date being reported
 * @returns {string}      - Formatted message
 */
function formatStatusReport(reports, date) {
  const dateStr = formatDate(date);
  const divider = "===============================================";

  const sections = reports.map((r) => {
    const summaryLines = r.summary.map((line) => `- ${line}`).join("\n");
    const repoUrl = r.repoUrl || "";
    const liveLink = r.liveLink || "";

    return [
      `Client Name: ${r.clientName}`,
      `Related Wings: ${r.wing}`,
      `Progress:  ${r.progress}`,
      `Progress Summary:`,
      summaryLines,
      `Github Repo: `,
      repoUrl,
      `Live link:`,
      liveLink,
    ].join("\n");
  });

  const body = sections.join("\n" + divider + "\n");

  return `STATUS OF THE DAY\nDate: ${dateStr}\n${divider}\n${body}`;
}

module.exports = { formatStatusReport, formatDate };
